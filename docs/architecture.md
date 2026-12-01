# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use React Router views and the shared API client for relative `/api` requests; show accessible loading, empty, success, and error states.
- Logic tier decision: Keep HTTP handling in Express routes and validation and business rules in services; return deliberate 4xx responses for invalid requests.
- Data tier decision: Define required fields and relationships in Mongoose schemas; use stable upserts for demo data, preserving unrelated records and reconciling previous team membership.
- Activity tracking approach: Validate existing user and team IDs, type, and minutes before creating an activity with points and a date; list stored activities.
- Team management approach: Validate team name and mascot, preserve member references, and expose created and listed teams.
- Leaderboard approach: Sum activity points by team, sort totals descending, and assign 1-based ranks.
- Workout suggestions approach: Find the user by email and recommend workouts matching their goal or recent activity, with an explanatory reason; return 4xx for an unknown user.

Implement and test the data tier first, then the API services and routes, and finally the React views. Verify the integrated application after the individual contracts pass.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`

Baseline after `npm ci` in both tiers:

- `npm test --prefix octofit-tracker/backend`: four schema validation tests fail because required rules are missing. The seed test and API suite could not start their isolated MongoDB server because downloading its binary failed with `ENOTFOUND fastdl.mongodb.org`; rerun with the binary available before interpreting integration results.
- `npm test --prefix octofit-tracker/frontend`: all 15 tests fail because the capability views are placeholders and do not yet load API data or expose the required states.
- No local MongoDB server was running. Start MongoDB on port `27017` before manually seeding and exercising the application. After implementation, run the focused commands above, both builds, the seed twice, and manually verify all four journeys and an error path.
