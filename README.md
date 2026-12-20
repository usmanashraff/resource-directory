# Resource Directory

A public directory of practices and providers, fed by a public survey and managed by an admin team. Visitors browse, search, filter and sort approved resources. Respondents submit a survey that admins review. Approved responses become resources on the home page.

The app is a progressive web app: it can be installed and shows a friendly page when offline.

## What it does

| Area              | What you can do                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public home (`/`) | Browse cards or a list, search, filter by category, sort (daily mix, A to Z, Z to A, nearest or farthest), page through results, open Read more, install the app.   |
| Public survey     | `/survey/[id]` is a mobile-friendly form built from the published survey, with validation, an image upload, terms, and spam protection.                             |
| Admin sign in     | `/admin`, with email and password. Admins are invited by email and set their own password from a one-use link.                                                      |
| Survey builder    | Create surveys, add and order fields, set the card mapping, preview, and publish. Each publish is a numbered version, so old responses keep the questions they saw. |
| Responses         | List, filter and open responses, then approve or reject them. Approving creates a resource.                                                                         |
| Resources         | Search, edit, hide or show, and delete resources.                                                                                                                   |
| Admins            | Invite, change role, disable and remove admins. A bell and a page list notifications, such as a new admin accepting an invitation.                                  |
| Dashboard         | Website sessions, resource and admin counts, and a bar chart of the most used categories, for any period.                                                           |

Roles: **Owner** and **Admin** manage admins (only an Owner can create or change an Owner). **Editor** works on surveys, responses and resources only.

## Tech stack and why

| Choice                        | Why                                                                                                                  |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Next.js 16 (App Router)       | Server rendering for the public pages, server actions for forms, and Cache Components for fast, cached shells.       |
| TypeScript, Zod               | One schema validates input on the server and gives the types.                                                        |
| Prisma 7 with PostgreSQL      | Typed queries and migrations. Raw SQL is used only where it is clearer (daily order, distance, search).              |
| Auth.js v5 (credentials, JWT) | Required email and password sign in without a separate auth service. Passwords are hashed with bcrypt.               |
| Tailwind CSS 4, shadcn/ui     | Required by the brief. shadcn components are copied into `src/components/ui`, built on Base UI for accessible parts. |
| Nodemailer, Mailpit           | Plain SMTP for invitations. Mailpit catches mail locally.                                                            |
| PostHog                       | Website sessions and page views. Chosen because sessions need a client-side tracker.                                 |
| Recharts                      | The only chart library. It draws accessible SVG, and the data is also listed for screen readers.                     |
| Railway, GitHub Actions       | Deployment and CI, as the brief requires.                                                                            |

## Getting started

You need Node.js 24 and Docker.

```bash
git clone https://github.com/usmanashraff/resource-directory.git
cd resource-directory
cp .env.example .env          # then fill in the values (see below)
npm install                   # also runs `prisma generate`
docker compose up -d db mailpit
npx prisma migrate deploy     # create the tables
npx prisma db seed            # first admin, starter survey, sample categories and resources
npm run dev                   # http://localhost:3000
```

