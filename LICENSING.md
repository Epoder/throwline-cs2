# Throwline licensing

Copyright © 2026 Throwline contributors, where copyright applies.

Throwline contributors release the original software under the **GNU General Public License, version 3 or any later version** published by the Free Software Foundation (`GPL-3.0-or-later`). You may run it for any purpose, study, copy, modify and redistribute it, including commercially, under the [GPL](LICENSE). If you distribute a covered version, preserve notices, identify changes and give recipients the corresponding source as required by the GPL. The software comes without warranty, to the extent permitted by law.

These grants apply to the extent the contributors hold the relevant rights. They make no claim over public-domain material, facts, third-party work or a user's own files. They impose no conditions on uses already permitted by law. See the [AI use disclosure](README.md#ai-use-disclosure).

## Scope

| Material | Terms |
| --- | --- |
| Original code in `site/`, including HTML, CSS, JS, the simulator, renderer, procedural practice courtyard, UI graphics and service worker | [GPL-3.0-or-later](LICENSE), subject to the distinctions below |
| Original scripts, tests and configuration in `tools/`, `tests/`, `.gitattributes`, `.gitignore`, `site/_headers`, `site/_redirects` and `site/robots.txt` | [GPL-3.0-or-later](LICENSE) |
| Original prose in the documentation, including the README, credits and these notes, and the standalone Throwline mark in `site/mark.svg` | Your choice of [GPL-3.0-or-later](LICENSE) or [CC BY-SA 4.0](LICENSES/CC-BY-SA-4.0.txt) |
| Original, independently reusable annotations, diagrams, layout and data organization contributed by Throwline | Your choice of GPL-3.0-or-later or CC BY-SA 4.0, only for the separable original contribution |
| `site/fzstd.js` and `third_party/fzstd/` | [MIT](third_party/fzstd/LICENSE), Arjun Barrett. The bundled UMD code matches fzstd 0.1.1. Editable source and build files come from [upstream commit 807a854](https://github.com/101arrowz/fzstd/tree/807a854cac2c5766ef030832cc5b66482dc7ca8a). |
| `site/lab-map.js` | Original Throwline code under GPL-3.0-or-later. The [ValveResourceFormat](https://github.com/ValveResourceFormat/ValveResourceFormat) material keeps the MIT notice reproduced in the file. Preserve both notices. |
| License texts and third-party notices, including copies in `site/licenses.html` | Retain their own terms. Keep them intact. |

For the Creative Commons option, credit **Throwline contributors**, link to [Throwline](https://throwline-cs2.pages.dev/) and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), identify changes and share adaptations under the applicable ShareAlike terms. No endorsement or trademark rights are granted. A copyright license does not authorize impersonating this project or Valve.

## The reference collection has separate terms

The [guide credits](CREDITS.md) list the creators, sources and adaptations. Check those terms before redistributing any of the following.

- `site/data.js`, `site/quick-data.js` and `site/thera-data.js` carry guide records, coordinates, sheet crops, video chapter references or map metadata. Their JavaScript format does not put those contributions under the GPL.
- All `site/**/*.webp` files, including HD views, radars, map art, spawn photos, guide sheets and practice captures, may contain game or community material. The packs in `site/offline/*.bin` store the same images. No blanket free-content license is offered for any of these files.
- CSAFAP material by .FNScence, including adapted guide and sheet content, remains under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Keep attribution and change notices. The noncommercial condition applies to that material. The GPL grant on independent program code has no noncommercial restriction.
- Valve, Workshop authors, video creators and other contributors retain their respective rights. Where no license has been identified, obtain permission or rely on a separately applicable right. A source link alone grants no permission.
- A generated sheet, export or screenshot can contain third-party inputs. Those rights travel with the material. Merely running the program does not put your own input or output under the GPL.

## Using the software independently

[Download the software source and standalone Guide Lab](https://throwline-cs2.pages.dev/throwline-free.zip) or run `python3 tools/free.py` from the repository root. Extract the archive and open `index.html`. The built-in courtyard, simulator, renderer and local guide tools work without CS2 content. The archive also contains the editable viewer code for reuse with independently supplied data. The full catalog, its photo-based pages and offline image downloads require separate content.

The archive excludes the three collection scripts, all WebP files, all map packs and user imports. File names, byte ranges, content digests and URLs in the viewer are references. They grant no rights in referenced content. The standalone Lab omits links and placement actions that require the full catalog. Run `node tests/lab.cjs` and `node tests/autotest.cjs` with Node.js 24 or later to exercise its sample and screening rules.

The program runs directly from editable source. To modify fzstd, see `third_party/fzstd/src/index.ts` and its upstream build scripts. The upstream build uses `npm install --ignore-scripts` followed by `npm run build` in that directory. Keep the MIT notice when replacing the UMD payload in `site/fzstd.js`.

After changing the full site, run `python3 tools/free.py` to regenerate the license page, refresh the service worker and package the source. Run `python3 tools/verify.py` before publishing. The downloadable archive is deliberately outside the service worker cache.
