---
name: elyes-site-change
description: >-
  Make any change to the English with Elyes website (index.html, the single-file site live at english-with-elyes.vercel.app) safely, from finding the right place to edit, through keeping English, French and Arabic in step, to checking it in a browser and putting it live. Use this whenever the user asks to change, add, remove, fix, translate, restyle or update anything on the site, even small things: a price, a course, a FAQ, a heading, a button, the WhatsApp number or email, a page, the menu, colours, the mobile layout, practice quizzes, the level test, the booking form, SEO tags, the domain. Use it even when they don't say "website" or "index.html" (for example "the group lesson should cost 1000 DA now" or "add a FAQ about refunds"), and when they only describe how the site looks to them, such as colours, buttons, text size or spacing that looks wrong on their phone or laptop.
---

# Changing the English with Elyes website

The whole site is one file, `index.html` (about 400 KB, no build step), plus `vercel.json`,
`robots.txt`, `sitemap.xml` and `og-image.png`. A commit that reaches `main` is live within seconds.
The site owner is a teacher, not a developer: they care about what visitors see, in all three
languages, on a phone. Everything below serves that.

The work has five steps: **find**, **check the dashboard**, **edit in three languages**, **test**,
**publish and report**. Don't skip the dashboard check or the test; they're where this site
quietly goes wrong.

## 1. Find where the thing lives

Don't read the file top to bottom: many lines are over 1,000 characters long. Search instead:

```bash
grep -n "^const [A-Z_]* *=" index.html                         # data blocks (content, settings, practice)
grep -n '^V\.[a-z]* *=\|^V\["[a-z-]*"\] *=' index.html          # pages
grep -n '"pricing\.' index.html | cut -c1-200                   # interface texts under a prefix
sed -n 600,605p index.html | cut -c1-400                        # look at a few lines without the flood
```

| What the user wants to change | Where it lives |
|---|---|
| Any interface text (headings, buttons, labels, messages) | `const T = {…}`: `"key":["English","Français","العربية"]`, used as `t("key")` |
| Courses | `COURSES`; course names and descriptions are *also* in the JSON-LD block in `<head>` (`hasOfferCatalog`) |
| Prices, packages | `PLANS` (`priceDZD` in dinars, `priceIntl` in US dollars); payment methods in `PAY_METHODS` |
| FAQs, free lessons | `FAQS`, `RESOURCES` |
| WhatsApp, email, Instagram, story, in-person/city | `DEFAULT_SETTINGS`; the email and phone are *also* in the JSON-LD (`email`, `telephone`) |
| Home page courses and their order | `HOME_COURSES` |
| About, method, parents, privacy sections | `VALUES`, `METHODS`, `FLOW`, `KIDS_HOW`, `KIDS_SAFE`, `PRIVACY`, `WHY` |
| Practice games, level test | `WORDS`, `EXPRESSIONS`, `DECKS`, `QUIZZES`, `PAIRS`, `UNSCRAMBLE`, `FIXES`, `TOPICS`, `TEST`, `LEVELS`, `PASSAGES` … |
| A page's layout | `V.<page> = { html(r), mount(r), title(), desc() }`; the page is reached at `#<page>` |
| Menu, header, footer, WhatsApp button | `NAV` and `renderShell()` |
| A button's behaviour | the element has `data-act="x"`, its code is `A.x` (or `A["x"]`) |
| Colours, fonts, spacing | the `<style>` block; colours are CSS variables in `:root` (`--blue`, `--yellow`, …) |
| Share previews, search engines | `<head>` meta tags (`description`, `og:*`, `twitter:*`), JSON-LD, `robots.txt`, `sitemap.xml` |
| Own domain | `canonical`, `og:url`, `og:image`, `twitter:image`, JSON-LD `url`, `robots.txt`, `sitemap.xml` |

Two copies people forget: the JSON-LD in `<head>` (what Google shows) and the plain HTML inside
`<main>` right after `<body>` (the home page for search engines and visitors without JavaScript;
the script replaces it on load). If you change the home headline, a course list, the email or the
phone, update those copies too, or search results will disagree with the site. `grep -c` the old
value afterwards: it should be 0 unless a copy is intentionally kept.

If a change also makes `README.md` wrong (it tells the owner where prices and contact details
live), update it.

## 2. Check the dashboard before changing content

The site has a teacher dashboard (`/#admin`, Supabase database). For **courses, plans, faqs,
resources, testimonials, quals** and **site settings**, an edit saved in the dashboard replaces
the matching item in `index.html` field by field (same collection and `id`). So changing a price
in `index.html` does nothing on the live site if that plan was edited in the dashboard: the user
sees no change and thinks you failed. Check first:

```bash
python3 .claude/skills/elyes-site-change/scripts/dashboard_edits.py index.html
```

It's read-only and uses the site's public key. If the item you're about to change is listed with
the field you're changing:

