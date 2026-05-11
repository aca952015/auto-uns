import Link from 'next/link';

const navItems = [
  { href: '/projects' as const, label: '项目管理', icon: 'P' },
  { href: '/models' as const, label: '模型管理', icon: 'M' },
  { href: '/review' as const, label: '审阅队列', icon: 'R' },
  { href: '/templates' as const, label: '模板库', icon: 'T' },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <Link href="/" className="text-xl font-bold text-brand-700">
            UNS 建模平台
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-gray-700
                         hover:bg-brand-50 hover:text-brand-700 transition-colors"
            >
              <span className="w-8 h-8 rounded-lg bg-brand-100 text-brand-600
                               flex items-center justify-center text-sm font-bold">
                {item.icon}
              </span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200">
          <div className="text-sm text-gray-500">
            v0.1.0 · Phase 1
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 bg-gray-50">
        {children}
      </main>
    </div>
  );
}
