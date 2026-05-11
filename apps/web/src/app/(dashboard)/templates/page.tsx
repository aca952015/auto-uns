'use client';

import { useEffect, useState } from 'react';

interface UnitTemplate {
  id: string;
  name: string;
  code: string;
  industry: string;
  unitType: string;
  description: string | null;
  status: string;
  equipmentSchemas: Array<{
    type: string;
    codePrefix: string;
    description: string;
    expectedAttributes: string[];
  }>;
  namingConventions: {
    pattern: string;
    description: string;
    examples: string[];
    rules: string[];
  };
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<UnitTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<UnitTemplate | null>(null);

  useEffect(() => {
    fetch('/api/templates')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch templates');
        return res.json();
      })
      .then((data) => {
        setTemplates(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="p-8 max-w-container mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 bg-gray-200 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-container mx-auto">
        <div className="p-4 bg-card-tint-rose border border-hairline rounded-md text-semantic-error">
          加载失败：{error}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-container mx-auto">
      <div className="mb-8">
        <h1 className="text-heading-2">装置模板库</h1>
        <p className="text-body-md text-slate mt-1">
          ISA-95 预置装置模板，用于约束和引导 AI 提取
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {templates.map((template) => (
          <div
            key={template.id}
            onClick={() => setSelected(selected?.id === template.id ? null : template)}
            className="card-base shadow-subtle hover:shadow-card hover:border-hairline-strong transition-all cursor-pointer"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-heading-5 text-ink">{template.name}</h2>
                <p className="text-body-sm text-steel mt-1">{template.code}</p>
              </div>
              <span
                className={`text-caption-bold rounded-full px-2.5 py-1 ${
                  template.status === 'ACTIVE'
                    ? 'bg-card-tint-mint text-brand-green'
                    : 'bg-card-tint-gray text-slate'
                }`}
              >
                {template.status === 'ACTIVE' ? '已启用' : '草稿'}
              </span>
            </div>

            <p className="text-body-sm text-slate mb-4">
              {template.description}
            </p>

            <div className="space-y-3">
              <div>
                <p className="text-caption-bold text-slate uppercase mb-2">标准设备类型</p>
                <div className="flex flex-wrap gap-2">
                  {template.equipmentSchemas.map((s) => (
                    <span key={s.type} className="badge-tag-purple">
                      {s.type} ({s.codePrefix})
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-caption-bold text-slate uppercase mb-1">位号规则</p>
                <p className="text-body-sm text-ink font-mono bg-surface border border-hairline-soft rounded px-2 py-1 inline-block">
                  {template.namingConventions.pattern}
                </p>
              </div>
            </div>

            {selected?.id === template.id && (
              <div className="mt-6 pt-4 border-t border-hairline-soft space-y-4">
                <div>
                  <p className="text-caption-bold text-slate uppercase mb-2">位号命名规范</p>
                  <p className="text-body-sm text-slate">{template.namingConventions.description}</p>
                  <ul className="mt-2 space-y-1">
                    {template.namingConventions.rules.map((rule, i) => (
                      <li key={i} className="text-body-sm text-slate flex items-start gap-2">
                        <span className="text-brand-purple mt-0.5">•</span>
                        {rule}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-body-sm text-ink">
                    示例：{template.namingConventions.examples.join('、')}
                  </p>
                </div>

                <div>
                  <p className="text-caption-bold text-slate uppercase mb-2">设备属性定义</p>
                  <div className="space-y-2">
                    {template.equipmentSchemas.map((s) => (
                      <div
                        key={s.type}
                        className="bg-surface border border-hairline-soft rounded p-3"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-caption-bold text-brand-purple">{s.type}</span>
                          <span className="text-caption text-steel">前缀 {s.codePrefix}</span>
                        </div>
                        <p className="text-body-sm text-slate">{s.description}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {s.expectedAttributes.map((attr) => (
                            <span key={attr} className="text-caption text-steel bg-canvas rounded px-1.5 py-0.5">
                              {attr}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-hairline-soft flex gap-4">
              <button className="text-body-sm-medium text-link-blue hover:text-link-blue-pressed transition-colors">
                {selected?.id === template.id ? '收起详情' : '查看详情'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
