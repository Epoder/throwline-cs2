# Throwline CS2

[Open Throwline](https://throwline-cs2.pages.dev/) · [Train Gate Smoke](https://throwline-cs2.pages.dev/spawns#12b14cdadb) · [Mirage Window](https://throwline-cs2.pages.dev/spawns#ce49ad02ba)

A static Counter-Strike 2 utility reference for desktop browsers and the Steam overlay. This snapshot includes **22 maps, 1,407 lineups, 177 quick sheets and 5,628 HD camera views**. It works independently of the game client.

## Restore the app

Download the full repository or clone it with Git. All the images and offline packs are included as regular Git files. Allow about 1.53 GB for the site, plus space for Git history and optional desktop copies.

- **Web or Steam bookmark** — Upload the contents of [site](site/) to a static host supporting clean HTML URLs. On Cloudflare Pages use `site` as the output directory, with no build command. Keep `_headers` and `_redirects`. Use HTTPS for the offline cache. The domain can change without changes to the application.
- **Desktop without hosting** — Run `python3 tools/desktop.py` from the repository root and open `desktop/index.html` in a desktop browser. This creates a separate copy with local file links. Keep its folders together. External credits and videos still require internet.
- **Check the files** — Run `python3 tools/verify.py`. It verifies the offline data against the WebP files, checks the HD paths and validates the app shell. Both scripts use the Python standard library.

## During a round

Choose a map, select Instants or All utility, and use the radar, spawn photo or lineup list. The first ten maps are visible by default. More maps shows the additional guides. Offline saves standard views in this browser. The hosted app retrieves HD images as needed. Saved lineups and preferences stay in your browser.

| Key | Action |
| --- | --- |
| D | Open Dual view for two throws in order |
| B | Spawn picker |
| Q | Quick sheets |
| F | Enlarge a view or return |
| C | Cycle guide, crosshair and clean view |
| Z | Change zoom |
| ? | Show the remaining shortcuts |

The **Dual** button shows a lime badge with the number of preset sequences for the selected lineup. A gray **Custom** badge means you can choose a second throw or reopen your last custom pair for that lineup.

Dual view shows the first throw on the left and the follow-up on the right. You can zoom each panel separately. Mirage and Ancient Window-first pairs use the numbered sheet for the second throw. Some targets also have a direct aim from spawn. Follow the method under each image. Two-smoke sequences require another smoke. On narrow screens the two steps stack in order.

Use Custom pair or Change to choose other lineups on the same map. A custom pair is a visual reference. Check where each throw starts before practicing it. Map updates can move landmarks. See [guide credits](CREDITS.md) for attribution and original sources.

## Code and assets

The files in `site` are the editable HTML, CSS and JavaScript used in production. `app.js` contains the viewer and Dual mode. `data.js` holds the lineup catalog. The quick sheets use `quick-data.js` and the drawing code. Map folders supply standard images and `hd` contains the high-resolution versions. The offline packs in `offline` are indexed by `sw.js` and `offline.js`. If you change a standard image, rebuild the corresponding pack and its index. Change the shell version in `sw.js` when shipping updated scripts or HTML.

Optional browser checks use Node.js and Playwright with Chromium installed. Run `node tests/guides.cjs` and `node tests/dual.cjs`. Set `CHROMIUM` to an installed Chromium executable to use that browser. Tests use an isolated profile and serve the app through Playwright request interception.

This is an unofficial noncommercial viewer. See [CREDITS.md](CREDITS.md) for third-party rights and guide provenance.
