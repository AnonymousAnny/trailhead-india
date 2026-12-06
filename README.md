# Trailhead India — D2C trek booking site

A static website for an independent trek planner and trek lead in India. Customers browse planned
treks, pick a departure and book a seat directly. Companies and institutions have their own enquiry
page. Everything runs on free hosting with no build step.

- **No framework, no build, no dependencies.** Plain HTML, CSS and JavaScript.
- **Bookings go straight to your phone** as a pre-filled WhatsApp message, with an email fallback.
- **Hosts on GitHub Pages** for free, from the `main` branch.

---

## ⚠️ Before you publish — replace the sample details

Everything below is placeholder or sample content. Open **`assets/js/data.js`** and edit the `SITE`
object. This is the only file you must change.

| What | Where | Current value |
|---|---|---|
| Your name | `SITE.lead.name` | `"Arjun Mehra"` |
| Your role line | `SITE.lead.role`, `SITE.lead.line` | IFMGA / 9 seasons |
| WhatsApp + phone number | `SITE.phone` (digits only, with country code) and `SITE.phoneDisplay` | `919876543210` |
| Email | `SITE.email` | `hello@trailheadindia.in` |
| Instagram | `SITE.instagram` | empty profile URL |
| Base town | `SITE.base` | `Manali, Himachal Pradesh` |
| GST number | `SITE.gst` | placeholder GSTIN |
| Brand name | `SITE.brand`, `SITE.brandSuffix` | `Trailhead` / `India` |

The phone number appears in three pages of body copy as well as `data.js`. Once you have changed the
number in `data.js`, search the HTML files for `919876543210` and `+91 98765 43210` and replace those
too. The browser console warns you while the placeholder number is still in use.

**The treks are sample content.** Seven real routes are filled in with realistic sample prices,
dates, seat counts and itineraries so the site looks and behaves like the finished thing. Replace the
`TREKS` array with the departures you are actually running. Copy the shape of an existing entry —
`id`, `name`, `days`, `price`, `batches` and the rest are all that the pages need.

If these are motorcycle rides rather than treks, rename the routes in `TREKS` and adjust the copy on
the home page and the two `eyebrow` labels. The layout does not care.

---

## Run it locally

Any static file server works. With Python:

```bash
python -m http.server 8000
```

Then open <http://127.0.0.1:8000>. Opening `index.html` directly from disk also works, except that the
filter chips and booking page are happier over HTTP.

---

## How booking works

There is no server and no database, which is what keeps this free to run. The flow is:

1. Customer picks a trek, a departure date and a number of travellers.
2. They fill in name, email, phone, city and an emergency contact.
3. On **Confirm booking** the site creates a reference (like `TRH-261206-K4P2`) and opens WhatsApp
   with the whole booking already written out, addressed to your number.
4. They send it. You reply with payment details.

This works on every phone, costs nothing, and needs no account anywhere. References are also stored
in the customer's browser so `bookings.html` can list them again.

### Optional: get bookings by email too

If you would rather have a copy land in your inbox automatically:

