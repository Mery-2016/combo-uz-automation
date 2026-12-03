import type { Metadata } from 'next';
import Script from 'next/script';

export const metadata: Metadata = {
  title: 'COMBO.UZ — Mini App записи на замер',
  description: 'Запись на бесплатный замер жалюзи и рулонных штор в Ташкенте внутри Telegram.',
};

export default function TelegramMiniAppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Script
        src="https://telegram.org/js/telegram-web-app.js"
        strategy="beforeInteractive"
      />
      {children}
    </>
  );
}
