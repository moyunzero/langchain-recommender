"use client";

interface Props {
  text: string;
  isStreaming: boolean;
  statusMessage: string;
}

export default function RecommendationPanel({ text, isStreaming, statusMessage }: Props) {
  if (!text && !isStreaming) return null;

  // 简单的 markdown bold 渲染
  const renderText = (raw: string) => {
    const parts = raw.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="text-white font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-6 h-6 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center">
          <svg viewBox="0 0 24 24" fill="white" className="w-3.5 h-3.5">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
          </svg>
        </div>
        <h2 className="text-sm font-semibold text-gray-200">AI 推荐</h2>
        {isStreaming && (
          <div className="ml-auto flex items-center gap-1.5 text-xs text-gray-500">
            <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
            {statusMessage || "生成中..."}
          </div>
        )}
      </div>

      <div className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
        {text ? (
          <>
            {renderText(text)}
            {isStreaming && (
              <span className="inline-block w-0.5 h-4 bg-red-400 ml-0.5 animate-pulse align-middle" />
            )}
          </>
        ) : (
          <div className="flex items-center gap-2 text-gray-500">
            <div className="w-3 h-3 border-2 border-gray-600 border-t-red-500 rounded-full animate-spin" />
            正在生成推荐...
          </div>
        )}
      </div>
    </div>
  );
}
