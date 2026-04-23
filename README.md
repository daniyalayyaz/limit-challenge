# Submission Tracker Take-home Challenge

This repository hosts the boilerplate for the Submission Tracker assignment. It includes a Django +
Django REST Framework backend and a Next.js frontend scaffold so candidates can focus on API
design, relational data modelling, and product-focused UI work.

## Challenge Overview

Operations managers need a workspace to review broker-submitted opportunities. Build a lightweight
tool that lets them browse incoming submissions, filter by business context, and inspect full
details per record. Deliver a polished frontend experience backed by clean APIs.

### Goals

- **Backend:** Model the domain, expose list and detail endpoints, and support realistic filtering.
- **Frontend (higher weight):** Craft an intuitive list and detail experience with filters that map
  to query parameters. Focus on UX clarity, organization, and maintainability.

## Data Model

Required entities (already defined in `submissions/models.py`):

- `Broker`: name, contact email
- `Company`: legal name, industry, headquarters city
- `TeamMember`: internal owner for a submission
- `Submission`: links to company, broker, owner with status, priority, and summary
- `Contact`: primary contacts for a submission
- `Document`: references to supporting files
- `Note`: threaded context for collaboration

Seed data (~25 submissions with dozens of related contacts, documents, and notes) is available via
`python manage.py seed_submissions`. Re-run with `--force` to rebuild the dataset.

## API Requirements

- `GET /api/submissions/`
  - Returns paginated submissions with company, broker, owner, counts of related documents/notes,
    and the latest note preview.
  - Supports filters via query params. `status` is wired up; extend filters for `brokerId` and
    `companySearch` (plus optional extras like `createdFrom`, `createdTo`, `hasDocuments`, `hasNotes`).
- `GET /api/submissions/<id>/`
  - Returns the full submission plus related contacts, documents, and notes.
- `GET /api/brokers/`
  - Returns brokers for the frontend dropdown.

Viewsets, serializers, and base filters are in place but intentionally minimal so you can refine
the query behavior and filtering logic.

## Frontend Workspace Overview

The Next.js 16 + React 19 app in `frontend/` is pre-wired for this challenge. Material UI handles
layout, axios powers HTTP requests, and `@tanstack/react-query` is ready for data fetching. The list
and detail routes under `/submissions` are scaffolded so you can focus on API consumption and UX
polish.

### What is pre-built?

- Global providers supply Material UI theming and a shared React Query client.
- `/submissions` hosts the list view with filter inputs and hints about required query params.
- `/submissions/[id]` hosts the detail shell and links back to the list.
- Custom hooks in `lib/hooks` define how to fetch submissions and brokers. Each hook is disabled by
  default (`enabled: false`) so no network requests fire until you enable them.

### What you need to implement

- Wire the filter state to query parameters and React Query `queryFn`s.
- Render table/card layouts for the submission list along with loading, empty, and error states.
- Build the detail page sections for summary data, contacts, documents, and notes.
- Enable the queries and handle pagination or other UX you want to highlight.

## Project Structure

- `backend/`: Django project with REST API, seed command, and submission models.
- `frontend/`: Next.js app described above.
- `INTERVIEWER_NOTES.md`: Context for reviewers/interviewers.

## Environment Variables

- Frontend requests default to `http://localhost:8000/api`. Override this by creating
  `frontend/.env.local` and setting `NEXT_PUBLIC_API_BASE_URL`.

## Getting Started

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_submissions  # optional but recommended
# add --force to rebuild the generated sample data
python manage.py runserver 0.0.0.0:8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local  # create if you want a custom API base
# NEXT_PUBLIC_API_BASE_URL defaults to http://localhost:8000/api
npm run dev
```

Visit `http://localhost:3000/submissions` to start building.

## Development Workflow

1. Start the Django server on port 8000 (`python manage.py runserver`).
2. Start the Next.js dev server on port 3000 (`npm run dev`).
3. Iterate on backend filters, serializers, and viewsets, then refresh the frontend to see updated
   data.
4. When ready, add README notes summarizing your approach, tradeoffs, and any stretch goals.

## Submission Instructions

- Provide a short README update summarizing approach, tradeoffs, and how to run the solution.
- Record and share a brief screen capture (max 2 minutes) demonstrating the frontend working end-to-end with the backend.
- Call out any stretch goals implemented.
- Automated tests are optional, but including targeted backend or frontend tests is a strong signal.

## Evaluation Rubric

- **Frontend (45%)** – UX clarity, filter UX tied to query params, state/data management, handling
  of loading/empty/error cases, and overall polish.
- **Backend (30%)** – API design, serialization choices, filtering implementation, and attention to
  relational data handling.
- **Code Quality (15%)** – Structure, naming, documentation/readability, testing where it adds
  value.
- **Product Thinking (10%)** – Workflow clarity, assumptions noted, and thoughtful UX details.

## Optional Bonus

