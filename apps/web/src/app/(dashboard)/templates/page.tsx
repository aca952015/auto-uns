export default function TemplatesPage() {
  const templates = [
    {
      id: 'distillation-unit-v1',
      name: '常减压蒸馏装置',
      industry: 'petrochemical',
      equipmentTypes: ['Heater', 'DistillationColumn', 'Pump', 'HeatExchanger'],
      status: 'active',
    },
    {
      id: 'fcc-unit-v1',
      name: '催化裂化装置',
      industry: 'petrochemical',
      equipmentTypes: ['Reactor', 'Regenerator', 'Fractionator', 'Compressor'],
      status: 'active',
    },
    {
      id: 'hydrocracking-unit-v1',
      name: '加氢裂化装置',
      industry: 'petrochemical',
      equipmentTypes: ['Reactor', 'Heater', 'Separator', 'Compressor'],
      status: 'draft',
    },
    {
      id: 'ethylene-cracker-v1',
      name: '乙烯裂解装置',
      industry: 'petrochemical',
      equipmentTypes: ['CrackingFurnace', 'QuenchTower', 'Compressor', 'ColdBox'],
      status: 'draft',
    },
  ];

  return (
    <div className="p-8 max-w-container mx-auto">
      <div className="mb-8">
        <h1 className="text-heading-2">模板库</h1>
        <p className="text-body-md text-slate mt-1">
          石化行业 ISA-95 预置装置模板（Phase 2 启用）
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {templates.map((template) => (
          <div
            key={template.id}
            className="card-base shadow-subtle hover:shadow-card hover:border-hairline-strong transition-all"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-heading-5 text-ink">
                  {template.name}
                </h2>
                <p className="text-body-sm text-steel mt-1">
                  {template.id}
                </p>
              </div>
              <span
                className={`text-caption-bold rounded-full px-2.5 py-1 ${
                  template.status === 'active'
                    ? 'bg-card-tint-mint text-brand-green'
                    : 'bg-card-tint-gray text-slate'
                }`}
              >
                {template.status === 'active' ? '已启用' : '草稿'}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-caption-bold text-slate uppercase mb-2">设备类型</p>
                <div className="flex flex-wrap gap-2">
                  {template.equipmentTypes.map((type) => (
                    <span
                      key={type}
                      className="badge-tag-purple"
                    >
                      {type}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-hairline-soft flex gap-4">
              <button className="text-body-sm-medium text-link-blue hover:text-link-blue-pressed transition-colors">
                查看详情
              </button>
              <button className="text-body-sm text-steel hover:text-slate transition-colors">
                编辑模板
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
