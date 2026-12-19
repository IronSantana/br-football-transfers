import type { Logger } from "@/shared/application/logger";
import type { ClubSite } from "@/modules/curation/domain/club-site";
import { readSigningHeadline } from "@/modules/curation/domain/signing-headline";
import type { CandidateRepository, NewCandidate } from "../ports/candidate-repository";
import type { NewsFeed } from "../ports/news-feed";

export interface DetectReport {
  sitesRead: number;
  newCandidates: number;
  problems: string[];
}

/** Reads each club's news and stores the items that look like player moves, for review. */
export class DetectCandidates {
  constructor(
    private readonly sites: ClubSite[],
    private readonly feed: NewsFeed,
    private readonly candidates: CandidateRepository,
    private readonly logger: Logger,
  ) {}

  /** `since` is YYYY-MM-DD; older news is skipped. News without a date is kept. */
  async execute(since: string): Promise<DetectReport> {
    const report: DetectReport = { sitesRead: 0, newCandidates: 0, problems: [] };

    for (const site of this.sites) {
      try {
        const items = await this.feed.fetchLatest(site.url);
        const found: NewCandidate[] = [];
        for (const item of items) {
          if (item.publishedAt !== null && item.publishedAt.slice(0, 10) < since) continue;
          const headline = readSigningHeadline(item.title);
          if (!headline) continue;
          found.push({
            clubSlug: site.clubSlug,
            direction: headline.direction,
            headline: item.title,
            sourceUrl: item.url,
            publishedAt: item.publishedAt,
            suggestedPlayerName: headline.playerName,
          });
        }
        const added = await this.candidates.addNew(found);
        report.sitesRead++;
        report.newCandidates += added;
        this.logger.info(`${site.clubSlug}: ${items.length} news, ${found.length} look like moves, ${added} new`);
      } catch (err) {
        report.problems.push(`${site.clubSlug}: ${(err as Error).message}`);
      }
    }
    return report;
  }
}