Sign in at `/admin` with the `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from your `.env`. The seed is safe to run again: it never changes an existing admin or survey, and it adds the sample resources only when no resources exist yet. They are made-up practices in eight US cities, with coordinates, so search, filters and distance sorting work straight away.

### Scripts

| Command                     | What it does                                            |
| --------------------------- | ------------------------------------------------------- |
| `npm run dev`               | Development server                                      |
| `npm run build`             | Production build                                        |
| `npm start`                 | Serve the production build                              |
| `npm run lint`              | ESLint                                                  |
| `npm run typecheck`         | Generate route types, then `tsc --noEmit`               |
| `npm run format:check`      | Prettier check                                          |
| `npx prisma migrate dev`    | Create and apply a migration while developing           |
| `npx prisma migrate deploy` | Apply existing migrations (used in Docker and Railway)  |
| `npx prisma db seed`        | Seed the admin, survey, categories and sample resources |

There is no automated test suite. Behaviour was checked by hand in the browser and with throwaway scripts, and CI runs the checks listed under Deployment.

### Environment variables

Copy `.env.example`. Never commit `.env`.

| Variable                                                             | Required        | Purpose                                                                            |
| -------------------------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`                  | local           | Used by Docker Compose to create the local database.                               |
| `DATABASE_URL`                                                       | yes             | PostgreSQL connection string.                                                      |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_NAME`, `SEED_ADMIN_PASSWORD`         | seed            | The first Owner created by the seed.                                               |
| `AUTH_SECRET`                                                        | yes             | Signs sessions. Generate with `openssl rand -base64 32`.                           |
| `AUTH_URL`                                                           | yes             | The public URL of the site. Used in invitation links.                              |
| `UPLOAD_DIR`                                                         | no              | Folder for uploaded images. Defaults to `./uploads`. On Railway, a mounted volume. |
| `GEOCODER_CONTACT_EMAIL`                                             | no              | Added to the user agent of address lookups, as OpenStreetMap asks.                 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`      | yes for invites | Mail server for invitations. Locally Mailpit at `localhost:1025`.                  |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`                | no              | PostHog tracking. Read at build time. Empty turns it off.                          |
| `POSTHOG_PROJECT_ID`, `POSTHOG_PERSONAL_API_KEY`, `POSTHOG_API_HOST` | no              | Dashboard website sessions. Secret and server only.                                |

## Folder structure

```
.github/workflows/    ci.yml (checks on pull requests), deploy.yml (Railway deploys)
.husky/               Git hooks: commit message lint, lint and typecheck before a commit
prisma/               schema.prisma, migrations, seed.ts, the starter survey and its data
public/               Icons, the service worker (sw.js) and static images
src/app/              Routes
  page.tsx            Public home page
  survey/[id]/        Public survey form
  offline/            Offline fallback page
  manifest.ts         Web app manifest
  uploads/[name]/     Serves uploaded images from storage
  api/auth/           Auth.js handlers
  api/events/         Records category use from the public page
  admin/              Sign in, invitation accept, and the portal
    (portal)/         Dashboard, surveys, responses, resources, admins, notifications
src/components/
  ui/                 shadcn components
  admin/              Admin screens, grouped by area (survey, resource, admins, dashboard)
  directory/          Home page header, cards, controls, footer
  survey/             Public survey form and field inputs
  analytics/          PostHog provider and the view tracker
  pwa/                Service worker registration and the install button
src/features/         Logic with no UI, one folder per area
  admin/              Invitations, roles, admin actions
  analytics/          Event schema and recording
  dashboard/          Period parsing, stats, chart data, PostHog sessions
  directory/          Filters, the listing query, opening hours
  notification/       Notification queries and actions
  resource/           Resource queries, edit actions, card data
  survey/             Definition, validation, versions, answers, spam checks
