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
        <div className="text-center py-20">
          <p className="text-heading-4 text-slate">项目不存在</p>
          <Link href="/projects" className="text-link-blue hover:text-link-blue-pressed mt-4 inline-block">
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

  const statusMap: Record<string, { label: string; style: string }> = {
    ACTIVE: { label: '进行中', style: 'bg-card-tint-mint text-brand-green' },
    DRAFT: { label: '草稿', style: 'bg-card-tint-gray text-slate' },
    ARCHIVED: { label: '已归档', style: 'bg-card-tint-sky text-link-blue' },
  };

  const docStatusMap: Record<string, string> = {
    PENDING: '待处理',
    PARSING: '解析中',
    PARSED: '已解析',
    EXTRACTING: '提取中',
    EXTRACTED: '已提取',
    FAILED: '失败',
  };

  const statusInfo = statusMap[project.status] || statusMap.DRAFT;

  return (
    <div className="p-8 max-w-container mx-auto space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-heading-2">{project.name}</h1>
            <span className={`text-caption-bold rounded-full px-2.5 py-1 ${statusInfo.style}`}>
              {statusInfo.label}
            </span>
          </div>
          {project.description && (
            <p className="text-body-md text-slate">{project.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          {pendingReviews > 0 && (
            <Link
              href="/review"
              className="badge-tag-orange"
            >
              ⚠️ 待审阅: {pendingReviews}
            </Link>
          )}
        </div>
      </div>

      {/* Documents Section */}
      <div className="card-base">
        <h2 className="text-heading-4 mb-5">文档管理</h2>

        <div className="mb-6">
          <DocumentUploader projectId={project.id} />
        </div>

        {project.documents.length > 0 ? (
          <div className="border border-hairline rounded-md overflow-hidden">
            <table className="w-full">
              <thead className="bg-surface border-b border-hairline">
                <tr>
                  <th className="px-4 py-3 text-left text-caption-bold text-slate uppercase">文件名</th>
                  <th className="px-4 py-3 text-left text-caption-bold text-slate uppercase">类型</th>
                  <th className="px-4 py-3 text-left text-caption-bold text-slate uppercase">状态</th>
                  <th className="px-4 py-3 text-left text-caption-bold text-slate uppercase">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-soft">
                {project.documents.map((doc) => {
                  const docTypeLabels: Record<string, string> = {
                    PROCESS_ROUTE: '工艺路线',
                    PROCESS_CARD: '工艺卡片',
                    EQUIPMENT_LIST: '设备清单',
                    OTHER: '其他',
                  };
                  const docStyle = doc.type === 'PROCESS_ROUTE'
                    ? 'bg-card-tint-peach text-brand-orange-deep'
                    : doc.type === 'PROCESS_CARD'
                      ? 'bg-card-tint-lavender text-brand-purple-800'
                      : doc.type === 'EQUIPMENT_LIST'
                        ? 'bg-card-tint-mint text-brand-green'
                        : 'bg-card-tint-gray text-slate';
                  const statusColor = doc.status === 'EXTRACTED'
                    ? 'text-brand-green'
                    : doc.status === 'FAILED'
                      ? 'text-semantic-error'
                      : doc.status === 'PARSING' || doc.status === 'EXTRACTING'
                        ? 'text-primary'
                        : 'text-slate';
                  return (
                    <tr key={doc.id} className="hover:bg-surface-soft transition-colors">
                      <td className="px-4 py-3 text-body-sm text-ink">{doc.filename}</td>
                      <td className="px-4 py-3">
                        <span className={`text-caption-bold rounded-sm px-2 py-0.5 ${docStyle}`}>
                          {docTypeLabels[doc.type] || '其他'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-body-sm-medium ${statusColor}`}>
                          {docStatusMap[doc.status] || doc.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {doc.status === 'PARSED' && (
                          <form action="/api/extractions" method="POST">
                            <input type="hidden" name="documentId" value={doc.id} />
                            <button
                              type="submit"
                              className="text-body-sm-medium text-link-blue hover:text-link-blue-pressed transition-colors"
                            >
                              运行提取
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 bg-surface rounded-md">
            <p className="text-body-md text-steel">暂无文档，请上传工艺路线、工艺卡片或设备清单</p>
          </div>
        )}
      </div>

      {/* Models Section */}
      <div className="card-base">
        <h2 className="text-heading-4 mb-5">工厂模型</h2>

        {project.models.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {project.models.map((model) => {
              const modelStatusStyle = model.status === 'PUBLISHED'
                ? 'bg-card-tint-mint text-brand-green'
                : model.status === 'REVIEWING'
                  ? 'bg-card-tint-yellow text-brand-orange-deep'
                  : 'bg-card-tint-gray text-slate';
              const modelStatusLabel = model.status === 'PUBLISHED' ? '已发布' : model.status === 'REVIEWING' ? '审阅中' : '草稿';
              return (
                <Link
                  key={model.id}
                  href={`/models/${model.id}`}
                  className="card-base shadow-subtle hover:shadow-card hover:border-hairline-strong transition-all p-5"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-body-sm-medium text-ink">{model.name}</h3>
                    <span className={`text-caption-bold rounded-full px-2 py-0.5 ${modelStatusStyle}`}>
                      {modelStatusLabel}
                    </span>
                  </div>
                  <p className="text-body-sm text-slate">
                    版本: v{model.version} · 实体数: {model._count.entities}
                  </p>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 bg-surface rounded-md">
            <p className="text-body-md text-steel">暂无模型，上传文档并运行提取后将自动生成</p>
          </div>
        )}
      </div>
    </div>
  );
}
