# bep-ui Test Suite Documentation

Baseline component and user-flow test suite for the `bep-ui` React + Vite frontend using **Vitest**, **jsdom**, **@testing-library/react**, **@testing-library/user-event**, and **@testing-library/jest-dom**.

All API calls are mocked with `vi.mock("../src/utils/api")`, so no backend server is required to run the suite.

## Prerequisites

Install dependencies from `bep-ui/`:

```bash
cd bep-ui
npm install
```

## Running Tests

### Run the entire test suite (single run)

```bash
npm test
```

Equivalent Vitest command:

```bash
npx vitest run
```

### Run in watch mode (re-runs on file changes)

```bash
npm run test:watch
```

### Run a single test file

```bash
npx vitest run tests/CreateEditEventForm.test.tsx
npx vitest run tests/Dashboard.test.tsx
npx vitest run tests/PlatformSyndication.test.tsx
```

### Run a single test by name

Use `-t` to match a `describe` or `it` name (regex supported):

```bash
# Single test
npx vitest run -t "pre-populates fields in edit mode and sends PUT on save"

# All tests in a describe block
npx vitest run -t "EventCompletionLog"

# Single test inside a specific file
npx vitest run tests/PlatformSyndication.test.tsx -t "rolls back status"
```

### Run with verbose output

```bash
npx vitest run --reporter=verbose
```

### Run ESLint

```bash
npm run lint
```

> **Note:** `eslint.config.js` currently targets `**/*.{js,jsx}` only, so `.ts`/`.tsx` test files are not linted. There is also one pre-existing lint error in `src/App.jsx:27` (`isSafari` is defined but never used).

## Structure

| File | Purpose |
| --- | --- |
| `vite.config.js` | Vitest configuration (`jsdom` environment, global test helpers, CSS enabled, `setupFiles`, `tests/**/*.{test,spec}.{js,jsx,ts,tsx}` include glob). |
| `tests/setup.ts` | Loads `@testing-library/jest-dom/vitest`, runs `cleanup()` and `vi.clearAllMocks()` after each test, and stubs `scrollIntoView` and `matchMedia` for `jsdom`. |
| `tests/fixtures/events.ts` | Typed factories for `EventDetail`, `PlatformData`, `UserData`, and date-stable future/past ISO timestamps (`makeEvent`, `makePlatformData`, `makeUser`, `makeFutureIso`, `makePastIso`). |
| `tests/CreateEditEventForm.test.tsx` | 10 tests covering event creation, editing, optional fields, validation dialogs, API failure handling, and cancel flow. |
| `tests/Dashboard.test.tsx` | 7 tests covering loading states, empty/404/500 states, populated list rendering, expandable event details, external links, and modal open/close. |
| `tests/PlatformSyndication.test.tsx` | 15 tests covering status aggregation, platform list/row rendering, auth indicators, extension gating, Autofill/Submit PATCH calls, rollback, completion log, and progress bar. |

## Test Descriptions

### `tests/CreateEditEventForm.test.tsx` (10 tests)

Tests `src/components/dashboard/CreateEditEventForm.tsx` inside a `MemoryRouter` (required by the Favorite Images picker).

1. **`renders create mode with default zip code and submits a new event`** — Verifies `"New Event"` heading and default ZIP `94101`, fills all inputs including optional fields (`description`, `price`, `organization`, `website`, `phone`), selects a cover photo from the Favorite Images modal, submits, and asserts `POST /users/user-123/events` receives the full payload and calls `onSuccess`.
2. **`allows leaving optional price blank when creating an event`** — Creates an event without `price`, `website`, or `imported_from` and asserts `POST` sends empty strings for those fields and calls `onSuccess`.
3. **`pre-populates fields in edit mode and sends PUT on save`** — Renders with an existing `EventDetail`, checks heading `"Edit Event"` and pre-filled values (`title`, `price`, `category`, `website`, `imported_from`), edits `title` and `price`, clicks `"Save Changes"`, and asserts `PUT /events/evt-edit-42` receives the updated payload and calls `onSuccess`.
4. **`validates required email format before submitting`** — Enters `"not-an-email"`, submits, verifies error dialog `Invalid email: "not-an-email"`, and ensures `POST` is not called.
5. **`validates category, start date/time, and address are required`** — Progressively fills required fields and verifies the validation dialogs `"No Category Selected"`, `"Start Date / Time cannot be blank"`, and `"Address cannot be blank"` appear in sequence without calling `POST`.
6. **`validates optional website and imported_from URL formats`** — Verifies invalid `website` triggers `Invalid Website: "invalid-url"` and invalid `imported_from` triggers `Invalid Import URL: "ftp://bad.example"` without calling `PUT`.
7. **`requires a cover image before submitting`** — Attempts to save an event with `image: ""` and verifies `"Please Upload an Event Cover Image to Continue."` appears without calling `PUT`.
8. **`rejects a start date earlier than today`** — Attempts to save an event with a past `start_datetime` and verifies the past-date validation dialog appears without calling `PUT`.
9. **`shows an error dialog when the API request fails`** — Rejects `PUT` with a network error, verifies `"Failed to create event"` dialog appears, and confirms `onSuccess` is not called.
10. **`calls onCancel when Cancel button is clicked`** — Clicks `"Cancel"` and asserts `onCancel` is invoked once.

### `tests/Dashboard.test.tsx` (7 tests)

Tests `Dashboard.tsx`, `ActiveEventsPage.tsx`, `EventSummary.tsx`, and `PromoteCompleteDashboard.tsx` inside `MemoryRouter`, `Routes`, and `UserContext.Provider`.