src/lib/              Shared helpers: prisma, storage, mailer, geocoder, rate limit, auth guard
src/hooks/            use-geolocation
Dockerfile, compose.yaml, railway.json
```

## Architecture decisions

- **Server first.** Pages read the database on the server and keep the view in the address (`q`, `category`, `sort`, `page`, and more). A view can be shared, reloaded and used with the back button.
- **Daily order.** The default order is a hash of the resource id and the UTC date. It changes once a day, is the same for everyone, and paging never repeats or skips a resource. See Public directory.
- **Geocoding and distance.** When a response is approved, its address is looked up with OpenStreetMap Nominatim (free, no key, one request per second). The coordinates are stored. Distance is computed in SQL with the Haversine formula, so sorting and paging happen in the database. A resource that could not be placed is left out of distance listings only. A visitor's own position is never stored.
- **Analytics source.** Website sessions come from PostHog. The category chart comes from our own table, because it counts what a visitor did with a category, which a database can answer exactly and PostHog is not needed for. See Analytics and dashboard.
- **Image storage.** Uploads are checked by their real file signature (JPEG, PNG or WebP, at most 2 MB), given a random name and saved behind a small storage interface. Files are served by `/uploads/[name]`. On Railway the folder is a mounted volume so files survive deploys. Swapping to object storage means changing only `src/lib/storage.ts`.
- **Survey versioning.** Publishing a survey saves a numbered snapshot of its questions, texts and card mapping. A response stores the version it was answered against, so editing a survey later never changes what old responses mean or show.
- **Field-to-card mapping.** Each survey says which questions feed the card title, category, address, image and highlights. When a response is approved the card text is worked out once and saved on the resource. A question added later shows up in Read more with no code change. See the table under Public directory.
- **Rate limiting** is in the app's memory, with no Redis. It protects the survey form, sign in, invitations and the events endpoint. It resets on a restart and is per instance, which is enough for one service.
- **Spam protection.** A hidden honeypot field (a filled value is dropped silently) and a limit on submissions per sender. Only a hash of the sender address is stored.
- **Invitations.** A random token is emailed. Only its hash is stored. The link works once, expires, and accepting is safe when two people click at once.
- **Caching and the service worker.** The public pages are cached for offline use only from an allowlist (`/` and `/survey`). `/admin`, `/api` and the router's data requests are never touched, because a service worker cannot see who is signed in.

## Naming conventions

- Files and folders are `kebab-case`. ESLint enforces this.
- Variables, functions and parameters are `camelCase`. Constants too (no `UPPER_CASE`). Components and types are `PascalCase`.
- Server actions return `{ ok: true, ... }` or `{ ok: false, error }` and check the signed-in admin first.
- Commits follow Conventional Commits with a scope, such as `feat(pwa): add the offline page`. A commit hook enforces it, and runs lint and typecheck.
- One branch per feature, merged into `dev` by pull request.

## Responsive design, accessibility and testing

- **Widths checked:** 300, 360, 768, 1024, 1440, 1920 and 3000 pixels, on the home page, survey form, offline page and every admin screen. No page scrolls sideways at any of them. Wide tables scroll inside their own container.
- **Touch targets** are at least 44 pixels high.
- **Accessibility:** every form control has a label, errors use `role="alert"`, status messages are announced, dialogs trap focus (Base UI), the focus ring is visible, headings are in order, and long scroll areas can be reached with the keyboard. The pages were scanned with axe-core with no violations left.
- **Installable:** the manifest, icons and service worker meet Chrome's install criteria, and offline navigation shows the offline page.

## Assumptions

- One survey is live at a time. `/survey/[id]` works for any published survey, and the home page shows resources from all surveys.
- Addresses are in the United States (the geocoder is limited to it).
- The day boundary for the daily order is UTC.
- Rate limiting in memory is enough for one service instance.
- Email goes through any SMTP server. No provider is assumed.

## Run with Docker

The database and a local mail server run in Docker for everyday work:

```bash
docker compose up -d db mailpit
npm run dev
```

To run the whole app in a container instead, set `AUTH_SECRET` and the `POSTGRES_*` values in `.env` (see `.env.example`), then:

```bash
docker compose --profile app up --build
```

The `app` profile builds the `Dockerfile`, waits for the database, applies migrations (`prisma migrate deploy`), and serves the site at http://localhost:3000. Uploaded images are kept in the `uploads` volume. Emails sent by the app (invitations) land in Mailpit at http://localhost:8025. To create the first admin, run the seed once:

```bash
docker compose --profile app exec app npx prisma db seed
```

## Deployment

Pull requests run `.github/workflows/ci.yml`: Prisma validate, Prettier, ESLint, typecheck, build and commit-message lint. Pushing to `dev` or `test` runs the same checks and then `.github/workflows/deploy.yml` deploys that branch to its Railway environment (`dev` to Development, `test` to Test).

- **Migrations** run on Railway before each deploy, from `railway.json` (`npx prisma migrate deploy`). A database that misses a migration makes pages fail with "relation does not exist", so every Railway service must use this file.
- **Seed** each new environment once to create the first admin, the starter survey and the sample categories and resources: `railway run npx prisma db seed` against that environment, or from a one-off shell on the service.
- **Secrets** live only in GitHub (one `RAILWAY_TOKEN` per GitHub environment, `RAILWAY_SERVICE` as a variable) and in Railway. `.env` is ignored by git.
- **Railway variables** each environment needs: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL` (the public URL), `UPLOAD_DIR` (a mounted volume, for example `/data/uploads`), the `SMTP_*` values, and, for analytics, `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST` (set before the build), `POSTHOG_PROJECT_ID` and `POSTHOG_PERSONAL_API_KEY`.

## Public directory

