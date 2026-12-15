#!/usr/bin/env node
/*
  Checks the English with Elyes site (index.html) in a real browser.

  Usage:  node check_site.js [repo-dir] [--shots <dir>] [--routes home,pricing] [--online]

  - Checks the inline script compiles.
  - Opens every page in English, French and Arabic, at desktop (1280px), tablet (1024px) and phone
    (390px) width. The phone visits from Algeria, so prices show in dinars; the others show dollars.
  - Reports: script errors, missing translation keys, pages that fell through to "not found",
    sideways scrolling on phones and tablets, text cut off inside its box, and the Arabic page not
    being right-to-left.
  - --shots <dir> saves a screenshot of each checked page (phone and desktop) for you to look at.
  - By default the database and other outside requests are blocked, so you see the built-in
    content in index.html. --online lets them through, to see what visitors see (dashboard edits
    included) — needs network access to Supabase.
  Exit code 0 = no problems found, 1 = problems found.
*/
const fs = require("fs"), path = require("path"), http = require("http"), { execFileSync } = require("child_process");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const repo = path.resolve(args[0] && !args[0].startsWith("--") ? args[0] : ".");
const shots = opt("--shots");
const online = args.includes("--online");
const ALL = ["home", "courses", "COURSE", "about", "methods", "pricing", "parents", "contact", "privacy", "resources", "RESOURCE", "placement-test", "practice", "book"];
const routes = opt("--routes") ? opt("--routes").split(",") : ALL;
const problems = [];
const bad = m => { problems.push(m); };

