This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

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
- **Seed** each new environment once to create the first admin: `railway run npx prisma db seed` against that environment, or from a one-off shell on the service.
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
