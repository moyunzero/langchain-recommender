import { ChatOpenAI } from "@langchain/openai";
import { PromptTemplate } from "@langchain/core/prompts";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { Document } from "@langchain/core/documents";
import { OpenRouterEmbeddings } from "./embeddings";
import { VideoItem } from "./youtube";

export interface RecommendResult {
  recommendationText: string;
  topVideos: VideoItem[];
}

export async function buildVectorStore(videos: VideoItem[]) {
  const embeddings = new OpenRouterEmbeddings({
    apiKey: process.env.OPENROUTER_API_KEY_2!,
    model: "nvidia/llama-nemotron-embed-vl-1b-v2:free",
  });

  const documents = videos.map(
    (v, index) =>
      new Document({
        pageContent: `${v.title}\n${v.description}`,
        metadata: {
          url: v.url,
          thumbnail: v.thumbnail,
          title: v.title,
          authorName: v.authorName,
          videoId: v.videoId,
        },
        id: `${v.videoId}-${index}`,
      })
  );

  return MemoryVectorStore.fromDocuments(documents, embeddings);
}

export async function getRecommendation(
  userGoal: string,
  videos: VideoItem[]
): Promise<AsyncIterable<string>> {
  const vectorStore = await buildVectorStore(videos);
  const retriever = vectorStore.asRetriever({ k: 6 });
  const relevantChunks = await retriever.invoke(userGoal);

  const recommendationPrompt = new PromptTemplate({
    template: `你是一个 YouTube 视频推荐助手。
用户目标：{goal}

以下是候选视频列表（标题 + 描述）：
{chunks}

请根据用户目标，从候选视频中推荐最合适的 1-3 个视频，并给出详细的推荐理由。
回答请使用中文，格式如下：
1. **[视频标题]** - 推荐理由...
2. ...`,
    inputVariables: ["goal", "chunks"],
  });

  const model = new ChatOpenAI({
    apiKey: process.env.OPENROUTER_API_KEY!,
    configuration: {
      baseURL: "https://openrouter.ai/api/v1",
    },
    model: "openai/gpt-oss-120b:free",
    temperature: 0.7,
    streaming: true,
  });

  const chain = recommendationPrompt.pipe(model);

  const stream = await chain.stream({
    goal: userGoal,
    chunks: relevantChunks
      .map((chunk) => `- ${chunk.pageContent.split("\n")[0]}`)
      .join("\n"),
  });

  // 同时返回相关视频元数据，供前端展示
  return stream as AsyncIterable<string>;
}

/**
 * 从向量检索结果中提取视频元数据
 */
export async function getRelevantVideos(
  userGoal: string,
  videos: VideoItem[],
  k = 6
): Promise<VideoItem[]> {
  const vectorStore = await buildVectorStore(videos);
  const retriever = vectorStore.asRetriever({ k });
  const chunks = await retriever.invoke(userGoal);

  return chunks
    .map((chunk) => {
      const meta = chunk.metadata as {
        url: string;
        thumbnail: string;
        title: string;
        authorName: string;
        videoId: string;
      };
      return videos.find((v) => v.videoId === meta.videoId);
    })
    .filter((v): v is VideoItem => v !== undefined);
}