1. Create a free form at [formspree.io](https://formspree.io) (free tier is 50 submissions a month).
2. Copy its endpoint, which looks like `https://formspree.io/f/abcdwxyz`.
3. Paste it into `SITE.formspreeEndpoint` in `assets/js/data.js`.
4. Redeploy.

Every booking and B2B enquiry is then also posted there and emailed to you. The WhatsApp flow still
works, so a submission is never lost if the form service is down or your free quota runs out.

---

## Adding and editing treks — the admin panel

You do not have to hand-edit `data.js` and push. Open **`/admin.html`** on your live site
(`https://<you>.github.io/trailhead-india/admin.html`) and use the panel:

- **Treks** — pick one on the left, edit any field, press *Save trek*. Add new ones with **+**,
  delete with *Delete*.
- **Site** — phone, email, brand, the lead's name, the Formspree endpoint.
- **Reviews & FAQ** — raw JSON, editable in place.
- **Publish** — press it, check the summary, then *Commit to GitHub*. The panel regenerates
  `assets/js/data.js` and commits it through the GitHub API. Pages rebuilds in about a minute.

Everything you type is held in that browser until you publish, so an accidental refresh does not
lose work.

### One-time setup: a token so it can publish

1. On GitHub go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens
   → Generate new token**.
2. *Repository access*: **Only select repositories** → `trailhead-india`.
3. *Permissions → Repository permissions → Contents*: **Read and write**. Nothing else is needed.
4. Set an expiry you are comfortable with (90 days is sensible), generate it, and paste it into
   **GitHub & AI keys** in the panel.

The token is saved in that browser's `localStorage` only. It is never written into the repo, never
in your site's HTML, and never sent anywhere except `api.github.com`. Press *Forget token* on a
shared computer, and revoke it on GitHub if you ever paste it somewhere it should not be.

### Drafting a trek with AI

The trek editor has a **Draft this with AI** box. Paste rough notes — a WhatsApp message to yourself,
a price list, notes from the trail — press the button, and the form fills itself. You then read it,
fix what is wrong, and save. It never publishes on its own.

There are two ways to power it:

**1. With an API key (one-time, free).** Add a key under **GitHub & AI keys**. Presets are included
for:

| Preset | Free tier | Notes |
|---|---|---|
| Groq | 1,000 requests/day | Default. Fast, OpenAI-compatible. |
| Google Gemini | Free tier in AI Studio | Uses its OpenAI-compatible endpoint. |
| OpenRouter | Free models available | Good for trying other models. |
| Z.ai (GLM) | Low cost | OpenAI-compatible. |
| Custom | — | Any OpenAI-compatible chat completions URL. |

All four allow direct browser calls, which is what makes this work with no server. If a provider ever
stops allowing it, the panel says so and the next method still works.

**2. With no key at all.** Press **Copy prompt for any AI chat**, paste it into ChatGPT, Gemini,
Claude or whatever you already use, then paste the JSON it returns into **Paste JSON instead**.
Identical result, no accounts, no cost. This is the honest fallback if you would rather not have an
API key in a browser at all.

### If you would rather not give the browser a token

Press **Download file** instead. You get a fresh `data.js`; drop it into `assets/js/`, commit and
push. Same result, no credentials involved.

### What the panel will not do

It blocks publishing while obvious problems exist — a missing price, no itinerary, duplicate trek
ids, open seats above total seats, or the placeholder WhatsApp number still in place. Fix the message
it gives you and press Publish again.

It does not upload photos. Save the image to `assets/img/` through GitHub's web interface, then put
its path (`assets/img/your-photo.jpg`) in the trek's *Photo path* field.

## Accounts, roles and who can open the admin panel

Accounts are **optional to run** and **off by default**. The site works without them: guests book,
bookings are kept on their device, and the admin panel opens with your GitHub token. Turning them on
adds real sign-in, bookings that follow a traveller across devices, and a proper admin role.

They need an identity store, which a static site cannot provide on its own — GitHub Pages serves
files and nothing else. The free option used here is [Supabase](https://supabase.com) (free tier, no
card): email/password auth plus a Postgres database with row-level security.

### Turning accounts on (about five minutes, once)

1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**, paste the whole of **`supabase/schema.sql`**, press **Run**. That
   creates the `profiles` and `bookings` tables, the trigger that makes a profile on sign-up, and the
   security policies.
3. **Project Settings → API** (or **Data API**) — copy the **project URL** and the **publishable
   key** (`sb_publishable_…`, or the legacy *anon* key).
4. Open `/admin.html`, unlock it, go to **Site → Details & contact**, paste both into the two
   *Accounts* fields, press **Save details**, then **Publish**.
5. Sign up once on `/login.html` with the email you want as admin, then run the `update` statement at
   the bottom of `schema.sql` (it is commented out — uncomment it and put your email in).

Reload the site: the header now shows *Sign in*, `/login.html` works, and `/admin.html` asks you to
sign in rather than for a token.

If you would rather not use Supabase, leave the two fields empty. Nothing else changes and nothing
breaks.

### What is actually enforced

It matters which part of this is real security and which is convenience:

| Layer | Enforced by | Can a determined visitor get past it? |
|---|---|---|
| Publishing changes | Your GitHub token — the panel verifies the token can write to the repo before it will open | No. Without the token there is no write path at all. |
| Seeing other people's bookings | Supabase row-level security, in Postgres | No. A customer's token can only ever select their own rows. |
| Becoming an admin | The `role` column, which the browser is not granted permission to update | No. `grant update (full_name, phone)` excludes `role`. |
| The admin panel *screen* | A check in JavaScript before it renders | Yes — someone could edit the JS and see the editor. It is empty of data and cannot save anything, because the two rows above still apply. |

That last row is worth being clear about: **a UI gate is not a security boundary on a static site.**
The boundary is the token and the database policies. The gate stops casual visitors, search engines
and your own customers from wandering in; it is not what protects your data.

### What a customer gets

- Sign up, sign in, sign out, forgotten-password email.
- Bookings made while signed in are stored against their account and shown on `/bookings.html` on
  any device.
- Booking **without** an account still works exactly as before.

The booking still goes to you on WhatsApp. The database is the record of the reservation, not the
delivery mechanism.

## Publish on GitHub Pages

The site is deployed from the `main` branch, so there is nothing to build.

### First time

```bash
git init -b main
git add .
git commit -m "Trek booking site"
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

Then either:

**With the GitHub CLI** (fastest):

```bash
gh repo create <repo-name> --public --source=. --remote=origin --push
gh api --method POST repos/<your-username>/<repo-name>/pages \
  -f 'source[branch]=main' -f 'source[path]=/'
```

**Or in the browser:** create the repository, push, then go to **Settings → Pages**, set
*Source* to **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.

Your site appears at `https://<your-username>.github.io/<repo-name>/` within a minute or two. The
first deploy sometimes takes five.

### Updating it later

```bash
git add -A
git commit -m "Update departures"
git push
```

GitHub Pages redeploys on its own.

### Custom domain

Buy a domain, add a file called `CNAME` in the project root containing just the domain, and point a
`CNAME` DNS record at `<your-username>.github.io`. Then enable HTTPS in **Settings → Pages**. This is
the one part that is not free — a `.in` domain is usually ₹500–900 a year.

---

## What is in here

```
index.html          Home: hero, how booking works, next departures, safety, reviews, FAQ, B2B strip
treks.html          Full catalogue with state / difficulty / length filters and sorting
trek.html           One trek, rendered from the URL (?id=hampta-pass): itinerary, inclusions, dates
book.html           Three-step booking: departure → details → confirm → WhatsApp
bookings.html       Bookings saved in this browser, by reference
b2b.html            Corporate, college, trade and private-departure enquiries
about.html          The lead, the safety system, how the trips are run
404.html            Not-found page
admin.html          Admin panel: edit, draft with AI, publish to GitHub (not indexed, gated)
login.html          Sign in / create account
assets/js/data.js   ← ALL CONTENT LIVES HERE. Site config, treks, reviews, FAQs.
assets/js/admin.js  Admin panel logic: access gate, load, validate, serialise, commit, AI drafting
assets/js/auth.js   Account wrapper over Supabase (loads the SDK only when configured)
assets/js/login.js  Sign-in / sign-up page logic
assets/css/admin.css Admin-only styles
supabase/schema.sql Database tables, roles and row-level security — paste into Supabase once
assets/js/app.js    Rendering, filters, booking logic, message building
assets/css/style.css Design system
assets/img/         Photography
.nojekyll           Tells GitHub Pages to serve the files as-is
```

## The free stack

| Piece | Tool | Cost |
|---|---|---|
| Hosting | GitHub Pages | Free |
| TLS certificate | GitHub Pages | Free |
| Fonts | Google Fonts (Fraunces, Inter) | Free |
| Booking delivery | WhatsApp deep links | Free |
| Optional form backend | Formspree free tier | Free, 50/month |
| Photography | AI-generated for this build — replace with your own photos | — |

Photography is the one thing worth replacing with your own. Real photos of your own groups will sell
treks far better than anything generated. Drop them into `assets/img/` keeping the same file names,
or change the `image` path on each trek.

## Honest limitations

- **No payment collection.** You take the advance manually by UPI or transfer after the confirmation
  call. Adding Razorpay or Instamojo means a small server or a paid plan, which is why it is not here.
- **No admin panel.** Seats and dates are edited in `data.js` and pushed. That takes about a minute
  and keeps the whole thing free.
- **Bookings are not stored on a server.** WhatsApp (or your Formspree inbox) is the record. The
  `bookings.html` page is a convenience for the customer's device only.
- **`data.js` prices are samples**, not quotes. Check them against your own costs before publishing.
