# LangChain Recommender

YouTube 视频推荐项目，包含两个版本：

| 目录 | 说明 |
|---|---|
| `yt-recommender.js` | 命令行版本（原始脚本） |
| `yt-recommender-next/` | Web 版本（Next.js 交互式应用） |

## Web 版本（推荐）

交互式 Next.js 应用，支持用户输入学习目标和频道名，AI 流式输出推荐结果。

→ 查看 [yt-recommender-next/README.md](./yt-recommender-next/README.md)

## 命令行版本

```bash
npm install
node yt-recommender.js
```

需要在根目录创建 `.env` 文件，参考 `.env` 中的变量名配置 API Key。