// 1. Does the inline script compile?
const html = fs.readFileSync(path.join(repo, "index.html"), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const tmp = path.join(require("os").tmpdir(), "ewe-check-" + process.pid + ".js");
scripts.forEach((s, i) => {
  fs.writeFileSync(tmp, s);
  try { execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" }); }
  catch (e) { bad(`Script block ${i + 1} does not compile:\n${String(e.stderr).split("\n").slice(0, 6).join("\n")}`); }
});
try { fs.unlinkSync(tmp); } catch (e) {}
const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
if (ld) { try { JSON.parse(ld[1]); } catch (e) { bad("The structured data (application/ld+json in <head>) is not valid JSON: " + e.message); } }
// Every interface text in T is ["English","French","Arabic"]; every content text is {en:…,fr:…,ar:…}.
const STR = String.raw`"(?:[^"\\]|\\.)*"`, ARR = String.raw`\[(?:${STR}|,|\s)*\]`;
const lineOf = i => html.slice(0, i).split("\n").length;
const tStart = html.indexOf("const T = {");
if (tStart >= 0) {
  const tBody = html.slice(tStart, html.indexOf("\n};", tStart));
  for (const m of tBody.matchAll(new RegExp(String.raw`"([\w.-]+)":\[((?:${STR}|,|\s)*)\]`, "g"))) {
    const vals = [...m[2].matchAll(new RegExp(STR, "g"))].map(x => x[0]);
    if (vals.length !== 3) bad(`Text "${m[1]}" in T has ${vals.length} versions instead of 3 (English, French, Arabic) — line ${lineOf(tStart + m.index)}`);
    else if (vals[0] !== '""' && vals.slice(1).includes('""')) bad(`Text "${m[1]}" in T has an empty French or Arabic version — line ${lineOf(tStart + m.index)}`);
  }
}
const full = new RegExp(String.raw`^\{en:(${STR}|${ARR}),\s*fr:(${STR}|${ARR}),\s*ar:(${STR}|${ARR})\s*\}`);
for (const m of html.matchAll(/\{en:/g)) {
  const f = html.slice(m.index, m.index + 8000).match(full);
  if (!f) bad(`Content text at line ${lineOf(m.index)} is not {en:…,fr:…,ar:…} with all three languages: ${html.slice(m.index, m.index + 90).replace(/\n/g, " ")}…`);
  else if (!/^(""|\[\s*\])$/.test(f[1]) && [f[2], f[3]].some(x => /^(""|\[\s*\])$/.test(x))) bad(`Content text at line ${lineOf(m.index)} has English but an empty French or Arabic version`);
}
for (const f of ["vercel.json"]) { try { JSON.parse(fs.readFileSync(path.join(repo, f), "utf8")); } catch (e) { bad(f + " is not valid JSON: " + e.message); } }
if (problems.length) { console.log("PROBLEMS:\n- " + problems.join("\n- ")); process.exit(1); }

// 2. Serve the folder and visit pages.
const types = { ".html": "text/html", ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain", ".json": "application/json" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p === "/") p = "/index.html";
  const f = path.join(repo, p);
  if (!f.startsWith(repo) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  if (shots) fs.mkdirSync(shots, { recursive: true });
  let checked = 0;
  for (const lang of ["en", "fr", "ar"]) {
    // The phone visits as someone in Algeria (prices in dinars); desktop and tablet as someone abroad (dollars).
    for (const vp of [{ n: "desktop", width: 1280, height: 900, tz: "Europe/Paris" }, { n: "tablet", width: 1024, height: 768, tz: "Europe/Paris" }, { n: "phone", width: 390, height: 844, tz: "Africa/Algiers" }]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, timezoneId: vp.tz });
      await ctx.addInitScript(l => { try { localStorage.setItem("ewe:lang", JSON.stringify(l)); } catch (e) {} }, lang);
      if (!online) await ctx.route(u => !u.href.startsWith(base) && !/fonts\.(googleapis|gstatic)\.com/.test(u.href), r => r.abort());
      const page = await ctx.newPage();
      const errs = [];
      page.on("pageerror", e => errs.push(e.message));
      page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errs.push(m.text()); });
      await page.goto(base + "#home", { waitUntil: "load" });
      await page.waitForTimeout(online ? 2500 : 400);
      const firstLink = async (prefix) => {
        await page.evaluate(h => { location.hash = h; }, prefix === "course-" ? "courses" : "resources");
        await page.waitForTimeout(250);
        return page.evaluate(p => { const a = document.querySelector(`#main a[href^="#${p}"]`); return a ? a.getAttribute("href").slice(1) : null; }, prefix);
      };
      for (const r0 of routes) {
        let r = r0;
        if (r0 === "COURSE") r = await firstLink("course-");
        if (r0 === "RESOURCE") r = await firstLink("resource-");
        if (!r) { bad(`[${lang} ${vp.n}] no link found for ${r0 === "COURSE" ? "a course page" : "a resource page"}`); continue; }
        errs.length = 0;
        await page.evaluate(h => { location.hash = h; }, r);
        await page.waitForTimeout(350);
        const st = await page.evaluate(() => {
          const nf = document.querySelector("#main .nf");
          const sw = document.documentElement.scrollWidth, w = window.innerWidth;
          const wide = [];
          if (sw > w + 1) document.querySelectorAll("#main *, #ftr *").forEach(el => { const b = el.getBoundingClientRect(); if (el.closest(".hp") || b.right <= 0 || b.left >= w) return; /* spam trap and other deliberately off-screen bits */ if ((b.right > w + 1 || b.left < -1) && b.width < w * 3 && wide.length < 4 && getComputedStyle(el).position !== "fixed") wide.push(el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : "") + " " + JSON.stringify((el.textContent || "").trim().slice(0, 40))); });
          // Text cut off inside its own box (the box hides what doesn't fit, so the page doesn't scroll).
          const clipped = [];
          document.querySelectorAll("#main *, #ftr *").forEach(el => {
            if (clipped.length >= 4 || !el.offsetParent || el.closest(".sr-only,.skip")) return;
            const cs = getComputedStyle(el);
            if (!/hidden|clip/.test(cs.overflowX) || cs.textOverflow === "ellipsis" || el.clientWidth < 20) return;
            const ownText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || [...el.children].some(c => !c.children.length && (c.textContent || "").trim() && getComputedStyle(c).display.startsWith("inline"));
            if (ownText && el.scrollWidth > el.clientWidth + 2) clipped.push(el.tagName.toLowerCase() + (typeof el.className === "string" && el.className ? "." + el.className.split(" ")[0] : "") + " " + JSON.stringify((el.textContent || "").trim().slice(0, 40)));
          });
          return { nf: !!nf, sw, w, wide, clipped, dir: document.documentElement.dir, lang: document.documentElement.lang, missing: [...(window.__missing || [])], h1: (document.querySelector("#main h1") || {}).textContent || "" };
        });
        const tag = `[${lang} ${vp.n} #${r}]`;
        if (st.nf) bad(`${tag} shows the "page not found" view`);
        if (!st.h1.trim()) bad(`${tag} has no main heading (h1)`);
        if (errs.length) bad(`${tag} script errors: ${[...new Set(errs)].slice(0, 3).join(" | ")}`);
        if (st.clipped.length) bad(`${tag} text is cut off inside its box: ${st.clipped.join("; ")}`);
        if (vp.n !== "desktop" && st.sw > st.w + 1) bad(`${tag} scrolls sideways on a ${vp.n} (page is ${st.sw}px wide on a ${st.w}px screen). Too wide: ${st.wide.join("; ") || "unknown element"}`);
        if (lang === "ar" && st.dir !== "rtl") bad(`${tag} Arabic page is not right-to-left`);
        if (shots) await page.screenshot({ path: path.join(shots, `${r}-${lang}-${vp.n}.png`), fullPage: true });
        checked++;
      }
      const missing = await page.evaluate(() => [...(window.__missing || [])]);
      if (missing.length) bad(`[${lang} ${vp.n}] translation keys used but not defined in T: ${missing.join(", ")}`);
      await ctx.close();
    }
  }
  await browser.close(); server.close();
  console.log(`Checked ${checked} page views (${routes.length} pages x 3 languages x 3 screen sizes), ${online ? "with" : "without"} the database.`);
  if (shots) console.log("Screenshots: " + path.resolve(shots));
  if (problems.length) { console.log("PROBLEMS:\n- " + [...new Set(problems)].join("\n- ")); process.exit(1); }
  console.log("No problems found.");
})().catch(e => { console.error(e); server.close(); process.exit(2); });
