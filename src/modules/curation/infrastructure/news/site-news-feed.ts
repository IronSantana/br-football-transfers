import type { NewsFeed, NewsItem } from "@/modules/curation/application/ports/news-feed";
import { findFeedLink, parseFeed } from "./parse-feed";

export interface SiteNewsFeedOptions {
  /** Identifies the collector to the clubs' sites, with a link to the project. */
  userAgent: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Reads a club's news through the RSS or Atom feed its official site publishes.
 * The feed is the one the home page advertises, or the WordPress default `/feed/`.
 * Only the feed is read: article pages are never downloaded.
 */
export class SiteNewsFeed implements NewsFeed {
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly feedUrls = new Map<string, string>();

  constructor(private readonly options: SiteNewsFeedOptions) {
    this.fetchImpl = options.fetch ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 15_000;
  }

  async fetchLatest(siteUrl: string): Promise<NewsItem[]> {
    const feedUrl = await this.locateFeed(siteUrl);
    const { body } = await this.get(feedUrl);
    return parseFeed(body, feedUrl);
  }

  private async locateFeed(siteUrl: string): Promise<string> {
    const known = this.feedUrls.get(siteUrl);
    if (known) return known;

    const page = await this.get(siteUrl);
    const advertised = findFeedLink(page.body, page.url);
    const feedUrl = advertised ?? new URL("/feed/", page.url).toString();
    if (!advertised) {
      // Check the fallback now, to report a clear error for sites without a feed.
      const probe = await this.get(feedUrl).catch(() => null);
      if (!probe || !this.looksLikeFeed(probe.body, feedUrl)) throw new Error("no news feed found on the site");
    }
    this.feedUrls.set(siteUrl, feedUrl);
    return feedUrl;
  }

  /** The fallback address may answer with an ordinary web page, which the XML parser can reject. */
  private looksLikeFeed(body: string, url: string): boolean {
    try {
      return parseFeed(body, url).length > 0;
    } catch {
      return false;
    }
  }

  private async get(url: string): Promise<{ url: string; body: string }> {
    const res = await this.fetchImpl(url, {
      headers: { "user-agent": this.options.userAgent, accept: "application/rss+xml, application/atom+xml, text/html;q=0.8, */*;q=0.5" },
      redirect: "follow",
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    return { url: res.url || url, body: await res.text() };
  }
}
