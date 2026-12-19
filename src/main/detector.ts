import type { Pool } from "pg";
import { DetectCandidates } from "@/modules/curation/application/use-cases/detect-candidates";
import { PgCandidateRepository } from "@/modules/curation/infrastructure/pg-candidate-repository";
import { CLUB_SITES } from "@/modules/curation/infrastructure/news/club-sites";
import { SiteNewsFeed } from "@/modules/curation/infrastructure/news/site-news-feed";
import { consoleLogger } from "@/shared/infrastructure/logging/console-logger";

const USER_AGENT = "br-football-transfers/1.0 (+https://github.com/IronSantana/br-football-transfers)";

/** Composition root for the news detector: club sites → candidates for review. */
export function createDetector(pool: Pool): DetectCandidates {
  return new DetectCandidates(
    CLUB_SITES,
    new SiteNewsFeed({ userAgent: USER_AGENT }),
    new PgCandidateRepository(pool),
    consoleLogger,
  );
}
