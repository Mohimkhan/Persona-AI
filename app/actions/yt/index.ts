"use server";

export interface YouTubeVideo {
  id: string | { videoId?: string };
  title: string;
  description: string;
  thumbnail: string;
  fallbackThumbnail: string;
  referenceLink: string;
  videoId: string;
}

interface YouTubeApiSearchItem {
  id?: {
    videoId?: string;           
  };
  snippet?: {
    title?: string;
    description?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
}

interface YouTubeApiSearchResponse {
  items?: YouTubeApiSearchItem[];
  error?: {
    message?: string;
  };
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export async function findYouTubeVideos(
  keyword: string,
  maxResults: number = 8,
): Promise<YouTubeVideo[]> {
  try {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      console.error(
        "Missing YOUTUBE_API_KEY environment variable. Skipping YouTube search.",
      );
      return [];
    }

    console.log(`Searching YouTube for: "${keyword}"...`);

    const params = new URLSearchParams({
      part: "snippet",
      q: keyword,
      type: "video",
      maxResults: String(maxResults),
      key: apiKey,
    });

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
      { cache: "no-store" },
    );

    const data = (await response.json()) as YouTubeApiSearchResponse;

    if (!response.ok) {
      console.error(
        "YouTube Data API error:",
        data?.error?.message || response.statusText,
      );
      return [];
    }

    const items = data.items || [];
    if (items.length === 0) {
      console.log("No videos found for this search string.");
      return [];
    }

    const formattedVideos = items
      .filter((item) => Boolean(item.id?.videoId))
      .map((item): YouTubeVideo => {
        const videoId = item.id!.videoId!;
        const rawTitle = item.snippet?.title || "Untitled Video";
        const rawDescription =
          item.snippet?.description || "No description provided";

        const highThumb =
          item.snippet?.thumbnails?.high?.url ||
          `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        const fallbackThumb =
          item.snippet?.thumbnails?.medium?.url ||
          item.snippet?.thumbnails?.default?.url ||
          `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;

        return {
          id: { videoId },
          title: decodeHtmlEntities(rawTitle),
          description: decodeHtmlEntities(rawDescription),
          thumbnail: highThumb,
          fallbackThumbnail: fallbackThumb,
          referenceLink: `https://www.youtube.com/watch?v=${videoId}`,
          videoId,
        };
      });

    return formattedVideos;
  } catch (error) {
    if (error instanceof Error) {
      console.error("Search failed completely:", error.message);
    }
    return [];
  }
}

export async function getYoutubeVideos({
  query,
}: {
  query: string;
}) {
  try {
    const finalQuery = query;
    const searchResults = await findYouTubeVideos(finalQuery);

    const response = searchResults.slice(0, 8);

    console.log("youtube videos ", JSON.stringify(response, null, 2));

    return response;
  } catch (error) {
    if (error instanceof Error) {
      console.log(error.message);
    }

    return [];
  }
}
