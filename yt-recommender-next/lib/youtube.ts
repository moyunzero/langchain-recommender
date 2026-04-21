// eslint-disable-next-line @typescript-eslint/no-require-imports
const ytSearch = require("yt-search") as (
  query: string
) => Promise<{
  videos: Array<{
    title: string;
    description: string;
    url: string;
    thumbnail: string;
    videoId: string;
    author: { name: string };
  }>;
}>;

export interface VideoItem {
  title: string;
  description: string;
  url: string;
  thumbnail: string;
  videoId: string;
  authorName: string;
}

/**
 * 根据用户目标和可选频道名搜索 YouTube 视频。
 * - channelName 为空时搜索全站
 * - channelName 非空时做模糊匹配（author.name 包含该字符串，不区分大小写）
 */
export async function fetchVideos(
  userGoal: string,
  channelName?: string
): Promise<VideoItem[]> {
  // 构建搜索词：如果有频道名，加入频道名提升相关性
  const baseQueries = channelName
    ? [
        channelName,
        `${channelName} ${userGoal}`,
        `${channelName} tutorial`,
        `${channelName} course`,
      ]
    : [userGoal, `${userGoal} tutorial`, `${userGoal} course`];

  const allVideos: VideoItem[] = [];

  for (const query of baseQueries) {
    try {
      const response = await ytSearch(query);
      const filtered = response.videos
        .filter((v) => {
          if (!channelName) return true;
          // 模糊匹配：频道名包含用户输入（不区分大小写）
          return v.author.name
            .toLowerCase()
            .includes(channelName.toLowerCase());
        })
        .map((v) => ({
          title: v.title || "No Title",
          description: v.description || "",
          url: v.url,
          thumbnail: v.thumbnail || "",
          videoId: v.videoId,
          authorName: v.author.name,
        }));
      allVideos.push(...filtered);
    } catch {
      // 单个查询失败不影响整体
    }
  }

  // 去重
  const unique = Array.from(
    new Map(allVideos.map((v) => [v.videoId, v])).values()
  );

  return unique;
}
