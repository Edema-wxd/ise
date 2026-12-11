# ISE Studio

Portfolio site for ISE Studio (isestudiong.com) — jewellery, accessories,
apparel, engraved wood and 3D objects. Portfolio only: there is no cart or
checkout, and product interest routes to a custom-order inquiry.

```bash
npm install
cp .env.example .env.local   # paste your Neon connection string
npm run db:migrate
npm run dev
```

The brand system — palette, type tiers, voice, scope — is in
[AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md). Those are the source of
truth; this file only covers how the code is put together.

## Routes

| Route | File |
|---|---|
| `/` | [app/page.tsx](app/page.tsx) |
| `/collections` | [app/collections/page.tsx](app/collections/page.tsx) |
| `/collections/[collection]` | [app/collections/[collection]/page.tsx](app/collections/%5Bcollection%5D/page.tsx) |
| `/projects` | [app/projects/page.tsx](app/projects/page.tsx) |
| `/projects/[slug]` | [app/projects/[slug]/page.tsx](app/projects/%5Bslug%5D/page.tsx) |
| `/events` | [app/events/page.tsx](app/events/page.tsx) |
| `/contact` | [app/contact/page.tsx](app/contact/page.tsx) |

Every page route prerenders as static HTML; `/api/uploadthing` is the one
dynamic route. The only client components are the header (for `aria-current`
on the active section) and the inquiry form.

Note the product lines are called **collections** throughout — route, copy and
data model. CLAUDE.md and the SOW still say "Products"; those should be
updated to match, or this renamed back.

## Content

Content lives in Postgres and the pages are templates over the readers in
[lib/content.ts](lib/content.ts) — `getCollections()`, `getProjects()`,
`getEvents()`, `getSite()`, `getNav()`, `getCopy()`. Adding a collection or a
project means adding an entry in the studio; no new route, and
[app/sitemap.ts](app/sitemap.ts) picks it up.

Each reader is a `use cache` scope tagged by what it reads
(`content:collection`, `content:settings:copy`, …), so the public pages still
prerender and a publish invalidates only the tags it touched. Each also sets
its lifetime: `days` when the database answered, `minutes` when it fell back
to the seed, so an outage cannot pin placeholder text on the site for long.
`draftMode()` is readable inside those scopes, which is how preview shows
drafts on the real URLs without making the public pages dynamic.

[lib/content-seed.ts](lib/content-seed.ts) holds the initial copy. It is what
`npm run db:seed` writes into the database, and the fallback the readers use
when `DATABASE_URL` is unset or Postgres cannot be reached — so a checkout
with no env still renders a complete site. Once the database is seeded,
editing that file changes nothing.

### Editing collections, projects and events

The studio edits three kinds of content, each with a list and an editor:

| Kind | List | Editor fields |
|---|---|---|
| Collections | [/studio/collections](app/studio/collections/page.tsx) | name, web address, summary, intro, tone, lead photo, pieces (with photo lists) |
| Projects | [/studio/projects](app/studio/projects/page.tsx) | title, web address, year, role, summary, lead photo, story sections |
| Events | [/studio/events](app/studio/events/page.tsx) | name, venue, year, note, photo |

Each list creates, reorders, deletes and restores entries; each entry is
edited at `/studio/<kind>/<id>`.

- **One implementation.** The pages, the actions and the editor frame are
  written once ([app/studio/entry-pages.tsx](app/studio/entry-pages.tsx),
  [app/studio/actions.ts](app/studio/actions.ts),
  [app/studio/entry-editor.tsx](app/studio/entry-editor.tsx)). A kind is a
  spec in [lib/studio/kinds/](lib/studio/kinds/) (its draft shape and what it
  needs to save and to publish) plus an editor with its fields.
- **Drafts and publishing.** Edits save as a draft that only the studio sees.
  *Publish* copies the draft to the live site; *Unpublish* takes it off;
  *Discard unpublished edits* resets the draft to what is live. A draft may be
  half-written, but publishing runs the same check the public reader applies,
  so nothing that publishes can vanish from the site as malformed.
