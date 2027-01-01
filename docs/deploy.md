# Deploy, the installed app, and testing a PR

How `main` reaches /studio2/, the service worker that installs the app and offers new versions,
and how the maintainer tries a PR. Moved here from CLAUDE.md word for word (PR 164, the plan's
item 47; only a note's pointer to text now in another file was changed). Read it before changing
the workflows, the service worker, the manifest or the FTP upload, and update it in the same PR.
CLAUDE.md ("These notes, and docs/") lists the other files.

## Deploy (automatic, to /studio2/)

`vite.config.js` sets `base: '/studio2/'`, so the built `index.html` loads its files from
`/studio2/assets/...`, `/studio2/audio/...` and so on. On the server that folder is
`/public_html/studio2/` (the WordPress site lives in `/public_html/`; version 1 in
`/public_html/studio/`).

Every push to `main` (for example merging a PR) runs `.github/workflows/deploy-studio2.yml`.
It first runs the Checks workflow (type check, unit and browser tests) and stops if any fail.
**Unless that code has passed them already** (item 46; its `tested` job): when the commit is a
PR's merge whose files are the PR's own (the same git tree as the PR's last commit: main had
nothing the PR lacked, which is how every merge here has been) and the Checks passed on that
commit, it says so ("Pull request #162's Checks passed on exactly this code...") and uploads at
once: about a minute from merge to live, fifteen until then. Anything else (main had moved on, a
push that merged no PR, no passing run, an error looking it up) runs them; "Run workflow" has a
box to run them anyway. A PR's Checks run on its merge with main as it was, and equal trees mean
that was this code.
Then it runs `npm ci` and `npm run build`, checks the build is for `/studio2/`, and makes
`/public_html/studio2/` an exact copy of `dist/` with `lftp`:
- It uploads every file on every deploy (`--transfer-all`), overwriting in place
  (`mirror:overwrite`). It never trusts sizes or timestamps, because `index.html` changes
  without changing size.
- It uploads new assets before `index.html`, then deletes anything that's no longer part of
  the build, except names starting with a dot (`.ftpquota`, `.htaccess`, `.well-known/`).

Secrets:
- `FTP_HOST` is the name on the server's TLS certificate: currently `dfw-s05.nixihost.com`,
  not `ftp.ephemeralwave.com`. If the host moves the account to another server, the deploy
  stops with "certificate common name doesn't match". Get the new name with
  `openssl s_client -starttls ftp -connect ftp.ephemeralwave.com:21 </dev/null 2>/dev/null | openssl x509 -noout -subject`
  and update the secret.
- `FTP_USER` (`deploy@ephemeralwave.com`) is a dedicated FTP account whose directory is
  `public_html/studio2` (cPanel → FTP Accounts), so the paths in the workflow are relative to
  that folder and the job can't reach anything else.
- `FTP_PASSWORD` is that account's password.

The job refuses a login that can see `public_html` or WordPress files (such as the main
hosting login), a server without TLS (FTP over TLS), and a certificate that doesn't match
`FTP_HOST`. The Actions tab shows each run; its "Re-run jobs" and "Run workflow" buttons
re-deploy by hand. After a deploy, open https://www.ephemeralwave.com/studio2/ (or the installed
app): within a moment "A new version of the app is ready" shows; click Reload (see "Install
as an app"). Ctrl+F5 loads the new files too, but for that one load only.

The build includes `sw.js` (the service worker) and `manifest.json`. The upload order needs
no care for them: an installed copy only takes a new version once every file matches the
checksums in the new `sw.js`, so a deploy caught halfway is ignored until it's complete.

Manual fallback with FileZilla: `npm run build`, then upload the **contents** of `dist/` (not
the folder itself) into `/public_html/studio2/`. Never upload to `/public_html/studio/`.

Notes:
- `base` also decides where saved projects are stored (see "Saving / projects"), so changing
  it gives the app a fresh, empty set of saved projects.
- The counter's script (GoatCounter, cookieless, since item 56; see "Analytics") is added to
  `index.html` by the build only (`build-plugins/goatCounter.js`, a Vite plugin with `apply:
  'build'`), and only once its site code is set, so `npm run dev` counts nothing. The deployed
  site, `npm run preview` and the browser tests (which stub it out) have it.
- The logo at the top bar's left end is the link back to `/`, the main site, which is not part
  of this repo (PR 92; until then a "Return to Ephemeral Wave" link under the frame). Under
  576 px, where the logo is hidden, the gear's panel has that link. In the installed app it
  opens in the browser (`target="_blank"`), not in the app's window. Since item
  93 it's drawn in the page (docs/conventions.md, "The logo"); a 6 kB WebP before that, and a 441 kB PNG until
  item 48.
- **Link previews** (item 48): a link to the app in a chat or a post shows a card with
  `index.html`'s `og:` tags: the title, a sentence about the app, and `public/preview.jpg`,
  1200 × 630: the logo and the app's name, "Make a song in your browser. It's free." and, under them, the
  app itself close up, playing (its instruments and the first pads). A chat shows it about 280 px wide,
  so it's a few things, large; until item 85 it was the whole app at 1600 × 840 with its name nowhere on
  it. `scripts/render-preview.mjs` makes it from a build served at :4173 (or `APP=<address>`); run it
  again when the look changes (last run in item 93, in Analog, the theme the app opens in). The addresses are
  full ones (`https://www.ephemeralwave.com/studio2/...`), as those sites want. The page never
  loads the picture, so the service worker leaves it out (`SKIP`). Sites keep a preview for days
  or weeks; Facebook's Sharing Debugger and LinkedIn's Post Inspector fetch it again.
  `src/lib/linkPreview.test.ts` checks the tags and the picture's size.
- **https** (item 74, note 16: the maintainer's iPad showed the site as not secure): opened over
  plain http (an old link, or the address typed without https), the app moves to https before
  anything loads: `index.html`'s first script, on `ephemeralwave.com` and its subdomains only
  (localhost, the preview and the tests stay as they are; `src/lib/httpsRedirect.test.ts` runs
  it on a stand-in `location`). The path, the query and a share link's `#` come along. It covers
  `/studio2/` only; the server's own redirect covers the whole site (WordPress and `/studio/`
  too) and is the maintainer's: in cPanel, Domains → Force HTTPS Redirect for
  `ephemeralwave.com`. Installing the app and using it offline need https anyway. A Claude
  session can't reach the site (the proxy refuses it, and plain http at all), so it can't check.

## Install as an app (PWA)
- In Chrome and Edge, the address bar's install button or File → Install app… (shown while
  the browser offers it: `beforeinstallprompt`) installs the app: its own window and icon,
  starting from its saved copy, offline too. It is the same site underneath: it shares saved
  projects, MIDI links and theme with the `/studio2/` tab, and MIDI and audio work the same
  (installing doesn't make MIDI faster). Android installs it full screen; an iPhone can add
  it to the home screen, but has no Web MIDI. **On an iPhone or iPad the Home Screen's app has
  saves of its own**, apart from Safari's (a backup brings them over: File → Back up every song,
  then Open a song file), and Safari's rule that a site's data goes after seven days of browsing without a
  visit doesn't apply to it (docs/projects.md, "Saved in this browser only").
