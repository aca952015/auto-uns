import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero Band */}
      <section className="relative bg-brand-navy text-on-dark flex flex-col items-center justify-center px-6 py-hero overflow-hidden">
        {/* Decorative dots */}
        <div className="absolute top-12 left-[10%] w-3 h-3 rounded-full bg-brand-pink opacity-60" />
        <div className="absolute top-24 right-[15%] w-2 h-2 rounded-full bg-brand-teal opacity-50" />
        <div className="absolute bottom-32 left-[20%] w-2.5 h-2.5 rounded-full bg-brand-yellow opacity-40" />
        <div className="absolute top-1/3 right-[8%] w-4 h-4 rounded-full bg-brand-purple opacity-30" />
        <div className="absolute bottom-1/4 right-[25%] w-2 h-2 rounded-full bg-brand-green opacity-50" />

        <div className="relative z-10 text-center max-w-3xl mx-auto space-y-8">
          <h1 className="text-display-lg md:text-hero-display font-semibold text-on-dark tracking-tight">
            UNS 自动化建模平台
          </h1>
          <p className="text-subtitle text-on-dark-muted max-w-2xl mx-auto">
            将工业文档（工艺路线、工艺卡片、设备清单）自动转换为
            ISA-95 规范化的工厂信息架构
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/projects" className="btn-primary">
              进入工作台
            </Link>
            <Link href="/templates" className="btn-secondary-on-dark">
              模板库
            </Link>
          </div>
        </div>

        {/* Workspace mockup card */}
        <div className="relative z-10 mt-16 w-full max-w-4xl mx-auto">
          <div className="bg-canvas rounded-lg shadow-mockup border border-hairline p-6 md:p-8">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-3 h-3 rounded-full bg-semantic-error" />
              <div className="w-3 h-3 rounded-full bg-brand-yellow" />
              <div className="w-3 h-3 rounded-full bg-brand-green" />
              <span className="ml-3 text-body-sm text-steel">万华烟台工厂 · ISA-95 模型</span>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {[
                { id: 'E-101', name: '反应釜 R-101', type: '反应器', status: '运行中' },
                { id: 'P-201', name: '离心泵 P-201', type: '泵', status: '运行中' },
                { id: 'H-301', name: '换热器 H-301', type: '换热器', status: '维护中' },
                { id: 'T-401', name: '储罐 T-401', type: '储罐', status: '运行中' },
              ].map((item) => (
                <div
                  key={item.id}
                  className="rounded-md border border-hairline-soft p-3 bg-surface"
                >
                  <div className="text-caption-bold text-brand-purple-800 mb-1">{item.id}</div>
                  <div className="text-body-sm-medium text-ink">{item.name}</div>
                  <div className="text-body-sm text-slate mt-1">{item.type}</div>
                  <div className={`text-caption-bold mt-2 inline-block rounded-full px-2 py-0.5 ${
                    item.status === '运行中' ? 'bg-card-tint-mint text-brand-green' :
                    item.status === '维护中' ? 'bg-card-tint-yellow text-brand-orange-deep' :
                    'bg-card-tint-rose text-brand-pink-deep'
                  }`}>
                    {item.status}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Sections */}
      <section className="py-section-lg px-6 bg-canvas">
        <div className="max-w-container mx-auto">
          <h2 className="text-heading-2 text-center mb-16">核心能力</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card-feature bg-card-tint-peach">
              <div className="w-10 h-10 rounded-md bg-brand-orange/20 flex items-center justify-center mb-4">
                <span className="text-xl">📄</span>
              </div>
              <h3 className="text-heading-4 mb-3">智能文档解析</h3>
              <p className="text-body-md text-slate">
                支持 PDF、Word、Excel 格式，自动提取文本、表格和层级关系
              </p>
            </div>
            <div className="card-feature bg-card-tint-mint">
              <div className="w-10 h-10 rounded-md bg-brand-green/20 flex items-center justify-center mb-4">
                <span className="text-xl">🤖</span>
              </div>
              <h3 className="text-heading-4 mb-3">AI 实体提取</h3>
              <p className="text-body-md text-slate">
                基于大语言模型的 ISA-95 实体识别，支持设备位号、属性、父子关系
              </p>
            </div>
            <div className="card-feature bg-card-tint-lavender">
              <div className="w-10 h-10 rounded-md bg-brand-purple/20 flex items-center justify-center mb-4">
                <span className="text-xl">✓</span>
              </div>
              <h3 className="text-heading-4 mb-3">人工审阅确认</h3>
              <p className="text-body-md text-slate">
                低置信度字段强制进入审阅队列，确保模型准确性
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Yellow Bold Banner */}
      <section className="py-section px-6 bg-canvas">
        <div className="max-w-container mx-auto">
          <div className="bg-card-tint-yellow-bold rounded-lg p-12 md:p-16 text-center">
            <h2 className="text-heading-2 mb-4">为石化行业量身定制</h2>
            <p className="text-subtitle text-slate max-w-2xl mx-auto">
              内置常减压蒸馏、催化裂化、乙烯裂解等核心装置模板，
              建模速度比从零提取快 5 倍以上
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-hairline py-section px-6 bg-canvas">
        <div className="max-w-container mx-auto flex justify-between items-center">
          <div className="text-body-sm text-steel">
            UNS 自动化建模平台 · v0.1.0
          </div>
          <div className="text-body-sm text-steel">
            Phase 1 · 万华化学项目
          </div>
        </div>
      </footer>
    </div>
  );
}
