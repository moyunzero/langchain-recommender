import { NextRequest } from "next/server";
import { fetchVideos } from "@/lib/youtube";
import { buildVectorStore } from "@/lib/recommender";
import { ChatOpenAI } from "@langchain/openai";
import { PromptTemplate } from "@langchain/core/prompts";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { userGoal, channelName } = await req.json();

  if (!userGoal?.trim()) {
    return new Response(JSON.stringify({ error: "请输入学习目标" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      try {
        // Step 1: 搜索视频
        send("status", { message: "正在搜索 YouTube 视频..." });
        const videos = await fetchVideos(
          userGoal,
          channelName?.trim() || undefined
        );

        if (videos.length === 0) {
          send("error", { message: "未找到相关视频，请尝试其他关键词" });
          controller.close();
          return;
        }

        send("status", { message: `找到 ${videos.length} 个视频，正在分析...` });

        // Step 2: 向量检索
        const vectorStore = await buildVectorStore(videos);
        const retriever = vectorStore.asRetriever({ k: 6 });
        const relevantChunks = await retriever.invoke(userGoal);

        // 提取相关视频
        const relevantVideos = relevantChunks
          .map((chunk) => {
            const meta = chunk.metadata as { videoId: string };
            return videos.find((v) => v.videoId === meta.videoId);
          })
          .filter((v): v is NonNullable<typeof v> => v !== undefined);

        // 发送视频列表给前端
        send("videos", { videos: relevantVideos });
        send("status", { message: "AI 正在生成推荐..." });

        // Step 3: LLM 流式推荐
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
          configuration: { baseURL: "https://openrouter.ai/api/v1" },
          model: "openai/gpt-oss-120b:free",
          temperature: 0.7,
          streaming: true,
        });

        const chain = recommendationPrompt.pipe(model);
        const llmStream = await chain.stream({
          goal: userGoal,
          chunks: relevantChunks
            .map((chunk) => `- ${chunk.pageContent.split("\n")[0]}`)
            .join("\n"),
        });

        for await (const chunk of llmStream) {
          const text =
            typeof chunk === "string"
              ? chunk
              : (chunk as { content?: string }).content ?? "";
          if (text) {
            send("token", { text });
          }
        }

        send("done", { message: "推荐完成" });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "发生未知错误，请重试";
        send("error", { message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
