# FC Trade Manager — E2E Tests

**English** | [Português (BR)](README.pt-BR.md)

![Playwright](https://img.shields.io/badge/Playwright-TypeScript-2EAD33?logo=playwright&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
[![qa](https://github.com/fc-trade-manager/environment/actions/workflows/qa.yml/badge.svg)](https://github.com/fc-trade-manager/environment/actions/workflows/qa.yml)

Automated **end-to-end tests** for [FC Trade Manager](https://github.com/fc-trade-manager/frontend), written with **Playwright** and TypeScript. They cover only the critical flows through the UI; detailed validations and error cases stay in the [API tests](https://github.com/fc-trade-manager/api-testing). They follow the E2E section of the [test plan](https://github.com/fc-trade-manager/docs).

> **Unofficial fan project.** It is not affiliated with, endorsed by or connected to Electronic Arts. All data used by the tests is fictional.

---

## Table of contents

- [What is covered](#what-is-covered)
- [Design decisions](#design-decisions)
- [Repository structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Running the suite](#running-the-suite)
- [Configuration](#configuration)
- [Known issues found by the suite](#known-issues-found-by-the-suite)
- [Known limitations](#known-limitations)
- [Continuous Integration](#continuous-integration)
- [Related repositories](#related-repositories)

---

## What is covered

| ID | Flow | Spec |
| --- | --- | --- |
| E2E-01 | Sign-up, login and logout; a protected route redirects to login | `tests/e2e-01-auth.spec.ts` |
| E2E-02 | Catalog (empty state, filters, pagination) and watchlist (targets, last price, sparkline, 24h change, sorting, duplicate card) | `tests/e2e-02-catalog-watchlist.spec.ts` |
| E2E-03 | Trades and dashboard (2 buys, 1 sale with the 5% fee, invalid sale, delete a buy) | `tests/e2e-03-trades-dashboard.spec.ts` |
| E2E-04 | Price alert (empty state, alert after the price crosses the buy target, mark as read, no duplicate) | `tests/e2e-04-price-alert.spec.ts` |
| E2E-05 | Session and token refresh (invalid access token is renewed; revoked refresh token goes to login) | `tests/e2e-05-session-refresh.spec.ts` |

Every flow also checks empty and loading states (RNF07) and that there is no horizontal scroll at the minimum width of 360 px (RNF06).

![report](docs/img/report.png)

## Design decisions

- **Setup through the API, not the UI.** A fixture creates the user, prices and data over HTTP and injects the session into `localStorage` (`fc.session`). Only E2E-01 signs up and logs in through the UI; the others start authenticated. Tests stay fast and a failure points at the flow under test, not at the login screen.
- **Prices are global, so cards are partitioned.** A card price is shared by all users, and tests run in parallel (4 workers, and the Chromium and mobile projects run the same specs at the same time). Two tests writing to the same card overwrote each other's price and produced a wrong alert value. The `cardsFor(cards, base, count)` helper gives each spec its own base and each worker its own offset (`parallelIndex`), so no two concurrent tests touch the same card. Tests in the same worker run in sequence, so reusing a card is safe.
- **Deterministic starting state.** E2E-04 sets the price above the buy target before adding the watchlist item, then crosses it. The test does not depend on what an earlier run left in the database.
- **Waiting for a background job without sleeping.** The alert is created by a service that runs every 5 s (test mode). The test uses `expect.poll` against the API with a 30 s ceiling, and polls again for a few cycles to prove no duplicate is created. There is no `waitForTimeout` anywhere.
- **Selectors.** `data-testid` or `getByRole`, never CSS classes. The ids are documented in the front end README.
- **Session tests manipulate real tokens.** E2E-05 replaces the access token with an invalid one and waits for the real `POST /api/auth/refresh` call. It then revokes the refresh token through the API and checks the redirect to login and that the stored session is cleared.
- **Isolation.** Every test creates its own user with a unique e-mail.
- **Traces only when useful.** `retries: 1` in CI, trace on the first retry, video and screenshot only on failure, and limited workers.

## Repository structure

```text
e2e-testing/
├── tests/             # one spec per flow (E2E-01 to E2E-05)
├── pages/             # Page Objects per screen
├── fixtures/          # API client, test fixtures (user, cards, session) and cardsFor()
├── playwright.config.ts
├── .env.example
└── .github/workflows/e2e.yml
```

## Prerequisites

- Node.js 22 or newer.
- The environment running in **test mode** with the front end, from the [environment](https://github.com/fc-trade-manager/environment) repository:

```bash
docker compose -f docker-compose.yml -f docker-compose.test.yml --profile ui up -d --build --wait
```

  Test mode turns the price simulation off and sets the alert interval to 5 seconds (`PriceAlert__CheckIntervalSeconds=5`). Without it, E2E-04 may not see the alert in time.
- The price history loaded (see the environment README), so that the sparklines and the 24h variation have data.

## Running the suite

```bash
npm install
npx playwright install chromium firefox webkit
cp .env.example .env     # Windows (CMD): copy .env.example .env
```

| Goal | Command |
| --- | --- |
| Merge profile (Chromium + mobile 360×800) | `npm test` |
| Nightly (all browsers) | `npm run test:nightly` |
| Interactive UI mode | `npm run test:ui` |
| Headed browser | `npm run test:headed` |
| Open the last HTML report | `npm run report` |

Run a single spec in one browser: `npx playwright test tests/e2e-01-auth.spec.ts --project=chromium`.

## Configuration

| Variable | Default | Notes |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:5173` | Front end |
| `API_URL` | `http://localhost:5041` | API, used by the fixtures to create users, prices and data |
| `CI` | not set | When set: `retries: 1` and 2 workers |

Reports go to `playwright-report/`. Traces are kept on the first retry; video and screenshot only on failure.

## Known issues found by the suite

The suite runs on a **360×800 mobile project** because the test plan requires the layout to work at that width (RNF06). Two real responsiveness problems showed up. They are in the front end, not in the tests, so they are documented instead of hidden:

| Where | Problem | How the suite handles it |
| --- | --- | --- |
| E2E-01 (mobile) | The account menu does not expose the logout button at 360 px, so the flow cannot continue | The test is skipped on mobile with `test.fixme(isMobile, ...)`; the reason shows in the report. It still runs on all desktop browsers |
| E2E-03 (mobile) | The page scrolls horizontally by about 108 px after the trades flow | Only that one assertion is skipped on mobile and a `known-issue` annotation is added to the report. The rest of the flow still runs on mobile |

Two different mechanisms are used on purpose. In E2E-01 the failure happens in the middle of the flow, so the whole test is skipped. In E2E-03 only the final layout check fails, so the functional flow keeps its mobile coverage.

![bug1](docs/img/bug1.png)
![bug2](docs/img/bug2.png)

When the front end is fixed, remove the `fixme` and the `isMobile` branch.

## Known limitations

- The front end has no filter by overall (the API does), so E2E-02 filters by rarity and position.
- E2E-04 depends on the API alert interval (5 s in test mode) and polls for up to 30 s.
- Error messages for a duplicate watchlist card and an invalid sale come from the API; the tests only check that an error is shown.
- The mobile project covers the 360 px width only; it does not emulate real mobile devices.

## Continuous integration

This suite runs in the `qa` workflow of the [environment](https://github.com/fc-trade-manager/environment#continuous-integration-qa-pipeline) repository, against a fresh test-mode stack on every run. See that README for how to trigger it and where the reports are.

## Related repositories

[backend](https://github.com/fc-trade-manager/backend) · [frontend](https://github.com/fc-trade-manager/frontend) · [environment](https://github.com/fc-trade-manager/environment) · [docs](https://github.com/fc-trade-manager/docs) · [api-testing](https://github.com/fc-trade-manager/api-testing) · [performance-testing](https://github.com/fc-trade-manager/performance-testing)
