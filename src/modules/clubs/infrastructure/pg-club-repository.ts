import type { Pool } from "pg";
import type { ClubRepository, ClubWithExternalId } from "@/modules/clubs/application/ports/club-repository";
import type { Club, Division } from "@/modules/clubs/domain/club";

interface ClubRow {
  slug: string;
  name: string;
  short_name: string;
  state: string;
  division: Division;
  external_id: number | null;
}

export class PgClubRepository implements ClubRepository {
  constructor(private readonly pool: Pool) {}

  async replaceAll(clubs: Club[], season: number): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      for (const c of clubs) {
        await client.query(
          `INSERT INTO clubs (slug, name, short_name, state, division, season)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (slug) DO UPDATE SET
             name = EXCLUDED.name, short_name = EXCLUDED.short_name, state = EXCLUDED.state,
             division = EXCLUDED.division, season = EXCLUDED.season, updated_at = now()`,
          [c.slug, c.name, c.shortName, c.state, c.division, season],
        );
      }
      await client.query("DELETE FROM clubs WHERE NOT (slug = ANY($1))", [clubs.map((c) => c.slug)]);
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async listForCollection(source: string): Promise<ClubWithExternalId[]> {
    const { rows } = await this.pool.query<ClubRow>(
      `SELECT c.slug, c.name, c.short_name, c.state, c.division, e.external_id
       FROM clubs c
       LEFT JOIN club_external_ids e ON e.club_slug = c.slug AND e.source = $1
       ORDER BY c.last_collected_at NULLS FIRST, c.slug`,
      [source],
    );
    return rows.map((r) => ({
      club: { slug: r.slug, name: r.name, shortName: r.short_name, state: r.state, division: r.division },
      externalId: r.external_id,
    }));
  }

  async setExternalId(slug: string, source: string, externalId: number, logoUrl: string | null): Promise<void> {
    await this.pool.query(
      `INSERT INTO club_external_ids (club_slug, source, external_id) VALUES ($1, $2, $3)
       ON CONFLICT (club_slug, source) DO UPDATE SET external_id = EXCLUDED.external_id`,
      [slug, source, externalId],
    );
    if (logoUrl) await this.pool.query("UPDATE clubs SET logo_url = $2 WHERE slug = $1", [slug, logoUrl]);
  }

  async markCollected(slug: string): Promise<void> {
    await this.pool.query("UPDATE clubs SET last_collected_at = now() WHERE slug = $1", [slug]);
  }

  async findLogo(slug: string): Promise<string | null> {
    const { rows } = await this.pool.query<{ logo_url: string | null }>("SELECT logo_url FROM clubs WHERE slug = $1", [slug]);
    return rows[0]?.logo_url ?? null;
  }
}