- **History.** Every save, publish, unpublish, discard, delete and restore
  writes a `content_revisions` row with who did it, in the same statement as
  the change. Any earlier version can be loaded back into the draft.
- **Web addresses.** Collections and projects have pages. Changing a live
  one's address takes effect on publish; until then the live page stays
  where it is. An address stays reserved while any draft, live version or
  deleted copy of that kind uses it, so two entries can never be served at
  one URL. Events have no page of their own: they are listed on `/events`,
  and their key is set from the name once, at creation.
- **Two people at once.** Each save carries the version it was edited from;
  if someone saved in between, the save is refused rather than overwriting
  them. Reordering is not versioned, but each move is recorded in the
  history (db/005).
- **Access.** Every page and every action checks the session and the
  `STUDIO_EMAILS` allowlist against `neon_auth.user` — see
  [lib/studio/session.ts](lib/studio/session.ts). `STUDIO_EMAILS` must be set
  in the app's environment.
- **Cache.** Publish, unpublish, reorder, delete and restore call `updateTag`
  for the kind's tag (`content:collection`, `content:project`,
  `content:event`), so the public pages show the change on the next request.
  Saving a draft touches nothing public.

**Settings** (`/studio/settings`) edits the three site-wide rows: site details
(name, address, tagline, email, Instagram), the header and footer menu, and
page copy: every page's heading, introduction and search description, the
custom-orders side text and commission steps, the order prompt on collection
pages, the footer prompt and the page-not-found text. Same draft, publish, discard and history as the content editors, and
the same version check. Publishing needs every field filled, so the live site
never quietly falls back to built-in text for a blank line; it calls
`updateTag` for `content:settings:site|nav|copy`. The logo is not editable here:
it is the client's mark, supplied as a file.

**Preview.** Each editor has *Preview the saved draft*, which opens the
public page with every saved draft showing, through
[app/api/preview/route.ts](app/api/preview/route.ts). That turns on Next's
draft mode, only for a studio account: with it on, the readers serve drafts,
so the cookie is a key to unpublished work. A bar across the top of every
previewed page says so and exits back to the live version; signing out also
ends it. It shows saved drafts, not unsaved edits, and a preview ends at the
next deploy (the cookie is regenerated per build).

**Inbox** (`/studio`) lists what came through the custom-orders form, open
ones first: filter by status and type, mark new, read or replied, archive,
keep internal notes, delete, and download the current view as CSV. The
number of new inquiries shows beside Inbox in the studio nav. It needs
`db/004`.

**Photos** (`/studio/photos`) lists files on UploadThing that nothing uses any
more (no draft, live version, setting or history version from the last 90
days points at them, and they are over a day old) and removes them on
confirm.

**The seed copy is placeholder.** It is written to the brand voice and to the
right length for each slot, but no claim in it is client-approved. Replace it
from Discovery before launch.

## Database

Neon (serverless Postgres) over HTTP via `@neondatabase/serverless` — no
connection pool to manage. Migrations are re-runnable; apply them with
`npm run db:migrate`, then `npm run db:seed` on a fresh database.

| Schema | Holds |
|---|---|
| [db/001_inquiries.sql](db/001_inquiries.sql) | `inquiries` — the custom-orders form |
| [db/002_content.sql](db/002_content.sql) | `content_entries`, `settings`, `content_revisions` — editable content |
| [db/003_inquiry_delivery.sql](db/003_inquiry_delivery.sql) | `inquiry_attempts` for rate limiting, and `inquiries.notified_at` for the digest |
| [db/004_inquiry_status.sql](db/004_inquiry_status.sql) | `inquiries.status`, `notes`, `updated_at`, for working the inbox |
| [db/005_revision_move.sql](db/005_revision_move.sql) | allows the `move` action in `content_revisions` |

