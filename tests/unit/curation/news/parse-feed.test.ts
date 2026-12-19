import { describe, expect, it } from "vitest";
import { findFeedLink, parseFeed } from "@/modules/curation/infrastructure/news/parse-feed";

describe("parseFeed", () => {
  it("reads RSS items, decoding entities inside CDATA", () => {
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>Clube</title>
      <item><title><![CDATA[Vila Nova anuncia o zagueiro C&#233;sar Martins &#8211; 2027]]></title>
        <link>https://vila.example/cesar</link><pubDate>Wed, 16 Dec 2026 12:09:00 -0300</pubDate></item>
      <item><title>Sem link</title></item>
      <item><title>Link estranho</title><link>javascript:alert(1)</link></item>
    </channel></rss>`;
    expect(parseFeed(xml, "https://vila.example/feed/")).toEqual([
      { title: "Vila Nova anuncia o zagueiro César Martins – 2027", url: "https://vila.example/cesar", publishedAt: "2026-12-16T15:09:00.000Z" },
    ]);
  });

  it("reads Atom entries and relative links", () => {
    const xml = `<feed xmlns="http://www.w3.org/2005/Atom">
      <entry><title type="html">Reforço chega</title><link rel="alternate" href="/noticias/1"/><updated>2026-12-16T12:00:00Z</updated></entry>
      <entry><title>Sem data</title><link rel="self" href="/self"/><link href="/noticias/2"/></entry>
    </feed>`;
    expect(parseFeed(xml, "https://club.example/feed.atom")).toEqual([
      { title: "Reforço chega", url: "https://club.example/noticias/1", publishedAt: "2026-12-16T12:00:00.000Z" },
      { title: "Sem data", url: "https://club.example/noticias/2", publishedAt: null },
    ]);
  });

  it("returns nothing for a document that is not a feed", () => {
    expect(parseFeed("<html><body>oi</body></html>", "https://club.example")).toEqual([]);
  });
});

describe("findFeedLink", () => {
  it("finds the site feed and skips the comments feed", () => {
    const html = `<head>
      <link rel="alternate" type="application/rss+xml" title="Clube &raquo; Feed de comentários" href="https://club.example/comments/feed/">
      <link rel="alternate" type="application/rss+xml" title="Clube &raquo; Feed" href="/feed/">
    </head>`;
    expect(findFeedLink(html, "https://club.example/")).toBe("https://club.example/feed/");
  });

  it("returns null when the page advertises no feed", () => {
    expect(findFeedLink(`<link rel="stylesheet" href="/a.css">`, "https://club.example/")).toBeNull();
  });
});

describe("parseFeed with heavy entries", () => {
  it("skips the markup inside item bodies, however deep", () => {
    const deep = "<div>".repeat(150) + "texto" + "</div>".repeat(150);
    const xml = `<rss><channel><item><title>Reforço chega</title><link>https://club.example/n/1</link>
      <description>${deep}</description><content:encoded>${deep}</content:encoded></item></channel></rss>`;
    expect(parseFeed(xml, "https://club.example/feed/")).toEqual([
      { title: "Reforço chega", url: "https://club.example/n/1", publishedAt: null },
    ]);
  });
});
