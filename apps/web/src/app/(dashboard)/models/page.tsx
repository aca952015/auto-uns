import { prisma } from '@/lib/prisma';
import Link from 'next/link';

export default async function ModelsPage() {
  const models = await prisma.factoryModel.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      project: true,
      _count: {
        select: { entities: true },
      },
    },
  });

  return (
    <div className="p-8 max-w-container mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-heading-2">模型管理</h1>
      </div>

      <div className="card-base overflow-hidden p-0">
        <table className="w-full">
          <thead className="bg-surface border-b border-hairline">
            <tr>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">模型名称</th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">所属项目</th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">版本</th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">实体数</th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">状态</th>
              <th className="px-6 py-3 text-left text-caption-bold text-slate uppercase">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-soft">
            {models.map((model) => (
              <tr key={model.id} className="hover:bg-surface-soft transition-colors">
                <td className="px-6 py-4 text-body-sm-medium text-ink">
                  {model.name}
                </td>
                <td className="px-6 py-4 text-body-sm text-slate">
                  {model.project.name}
                </td>
                <td className="px-6 py-4 text-body-sm text-slate">
                  v{model.version}
                </td>
                <td className="px-6 py-4 text-body-sm text-slate">
                  {model._count.entities}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`text-caption-bold rounded-full px-2.5 py-1 ${
                      model.status === 'PUBLISHED'
                        ? 'bg-card-tint-mint text-brand-green'
                        : model.status === 'REVIEWING'
                        ? 'bg-card-tint-yellow text-brand-orange-deep'
                        : 'bg-card-tint-gray text-slate'
                    }`}
                  >
                    {model.status === 'PUBLISHED' ? '已发布' : model.status === 'REVIEWING' ? '审阅中' : '草稿'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <Link
                    href={`/models/${model.id}`}
                    className="text-body-sm-medium text-link-blue hover:text-link-blue-pressed transition-colors"
                  >
                    查看
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {models.length === 0 && (
          <div className="text-center py-20">
            <p className="text-heading-4 text-slate mb-2">暂无模型</p>
            <p className="text-body-md text-steel">在项目中上传文档并运行提取后，模型将显示在这里</p>
          </div>
        )}
      </div>
    </div>
  );
}
