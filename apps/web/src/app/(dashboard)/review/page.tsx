import { prisma } from '@/lib/prisma';
import Link from 'next/link';

export default async function ReviewPage() {
  const pendingEntities = await prisma.iSA95Entity.findMany({
    where: {
      reviewStatus: 'PENDING',
      confidence: { lt: 0.7 },
    },
    include: {
      model: {
        include: {
          project: true,
        },
      },
    },
    orderBy: { confidence: 'asc' },
    take: 50,
  });

  return (
    <div className="p-8 max-w-container mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-heading-2">审阅队列</h1>
          <p className="text-body-md text-slate mt-1">
            低置信度实体需要人工确认
          </p>
        </div>
        <span className="badge-tag-orange">
          待审阅: {pendingEntities.length}
        </span>
      </div>

      <div className="card-base overflow-hidden p-0">
        <table className="w-full">
          <thead className="bg-surface border-b border-hairline">
            <tr>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">
                设备位号
              </th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">
                名称
              </th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">
                类型
              </th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">
                置信度
              </th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">
                来源项目
              </th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-soft">
            {pendingEntities.map((entity) => (
              <tr key={entity.id} className="hover:bg-surface-soft transition-colors">
                <td className="px-6 py-4 font-mono text-body-sm text-ink">
                  {entity.equipmentId || '—'}
                </td>
                <td className="px-6 py-4 text-body-sm text-ink">
                  {entity.name}
                </td>
                <td className="px-6 py-4">
                  <span className="badge-tag-purple">
                    {entity.entityType}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-1.5 bg-hairline rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          entity.confidence >= 0.7
                            ? 'bg-brand-green'
                            : entity.confidence >= 0.4
                            ? 'bg-brand-yellow'
                            : 'bg-semantic-error'
                        }`}
                        style={{ width: `${entity.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-body-sm text-slate">
                      {Math.round(entity.confidence * 100)}%
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 text-body-sm text-slate">
                  {entity.model.project.name}
                </td>
                <td className="px-6 py-4">
                  <a
                    href={`/models/${entity.modelId}?entity=${entity.id}`}
                    className="text-body-sm-medium text-link-blue hover:text-link-blue-pressed transition-colors"
                  >
                    审阅
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {pendingEntities.length === 0 && (
          <div className="text-center py-20">
            <p className="text-heading-4 text-slate mb-2">审阅队列已清空</p>
            <p className="text-body-md text-steel">所有实体已通过审阅或置信度高于阈值</p>
          </div>
        )}
      </div>
    </div>
  );
}