The home page (`/`) lists approved resources. Everything is decided on the server and kept in the address (`q`, `category`, `sort`, `view`, `page`, `lat`, `lng`, `near`, `more`), so any view can be shared or reloaded.

- **Only active resources.** One query function selects them, and the Read more query applies the same rule. A hidden resource cannot be listed or opened.
- **Search** matches the name, address and category, ignoring case. `%` and `_` are searched as plain characters.
- **Order.** By default a daily mix: a hash of the resource id and the UTC date, with the id as tie-breaker. It is the same all day for everyone, changes at midnight UTC, and never repeats or skips a resource across pages. Name A to Z, Name Z to A, or distance replace it.
- **My Location.** The browser is asked only when the button is pressed. The position goes into the address, rounded to about 100 metres, and is never stored. Distance is the Haversine formula in SQL, shown in miles, and can be sorted nearest or farthest first. A resource with no map position is left out of a distance listing only. A refusal, timeout or missing support shows a message and the page keeps working.
- **Open now** is worked out from the hours and time zone the respondent gave, in that time zone, including hours that run past midnight. Without both it shows nothing.

### Where each survey answer appears

The card shows what the survey's card mapping points at. Read more shows every answer, grouped under the survey's section headings, so a question an admin adds later appears there without code changes. The table describes the starter survey.

| Survey question                                                             | Card                                        | Read more |
| --------------------------------------------------------------------------- | ------------------------------------------- | --------- |
| Practice Name, Provider Name                                                | Title                                       | Yes       |
| Practice/Provider Category                                                  | Category badges                             | Yes       |
| Street Address, City, State, ZIP Code                                       | Address                                     | Yes       |
| Image                                                                       | Image (default picture when none)           | Yes       |
| Specialty, Additional Information                                           | Short description (two lines)               | Yes       |
| Main Phone Number                                                           | Phone link                                  | Yes       |
| Website                                                                     | Website link                                | Yes       |
| Office Hours (start and end day and time), Time Zone                        | Hours, and the Open now or Closed now badge | Yes       |
| Age/Age Range of Patients Served                                            | Ages served                                 | Yes       |
| Average Waiting Time                                                        | Average wait                                | Yes       |
| Provider Gender                                                             |                                             | Yes       |
| New patient questions: accepting, availability, same-day, online scheduling |                                             | Yes       |
| Insurance plans                                                             |                                             | Yes       |
| Languages                                                                   |                                             | Yes       |
| Services and capabilities                                                   |                                             | Yes       |
| Terms acknowledgement                                                       |                                             | Yes       |

## Analytics and dashboard

The dashboard (`/admin`) shows four stat cards and a bar chart of category use. Everything is filtered by a period taken from the address: `year`, `year` and `month`, or `from` and `to` days (a day or range of days wins over a year and month). Days are counted in UTC, and anything that is not understood shows all time.

**Where the numbers come from (and why).**

- **Website sessions** come from PostHog. The public home page runs `posthog-js` (page views and sessions only: no click capture, no recordings, and Do Not Track is respected). The dashboard asks PostHog’s Query API from the server with a personal API key that never reaches a browser. If PostHog is not set up or cannot be reached within 5 seconds, only that card says it is unavailable.
- **The category chart** comes from our own `AnalyticsEvent` table. When a visitor filters by a category, searches for text that matches a category name, or opens a resource (each of its categories counts), the page sends a `category_used` event to PostHog and also to a rate-limited `POST /api/events`. Reading our own table makes the chart instant, exact to the day in SQL, free of PostHog API limits, and it still works if PostHog is down. The endpoint takes only an action and category ids, looks the names up in the database, accepts same-origin requests only and allows 120 requests a minute for each address.
- **Resources, pending responses and admins** are current totals and ignore the period.

| Variable                                              | Used by         | Notes                                                                                                               |
| ----------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | the public site | Public. Read **at build time**, so set them before the build on Railway. Empty turns PostHog off.                   |
| `POSTHOG_PROJECT_ID`, `POSTHOG_PERSONAL_API_KEY`      | the dashboard   | Secret, server only. Empty shows the sessions card as unavailable.                                                  |
| `POSTHOG_API_HOST`                                    | the dashboard   | Optional. By default the API host is worked out from the public host (`us.i.posthog.com` becomes `us.posthog.com`). |
