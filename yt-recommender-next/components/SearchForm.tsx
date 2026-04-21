"use client";

type Status = "idle" | "loading" | "streaming" | "done" | "error";

interface Props {
  userGoal: string;
  channelName: string;
  status: Status;
  onUserGoalChange: (v: string) => void;
  onChannelNameChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onStop: () => void;
}

export default function SearchForm({
  userGoal,
  channelName,
  status,
  onUserGoalChange,
  onChannelNameChange,
  onSubmit,
  onStop,
}: Props) {
  const isRunning = status === "loading" || status === "streaming";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-300">
            学习目标 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={userGoal}
            onChange={(e) => onUserGoalChange(e.target.value)}
            placeholder="例如：想学习 React Hooks、Python 机器学习..."
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition"
            disabled={isRunning}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-300">
            频道名称{" "}
            <span className="text-gray-500 font-normal text-xs">
              （可选，支持模糊匹配，留空则搜索全站）
            </span>
          </label>
          <input
            type="text"
            value={channelName}
            onChange={(e) => onChannelNameChange(e.target.value)}
            placeholder="例如：LearnAwesome、Fireship、Traversy..."
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition"
            disabled={isRunning}
          />
        </div>

        <div className="flex gap-3 pt-1">
          {isRunning ? (
            <button
              type="button"
              onClick={onStop}
              className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-xl font-medium transition"
            >
              <span className="w-3 h-3 bg-white rounded-sm" />
              停止
            </button>
          ) : (
            <button
              type="submit"
              disabled={!userGoal.trim()}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-500 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed text-white px-6 py-3 rounded-xl font-medium transition"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
              </svg>
              开始推荐
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
