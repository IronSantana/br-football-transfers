import { XMLParser } from "fast-xml-parser";
import type { NewsItem } from "@/modules/curation/application/ports/news-feed";

const parser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
  isArray: (name) => name === "item" || name === "entry" || name === "link",
  // Item bodies can hold unescaped, deeply nested HTML. Only headlines, links and
  // dates are used, so the bodies are kept as raw text instead of being parsed.
  stopNodes: ["*.description", "*.content:encoded", "*.content", "*.summary"],
});

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Feeds often carry HTML entities inside CDATA, which the XML parser leaves as they are. */
function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return NAMED[code.toLowerCase()] ?? whole;
  });
}

type Node = string | { "#text"?: string; "@_href"?: string; "@_rel"?: string } | undefined;

const text = (node: Node): string =>
  decodeEntities(typeof node === "string" ? node : (node?.["#text"] ?? "")).replace(/\s+/g, " ").trim();

const isoDate = (value: Node): string | null => {
  const raw = text(value);
  const ms = raw ? Date.parse(raw) : NaN;
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
};

/** Only web links are kept: they are shown to the admin as links. */
function webUrl(raw: string, base: string): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw, base);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Reads the headline, link and date of each entry of an RSS 2.0 or Atom feed. */
export function parseFeed(xml: string, feedUrl: string): NewsItem[] {
  const doc = parser.parse(xml);
  const items: NewsItem[] = [];

  for (const item of doc?.rss?.channel?.item ?? []) {
    const url = webUrl(text(item.link?.[0]), feedUrl);
    const title = text(item.title);
    if (url && title) items.push({ title, url, publishedAt: isoDate(item.pubDate) });
  }

  for (const entry of doc?.feed?.entry ?? []) {
    const links: Node[] = entry.link ?? [];
    const link = links.find((l) => typeof l === "object" && (l["@_rel"] ?? "alternate") === "alternate");
    const url = typeof link === "object" && link["@_href"] ? webUrl(link["@_href"], feedUrl) : null;
    const title = text(entry.title);
    if (url && title) items.push({ title, url, publishedAt: isoDate(entry.published ?? entry.updated) });
  }

  return items;
}

/** Finds the feed a web page advertises with <link rel="alternate" type="application/rss+xml">. */
export function findFeedLink(html: string, pageUrl: string): string | null {
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const attr = (name: string) => new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag)?.[1];
    const rel = attr("rel")?.toLowerCase().split(/\s+/) ?? [];
    const type = attr("type")?.toLowerCase();
    const href = attr("href");
    if (rel.includes("alternate") && (type === "application/rss+xml" || type === "application/atom+xml") && href) {
      // Skip comment feeds, which WordPress also advertises.
      if (/comment/i.test(attr("title") ?? "") || /\/comments\//.test(href)) continue;
      return webUrl(decodeEntities(href), pageUrl);
    }
  }
  return null;
}
