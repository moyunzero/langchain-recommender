"use client";

import { useState, useRef } from "react";
import VideoCard from "@/components/VideoCard";
import RecommendationPanel from "@/components/RecommendationPanel";
import SearchForm from "@/components/SearchForm";

export interface VideoItem {
  title: string;
  description: string;
  url: string;
  thumbnail: string;
  videoId: string;
  authorName: string;
}

type Status = "idle" | "loading" | "streaming" | "done" | "error";

export default function Home() {
  const [userGoal, setUserGoal] = useState("");
  const [channelName, setChannelName] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [recommendation, setRecommendation] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userGoal.trim()) return;

    // 重置状态
    setStatus("loading");
    setStatusMessage("准备中...");
    setVideos([]);
    setRecommendation("");
    setErrorMessage("");

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userGoal, channelName }),
        signal: abortRef.current.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error("请求失败，请重试");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        let currentEvent = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            currentEvent = line.slice(7).trim();
          } else if (line.startsWith("data: ")) {
            const data = JSON.parse(line.slice(6));
            handleSSEEvent(currentEvent, data);
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setStatus("error");
      setErrorMessage(err instanceof Error ? err.message : "发生未知错误");
    }
  };

  const handleSSEEvent = (event: string, data: Record<string, unknown>) => {
    switch (event) {
      case "status":
        setStatusMessage(data.message as string);
        break;
      case "videos":
        setVideos(data.videos as VideoItem[]);
        setStatus("streaming");
        break;
      case "token":
        setRecommendation((prev) => prev + (data.text as string));
        break;
      case "done":
        setStatus("done");
        setStatusMessage("");
        break;
      case "error":
        setStatus("error");
        setErrorMessage(data.message as string);
        break;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setStatus("done");
    setStatusMessage("");
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="white" className="w-5 h-5">
              <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-white">YouTube AI 推荐</h1>
          <span className="text-xs text-gray-500 ml-auto">Powered by OpenRouter</span>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Search Form */}
        <SearchForm
          userGoal={userGoal}
          channelName={channelName}
          status={status}
          onUserGoalChange={setUserGoal}
          onChannelNameChange={setChannelName}
          onSubmit={handleSubmit}
          onStop={handleStop}
        />

        {/* Status */}
        {(status === "loading" || (status === "streaming" && !videos.length)) && (
          <div className="flex items-center gap-3 text-gray-400 text-sm">
            <div className="w-4 h-4 border-2 border-gray-600 border-t-red-500 rounded-full animate-spin" />
            {statusMessage}
          </div>
        )}

        {/* Error */}
        {status === "error" && (
          <div className="bg-red-950/50 border border-red-800 rounded-xl p-4 text-red-300 text-sm">
            ⚠️ {errorMessage}
          </div>
        )}

        {/* Results */}
        {videos.length > 0 && (
          <div className="space-y-6">
            {/* AI Recommendation */}
            <RecommendationPanel
              text={recommendation}
              isStreaming={status === "streaming"}
              statusMessage={statusMessage}
            />

            {/* Video Grid */}
            <div>
              <h2 className="text-sm font-medium text-gray-400 mb-3 uppercase tracking-wider">
                相关视频 ({videos.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {videos.map((video) => (
                  <VideoCard key={video.videoId} video={video} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