Authentication, deployment, or extra tooling are not required but welcome if scope allows.

---

## Solution Notes (Daniyal Ayyaz)

### How to Run

**Backend**
```bash
cd backend
uv venv --python 3.11        # or: python -m venv .venv
source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_submissions
python manage.py runserver
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:3000/submissions`.

---

### Approach

**Backend**

The three required viewsets (`SubmissionViewSet`, `BrokerViewSet`) were already registered; the work was in making the query layer correct and complete.

- `SubmissionViewSet.get_queryset` branches on action: the list path annotates with three scalar `Subquery`s for the latest-note preview (author, body, created_at) plus `Count` annotations for document/note totals — all in a single database round-trip. The detail path uses `prefetch_related` for contacts, documents, and notes. `select_related("company", "broker", "owner")` sits on the base queryset to eliminate N+1 on every path.
- `BrokerViewSet` has `pagination_class = None` so the frontend receives a plain array; there are only ~5 brokers and no pagination overhead is warranted.
- `SubmissionFilterSet` implements all **eight** filters: `status` and `priority` (case-insensitive exact), `broker_id` (FK exact), `company_search` (company name `icontains`), `created_from` / `created_to` (date range on `created_at`), and `has_documents` / `has_notes` (boolean presence via `Count` annotation + threshold comparison).

The project already ships `djangorestframework-camel-case`, which handles snake→camelCase conversion on both responses and request bodies transparently.

**Frontend**

- **URL as source of truth**: all filter state and the open drawer (`?id=X`) live in the URL. Deep-links, browser back/forward, and sharing a filtered or detail view all work without extra state management.
- **Column-header filter UI**: clicking any filterable column header opens a `Popover` anchored to that cell. Selects close on selection; text and date inputs stay open. Active columns are highlighted indigo with a filled dot indicator.
- **Drawer detail view**: row click sets `?id=X` and opens a right-side `Drawer` instead of navigating away — keeps the user in context. On mobile the drawer is full-width with a "← Back to list" button; on desktop (560 px) the backdrop closes it.
- **Sticky header + viewport-filling table**: on desktop the table fills the remaining viewport height via a flex column layout, making maximum use of screen space. On mobile the layout reverts to natural scroll with a capped table height.
- **Debounced company search**: a 400 ms debounce prevents a request per keystroke; local `useState` keeps the input responsive.
- **React Query**: `useSubmissionsList` uses `placeholderData: keepPreviousData` so the table doesn't flash blank between pages. `staleTime: 5 min` for the list and `Infinity` for brokers avoids redundant refetches.
- **Camelization**: the `api-client` response interceptor recursively camelizes keys as a safety net; it's a no-op since the backend renderer already camelizes, but it means the frontend is decoupled from that backend choice.
- **States**: skeleton rows during loading, in-table empty state with a context-aware message, and an inline error banner with a retry button.

### Tradeoffs & Assumptions

| Decision | Rationale |
|----------|-----------|
| `Subquery` for latest note vs `prefetch_related` | Three scalar subqueries avoid fetching all notes just to trim to one per submission; adds three correlated subqueries but avoids a Python-side sort-and-slice across 25 rows |
| `PageNumberPagination` (backend default) | Kept as-is; simpler URL param (`page=N`) vs `LimitOffsetPagination`; the frontend PAGE_SIZE constant matches the backend setting |
| URL-synced filters + drawer state vs React state | URL sync adds a little complexity but enables shareable, bookmarkable filter states and deep-linkable detail drawers — essential for an ops tool used across a team |
| Drawer over page navigation | Keeps filter/pagination context intact while viewing details; `?id=X` still allows direct links |
| No date picker library | Used `<input type="date">` (native) to avoid adding `@mui/x-date-pickers` as a dependency; adequate for ops-internal use |
| Shared `submission-utils.ts` | `STATUS_COLORS`, `STATUS_LABELS`, `PRIORITY_COLORS`, `formatDate`, `formatRelativeDate` extracted to avoid duplication between list page and drawer |

### Stretch Goals Implemented

- All four optional filters: `createdFrom`, `createdTo`, `hasDocuments`, `hasNotes` — both backend and frontend
- **Priority filter** — 8th filter, backend (`iexact`) + frontend column-header popover
- Latest note preview with tooltip on the list row
- `keepPreviousData` on the list query for smooth pagination
- `staleTime: Infinity` on the brokers query (they don't change)
- Color-coded status and priority chips
- **Column-header filter popovers** — data-table UX with sticky header and viewport-filling scroll
- **Drawer detail view** — context-preserving, URL-synced, mobile-responsive
- **Mobile responsive** — natural scroll on small screens, full-width drawer with back button
- Backend test suite: 24 tests covering all 8 filters, pagination, computed fields, detail retrieval, and camelCase wire format (see `backend/submissions/tests/`)

### Not Implemented

- Authentication / authorization
- Deployment configuration
- Frontend tests (Playwright/Jest)
