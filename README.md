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
assets/js/data.js   ← ALL CONTENT LIVES HERE. Site config, treks, reviews, FAQs.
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
