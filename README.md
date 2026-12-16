# English with Elyes

Live site: **https://english-with-elyes.vercel.app**

- `index.html` — the whole website (all pages, 3 languages, level test, practice, booking)
- `vercel.json` — security headers
- `robots.txt` and `sitemap.xml` — let search engines find and index the site

No build step is needed: it is a static site. The repository is linked to the Vercel project
`english-with-elyes`, so every change pushed to the `main` branch goes live automatically
within a few seconds.

## Before sharing the site

- **WhatsApp number and email** (currently +213 799 31 95 93 and djoudadilies@gmail.com): there is
  no dashboard database yet, so these are written into `index.html`. To change them, search for
  `DEFAULT_SETTINGS` and edit `whatsapp` (international format, e.g. +213…) and `email` — or ask
  Claude to do it.
- **Prices and payment methods:** also in `index.html`. Search for `PLANS` (`priceDZD` in dinars,
  `priceIntl` in US dollars) and `PAY_METHODS` (BaridiMob / CCP, cash, PayPal) — or ask Claude.
- **Search engines:** submit the site in Google Search Console and add `sitemap.xml` there.
- **Own domain:** add it in Vercel under Project → Settings → Domains, then change the address in
  the `canonical` and `og:url` tags of `index.html`, in `robots.txt` and in `sitemap.xml`.
- **Online bookings and the teacher dashboard** use a Supabase database (the project URL and
  public key are in `CONFIG` near the top of the script in `index.html`). It stores booking requests
  and messages only, no student records. Sign in at `/#admin` with the administrator account.
  The database script and setup steps are on that page, under "Go live".

## Spam check for the booking and contact forms (Cloudflare Turnstile)

Ready but switched off until the keys exist. To switch it on:

1. In Cloudflare (free account) → Turnstile → Add widget, hostname `english-with-elyes.vercel.app`.
   It gives a **site key** (public) and a **secret key**.
2. In Vercel → Project → Settings → Environment Variables (Production), add
   `TURNSTILE_SECRET_KEY` (the Turnstile secret key) and `SUPABASE_SECRET_KEY`
   (Supabase → Settings → API Keys → a secret key, `sb_secret_…`).
3. Put the site key in `CONFIG.turnstileSiteKey` in `index.html` and publish. Forms then send
   through `api/submit.js`, which checks Turnstile before saving.
4. Once a test booking arrives, stop direct saving from browsers, in Supabase → SQL Editor:
   `drop policy if exists "visitors can send requests" on public.private_docs; revoke insert on public.private_docs from anon;`
   (Running the dashboard's "Go live" database script again would undo this step.)

## Visitor statistics

Vercel Web Analytics is on (Project → Analytics). It uses no cookies. Because the site's pages are
`#` addresses inside one page, it counts visits, sources and countries, not individual pages.

