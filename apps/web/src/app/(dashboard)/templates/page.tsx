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
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">模板库</h1>
          <p className="text-sm text-gray-500 mt-1">
            石化行业 ISA-95 预置装置模板（Phase 2 启用）
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {templates.map((template) => (
          <div
            key={template.id}
            className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {template.name}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {template.id}
                </p>
              </div>
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ${
                  template.status === 'active'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {template.status === 'active' ? '已启用' : '草稿'}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500 uppercase mb-2">设备类型</p>
                <div className="flex flex-wrap gap-2">
                  {template.equipmentTypes.map((type) => (
                    <span
                      key={type}
                      className="px-2 py-1 bg-brand-50 text-brand-700 rounded text-xs font-medium"
                    >
                      {type}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100 flex gap-3">
              <button className="text-sm text-brand-600 hover:text-brand-700 font-medium">
                查看详情
              </button>
              <button className="text-sm text-gray-500 hover:text-gray-700">
                编辑模板
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
