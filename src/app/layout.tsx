import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'COMBO.UZ — Жалюзи и рулонные шторы в Ташкенте | Выезд замерщика',
  description:
    'Производство и установка жалюзи Комбо (День-Ночь), рулонных штор Blackout, плиссе, горизонтальных и вертикальных систем в Ташкенте. Онлайн-запись на бесплатный замер.',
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
