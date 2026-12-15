# br-football-transfers

Real-time tracker of player signings and departures for Brazilian football clubs in Série A and Série B. Built with Next.js, TypeScript and PostgreSQL.

The site (in Portuguese) shows the latest moves, one page per division and one page per club with arrivals and departures.

- [How it works](#how-it-works)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Testing (TDD)](#testing-tdd)
- [Git workflow: branches and commits](#git-workflow-branches-and-commits)
- [Running locally](#running-locally)
- [Deploying](#deploying)
- [Data sources and credits](#data-sources-and-credits)

## How it works

```
API-Football ──▶ collector (GitHub Actions, twice a day) ──▶ PostgreSQL ──▶ Next.js pages ──▶ visitors
```

1. The **collector** fetches each tracked club's moves from [API-Football](https://www.api-football.com), stores new ones and logs the run. The free plan allows 100 requests a day, so the collector stops at its request budget and starts the next run with the clubs collected longest ago.
2. The **web app** prerenders the page shells at build time and streams the transfer lists from the database on every request, so new data appears as soon as the collector stores it.
3. Only moves dated on or after the **transfer window start** (`TRANSFER_WINDOW_START` in `src/modules/transfers/domain/transfer-window.ts`, currently 11 Sep 2026) are collected and shown. Older rows already in the database are kept but hidden.

## Architecture

The code follows **Clean Architecture** together with **Hexagonal Architecture (Ports & Adapters)**, organized **feature-first**: each business module owns its layers.

```
           ┌─────────────────────────────────────────────┐
           │  presentation (Next.js pages, components)   │
           │   ┌─────────────────────────────────────┐   │
           │   │  infrastructure (adapters)          │   │
           │   │   ┌─────────────────────────────┐   │   │
           │   │   │  application (use cases,    │   │   │
           │   │   │  ports)                     │   │   │
           │   │   │   ┌─────────────────────┐   │   │   │
           │   │   │   │  domain (entities)  │   │   │   │
           │   │   │   └─────────────────────┘   │   │   │
           │   │   └─────────────────────────────┘   │   │
           │   └─────────────────────────────────────┘   │
           └─────────────────────────────────────────────┘
                 dependencies always point inwards
```

| Layer | What it holds | May depend on |
| --- | --- | --- |
| `domain` | Entities and rules (`Club`, `Transfer`, `isMeaningfulTransfer`). Plain TypeScript. | nothing |
| `application` | Use cases (`RunCollector`, `GetClubTransfers`, ...) and **ports**: the interfaces the use cases need (`TransferSource`, `TransferRepository`, ...). | domain |
| `infrastructure` | **Adapters** that implement the ports: PostgreSQL repositories, the API-Football client. | application, domain |
| `main` | **Composition root**: the only place that creates adapters and injects them into use cases (`main/web.ts`, `main/collector.ts`, CLI entry points). | everything |
| `app` + `presentation` | Next.js routes and React components. They call use cases through `getUseCases()` and never touch adapters. | main, application types, domain |

**Hexagonal in practice.** The application core talks to the outside world only through ports. For example, `CollectTransfers` asks a `TransferSource` for moves and gives them to a `TransferRepository`; it does not know that these are API-Football and PostgreSQL. Adding a new data source means writing a new adapter that implements `TransferSource`, without changing any use case.

**SOLID, where it shows up:**

- **S**ingle responsibility: one use case per class (`SyncClubs`, `ResolveClubIds`, `CollectTransfers`), with `RunCollector` composing them.
- **O**pen/closed: new sources and storages are new adapters; use cases stay closed for modification.
- **L**iskov substitution: in-memory fakes and PostgreSQL repositories are interchangeable behind the same port (the tests rely on this).
- **I**nterface segregation: small ports per need (`TransferSource`, `ClubRepository`, `CollectorRunRepository`, `Logger`).
- **D**ependency inversion: use cases depend on port interfaces, and concrete classes are injected by the composition root.

**The dependency rule is enforced by ESLint** (`no-restricted-imports` in `eslint.config.mjs`): for example, importing `pg` or `next` from a `domain` or `application` folder fails `npm run lint`.

## Project structure

```
src/
├── modules/                         # one folder per business module (feature-first)
│   ├── clubs/
│   │   ├── domain/                  # Club entity, season club list
│   │   ├── application/
│   │   │   ├── ports/               # ClubRepository
│   │   │   └── use-cases/           # SyncClubs, GetClubLogo
│   │   └── infrastructure/          # PgClubRepository
│   ├── transfers/
│   │   ├── domain/                  # Transfer entity and rules
│   │   ├── application/             # TransferRepository port, read use cases
│   │   └── infrastructure/          # PgTransferRepository
│   └── collection/                  # gathering data from external sources
│       ├── application/             # TransferSource and run-log ports, collector use cases
│       └── infrastructure/
│           ├── api-football/        # API-Football client, mapper and TransferSource adapter
│           └── pg-collector-run-repository.ts
├── shared/                          # cross-module building blocks (Logger port, PostgreSQL pool, migrations)
├── main/                            # composition roots and CLI entry points
├── presentation/                    # React components and view helpers
└── app/                             # Next.js App Router routes
db/migrations/                       # SQL migrations, applied in name order
tests/
├── unit/                            # domain, use cases (with in-memory fakes) and adapters (with mocked HTTP)
├── integration/                     # PostgreSQL repositories against a real database
├── support/                         # in-memory fakes of the ports
└── fixtures/                        # recorded API payloads
```

### Adding a feature

1. Start in the **domain** if the feature introduces a new concept or rule.
2. Write the **use case** test first, using the in-memory fakes in `tests/support`, then the use case. Add a **port** if the use case needs something from the outside world.
3. Implement the port in **infrastructure**, with an integration test when it talks to the database.
4. Wire it in **main**, then use it from **app/presentation**.

### Adding a data source

Implement `TransferSource` (`src/modules/collection/application/ports/transfer-source.ts`) in a new folder under `collection/infrastructure/`, and choose it in `src/main/collector.ts`.

## Testing (TDD)

New behavior in `domain` and `application` is written **test first**: red (a failing test), green (the simplest code that passes), refactor.

| Kind | Where | Runs with | What it covers |
| --- | --- | --- | --- |
| Unit | `tests/unit` | `npm test` | Domain rules, use cases with in-memory fakes, adapters with mocked HTTP. Fast, no I/O. |
| Integration | `tests/integration` | `npm run test:integration` | PostgreSQL repositories and migrations against a real database. |

Integration tests need `TEST_DATABASE_URL` pointing to a database they can wipe, and are skipped without it. CI runs both kinds against a PostgreSQL service container.

## Git workflow: branches and commits

### Branches

Branch names have two parts, `<type>/<what-it-does>`, always in English and in kebab-case:

| Type | Use for |
| --- | --- |
| `feat` | a new feature |
| `fix` | a bug fix |
| `perf` | a change focused on performance |
| `refactor` | a code change that neither adds a feature nor fixes a bug |
| `style` | changes that do not affect meaning (whitespace, formatting, semicolons) |
| `test` | adding or fixing tests |
| `docs` | documentation only |

Examples: `feat/player-search`, `fix/duplicate-loan-returns`, `docs/deploy-guide`.

### Commits

Commits follow [Conventional Commits](https://www.conventionalcommits.org) and are **atomic**: one logical change per commit, and each commit leaves the project working.

```
<type>(<optional scope>): <short summary in the imperative>

<optional body: what and why>
```

- `type` uses the same list as branches. `build` (dependencies, tooling) and `ci` (workflows) are also used.
- `scope` is usually the module: `clubs`, `transfers`, `collection`, `web`, `db`.
- Examples: `feat(collection): add API-Football transfer source`, `test(transfers): cover arrivals and departures split`, `docs: describe the git workflow`.

### Pull requests

Every change goes through a pull request to `main`. CI (lint, typecheck, unit and integration tests, build) must pass before merging.

## Running locally

Requirements: Node.js 22+ and PostgreSQL 15+ (local, or a free database at [Neon](https://neon.tech)).

```bash
npm install
cp .env.example .env.local   # then fill in DATABASE_URL and API_FOOTBALL_KEY
npm run db:migrate           # creates the tables
npm run collect              # fetches transfers (uses up to 90 API requests)
npm run dev                  # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` | ESLint, including the architecture rules |
| `npm run typecheck` | TypeScript |
| `npm test` | unit tests |
| `npm run test:integration` | integration tests (needs `TEST_DATABASE_URL`) |
| `npm run db:migrate` | applies pending migrations |
| `npm run collect` | runs the collector once |

## Deploying

1. Create a PostgreSQL database (for example Neon, through the Vercel integration) and run `npm run db:migrate` against it.
2. Import the repository in Vercel and set `DATABASE_URL`. The build does not need the database.
3. In GitHub, add the repository secrets `DATABASE_URL` and `API_FOOTBALL_KEY`. The **Collect transfers** workflow then runs at 06:00 and 18:00 (Brasília time) and can be started by hand from the Actions tab.

Each season, after promotions and relegations, update `src/modules/clubs/domain/season-clubs.ts` and the search hints in `src/modules/collection/infrastructure/api-football/team-hints.ts`.

Manual fixes for players live in `src/modules/collection/infrastructure/api-football/player-fixes.ts`, keyed by the API-Football player id, each with a reason. The next collector run applies them.

- **Wrong name:** check the real name in another source and set `name`.
- **Wrong Transfermarkt link:** the player link searches transfermarkt.com.br for the name and both clubs. When that still finds the wrong player, set `transfermarktId` to the number at the end of the right profile URL (`/profil/spieler/<id>`).

## Data sources and credits

| Source | Used? | Why |
| --- | --- | --- |
| API-Football | Yes | Public API with a transfers endpoint per team and a free plan. |
| CBF BID | Link only | Official registry, but its search is protected by a captcha, so it is not meant for automated access. |
| Transfermarkt | Link only | Its terms of use reserve text and data mining, so it is not scraped. Player names link to a Transfermarkt search. |

API-Football updates transfers several times a week, so "real time" here means as fresh as the source, checked twice a day.

This is a personal portfolio project and is not affiliated with the CBF, API-Football or Transfermarkt.
