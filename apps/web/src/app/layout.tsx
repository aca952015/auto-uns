import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'UNS 自动化建模平台',
  description: '将工业文档自动转换为 ISA-95 规范模型',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-canvas text-ink font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
