import { webhookCallback } from 'grammy';
import { NextRequest, NextResponse } from 'next/server';
import { getBot } from '@/bot/instance';

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const incomingSecret = req.headers.get('x-telegram-bot-api-secret-token');

  if (expectedSecret && incomingSecret !== expectedSecret) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return NextResponse.json({ error: 'TELEGRAM_BOT_TOKEN is not configured' }, { status: 503 });
  }

  try {
    const handler = webhookCallback(getBot(), 'std/http');
    return await handler(req);
  } catch (err) {
    console.error('[POST /api/telegram/webhook] Error:', err);
    return NextResponse.json({ error: 'Webhook processing error' }, { status: 500 });
  }
}
