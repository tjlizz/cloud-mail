import KvConst from '../const/kv-const';
import setting from '../entity/setting';
import orm from '../entity/orm';
import { verifyRecordType } from '../const/entity-const';
import fileUtils from '../utils/file-utils';
import r2Service from './r2-service';
import constant from '../const/constant';
import BizError from '../error/biz-error';
import { t } from '../i18n/i18n';
import verifyRecordService from './verify-record-service';

const settingService = {
	async refresh(c) {
		const settingRow = await orm(c).select().from(setting).get();
		settingRow.resendTokens = JSON.parse(settingRow.resendTokens);
		c.set('setting', settingRow);
		await c.env.kv.put(KvConst.SETTING, JSON.stringify(settingRow));
	},

	async query(c) {
		if (c.get?.('setting')) {
			return c.get('setting');
		}

		let setting = await c.env.kv.get(KvConst.SETTING, { type: 'json' });

		// Initialize setting as empty object if it's null
		if (!setting) {
			setting = {
				title: 'Cloud Mail',
				register: 0,
				receive: 0,
				manyEmail: 0,
				addEmail: 0,
				autoRefreshTime: 0,
				addEmailVerify: 1,
				registerVerify: 1,
				send: 0,
				emailPrefixFilter: '',
				resendTokens: {},
				regVerifyCount: 1,
				addVerifyCount: 1,
				minEmailPrefix: 1,
			};
		}

		// Ensure required properties exist with default values
		if (!setting.title) {
			setting.title = 'Cloud Mail';
		}
		if (!setting.emailPrefixFilter) {
			setting.emailPrefixFilter = '';
		}
		if (!setting.resendTokens) {
			setting.resendTokens = {};
		}

		let domainList = c.env.domain;

		if (typeof domainList === 'string') {
			try {
				domainList = JSON.parse(domainList);
			} catch (error) {
				throw new BizError(t('notJsonDomain'));
			}
		}

		if (!c.env.domain) {
			throw new BizError(t('noDomainVariable'));
		}
		console.log('domain');
		console.log('domainList', domainList);
		domainList = domainList.map((item) => '@' + item);
		setting.domainList = domainList;

		let linuxdoSwitch = c.env.linuxdo_switch;

		if (typeof linuxdoSwitch === 'string' && linuxdoSwitch === 'true') {
			linuxdoSwitch = true;
		} else if (linuxdoSwitch === true) {
			linuxdoSwitch = true;
		} else {
			linuxdoSwitch = false;
		}

		setting.linuxdoClientId = c.env.linuxdo_client_id;
		setting.linuxdoCallbackUrl = c.env.linuxdo_callback_url;
		setting.linuxdoSwitch = linuxdoSwitch;

		setting.emailPrefixFilter = setting.emailPrefixFilter.split(',').filter(Boolean);

		c.set?.('setting', setting);
		return setting;
	},

	async get(c, showSiteKey = false) {
		let settingRow, recordList;

		try {
			[settingRow, recordList] = await Promise.all([await this.query(c), verifyRecordService.selectListByIP(c)]);
		} catch (error) {
			// If verify_record table doesn't exist, get only settings and use empty recordList
			if (error.message && error.message.includes('no such table: verify_record')) {
				settingRow = await this.query(c);
				recordList = [];
			} else {
				throw error;
			}
		}

		if (!showSiteKey) {
			settingRow.siteKey = settingRow.siteKey ? `${settingRow.siteKey.slice(0, 12)}******` : null;
		}

		settingRow.secretKey = settingRow.secretKey ? `${settingRow.secretKey.slice(0, 12)}******` : null;

		Object.keys(settingRow.resendTokens).forEach((key) => {
			settingRow.resendTokens[key] = `${settingRow.resendTokens[key].slice(0, 12)}******`;
		});

		settingRow.s3AccessKey = settingRow.s3AccessKey ? `${settingRow.s3AccessKey.slice(0, 12)}******` : null;
		settingRow.s3SecretKey = settingRow.s3SecretKey ? `${settingRow.s3SecretKey.slice(0, 12)}******` : null;
		settingRow.hasR2 = !!c.env.r2;

		let regVerifyOpen = false;
		let addVerifyOpen = false;

		recordList.forEach((row) => {
			if (row.type === verifyRecordType.REG) {
				regVerifyOpen = row.count >= settingRow.regVerifyCount;
			}
			if (row.type === verifyRecordType.ADD) {
				addVerifyOpen = row.count >= settingRow.addVerifyCount;
			}
		});

		settingRow.regVerifyOpen = regVerifyOpen;
		settingRow.addVerifyOpen = addVerifyOpen;

		settingRow.storageType = await r2Service.storageType(c);

		return settingRow;
	},

	async set(c, params) {
		const settingData = await this.query(c);
		let resendTokens = { ...settingData.resendTokens, ...params.resendTokens };
		Object.keys(resendTokens).forEach((domain) => {
			if (!resendTokens[domain]) delete resendTokens[domain];
		});

		if (Array.isArray(params.emailPrefixFilter)) {
			params.emailPrefixFilter = params.emailPrefixFilter + '';
		}

		params.resendTokens = JSON.stringify(resendTokens);
		await orm(c)
			.update(setting)
			.set({ ...params })
			.returning()
			.get();
		await this.refresh(c);
	},

	async deleteBackground(c) {
		const { background } = await this.query(c);
		if (!background) return;

		if (background.startsWith('http')) {
			await orm(c).update(setting).set({ background: '' }).run();
			await this.refresh(c);
			return;
		}

		if (background) {
			await r2Service.delete(c, background);
			await orm(c).update(setting).set({ background: '' }).run();
			await this.refresh(c);
		}
	},

	async setBackground(c, params) {
		let { background } = params;

		await this.deleteBackground(c);

		if (background && !background.startsWith('http')) {
			const file = fileUtils.base64ToFile(background);

			const arrayBuffer = await file.arrayBuffer();
			background = constant.BACKGROUND_PREFIX + (await fileUtils.getBuffHash(arrayBuffer)) + fileUtils.getExtFileName(file.name);

			await r2Service.putObj(c, background, arrayBuffer, {
				contentType: file.type,
				cacheControl: `public, max-age=31536000, immutable`,
				contentDisposition: `inline; filename="${file.name}"`,
			});
		}

		await orm(c).update(setting).set({ background }).run();
		await this.refresh(c);
		return background;
	},

	async websiteConfig(c) {
		const settingRow = await this.get(c, true);
		console.log('settingRow', settingRow);
		return {
			register: settingRow.register,
			title: settingRow.title,
			manyEmail: settingRow.manyEmail,
			addEmail: settingRow.addEmail,
			autoRefreshTime: settingRow.autoRefreshTime,
			addEmailVerify: settingRow.addEmailVerify,
			registerVerify: settingRow.registerVerify,
			send: settingRow.send,
			r2Domain: settingRow.r2Domain,
			siteKey: settingRow.siteKey,
			background: settingRow.background,
			loginOpacity: settingRow.loginOpacity,
			domainList: settingRow.domainList,
			regKey: settingRow.regKey,
			regVerifyOpen: settingRow.regVerifyOpen,
			addVerifyOpen: settingRow.addVerifyOpen,
			noticeTitle: settingRow.noticeTitle,
			noticeContent: settingRow.noticeContent,
			noticeType: settingRow.noticeType,
			noticeDuration: settingRow.noticeDuration,
			noticePosition: settingRow.noticePosition,
			noticeWidth: settingRow.noticeWidth,
			noticeOffset: settingRow.noticeOffset,
			notice: settingRow.notice,
			loginDomain: settingRow.loginDomain,
			linuxdoClientId: settingRow.linuxdoClientId,
			linuxdoCallbackUrl: settingRow.linuxdoCallbackUrl,
			linuxdoSwitch: settingRow.linuxdoSwitch,
			minEmailPrefix: settingRow.minEmailPrefix,
		};
	},
};

export default settingService;