Content is one JSON document per entry rather than normalised tables, with
`draft` and `published` columns side by side. Publishing is then a column copy,
and a collection's pieces travel with their parent instead of needing their own
rows and their own reconciliation at publish time. `content_revisions` is
append-only, for history and rollback. Delete is soft (`deleted_at`).

- Client: [lib/db.ts](lib/db.ts). Returns `null` when `DATABASE_URL` is unset.
- Write path for inquiries: [app/contact/actions.ts](app/contact/actions.ts).
- Read path for content: [lib/content.ts](lib/content.ts).

`DATABASE_URL` goes in `.env.local` (gitignored) locally and in the host's
environment in production. If it is missing, or a query fails, nothing claims
otherwise: the inquiry form shows the studio's email address, the content
readers fall back to the seed, and both log the reason server-side. The site
keeps serving either way.

The studio works the inbox at [/studio](app/studio/page.tsx), reading and
writing `inquiries` directly. The form is rate limited and an hourly digest
announces new rows; see Neon below.

## Media

Images are hosted on UploadThing and rendered through `next/image`. The only
images committed are the brand mark, the favicon set and the link preview
(see Brand below).

Each collection holds its **pieces** (the things it makes), and each piece
takes a list of `photos`, shown as a swipeable row when there are several.
Collections, projects and events take one optional `image`. All of them hold
UploadThing URLs. Where one is absent, `ImageSlot` renders the studio motif
at the same aspect ratio, labelled "Photography to come" — so dropping a URL
in swaps the photograph in without the layout shifting. See
[public/photography/README.md](public/photography/README.md) for the workflow.

Photos are uploaded from the studio editors. Every lead-photo field has an
upload button; each piece takes several photos at once; and **New pieces
from photos** turns a batch of photos into one piece each, named from the
file, so a whole collection can go in at once and be filled in after. Drag
and drop works on all of them. An upload only puts the URL into the draft:
save and publish as usual. Pasting a link by hand still works.

- **Access.** [app/api/uploadthing/core.ts](app/api/uploadthing/core.ts)
  runs `getStudioAccess()` (session plus `STUDIO_EMAILS`) before UploadThing
  hands out an upload URL, and answers 403 otherwise. It fails closed.
- **What it takes.** JPEG, PNG or WebP, up to 16 MB, 40 at a time. HEIC is
  refused with a message, because `next/image` cannot resize it and most
  browsers cannot show it. The rules live in
  [lib/studio/photos.ts](lib/studio/photos.ts) and the route; keep them in
  step.
- **Alt text is required** on every piece photo before the collection can
  publish. Lead photos take theirs from the entry's name.
- **Removing a photo** from a piece takes it off the site, not off
  UploadThing: older revisions may still point at it. Clear unused files from
  the UploadThing dashboard if storage matters.
- `UPLOADTHING_TOKEN` must be set in the app's environment for uploads to
  work. `UPLOADTHING_APP_ID` pins [next.config.mjs](next.config.mjs) to your
  own `<APP_ID>.ufs.sh` subdomain; unset, any `*.ufs.sh` host is allowed,
  which should be narrowed in production.

## Design

Tokens are in [app/globals.css](app/globals.css): six brand colors, a type
scale topping out at 48pt display, and the band/gutter rhythm. Components
reference tokens by name and never a literal hex, so swapping the swatch for
the client's exact values is a one-file edit.

The motif pattern in [components/motif-field.tsx](components/motif-field.tsx)
abstracts what the studio makes — a mask, a maker's hand, a wire coil, a woven
lattice, a set stone, wood grain. It is a tiling CSS mask, so it takes its
colour from a palette token and fills any box. The geometry is generated by
[scripts/build-motif-block.py](scripts/build-motif-block.py); edit it there and
re-run the script rather than hand-editing the data URI in the CSS.

`ImageSlot` is the same pattern standing in for a photograph that has not been
delivered, labelled so the gap is visible rather than silent. Swap it for
`next/image` as the galleries arrive; the layouts are already sized for the
aspect ratios it uses.

