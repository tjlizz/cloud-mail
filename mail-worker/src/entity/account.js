import { sqliteTable, text, integer} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
export const account = sqliteTable('account', {
	accountId: integer('account_id').primaryKey({ autoIncrement: true }),
	email: text('email').notNull(),
	name: text('name').notNull().default(''),
	status: integer('status').default(0).notNull(),
	latestEmailTime: text('latest_email_time'),
	createTime: text('create_time').default(sql`CURRENT_TIMESTAMP`),
	userId: integer('user_id').notNull(),
	allReceive: integer('all_receive').default(0).notNull(),
	forwardStatus: integer('forward_status'),
	forwardEmail: text('forward_email'),
	tgBotStatus: integer('tg_bot_status'),
	tgBotToken: text('tg_bot_token'),
	tgChatId: text('tg_chat_id'),
	tgMsgFrom: text('tg_msg_from').default('only-name').notNull(),
	tgMsgTo: text('tg_msg_to').default('show').notNull(),
	tgMsgText: text('tg_msg_text').default('hide').notNull(),
	isDel: integer('is_del').default(0).notNull(),
});
export default account
