import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'COMBO.UZ — Жалюзи и рулонные шторы любой сложности | Собственное производство',
  description:
    'Собственное производство жалюзи и рулонных штор в Ташкенте под любой интерьер. Выезд мастера с каталогами в течение 24 часов, изготовление от 1 до 4 дней, помощь дизайнера и монтаж под ключ.',
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('combo_uz_theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}else if(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.dataset.theme='dark';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
