/** One entry of a club's news feed. Only the headline and link are kept, never the article text. */
export interface NewsItem {
  title: string;
  url: string;
  /** ISO date-time, when the feed says. */
  publishedAt: string | null;
}

/** Reads the latest news a club publishes on its official site. */
export interface NewsFeed {
  fetchLatest(siteUrl: string): Promise<NewsItem[]>;
}
