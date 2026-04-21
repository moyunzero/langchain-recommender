# YouTube AI 视频推荐

基于 LangChain + OpenRouter + Next.js 构建的智能 YouTube 视频推荐应用。输入学习目标，AI 自动搜索相关视频并给出推荐理由。

## 功能

- 输入学习目标，AI 语义检索最相关的视频
- 可选指定频道名（支持模糊匹配），留空则搜索全站
- LLM 流式输出推荐理由（逐 token 显示）
- 视频卡片展示缩略图、标题、频道名

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Next.js 16 (App Router) + React + Tailwind CSS |
| 后端 | Next.js API Route (SSE 流式响应) |
| 向量检索 | LangChain MemoryVectorStore |
| Embeddings | `nvidia/llama-nemotron-embed-vl-1b-v2:free` via OpenRouter |
| LLM | `openai/gpt-oss-120b:free` via OpenRouter |
| YouTube 搜索 | yt-search |

## 快速开始

### 1. 安装依赖

```bash
cd yt-recommender-next
npm install
```

### 2. 配置环境变量

复制并填写 API Key：

```bash
cp .env.local.example .env.local
```

`.env.local` 内容：

```env
# 用于 LLM 推荐（openai/gpt-oss-120b:free）
OPENROUTER_API_KEY=your_key_here

# 用于 Embeddings（nvidia/llama-nemotron-embed-vl-1b-v2:free）
OPENROUTER_API_KEY_2=your_key_here
```

> 在 [openrouter.ai](https://openrouter.ai) 免费注册获取 API Key。

### 3. 启动开发服务器

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

## 使用说明

1. **学习目标**（必填）：描述你想学什么，例如 `想学 React Hooks`、`Python 数据分析入门`
2. **频道名称**（可选）：指定 YouTube 频道，支持模糊匹配，例如输入 `Fireship` 只推荐该频道视频；留空则搜索全站
3. 点击 **开始推荐**，等待 AI 分析并流式输出推荐结果

## 项目结构

```
yt-recommender-next/
├── app/
│   ├── api/recommend/route.ts   # SSE 流式 API 端点
│   ├── layout.tsx
│   ├── page.tsx                 # 主页面
│   └── globals.css
├── components/
│   ├── SearchForm.tsx           # 搜索表单
│   ├── RecommendationPanel.tsx  # AI 推荐结果（流式渲染）
│   └── VideoCard.tsx            # 视频卡片
├── lib/
│   ├── embeddings.ts            # OpenRouter Embeddings 封装
│   ├── youtube.ts               # YouTube 搜索 + 模糊频道过滤
│   └── recommender.ts           # 向量检索 + LLM 推荐链
└── .env.local                   # 环境变量（不提交到 git）
```

## 关于搜索数量限制

`yt-search` 每次查询返回约 15 条结果（YouTube 搜索第一页）。当前实现通过多个搜索词组合查询并去重，实际可获取：

- 有频道名：最多约 60 条（4 个 query × 15）
- 无频道名：最多约 45 条（3 个 query × 15）

如需更多结果，可接入 [YouTube Data API v3](https://developers.google.com/youtube/v3)（需要 Google API Key）。

## 构建部署

```bash
npm run build
npm start
```
