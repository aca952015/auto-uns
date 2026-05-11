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
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900">项目管理</h1>
        <Link
          href="/projects/new"
          className="px-4 py-2 bg-brand-600 text-white rounded-lg
                     hover:bg-brand-700 transition-colors"
        >
          + 新建项目
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <Link
            key={project.id}
            href={`/projects/${project.id}`}
            className="block bg-white rounded-xl border border-gray-200 p-6
                       hover:shadow-md hover:border-brand-200 transition-all"
          >
            <div className="flex items-start justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                {project.name}
              </h2>
              <span className={`
                px-2 py-1 rounded-full text-xs font-medium
                ${project.status === 'ACTIVE'
                  ? 'bg-green-100 text-green-700'
                  : project.status === 'DRAFT'
                  ? 'bg-gray-100 text-gray-700'
                  : 'bg-blue-100 text-blue-700'}
              `}>
                {project.status === 'ACTIVE' ? '进行中' : project.status === 'DRAFT' ? '草稿' : '已归档'}
              </span>
            </div>
            {project.description && (
              <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                {project.description}
              </p>
            )}
            <div className="flex gap-4 text-sm text-gray-500">
              <span>文档: {project._count.documents}</span>
              <span>模型: {project._count.models}</span>
            </div>
          </Link>
        ))}
      </div>

      {projects.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <p className="text-lg mb-2">暂无项目</p>
          <p className="text-sm">点击右上角创建第一个工厂建模项目</p>
        </div>
      )}
    </div>
  );
}
