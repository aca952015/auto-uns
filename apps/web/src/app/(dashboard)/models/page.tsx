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
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900">模型管理</h1>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                模型名称
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                所属项目
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                版本
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                实体数
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                状态
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {models.map((model) => (
              <tr key={model.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-medium text-gray-900">
                  {model.name}
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {model.project.name}
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  v{model.version}
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {model._count.entities}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      model.status === 'PUBLISHED'
                        ? 'bg-green-100 text-green-700'
                        : model.status === 'REVIEWING'
                        ? 'bg-warning-100 text-warning-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {model.status === 'PUBLISHED'
                      ? '已发布'
                      : model.status === 'REVIEWING'
                      ? '审阅中'
                      : '草稿'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <Link
                    href={`/models/${model.id}`}
                    className="text-sm text-brand-600 hover:text-brand-700 font-medium"
                  >
                    查看
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {models.length === 0 && (
          <div className="text-center py-16 text-gray-500">
            <p className="text-lg mb-2">暂无模型</p>
            <p className="text-sm">在项目中上传文档并运行提取后，模型将显示在这里</p>
          </div>
        )}
      </div>
    </div>
  );
}
