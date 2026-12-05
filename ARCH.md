# Job Hunter v2 — architecture (for everyone building screens)

No build step. Native ES modules. Served from the site root (`/job-hunter/`) on GitHub Pages.

## Files
- `index.html` — loads `css/app.css`, `css/views.css`, `js/app.js` (module). Lang/theme set before paint.
- `js/store.js` — the ONLY data layer. Same localStorage keys as the classic app (`job-hunter:data`, `job-hunter:prefs`, `job-hunter:calendarEvents`, `kit:job-hunter`). Use its API: `db.jobs`, `job(id)`, `addJob`, `updateJob`, `setStatus` (records history), `removeJob`/`restoreJob`, `ensureCompany`, `updateCompany`, `events()/saveEvents()`, `pref/setPref`, `kit/setKit`, `stats()`, `counts()`, `followUpsDue()`, `snooze()`, `exportAll/importAll`, `on('change'|'status'|'pref'|'pref:<key>')`, `demo()/adoptDemo(keep)`, date helpers `today/iso/parse/daysBetween`.
- `js/i18n.js` — `T(en, ar)` inline pairs (always both), `isAr()`, `stageLabel(s)`, `num`, `fmtDate`, `fmtTime`, `rel(days)`, `plural(n, [one, many], [one, two, few, many])`, `setLang`.
- `js/ui.js` — `html```(auto-escapes every value; `raw()` only for trusted markup), `render(el, tpl)`, `$`/`$$`, `icon(name)`, `toast(msg, {undo, kind})`, `drawer({title, body})`, `modal({title, body, wide})`, `confirmBox(msg, {danger})`, `debounce`, `copy`, `download`, `stageDot(s)`, `logo(companyName)`.
- `js/app.js` — shell + hash router. Routes: `#/home`, `#/jobs`, `#/jobs/<id>` (opens the job drawer over Jobs), `#/calendar`, `#/companies`, `#/insights`, `#/settings`. Global: `JHApp.openJob(id)`, `JHApp.addJob(prefill)`, `JHApp.palette()`, `JHApp.go(path)`.
- `js/views/<name>.js` — `export function mount(el, { app, store })` → returns cleanup fn. Re-render on `store.on('change')`, unsubscribe in cleanup.
- Extra modules loaded lazily by app.js: `views/job.js` (export `openJob(id)`), `views/add.js` (export `addJob(prefill)`), `views/palette.js` (export `openPalette()`), `views/onboard.js` (export `maybeOnboard()`).
- CSS per area: `css/<area>.css`, imported from `css/views.css` with `@import`.

## Data fields (compatible with the classic app — don't rename)
job: `id, title, company, location, status (saved|applied|interview|offer|rejected), priority (high|medium|low), salary, type, url, source, description, requirements[], notes, dateApplied (YYYY-MM-DD), datePosted, lastFollowUp, interviewAt (YYYY-MM-DDTHH:MM), deadline (YYYY-MM-DD), contactName, contactEmail, contactLink, history[{status, from, at(ms)}], offer{base, cur, bonus, decide, growth, team, remote, ...}, prep{check{}, notes{}, ask[], after{rating, how, notes}}, ghosted, archived`.
company: `id, name, industry, location, website, notes, contacts[{name, role, type, email, link, last, notes}]`.
prefs (`job-hunter:prefs`): `mySkills` (comma list), `weeklyGoal`, `weekStart`, `myName`, `tplFollow`, `tplThanks`, `searchLocation`, `v2theme` (system|light|dark), `v2onboarded`, `jobsView` (board|list).
kit (`kit:job-hunter`): `uiLang` (ar|en), `followDays` (number, default 7), `persist`.

## Design rules
- Tokens in `css/app.css` (`--ink --paper --surface --sunken --line --text --muted --primary --accent`, stage colors `--st-*` and `--st-*-bg`). Never hard-code other colors. Dark mode = `:root[data-theme=dark]` tokens; check both.
- The ONLY decorative color is the stage color. No gradients, no heavy shadows (only `--sh-pop` on floating layers), no all-caps labels, no emoji in UI.
- Radius: 6 small controls, 10 buttons/inputs, 14 cards/panels. One font (IBM Plex Sans Arabic). Numbers `.num` (tabular).
- RTL is the default (Arabic). Use logical properties (`margin-inline-start`, `inset-inline-*`, `text-align: start`). Never `left/right` for layout.
- Mobile ≤900px: tab bar at bottom; layers become bottom sheets. No horizontal scroll at 360px.
- Copy: short, plain, verb-first buttons ("Add job" / "ضيف وظيفة"). Arabic is Egyptian-friendly and clear.
- Accessibility: real buttons/links, labels for inputs, visible focus, Esc closes layers (ui.js handles), keyboard for drag alternatives.
- Escape everything (use `html```).
