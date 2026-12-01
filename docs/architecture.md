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

- Presentation tier decision: React 19 components with hooks (useState, useEffect) for each capability; use shared `getJson()` client; show loading/error/empty/success states with accessible ARIA roles; Bootstrap styling for tables and layout.
- Logic tier decision: Express Router with service functions in `octofitService.ts`; validate input at route level; implement business logic (aggregation, filtering) in services; return deliberate 4xx responses for validation failures and missing resources.
- Data tier decision: Mongoose schemas with inline `required` validators; use upsert in seed script for idempotent demo data; maintain referential integrity with ObjectId refs and $addToSet for array membership.
- Activity tracking approach: Validate userId and teamId as valid ObjectIds and check existence before creation; compute points as 1:1 ratio with minutes; store current date as `occurredAt` on creation; return 4xx if references missing or invalid.
- Team management approach: Require name and mascot on creation; default members array to empty; expose members in GET responses; support member array in POST body; return 400 if name missing.
- Leaderboard approach: Use MongoDB aggregation with $group to sum points by team, $lookup to join team names, $sort by points descending; map results with 1-based rank index.
- Workout suggestions approach: Decode URL-encoded email; query user by exact email; find user's most recent activity type; prioritize workouts matching that focus (or fallback to fitnessGoal); include descriptive reason; return 404 for unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — Validates Mongoose schemas have required fields and default values; failures mean missing validation rules in model definitions.
- API command: `npm run test:api --prefix octofit-tracker/backend` — Tests endpoints return correct status codes, validate input, handle references, and format responses; failures indicate missing service logic or incorrect error handling.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — Tests components render data, show loading/error/empty states, and make correct API calls; failures mean missing state management or accessibility attributes.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — TypeScript type checking; failures indicate type mismatches in service implementations.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — TypeScript type checking and Vite bundling; failures indicate missing types, unused imports, or JSX errors.
