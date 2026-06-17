# AtlasRAG：小型企业私有知识库助手

AtlasRAG 是一个面向 GitHub 作品集和 Upwork 客户演示的完整 RAG 项目。它将企业制度、
服务目录、SOP、产品资料和操作手册转换为可追溯来源的 AI 问答助手。

## 项目展示的能力

- React + TypeScript 响应式业务界面
- FastAPI 流式回答接口
- LangChain 文档切分、检索、提示词编排
- 独立 ChromaDB 向量数据库服务
- Ollama 本地聊天模型和嵌入模型
- PDF、DOCX、Markdown、TXT 文件接入
- 面向 Linux 服务器的 Docker Compose 部署
- 健康检查、非 root 容器、自动化测试和冒烟测试

## WSL 编译与运行

本项目的构建、测试和部署必须在 Ubuntu WSL 中执行：

```bash
cd /mnt/d/Document/git_rag
cp .env.example .env
chmod +x scripts/*.sh
./scripts/wsl-up.sh
```

访问 `http://localhost:8080`，点击 **Load demo company** 导入示例企业资料。

## Upwork 标题

> I will build a private RAG knowledge base and AI assistant for your business

## Upwork 简介

> I build practical, self-hosted RAG systems that turn your company documents, policies,
> product information, and support material into a reliable AI knowledge assistant. My
> solutions use LangChain, ChromaDB, Ollama, FastAPI, React, and Docker. Answers can stream
> in real time with traceable source evidence, and your business data can remain inside your
> own infrastructure.

## 可承接业务

| 场景 | 交付内容 |
| --- | --- |
| 企业内部知识库 | 制度、SOP、培训资料、操作手册问答 |
| 客服辅助 | 产品、退款、服务条款和故障处理知识检索 |
| 销售助手 | 产品目录、案例、报价和销售资料问答 |
| 数据接入 | PDF、Office、网站、数据库、Notion、Google Drive |
| 私有化部署 | Linux、Docker、Ollama、本地 GPU、云服务器 |
| 生产增强 | 登录权限、多租户、OCR、重排序、评测、监控和备份 |

与客户沟通时，应重点说明三个业务价值：减少查找资料时间、统一回答口径、保护企业数据。

