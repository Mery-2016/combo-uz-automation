import crypto from 'node:crypto';
import type { ClientLanguage } from '@/db/schema';

export interface TelegramWebAppUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export function getPublicBaseUrl(): string {
  const explicit =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'https://combo-uz-automation.vercel.app');
  return explicit.replace(/\/+$/, '');
}

export function getMiniAppUrl(tab?: 'book' | 'bookings' | 'calc'): string {
  const base = `${getPublicBaseUrl()}/tg-miniapp`;
  return tab ? `${base}?tab=${tab}` : base;
}

export function verifyTelegramInitData(
  initData: string,
  maxAgeSeconds = 86400
): { valid: boolean; user: TelegramWebAppUser | null; language: ClientLanguage } {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !initData || !initData.trim()) {
    return { valid: false, user: null, language: 'ru' };
  }

  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return { valid: false, user: null, language: 'ru' };

    const authDate = Number(params.get('auth_date') || '0');
    const nowSec = Math.floor(Date.now() / 1000);
    if (!authDate || nowSec - authDate > maxAgeSeconds) {
      return { valid: false, user: null, language: 'ru' };
    }

    const pairs: string[] = [];
    params.forEach((value, key) => {
      if (key !== 'hash') {
        pairs.push(`${key}=${value}`);
      }
    });
    pairs.sort((a, b) => a.localeCompare(b));
    const dataCheckString = pairs.join('\n');

    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(token)
      .digest();
    const computedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    const validSig =
      computedHash.length === hash.length &&
      crypto.timingSafeEqual(Buffer.from(computedHash, 'hex'), Buffer.from(hash, 'hex'));

    if (!validSig) {
      return { valid: false, user: null, language: 'ru' };
    }

    const userJson = params.get('user');
    const parsedUser = userJson ? (JSON.parse(userJson) as TelegramWebAppUser) : null;
    const lang: ClientLanguage =
      parsedUser?.language_code?.toLowerCase().startsWith('uz') ? 'uz' : 'ru';

    return {
      valid: Boolean(parsedUser?.id),
      user: parsedUser,
      language: lang,
    };
  } catch {
    return { valid: false, user: null, language: 'ru' };
  }
}