- `public/manifest.json`: name and short name "Ephemeral Wave Studio" (the page title; "Ephemeral Wave
  Synth 2" until item 85, one name everywhere: Chrome may ask an installed copy to take the new one),
  `start_url` and `scope` `./` (so `/studio2/`), standalone, `#141210` (Analog's
  near-black, and the page's `theme-color`; the navy `#050713` until item 89). Paths in it are relative to it, never starting with `/`.
- **The icons** (`public/icons/`, drawn by `scripts/render-icons.mjs` from the logo since item 93; docs/conventions.md,
  "The logo"): `sun-192.png` and `sun-512.png` (rounded corners, clear behind them), `sun-maskable-512.png`
  (Android cuts its own shape: the ground runs to the edges and the sun keeps to the middle 60 %),
  `apple-touch-icon.png` (180 px, square: an iPhone or iPad rounds it), and `tab-64.png`, a browser's tab.
  **A changed icon needs a new file name**: since version 144 Chrome looks for a new icon only at a new
  address, then asks whoever has the app installed whether to take it (until item 93 they were `icon-192.png`
  and so on). An iPhone or iPad keeps the icon it had when the app was added to the Home Screen; adding it
  again gives the new one, but **the Home Screen's app keeps saves of its own, so back up first**.
- The service worker (`build-plugins/serviceWorkerSource.js`; `build-plugins/serviceWorker.js`
  writes it into the build as `sw.js`, with every built file and its SHA-256 in front):
  - Its scope is `/studio2/` only; the main site and `/studio/` are never touched. It
    ignores other sites' requests (the counter's).
  - Install saves every built file in Cache Storage (`ewave-studio2-app-<version>`; the
    version is a hash of the file list and the worker's code, so any change makes a new one).
    A file the previous version saved, unchanged, is copied instead of downloaded, so an update
    downloads only what changed. Every file must match its checksum, or the install fails and
    the browser tries again later. Not saved: source maps, dot files, and the link preview's
    picture (`SKIP`: `preview.jpg`, which the page never loads; until item 48 removed them, two
    unused GIFs, 1.8 MB).
  - **The drummer's two kits** (item 106, 1.6 MB each) **are kept the first time they're used**, not at install (`LATER`, `PRECACHE.later`), so an
    install is no larger for those who never have a drummer; a new version copies one the last had, if it's the same file. Offline before the
    first time, the machine plays (docs/drums.md, "The drummer").
  - It serves the app's files from the cache, falling back to the network (also when the browser
    refuses it its cache, since item 86); opening the app
    gets the cached `index.html`. On the very first visit it takes the page over at once
    (`clients.claim()`), so it works offline from then on.
  - A new version waits (no `skipWaiting()` on its own) until the page asks.
- `src/composables/usePwa.ts` (the page's side, created once from `App.vue`): registers
  `sw.js` after the page has loaded, in builds only (never under `npm run dev`); `updateReady`
  shows `PwaNotice.vue` at the foot of the page (docs/conventions.md, "Messages"; "A new version of the app is ready." Later
  / Reload): Reload sends `skip-waiting` and reloads once the new version has taken over
  (with the unsaved-changes prompt as usual); Later leaves it for the next time the app is
  opened. The first install shows nothing. An open app checks for a new version every hour.
  `keepProjects()` asks for persistent storage (`navigator.storage.persist()`), so the browser
  doesn't clear saved projects when the disk runs low: when the installed app opens, and after
  the first Save of a visit (Chrome decides without asking; Firefox asks once). It's still
  no backup: File → Download this song is.
- No dependency: `vite-plugin-pwa` (→ `workbox-build` → `glob` → `minimatch` 10) would bring
  the advisory that keeps ESLint out (see "No linter yet").
- The counter (see "Analytics"): `app/installed` or `app/install_declined` (File → Install
  app…) and `app/launched` (the installed app opened).

## When the app can't start
Item 86: until then an app that couldn't start left an empty page, and the songs behind it out of reach.
- **The page says so**: `index.html` has a few words of its own (`#start`), hidden for the first 8
  seconds: that it's taking a while, what to try, and a link to the songs as files; with JavaScript off,
  that it needs it. `App.vue` takes them out once the instrument is on the page, so nobody else sees
  them. They need nothing of the app's: no script, no stylesheet, no font.
- **Your songs as files**: `public/rescue.html` (https://www.ephemeralwave.com/studio2/rescue.html), a page
  that stands alone, none of the app's code in it. It lists what this browser has saved, and work that
  wasn't saved ("X (not saved yet)"), newest first, each with **Download**, and **Download all of them
  (.zip)**: the files File → Download this song and Back up make, which Open a song file brings back in any
  browser. It only reads, and makes no database that isn't there. The service worker keeps it, so it
  opens offline too. **It knows the names of the two databases and their stores by heart** (`db.ts`,
  `draft.ts`, `namespace.ts`): a version that changes them changes it too. Its browser test ("item 86: an
  app that can't start says so…") opens its .zip in another browser.
- **A part that can't be fetched** (a style's recipes, the drums, Export: chunks fetched when first
  used; docs/checks.md): the page says "A part of the app couldn’t be fetched. Check your connection, then
  press Reload: your song comes back as you left it." (`vite:preloadError` in `main.ts`, `tell()`); until
  item 86 the press did nothing, then and every time after. **Reload** (`ShareNotice.vue`) goes only
  once the site answers, and otherwise says that there's still no connection: a page that's open is worth
  more than one that can't be. The browser's own question comes first where work isn't saved, and the
  safety copy brings that back.
  - Why not "press again": Safari (WebKitGTK 2.52 here), and Chrome until lately (153, the Checks'
    browser; not 158), remember that a file couldn't be fetched, and don't ask for it again while the page
    is open. Where a browser does, the next press gets the recipes and the drums (`loadRecipes()`,
    `loadDrumKit()`).
  - Browser test: "item 86: a part of the app that can't be fetched: the page says so, and Reload brings
    it, with the song as it was".

## Testing a PR
Pushing a branch or opening a PR changes nothing on the website. GitHub runs the Checks on
every PR, and the result (a green check or a red ✗) shows on the PR page; merge only when it's
green. **Merging a PR into `main`
deploys it to `/studio2/` within a few minutes** (`/studio/` is never touched), so the usual
way to test is: merge, wait for the Actions run to finish, then try it on
https://www.ephemeralwave.com/studio2/ (on any device): a page or installed app that is open
(or opened) shows "A new version of the app is ready"; click Reload. If something is wrong, fix
it in a new PR.

To try a PR on your own computer before merging (Git Bash, in the project folder):

```bash
git fetch origin
git checkout <branch-name>   # the branch named on the PR page
git pull                     # make sure you have its latest commits
npm install                  # in case dependencies changed
npm run dev                  # then open http://localhost:5173/studio2/
```

To test the exact build that would be uploaded: `npm run build`, then `npm run preview`, and open
http://localhost:4173/studio2/. Afterwards, `git checkout main`. (Use `git checkout`, not
`git switch`: the maintainer's Git predates `switch`.) Saved projects are stored per website
and folder, so the live `/studio/`, the live `/studio2/`, `localhost:5173` and
`localhost:4173` each have their own. To test with a real project, use File → Download this song
where it lives and File → Open a song file where you're testing. The build (`npm run preview`) installs the
service worker on `localhost:4173` too, so after building another branch the page first opens
the copy it saved: click Reload when "A new version of the app is ready" shows (or press
Ctrl+F5). `npm run dev` never uses it.
