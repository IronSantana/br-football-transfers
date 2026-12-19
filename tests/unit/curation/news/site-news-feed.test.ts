import { describe, expect, it } from "vitest";
import { SiteNewsFeed } from "@/modules/curation/infrastructure/news/site-news-feed";

const rss = `<rss><channel><item><title>Reforço chega</title><link>https://club.example/n/1</link></item></channel></rss>`;

function fakeFetch(pages: Record<string, string | number>) {
  const calls: string[] = [];
  const impl = (async (input: string, init?: RequestInit) => {
    calls.push(input);
    expect(new Headers(init?.headers).get("user-agent")).toBe("test-agent");
    const page = pages[input];
    if (page === undefined || typeof page === "number") return new Response("", { status: page ?? 404 });
    return new Response(page, { status: 200 });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe("SiteNewsFeed", () => {
  it("reads the feed the home page advertises, and remembers it", async () => {
    const { impl, calls } = fakeFetch({
      "https://club.example/": `<link rel="alternate" type="application/rss+xml" href="/noticias/rss">`,
      "https://club.example/noticias/rss": rss,
    });
    const feed = new SiteNewsFeed({ userAgent: "test-agent", fetch: impl });

    expect(await feed.fetchLatest("https://club.example/")).toEqual([
      { title: "Reforço chega", url: "https://club.example/n/1", publishedAt: null },
    ]);
    await feed.fetchLatest("https://club.example/");
    expect(calls).toEqual(["https://club.example/", "https://club.example/noticias/rss", "https://club.example/noticias/rss"]);
  });

  it("falls back to /feed/ when the page advertises none", async () => {
    const { impl } = fakeFetch({ "https://club.example/": "<html></html>", "https://club.example/feed/": rss });
    const feed = new SiteNewsFeed({ userAgent: "test-agent", fetch: impl });
    expect(await feed.fetchLatest("https://club.example/")).toHaveLength(1);
  });

  it("reports sites without a feed and HTTP errors", async () => {
    const none = new SiteNewsFeed({ userAgent: "test-agent", fetch: fakeFetch({ "https://club.example/": "<html></html>" }).impl });
    await expect(none.fetchLatest("https://club.example/")).rejects.toThrow(/no news feed/);

    const deepPage = "<div>".repeat(150) + "</div>".repeat(150);
    const html = new SiteNewsFeed({
      userAgent: "test-agent",
      fetch: fakeFetch({ "https://club.example/": "<html></html>", "https://club.example/feed/": deepPage }).impl,
    });
    await expect(html.fetchLatest("https://club.example/")).rejects.toThrow(/no news feed/);

    const down = new SiteNewsFeed({ userAgent: "test-agent", fetch: fakeFetch({ "https://club.example/": 503 }).impl });
    await expect(down.fetchLatest("https://club.example/")).rejects.toThrow(/HTTP 503/);
  });
});
