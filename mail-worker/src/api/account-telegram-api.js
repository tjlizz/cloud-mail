import app from '../hono/hono';
import accountService from '../service/account-service';
import telegramService from '../service/telegram-service';
import result from '../model/result';
import userContext from '../security/user-context';
import BizError from '../error/biz-error';
import { t } from '../i18n/i18n';

// 获取账号的TG配置
app.get('/account/:accountId/telegram', async (c) => {
	const accountId = Number(c.req.param('accountId'));
	const userId = userContext.getUserId(c);

	const account = await accountService.selectById(c, accountId);

	if (!account || account.userId !== userId) {
		throw new BizError(t('noPermission'), 403);
	}

	return c.json(result.ok({
		tgBotStatus: account.tgBotStatus ?? 1,
		tgBotToken: account.tgBotToken || '',
		tgChatId: account.tgChatId || '',
		tgMsgFrom: account.tgMsgFrom || 'only-name',
		tgMsgTo: account.tgMsgTo || 'show',
		tgMsgText: account.tgMsgText || 'hide'
	}));
});

// 更新账号的TG配置
app.put('/account/:accountId/telegram', async (c) => {
	const accountId = Number(c.req.param('accountId'));
	const userId = userContext.getUserId(c);
	const params = await c.req.json();

	const account = await accountService.selectById(c, accountId);

	if (!account || account.userId !== userId) {
		throw new BizError(t('noPermission'), 403);
	}

	await accountService.updateTelegramConfig(c, accountId, params);

	return c.json(result.ok());
});

// 测试TG配置
app.post('/account/:accountId/telegram/test', async (c) => {
	const accountId = Number(c.req.param('accountId'));
	const userId = userContext.getUserId(c);

	const account = await accountService.selectById(c, accountId);

	if (!account || account.userId !== userId) {
		throw new BizError(t('noPermission'), 403);
	}

	if (!account.tgBotToken || !account.tgChatId) {
		throw new BizError(t('tgConfigIncomplete'), 400);
	}

	await telegramService.sendTestMessage(c, {
		tgBotToken: account.tgBotToken,
		tgChatId: account.tgChatId
	});

	return c.json(result.ok());
});
