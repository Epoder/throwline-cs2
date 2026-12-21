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

The **Dual** button shows a lime badge with the number of preset sequences for the selected lineup. A gray **+ Custom** badge lets you choose a second throw or reopen your last custom pair for that lineup.

Dual view shows the first throw on the left and the follow-up on the right. You can zoom each panel separately. Mirage and Ancient Window-first pairs use the numbered sheet for the second throw. Some targets also have a direct aim from spawn. Follow the method under each image. Two-smoke sequences require another smoke. On narrow screens the two steps stack in order.

Use Custom pair or Change to choose other lineups on the same map. A custom pair is a visual reference. Check where each throw starts before practicing it. Map updates can move landmarks. See [guide credits](CREDITS.md) for attribution and original sources.

## Guide Lab (experimental)

[Open Guide Lab](https://throwline-cs2.pages.dev/lab) from the viewer header. It starts with a small practice courtyard. You can try **Test all**, change the release settings, and compare the top and side views without loading any files.

1. Select **Open map & guide**. Choose the playable map VPK from `game/csgo/maps` or a Steam Workshop map folder under `steamapps/workshop/content/730`. Select the directory VPK and numbered parts together for a split package.
2. Select a matching local or Workshop grenade annotation file in text KV3 format, often under `game/csgo/annotations/local`. Alternatively, select **Enter coordinates** to test a throw from a known position with an optional target.
3. Choose a throw to simulate it, or use **Test all** to check the whole guide. Top shows contact points and a target ring. Adjust the cut height to see below roofs. Side plots height along the aim direction. Select **Simulate** after editing the release assumptions. **Reset** restores the original values for that throw.

Guide Lab reads files locally. The main catalog, saved lineups and offline map packs stay separate. Imports last for the session by default. Select **Keep** to store the original guide or manual coordinates and the compressed physics block in this browser. The same map and guide filename replaces its previous saved copy. Release edits are temporary. Use **Saved locally** to reopen a copy or select **Remove** and confirm. Clearing browser data also clears local copies.

The renderer shades the static collision mesh using illustrative lighting. Expect differences from game captures, especially decorative props, wires, textures and moving objects. The experimental model uses a swept grenade box, a 64-step-per-second trajectory, estimated throw strength, gravity, rebounds and fuse times. It treats glass as solid and estimates straight-line approach and jump timing. Results compare the predicted endpoint to a unique destination in 3D using the guide radius or an 80-unit default. A missing target, a blocked release or a smoke that fails to settle stays unscored. Verify timing and actual results in CS2 practice.

The reader supports current VPK v1/v2 packages with static world physics in binary KV3 v4/v5, including LZ4 and Zstandard. The lab limits guide files to 4 MiB and 1,500 throws. Large or unsupported maps can exceed browser memory or the lab's geometry limits. Use a desktop browser if the Steam file picker cannot select all the parts. The sample and smoke tests run with `node tests/lab.cjs`. With Node 24+, you can also run `node tests/lab.cjs guide.txt map.vpk` against your own files.

## Code and assets

The files in `site` are the editable HTML, CSS and JavaScript used in production. `app.js` contains the viewer and Dual mode. `data.js` holds the lineup catalog. The quick sheets use `quick-data.js` and the drawing code. Map folders supply standard images and `hd` contains the high-resolution versions. The offline packs in `offline` are indexed by `sw.js` and `offline.js`. If you change a standard image, rebuild the corresponding pack and its index. Change the shell version in `sw.js` when shipping updated scripts or HTML.

Optional browser checks use Node.js and Playwright with Chromium installed. Run `node tests/guides.cjs` and `node tests/dual.cjs`. Set `CHROMIUM` to an installed Chromium executable to use that browser. Tests use an isolated profile and serve the app through Playwright request interception.

This is an unofficial noncommercial viewer. See [CREDITS.md](CREDITS.md) for third-party rights and guide provenance.
