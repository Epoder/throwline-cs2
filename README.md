# Throwline CS2

[Open Throwline](https://throwline-cs2.pages.dev/) · [Train Gate Smoke](https://throwline-cs2.pages.dev/spawns#12b14cdadb) · [Mirage Window](https://throwline-cs2.pages.dev/spawns#ce49ad02ba)

A static Counter-Strike 2 utility reference for desktop browsers and the Steam overlay. This snapshot includes **22 maps, 1,407 lineups, 177 quick sheets and 5,628 HD camera views**. It works independently of the game client.

## Software freedom and licensing

**[Download the free software package](https://throwline-cs2.pages.dev/throwline-free.zip)** · [License scope](LICENSING.md) · [Guide and image credits](CREDITS.md)

Throwline’s original software is free software under the [GNU GPL, version 3 or later](LICENSE). You can run, study, modify and share it for any purpose, including commercially, subject to the GPL. The original documentation and standalone project mark are also available under [CC BY-SA 4.0](LICENSES/CC-BY-SA-4.0.txt). The included MIT components keep their notices.

The full reference collection includes CSAFAP material under **CC BY-NC 4.0**, game images and Workshop contributions with separate rights. The free software package omits that collection. Extract it and open `index.html` to use the standalone Guide Lab and its sample courtyard. The package includes the viewer source. To build it locally from the complete repository, run `python3 tools/free.py`.

## AI use disclosure

**OpenAI Codex (ChatGPT) wrote substantial portions of Throwline’s code and documentation, including this disclosure.** The project owner set the goals, chose features, tested builds in the Steam overlay, reported problems and approved releases. Codex also ran development tools and published updates with the owner’s authorization. The account or project name on a commit does not tell you how much code a person wrote by hand.

- **Viewer and offline support.** Codex implemented and revised the map browser, radar and spawn controls, zoom, guide overlays, Dual view, browser storage, offline cache and desktop packaging.
- **Lineups and images.** Codex helped process community guides, match throws to screenshots, place visual markers and write instructions. The underlying lineups and reference sheets come from the contributors listed in [Guide credits](CREDITS.md). Some markers, camera angles and timing cues are approximations. The viewer uses CS2 practice captures and community reference images. Guide Lab can also draw a view from map collision geometry. Those renders use a software renderer with estimated lighting.
- **Guide Lab.** Codex developed the import workflow, trajectory simulation, pass criteria, experimental renderer and reversible map layers. The [simulation](site/lab-sim.js) and [renderer](site/lab-render.js) run locally in the browser. Throwline does not call an AI model during use or send imported guides or maps to OpenAI.
- **Testing and limitations.** Codex wrote and ran [automated checks](tests/) for data, browser interactions and simulated throws. Those checks can share mistakes with the implementation. A passing result means the simulated throw met the configured tolerances. It does not certify that the throw was tested in CS2. Check important lineups in practice, especially after map updates.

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

[Open Guide Lab](https://throwline-cs2.pages.dev/lab) from the viewer header. A practice courtyard lets you test throws without opening any files.

### Scan the Steam library

1. Choose **Workshop & auto-test**. Select the Steam library’s `steamapps` folder, or add `game/csgo/maps`, `game/csgo/annotations/local` and `steamapps/workshop/content/730` separately. You can also add individual VPK files and text guides. Include the directory VPK and numbered parts for a split map.
2. To select a single installed guide, enter its Steam Workshop item ID or link. **Open item** opens the official Workshop page. Steam handles subscriptions and downloads. Browsers with directory handles can rescan the selected folders or wait up to five minutes for an individual guide to install. If the browser only supports file selection, reselect the files after installation.
3. **Auto-test & add** matches guides to map names, tests throws and removes duplicate trajectories within the scan. Use the report to open a passing selection or see why individual throws were excluded. Export saves a JSON report. Selecting a new batch replaces the current session’s selections when it has passes.
4. **Save passing throws** keeps only passing rows and compressed map physics in the browser. Use **Saved locally** to reopen a saved snapshot offline or remove it. Only a successful save of the same guide key replaces a snapshot. Older saved guides remain accessible. Manual coordinates can be saved separately. Edits to release settings last until the guide is closed.

**Open files** allows manual inspection of an entire guide, including excluded throws. You can also select **Enter coordinates** to test a throw from a known position with an optional target. Use **Passed** or **Review** to filter the results. Adjust release assumptions and select **Simulate** or **Reset**. Top shows contact points and a target ring. Adjust the cut height to see below roofs. Side plots height along the aim direction. **Spread** shows endpoints for individual aim and timing checks.

### How throws qualify

A unique destination is required. The initial throw must land within the guide radius, capped at 80 Source units. Four more trials change pitch or yaw by ±0.1° independently. A moving throw also gets one simulation step earlier and later by adjusting travel at its assumed speed. Every trial must pass. Throws with recognized multi-step instructions, reliance on breakable objects or ambiguous movement are held for manual review. These estimates can exclude a valid lineup or accept a miss. Check important throws in practice.

### Add passing throws to the viewer

Guide Lab keeps results separate by default. Choose **Add to maps** in the test report, or use the button for passing throws in the open guide. Pick a destination for each source and confirm. Throwline retests the selection before saving. Only passing throws are added.

- **Separate map** adds a card marked **Local**. An unfamiliar map gets its own radar drawn from the collision mesh.
- **Merge with** adds a local layer to the matching built-in map. The original guide stays intact. For a batch, **All separate** selects every guide and **Merge matching** selects only supported matches.
- **Sources** lets you hide, show, separate or remove a source. **Undo all merges** turns merged sources into separate cards. **Hide all** returns to the built-in list. Favorites survive hiding and moving a source.
- Search for `imported` to see the local throws on a map. Select **Dual** to compare throws.

Imported guides and compressed physics stay in this browser profile. Removing a source leaves saved Lab snapshots and files on disk intact. Clearing site data can erase local imports. Keep a copy of the original files for other computers or browsers.

In a scan, 256 guides, 16,000 throws and 512 MiB of compressed map physics are the upper limits. Only select relevant folders. Map files may be large.

### Optional private desktop collection

With Node 24 or newer, run `node tools/autotest.cjs "/path/to/steamapps" "/path/to/new-private-folder"` to scan installed content and create a private collection. Additional map or guide directories can follow the two paths. Open the resulting `lab.html` in a desktop browser. Keep the folder together and outside the public site. It contains local game physics, guide data and an exclusion report.

The helper also creates `Guides.throwline`. To use this single file in another browser, open **Guide Lab → Workshop & auto-test → Open collection**, select the file and choose which guides to retest and add. To package an older collection, run `node tools/pack.cjs "/path/to/private-folder" "/path/to/new-file.throwline"`. Keep these files private.

For a direct public Workshop import, install SteamCMD and set `STEAMCMD` to its executable if it is outside PATH. Run `node tools/workshop.cjs "/path/to/steamapps" "/path/to/new-private-folder" GUIDE_ID [MAP_ID]`. URLs also work when quoted. The helper uses anonymous Steam access for app 730, checks the download result, then runs the same local tests. The optional second item is a map, which can be several gigabytes. The default cache is `~/.cache/throwline-workshop`. You can override it with `THROWLINE_CACHE`. This helper does not subscribe or change the game installation. Items unavailable anonymously can still be loaded from installed files.

Run `node tests/autotest.cjs` to check screening, duplicate handling, cancellation and folder matching. Run `node tests/sources.cjs guide.txt map.vpk` with a matching guide that has passing throws to check placement, reload, favorites and removal in Chromium. Run `python3 tools/cache.py` after changing the offline shell.

On imported throws, the viewer can reuse an existing CS2 capture when the map physics, player position, stance and camera angles match. **Lab** shows the local render and **Stand** shows the route. If a matching capture is unavailable, the viewer falls back to local rendering. A camera match says nothing about whether a throw lands correctly.

The renderer shades static collision geometry with directional lighting, softened shadows and material colors. Invisible grenade clips still affect the simulation. Expect differences from game captures, especially decorative props, wires, textures and moving objects. The experimental model uses a swept grenade box, a 64-step-per-second trajectory, estimated throw strength, gravity, rebounds and fuse times. It treats glass as solid and estimates straight-line approach and jump timing. Results compare the predicted endpoint to a unique destination in 3D using the guide radius or an 80-unit default. A missing target, a blocked release or a smoke that fails to settle stays unscored. Verify timing and actual results in CS2 practice.

The reader supports current VPK v1/v2 packages with static world physics in binary KV3 v4/v5, including LZ4 and Zstandard. The lab limits guide files to 4 MiB and 1,500 throws. Large or unsupported maps can exceed browser memory or the lab's geometry limits. Use a desktop browser if the Steam file picker cannot select all the parts. The sample and smoke tests run with `node tests/lab.cjs`. With Node 24+, you can also run `node tests/lab.cjs guide.txt map.vpk` against your own files.

## Code and assets

The files in `site` are the editable HTML, CSS and JavaScript used in production. `app.js` contains the viewer and Dual mode. `data.js` holds the lineup catalog. The quick sheets use `quick-data.js` and the drawing code. Map folders supply standard images and `hd` contains the high-resolution versions. The offline packs in `offline` are indexed by `sw.js` and `offline.js`. If you change a standard image, rebuild the corresponding pack and its index. Change the shell version in `sw.js` when shipping updated scripts or HTML.

Optional browser checks use Node.js and Playwright with Chromium installed. Set `CHROMIUM` to the path of your Chromium executable. The tests use isolated browser profiles.

- `node tests/guides.cjs` and `node tests/dual.cjs` check guide overlays and paired throws.
- `node tests/navigation.cjs` checks the maps, quick sheets and spawn picker.
- `node tests/state.cjs` checks saved lineups across tabs, shortcuts and Guide Lab release edits.
- In the extracted free software package, `node tests/free.cjs` checks the standalone Lab and notices with networking disabled.
- `node tests/offline.cjs` starts a temporary local server, tests recovery from interrupted downloads, caches every map pack and reopens the viewer offline. Allow space for a temporary copy of all packs.

The hosted collection is an unofficial, noncommercial reference. See [LICENSING.md](LICENSING.md) for the software terms and [CREDITS.md](CREDITS.md) for third-party rights and guide provenance.
