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
