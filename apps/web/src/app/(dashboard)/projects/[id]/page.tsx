import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import DocumentUploader from '@/components/document-uploader';

export default async function ProjectDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: {
      documents: {
        orderBy: { createdAt: 'desc' },
      },
      models: {
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { entities: true },
          },
        },
      },
    },
  });

  if (!project) {
    return (
      <div className="p-8">
        <div className="text-center py-16 text-gray-500">
          <p className="text-lg">项目不存在</p>
          <Link href="/projects" className="text-brand-600 hover:underline mt-4 inline-block">
            返回项目列表
          </Link>
        </div>
      </div>
    );
  }

  const pendingReviews = await prisma.iSA95Entity.count({
    where: {
      model: { projectId: project.id },
      reviewStatus: 'PENDING',
      confidence: { lt: 0.7 },
    },
  });

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${
                project.status === 'ACTIVE'
                  ? 'bg-green-100 text-green-700'
                  : project.status === 'DRAFT'
                  ? 'bg-gray-100 text-gray-700'
                  : 'bg-blue-100 text-blue-700'
              }`}
            >
              {project.status === 'ACTIVE' ? '进行中' : project.status === 'DRAFT' ? '草稿' : '已归档'}
            </span>
          </div>
          {project.description && (
            <p className="text-gray-600">{project.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          {pendingReviews > 0 && (
            <Link
              href="/review"
              className="px-4 py-2 bg-warning-100 text-warning-700 rounded-lg text-sm font-medium hover:bg-warning-200"
            >
              ⚠️ 待审阅: {pendingReviews}
            </Link>
          )}
        </div>
      </div>

      {/* Documents Section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">文档管理</h2>

        <div className="mb-6">
          <DocumentUploader
            projectId={project.id}
            onUploadComplete={() => {
              // Server Component - will re-render on navigation
              // In production, use router.refresh() or optimistic updates
            }}
          />
        </div>

        {project.documents.length > 0 ? (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    文件名
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    类型
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    状态
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {project.documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">{doc.filename}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                        {doc.type === 'PROCESS_ROUTE'
                          ? '工艺路线'
                          : doc.type === 'PROCESS_CARD'
                          ? '工艺卡片'
                          : doc.type === 'EQUIPMENT_LIST'
                          ? '设备清单'
                          : '其他'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-medium ${
                          doc.status === 'EXTRACTED'
                            ? 'text-green-600'
                            : doc.status === 'FAILED'
                            ? 'text-red-600'
                            : doc.status === 'PARSING' || doc.status === 'EXTRACTING'
                            ? 'text-brand-600'
                            : 'text-gray-500'
                        }`}
                      >
                        {doc.status === 'PENDING' && '待处理'}
                        {doc.status === 'PARSING' && '解析中'}
                        {doc.status === 'PARSED' && '已解析'}
                        {doc.status === 'EXTRACTING' && '提取中'}
                        {doc.status === 'EXTRACTED' && '已提取'}
                        {doc.status === 'FAILED' && '失败'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {doc.status === 'PARSED' && (
                        <form action="/api/extractions" method="POST">
                          <input type="hidden" name="documentId" value={doc.id} />
                          <button
                            type="submit"
                            className="text-sm text-brand-600 hover:text-brand-700 font-medium"
                          >
                            运行提取
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">
            暂无文档，请上传工艺路线、工艺卡片或设备清单
          </p>
        )}
      </div>

      {/* Models Section */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">工厂模型</h2>

        {project.models.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {project.models.map((model) => (
              <Link
                key={model.id}
                href={`/models/${model.id}`}
                className="block p-4 border border-gray-200 rounded-lg hover:border-brand-300 hover:shadow-sm transition-all"
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-gray-900">{model.name}</h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      model.status === 'PUBLISHED'
                        ? 'bg-green-100 text-green-700'
                        : model.status === 'REVIEWING'
                        ? 'bg-warning-100 text-warning-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {model.status === 'PUBLISHED' ? '已发布' : model.status === 'REVIEWING' ? '审阅中' : '草稿'}
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  版本: v{model.version} · 实体数: {model._count.entities}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">
            暂无模型，上传文档并运行提取后将自动生成
          </p>
        )}
      </div>
    </div>
  );
}
