# br-football-transfers

Real-time tracker of player signings and departures for Brazilian football clubs in Série A and Série B. Built with Next.js, TypeScript and PostgreSQL.

The site (in Portuguese) shows the latest moves, one page per division and one page per club with arrivals and departures.

## How it works

```
API-Football ──(collector, GitHub Actions cron)──▶ PostgreSQL ◀──(Next.js server components)── visitors
```

- **Collector** (`src/collector`): a Node script that fetches `/transfers?team=<id>` from [API-Football](https://www.api-football.com) for each of the 40 tracked clubs, normalizes the moves and upserts them. A move between two tracked clubs is stored once. Each run is logged in `collector_runs`, and the site shows the time of the last successful run.
- **Request budget**: the free plan allows 100 requests a day. The collector stops at `API_FOOTBALL_MAX_REQUESTS` or when the API reports no requests left, and starts the next run with the clubs collected longest ago.
- **Club list** (`src/config/clubs.ts`): the 2027 Série A and Série B clubs. API team ids are found automatically with `/teams?search=` the first time, and can be pinned by hand with `apiFootballId`.
- **Web app** (`src/app`): Next.js 16 App Router with Cache Components. Page shells are prerendered at build time and the transfer lists stream in from the database on each request, so new data shows up as soon as the collector writes it.

### Why API-Football

| Source | Used? | Why |
| --- | --- | --- |
| API-Football | Yes | Public API with a transfers endpoint per team and a free plan. |
| CBF BID | Link only | Official registry, but the search is protected by a captcha, so it is not meant for automated access. |
| Transfermarkt | Link only | Its terms of use reserve text and data mining, so it is not scraped. Player names link to a Transfermarkt search. |

API-Football updates transfers several times a week, so "real time" here means as fresh as the source, checked twice a day.

## Running locally

Requirements: Node.js 22+ and a PostgreSQL 15+ database (local, or a free one at [Neon](https://neon.tech)).

```bash
npm install
cp .env.example .env.local   # then fill in DATABASE_URL and API_FOOTBALL_KEY
npm run db:migrate           # creates the tables
npm run collect              # fetches transfers (uses up to 90 API requests)
npm run dev                  # http://localhost:3000
```

Other scripts: `npm test` (unit tests), `npm run lint`, `npm run typecheck`, `npm run build`.

## Deploying

1. Create a PostgreSQL database (for example Neon, through the Vercel integration) and run `npm run db:migrate` against it.
2. Import the repository in Vercel and set `DATABASE_URL`. The build does not need the database.
3. In GitHub, add the repository secrets `DATABASE_URL` and `API_FOOTBALL_KEY`. The `Collect transfers` workflow then runs twice a day, and can be started by hand from the Actions tab.

## Updating clubs each season

After promotions and relegations, edit `src/config/clubs.ts` and `SEASON`. Clubs removed from the list are removed from the database on the next collector run; their transfers are kept.

## Data and credits

Transfer data from [API-Football](https://www.api-football.com). This is a personal portfolio project and is not affiliated with the CBF, API-Football or Transfermarkt. For official confirmation of a registration, check the [CBF BID](https://bid.cbf.com.br/home).
