import { prisma } from '@/lib/prisma';
import Link from 'next/link';

export default async function ProjectsPage() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { documents: true, models: true },
      },
    },
  });

  return (
    <div className="p-8 max-w-container mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-heading-2">项目管理</h1>
        <Link
          href="/projects/new"
          className="btn-primary"
        >
          + 新建项目
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projects.map((project) => (
          <Link
            key={project.id}
            href={`/projects/${project.id}`}
            className="card-base shadow-subtle hover:shadow-card hover:border-hairline-strong transition-all"
          >
            <div className="flex items-start justify-between mb-4">
              <h2 className="text-heading-5 text-ink">
                {project.name}
              </h2>
              <span className={`
                text-caption-bold rounded-full px-2.5 py-1
                ${project.status === 'ACTIVE'
                  ? 'bg-card-tint-mint text-brand-green'
                  : project.status === 'DRAFT'
                  ? 'bg-card-tint-gray text-slate'
                  : 'bg-card-tint-sky text-link-blue'}
              `}>
                {project.status === 'ACTIVE' ? '进行中' : project.status === 'DRAFT' ? '草稿' : '已归档'}
              </span>
            </div>
            {project.description && (
              <p className="text-body-sm text-slate mb-4 line-clamp-2">
                {project.description}
              </p>
            )}
            <div className="flex gap-4 text-body-sm text-steel">
              <span>文档: {project._count.documents}</span>
              <span>模型: {project._count.models}</span>
            </div>
          </Link>
        ))}
      </div>

      {projects.length === 0 && (
        <div className="text-center py-20">
          <p className="text-heading-4 text-slate mb-2">暂无项目</p>
          <p className="text-body-md text-steel">点击右上角创建第一个工厂建模项目</p>
        </div>
      )}
    </div>
  );
}
