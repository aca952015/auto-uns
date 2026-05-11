'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/projects' as const, label: '项目管理', icon: 'P' },
  { href: '/models' as const, label: '模型管理', icon: 'M' },
  { href: '/review' as const, label: '审阅队列', icon: 'R' },
  { href: '/templates' as const, label: '模板库', icon: 'T' },
  { href: '/knowledge' as const, label: '知识库', icon: 'K' },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Sidebar */}
      <aside className="w-64 bg-brand-navy border-r border-brand-navy-deep flex flex-col sticky top-0 h-screen">
        <div className="p-5 border-b border-brand-navy-deep">
          <Link href="/" className="text-heading-5 text-on-dark hover:text-on-dark-muted transition-colors">
            UNS 建模平台
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-3 px-3 py-2 rounded-md text-body-sm-medium transition-colors ${
                  isActive
                    ? 'bg-brand-navy-mid text-on-dark'
                    : 'text-on-dark-muted hover:bg-brand-navy-mid hover:text-on-dark'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-md flex items-center justify-center text-body-sm-medium ${
                    isActive ? 'bg-brand-navy text-on-dark' : 'bg-brand-navy-mid text-on-dark-muted'
                  }`}
                >
                  {item.icon}
                </span>
                {item.label}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-brand-navy-deep">
          <div className="text-body-sm text-on-dark-muted">
            v0.2.0 · Phase 2
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