1. **`shows loading state when userId route param is missing`** — Renders `/dashboard` without `:userId` and verifies `"Loading..."` is shown.
2. **`shows loading state on PromoteCompleteDashboard while event details are fetching`** — Holds the initial `GET /events/evt-100` promise pending, verifies `"Loading..."`, resolves it (and mocks the follow-up `EventCompletionLog` fetch), and verifies `"Event ID: evt-100"` and `"Oakland Jazz Night"` render.
3. **`renders empty state when API returns no events`** — Resolves `GET /users/user-123/events` with `{ data: [] }` and verifies `"No Active Events"` and the `"Today"` button render.
4. **`renders empty state when API returns 404`** — Rejects `GET /users/user-123/events` with HTTP `404` and verifies `"No Active Events"` renders.
5. **`handles API 500 error gracefully without crashing`** — Rejects `GET /users/user-123/events` with HTTP `500`, verifies `console.error("loadEvents failed", ...)` is called, and asserts the page still renders `"No Active Events"` without crashing.
6. **`renders active and past events and transitions from pending to populated`** — Holds the initial events fetch pending, resolves with one upcoming event (with `$25` price and an Eventbrite `imported_from` URL) and one past event (blank price), expands both summaries via their `aria-expanded` toggle buttons, verifies venue, `$25`, `"Free/Unspecified"`, and checks the Eventbrite external link has `href`, `target="_blank"`, and `rel="noopener noreferrer"`.
7. **`opens and closes the New Event modal when clicking Add Event and Cancel`** — Clicks `"Add Event..."`, asserts `"New Event"` heading appears, clicks `"Cancel"`, and asserts the modal closes.

### `tests/PlatformSyndication.test.tsx` (15 tests)

#### `getEventStatusFromPlatforms` (4 tests)

1. **`returns not_started for empty or all not_started platforms`** — Verifies empty array and all-`not_started` platforms return `"not_started"`.
2. **`returns in_progress when any platform is in_progress, partially submitted, skipped, or error`** — Verifies mixed/partial/skipped/error states return `"in_progress"`.
3. **`returns submitted when all platforms are submitted`** — Verifies all-`submitted` returns `"submitted"`.
4. **`returns published when any platform has status published`** — Verifies presence of `"published"` returns `"published"`.

#### `PlatformList` and `PlatformRow` (8 tests)

5. **`renders platforms sorted alphabetically with not_started, in_progress, and submitted statuses`** — Asserts DOM order (`Do The Bay` -> `Funcheap SF` -> `IndyBay`) and status labels (`🔴 Not Started`, `🟠 Incomplete`, `✅ Submitted`).
6. **`marks platforms requiring authentication with a key indicator`** — Renders `sfstation` and verifies `"SF Station 🔑"`.
7. **`enables Autofill and disables Mark Submitted when status is not_started`** — Verifies button enablement for `not_started` when the Chrome extension is installed.
8. **`disables both action buttons when Chrome extension is not installed`** — Verifies `"Autofill"` and `"Mark Submitted"` are both disabled when `extensionInstalled={false}`.
9. **`sends external_url and in_progress status on Autofill click`** — Clicks `"Autofill"` on `funcheapsf`, verifies `PATCH /events/evt-55/platforms/funcheapsf` includes `external_url` and `status: "in_progress"`, and verifies `updatePlatformStatus` and `reload` are called.
10. **`patches status to submitted and reloads when Mark Submitted is clicked`** — Clicks `"Mark Submitted"` on `dothebay`, verifies `PATCH /events/evt-55/platforms/dothebay` sends `{ status: "submitted" }`, and verifies `updatePlatformStatus` and `reload` are called.
11. **`rolls back status to in_progress if Mark Submitted fails`** — Rejects the `PATCH` call and verifies `updatePlatformStatus` is called first with `"submitted"` and then rolled back to `"in_progress"`.
12. **`shows Re-Submit Event button when platform is submitted`** — Verifies `"Re-Submit Event"` button appears for a submitted non-`airhorn_calendar` platform.

#### `EventCompletionLog` (2 tests)

13. **`renders No Data when no platforms have been submitted`** — Verifies `"No Data"` renders when only `not_started` platforms exist.
14. **`renders submitted platforms sorted by clicks with tracking codes and external URLs`** — Verifies only submitted/skipped/error rows appear, sorted descending by `click_count`, checks total clicks sum (`47`), encoded tracking codes, external `published_url` links (`href` and `target="_blank"`), and verifies `"Refresh Status"` invokes `handleRefresh`.

#### `ColorProgressBar` (1 test)

15. **`renders accurate completion percentages and status emojis`** — Rerenders with 0/2, 1/2, and 2/2 submitted platforms and verifies `0% 🔴`, `50% 🟠`, and `100% ✅`.

## Known Observations

- `CreateEditEventForm.tsx` currently uses `start_datetime` and `image` (no `end_datetime` or `image_url` inputs).
- `CreateEditEventForm.tsx` has duplicate `htmlFor` attributes (`Cover Photo` -> `phone`, `Imported From` -> `website`), so tests query `Phone`, `Website`, and `Imported From URI` by placeholder text.
- `Dashboard.tsx` does not display an error banner on HTTP `500` responses; it logs to `console.error` and shows `"No Active Events"`.
- `ViewToggle.tsx` calls `setIsListView` during render, which emits a React `setState`-in-render warning in `Dashboard` tests.