## Before launch

- **Fonts.** Feneon Single and Kinesis Pro 3 are licensed and not in the repo;
  [app/layout.tsx](app/layout.tsx) loads open substitutes chosen against what
  the real faces do, and documents the swap. Space Grotesk is the real brand
  face already. Note that the brand sheet calls for a grotesk sans in the body
  tier, but Kinesis Pro is a serif — the substitute follows the typeface, not
  the sheet. Worth confirming which was intended.
- **Logo.** The client's plain mark is in the header. The "studio" lockup
  has not been delivered yet; see [public/brand/README.md](public/brand/README.md).
- **Palette.** Hex values are read from the brand swatch; confirm exact values.
- **Contact form.** Rate limited, and the hourly digest needs
  `STUDIO_WEBHOOK_URL` set on the Function to tell the studio about new
  inquiries.
- **Link preview.** [app/opengraph-image.png](app/opengraph-image.png) is a
  capture of the home page with placeholder copy and no photography. Replace
  it once the real hero is in.
- **Uploads.** `UPLOADTHING_TOKEN` and `UPLOADTHING_APP_ID` are set on Vercel.
  Still to do: a first real upload from the studio, once signed in.
- **Analytics and hosting.** Still outstanding.
- **Dependency advisories.** Next is on 16.4.6 (pinned to the 16.4 line with
  `~`), past every Next advisory through 16.4.4. `npm audit` still reports
  `better-auth` (critical) and `zod` (high) inside the `@neondatabase/auth`
  beta, and `effect` (high) inside `uploadthing`. All need upstream releases;
  the automatic fixes are a major-version jump for Neon Auth and a downgrade
  of `uploadthing` to v6.

## Neon

The site runs on three Neon services, all on the branch named in `NEON_BRANCH`,
all declared in `neon.ts`:

| Service | What uses it |
| --- | --- |
| Lakebase Postgres | the `inquiries` table behind the custom-orders form (`lib/db.ts`, `app/contact/actions.ts`) |
| Auth (Managed Better Auth) | sign-in for `/studio` (`lib/auth/server.ts`, `proxy.ts`) |
| Functions | `functions/inquiries.ts`: the hourly digest of new inquiries. Its GET feed is no longer used; the inbox reads the table directly |

Setup in a fresh checkout:

```bash
neon env pull                        # writes the Neon-managed vars into .env.local
# then fill in the two "ours" blocks at the bottom of .env.example
npm run db:migrate                   # applies db/*.sql
neon deploy --env .env.local         # applies neon.ts and deploys the function
npm run dev
```

Neon Auth is optional at build time. With `NEON_AUTH_BASE_URL` or
`NEON_AUTH_COOKIE_SECRET` unset, the portfolio still builds and serves;
`/studio` redirects to sign-in, `/auth/sign-in` says sign-in is not set up,
and `/api/auth/*` answers 503. Set both on the host before building, since the
sign-in page is prerendered.

The custom-orders form is capped per caller and site-wide (`lib/rate-limit.ts`,
counters in `inquiry_attempts`). An hourly Function Trigger POSTs to
`/digest` on the inquiries function, which hands every row the studio has not
seen to `STUDIO_WEBHOOK_URL` and stamps `inquiries.notified_at` only once that
destination answers 2xx — a destination that is down means the next tick
retries rather than dropping the inquiry. With no destination configured the
digest says so and leaves the rows pending.

A studio account is created in the Neon console (Auth > Users), or with the
Auth API, and then added to `STUDIO_EMAILS` in the app's environment (comma
separated, then redeploy). Being signed in is not enough: every studio page
and action checks that allowlist against `neon_auth.user`, so an account that
is not listed cannot open the inbox or the editors.

Before launch: add the production origin to `STUDIO_ORIGINS`, register it with
`neon neon-auth domain add https://isestudiong.com`, and move Auth off the
shared SMTP sender (https://neon.com/docs/auth/production-checklist.md).
