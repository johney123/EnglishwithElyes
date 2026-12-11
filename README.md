# English with Elyes — Vercel package

- `index.html` — the whole website (all pages, 3 languages, level test, practice, booking)
- `vercel.json` — security headers
- `robots.txt` — lets search engines index the site

No build step is needed: it is a static site.

## Option 1 — GitHub + Vercel (recommended)

Every later change pushed to GitHub goes live automatically.

1. Create a repository at github.com/new, for example `english-with-elyes`.
2. Upload these files (Add file → Upload files), or let Claude push them once GitHub is connected to Claude.
3. Go to vercel.com/new → Import Git Repository → choose the repository.
   Framework preset: **Other**. No build command. Press **Deploy**.
4. The site goes live at `https://<project-name>.vercel.app`.
   Add your own domain under Project → Settings → Domains.

## Option 2 — Vercel CLI (computer with Node.js)

Open a terminal in this folder and run:

```
npx vercel --prod
```

## Before sharing the site

- **WhatsApp number and email:** on Vercel there is no dashboard database yet, so these are written into `index.html`. Search for `DEFAULT_SETTINGS` and fill in `whatsapp` (international format, e.g. +213…) and `email` — or ask Claude to do it.
- **Search engines:** once the address is final, add `<link rel="canonical" href="https://YOUR-DOMAIN/">` in the page head and submit the domain in Google Search Console.
- **Online bookings, teacher dashboard and student accounts** need a database. Open `/#admin` on the live site for the Supabase setup steps and script.
