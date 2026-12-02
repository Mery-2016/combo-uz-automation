import 'dotenv/config';
import { config } from 'dotenv';
config({ path: '.env.local' });

import { Bot } from 'grammy';
import { getDb, getRawPglite } from '../src/db';
import { getBot } from '../src/bot/instance';

const LOCAL_APP_URL = process.env.LOCAL_APP_URL || 'http://127.0.0.1:3000';

async function isLocalNextServerUp(): Promise<boolean> {
  try {
    const res = await fetch(`${LOCAL_APP_URL}/api/public/slots?days=1`, {
      signal: AbortSignal.timeout(1200),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function runRelayLoop(token: string) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET || '';
  const bot = new Bot(token);
  await bot.api.deleteWebhook({ drop_pending_updates: false });
  const me = await bot.api.getMe();
  console.log(`[bot:dev] Connected @${me.username} in relay mode -> ${LOCAL_APP_URL}/api/telegram/webhook`);

  let offset = 0;
  while (true) {
    try {
      const updates = await bot.api.getUpdates({
        offset,
        timeout: 25,
        allowed_updates: ['message', 'callback_query'],
      });
      for (const update of updates) {
        offset = update.update_id + 1;
        await fetch(`${LOCAL_APP_URL}/api/telegram/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-telegram-bot-api-secret-token': secret,
          },
          body: JSON.stringify(update),
        });
      }
    } catch (err) {
      console.error('[bot:dev] Relay poll error:', err instanceof Error ? err.message : err);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error('[bot:dev] TELEGRAM_BOT_TOKEN is empty in .env.local.');
    process.exit(1);
  }

  if (await isLocalNextServerUp()) {
    await runRelayLoop(token);
    return;
  }

  await getDb();
  const bot = getBot();
  await bot.api.deleteWebhook({ drop_pending_updates: false });

  const shutdown = async () => {
    await bot.stop();
    const pg = getRawPglite();
    if (pg) await pg.close();
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  console.log('[bot:dev] Starting Telegram bot in standalone long-polling mode...');
  await bot.start({
    onStart: (botInfo) => {
      console.log(`[bot:dev] Bot @${botInfo.username} is running.`);
    },
  });
}

main().catch((err) => {
  console.error('[bot:dev] Fatal error:', err);
  process.exit(1);
});
