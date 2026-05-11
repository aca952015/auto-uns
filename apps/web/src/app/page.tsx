import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-white">
      <div className="text-center space-y-8 max-w-2xl px-6">
        <h1 className="text-4xl md:text-5xl font-bold text-brand-900">
          UNS 自动化建模平台
        </h1>
        <p className="text-lg text-gray-600">
          将工业文档（工艺路线、工艺卡片、设备清单）自动转换为
          ISA-95 规范化的工厂信息架构
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/projects"
            className="px-6 py-3 bg-brand-600 text-white rounded-lg font-medium
                       hover:bg-brand-700 transition-colors shadow-sm"
          >
            进入工作台
          </Link>
          <Link
            href="/templates"
            className="px-6 py-3 bg-white text-brand-700 border border-brand-200
                       rounded-lg font-medium hover:bg-brand-50 transition-colors"
          >
            模板库
          </Link>
        </div>
      </div>
    </main>
  );
}
