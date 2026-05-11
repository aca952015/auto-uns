# UNS 自动化建模平台

将工业文档（工艺路线、工艺卡片、设备清单）自动转换为 ISA-95 规范化的工厂信息架构，并推送到 UNS（Unified Namespace）平台。

## 技术栈

- **前端**: Next.js 14 + TypeScript + Tailwind CSS + React Flow
- **后端 API**: Next.js API Routes (业务逻辑) + FastAPI (AI Pipeline)
- **数据库**: PostgreSQL + pgvector
- **ORM**: Prisma
- **LLM Pipeline**: OpenAI GPT-4o / Claude (支持私有化部署模型)
- **文档解析**: unstructured.io + pypdf + pdfplumber + openpyxl
- **部署**: Docker + Docker Compose

## 快速开始

### 前提条件

- Node.js 20+
- pnpm 9+
- Python 3.11+
- Docker & Docker Compose

### 安装依赖

```bash
# 安装前端依赖
pnpm install

# 安装 AI 服务依赖
cd apps/ai-service
pip install -e ".[dev]"
```

### 启动开发环境

```bash
# 启动基础设施（PostgreSQL, Redis, MinIO）
docker-compose -f infra/docker-compose.yml up -d

# 复制环境变量
cp .env.example .env
# 编辑 .env 填入 API Keys

# 生成 Prisma Client & 运行迁移
pnpm db:generate
pnpm db:migrate

# 启动 AI 服务
cd apps/ai-service
uvicorn main:app --reload --port 8000

# 启动前端（新终端）
pnpm dev
```

访问 http://localhost:3000

## 项目结构

```
uns-modeling-platform/
├── apps/
│   ├── web/              # Next.js 前端 + API Routes
│   └── ai-service/       # FastAPI AI Pipeline
├── packages/
│   ├── prisma/           # 数据库 Schema & 迁移
│   ├── shared-types/     # 共享 TypeScript 类型
│   ├── isa95-schema/     # ISA-95 JSON Schema
│   └── uns-adapters/     # UNS 平台适配器
├── infra/
│   └── docker-compose.yml
└── e2e/                  # Playwright E2E 测试
```

## 核心流程

1. **文档上传** → PDF/Word/Excel 存入 MinIO/S3
2. **文档解析** → unstructured.io / pypdf / pdfplumber 提取文本和表格
3. **LLM 提取** → GPT-4o / Claude 提取 ISA-95 实体和层级关系
4. **人工审阅** → 低置信度字段强制进入审阅队列
5. **模型发布** → 审阅确认后发布为版本化模型
6. **导出到 UNS** → 通过 Mock/真实适配器推送到 UNS 平台

## 阶段

- **Phase 1** (Weeks 1-8): 核心闭环 — 文档上传 → 提取 → 审阅 → 导出
- **Phase 2** (Weeks 9-16): 知识库 — 石化装置模板 + 模板匹配引擎
- **Phase 3** (Weeks 17-24): 生命周期管理 — 版本控制 + 变更检测 + 图谱可视化

## 注意事项

- Phase 0 必须先完成：获取万华真实文档样本并验证提取可行性
- LLM pipeline 默认使用 OpenAI API，生产环境需切换至私有化模型（Qwen/ChatGLM）
- 文档内容可能包含商业秘密，系统默认支持数据不出域部署