- Still make the change in `index.html` (it's the fallback and the starting point for new installs).
- Tell the user plainly that the dashboard version is what visitors see, and that they need to change
  it in the dashboard too: `/#admin` → the tab (Courses, Pricing, FAQs, Resources, Site settings) →
  edit the item, or use "Restore the original version" on it so the site falls back to `index.html`.
- Don't write to the database yourself. It's the owner's live data, writes need their admin login,
  and there's no undo.

If the script can't reach the database, say that the change might be hidden by a dashboard edit
rather than promising it's live.

Interface texts (`T`), practice content, page layouts and styles are never overridden by the dashboard.

## 3. Edit, in all three languages

The site is English (`en`), French (`fr`) and Arabic (`ar`, right-to-left). A text missing in one
language shows the English (content) or the raw key (interface) to that visitor, so **every text you
add or change needs all three versions**, in the same order:

- Interface text in `T`: `"section.name":["English","Français","العربية"]`.
  Choose a key that follows its neighbours' prefix (`pricing.`, `book.`, `home.` …).
- Content: `{en:"…",fr:"…",ar:"…"}`; lists are `{en:["…"],fr:["…"],ar:["…"]}`.
- In page code, show text with `t("key")` or `L(obj)` and always pass it through `esc()` inside
  HTML templates; content can come from the dashboard, so unescaped text could break the page.

Write the French and Arabic yourself, natural and in the tone of the texts around them (warm,
simple, "vous" in French, Modern Standard Arabic that Algerian families read easily). Keep brand and
product names as they are: English with Elyes, BaridiMob, CCP, PayPal, IELTS, WhatsApp. Numbers,
prices and phone numbers stay in Western digits in all languages, as elsewhere on the site.
Don't change a translation the user didn't ask about.

Right-to-left: the layout flips by itself because `<html dir="rtl">` is set for Arabic. Keep it that way:

- Use logical CSS (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `text-align:start`)
  rather than `left`/`right`.
- Wrap phone numbers, emails, handles and URLs in `<span class="ltr">` so they don't scramble in Arabic.
- Arrows and direction icons get the `flipx` class (`ic("arrow", "flipx")`).

When editing, use `old_string` snippets short enough to be unique but long enough to be safe;
lines are long, so a snippet of 40 to 100 characters from inside the line usually works. Match the
surrounding code style (compact one-line objects, double quotes). Make only the change asked for:
no reformatting, no "while I'm here" rewrites; a small diff is easy for the owner to review and undo.

## 4. Test in a real browser

```bash
node .claude/skills/elyes-site-change/scripts/check_site.js .
```

It takes about a minute. It checks that the script compiles, that the head data and `vercel.json`
are valid JSON, that every `T` text has three versions and every `{en,fr,ar}` text is complete, then
opens all 14 pages in English, French and Arabic at desktop (1280px), tablet (1024px) and phone
(390px) widths. The phone visits from Algeria, so it sees prices in dinars; the others see dollars.
It reports script errors, missing translation keys, pages that fall through to "not found", pages
without a heading, sideways scrolling on phones and tablets (naming the element that's too wide),
text cut off inside its box, and Arabic not being right-to-left. Exit code 0 means no problems.
Use `--routes pricing,contact` to re-check only the pages you touched while fixing, then run the
full check once at the end.

- Fix every problem it reports, then run it again. If a problem was already there before your change,
  say so to the user instead of fixing it silently.
- For anything visual (layout, styles, a new section, long translated text), take screenshots of the
  pages you touched and look at them, phone and desktop, in Arabic as well as English:
  `node …/check_site.js . --routes pricing,home --shots <scratch dir>`. Read the PNGs: overlapping,
  cut-off or squashed text is the most common real bug on this site and no script catches all of it.
- `--online` loads the real database too, to see what visitors will see with the dashboard edits
  applied (needs network access to Supabase).
- Forms (booking, contact) save to the live database. Don't submit them while testing.

## 5. Publish and report

A commit on `main` is live within seconds. The owner's standing rule: **always ask before anything
goes live.** That holds even when the request itself says "publish", "make it live" or "update the
site": those words say what they want in the end, not that they've seen and approved this exact
change. Visitors and students see the site straight away, so the owner wants the last look.

1. Commit on a working branch, never on `main` (use the branch your session gives you, or create
   one such as `site/<short-topic>`). Write the message in plain words, like the existing history: a
   short title saying what changed for visitors (`Add a FAQ about refunds`), then a few `-` lines if
   there's more to say. Pushing that branch is fine; it doesn't change the live site.
2. Ask the owner, in a paragraph of its own at the end of your message, whether to put this change
   live, naming it in a few words ("Shall I put the new group price, 1,000 DA, live now?").
   Mention anything that stays wrong after publishing, such as a dashboard edit that hides it.
3. Only after they say yes to that change, merge it into `main` and push. A yes covers the change they
   saw; if you change anything after it, ask again.

After it's on `main`, confirm it's live: `curl -s https://english-with-elyes.vercel.app/ | grep -c "<new text>"`
(wait a few seconds and retry once if the old version is still served).

Report to the user in plain language, no code or jargon:
- what changed, on which page, and that it's in English, French and Arabic (quote the new wording if it's short);
- that it's ready but not live yet, and the question asking whether to put it live (or, after they said
  yes, that it's live now);
- anything they must do themselves, such as a dashboard edit that hides the change (step 2), or a
  translation they may want a native speaker to read;
- anything you noticed but didn't change.
