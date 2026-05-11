import { prisma } from '@/lib/prisma';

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
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">审阅队列</h1>
          <p className="text-sm text-gray-500 mt-1">
            低置信度实体需要人工确认
          </p>
        </div>
        <span className="px-3 py-1.5 bg-warning-100 text-warning-700 rounded-full text-sm font-medium">
          待审阅: {pendingEntities.length}
        </span>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                设备位号
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                名称
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                类型
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                置信度
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                来源项目
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {pendingEntities.map((entity) => (
              <tr key={entity.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-mono text-sm text-gray-900">
                  {entity.equipmentId || '—'}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">
                  {entity.name}
                </td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                    {entity.entityType}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          entity.confidence >= 0.7
                            ? 'bg-green-500'
                            : entity.confidence >= 0.4
                            ? 'bg-warning-500'
                            : 'bg-danger-500'
                        }`}
                        style={{ width: `${entity.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-600">
                      {Math.round(entity.confidence * 100)}%
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {entity.model.project.name}
                </td>
                <td className="px-6 py-4">
                  <a
                    href={`/models/${entity.modelId}?entity=${entity.id}`}
                    className="text-sm text-brand-600 hover:text-brand-700 font-medium"
                  >
                    审阅
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {pendingEntities.length === 0 && (
          <div className="text-center py-16 text-gray-500">
            <p className="text-lg mb-2">审阅队列已清空</p>
            <p className="text-sm">所有实体已通过审阅或置信度高于阈值</p>
          </div>
        )}
      </div>
    </div>
  );
}
