# Live 3D walk: approach

The chosen version of the site, and the one `deploy.yml` publishes. three.js draws the Blender model live on Home and the silver chariot on Festivals. The earlier picture version, `site/`, was removed; it is in git history.

## What the research says, and what we do

| Finding | What we do |
| --- | --- |
| Baked light gives the biggest gain; fixed light does not need working out in the browser [1][2][3] | Cycles works out sky, bounce, floodlight and lamp light; it is stored in the model's points |
| Each light group can be its own layer, blended by a number [2] | Four layers (sky, day bounce, night, hall), so day turns to night without a second model |
| At most one live shadow; refresh it only when something changes [3][4] | One sun shadow map, drawn once per scene, never per frame. Sharp shadow edges need this: light stored in points is too soft for them |
| Draw calls matter more than triangles: under about 100 on phones [4] | One mesh per material and area; repeated trees and houses are instanced |
| Triangle advice varies: 100,000 vertices [4] to 2 million triangles [3] for phones | Our model has 693,000 triangles. Drop hidden ones, split by area so unseen parts are skipped, and make a lighter phone copy |
| Draco files are usually smaller, Meshopt unpacks faster but relies on the server also compressing [4] | Draco: it does not depend on how the host compresses. Unpacked off the main thread, once, then the unpacker is removed |
| Small number types save graphics memory [4]; on iPhone, memory decides whether the tab survives [2] | Colour, light and direction kept in 8 bits; small tiling textures; 1K shadow map on phones |
| Shaders built on first use froze one page for 0.9 s [2] | `compileAsync` and a hidden first draw of every scene before the live view replaces the still |
| Cap pixel ratio; step up only while the device keeps pace, and never retry a step that failed [5] | Start at 1, step up to 2 at most (1.5 on phones), measured against the screen's own pace |
| Draw only when the camera moves [6] | No drawing while the page is still |
| Built-in smoothing of edges is cheaper than an after-effect [6] | Built-in antialiasing, no after-effects; tone mapping sits in the material |
| Show the page first, then fetch 3D [2] | Changed by choice: Home opens behind a loading screen with real progress, until everything is ready. It links to the hours, offers a way in after 6 seconds, and leaves by itself after 20 seconds without progress |

## Limits to meet

- Under 100 draw calls; model download under 8 MB on desktop and 4 MB on phones
- No frame over 20 ms while scrolling on this Mac; no freeze when a scene changes
- Stills instead of 3D when there is no WebGL 2, with reduced motion or data saving, when the graphics fail part way, or when the window is too short for the words (such as 400% zoom)

## Measured on this Mac (30 December 2026, nothing else running)

| | Desktop | Phone size |
| --- | --- | --- |
| Whole walk, frame time | 6.9 ms usual, 7.9 ms worst | 6.9 ms usual, 7.9 ms worst |
| Festivals chariot, frame time | 7.9 ms worst | not measured |
| Draw calls, most in any scene | 50 | under 50 |
| Triangles drawn, most in any scene | 788,000 | 365,000 |
| Model files | 7.5 MB | 3.7 MB |

The phone column is a phone-sized window on this Mac, not a phone. A real mid-range phone still has to be tested.

## Rebuilding the model files

1. `Blender -b ../../redesign/3d/blender/temple.blend --python export.py -- ../public/live 48` from `blender/` (light and full model, about 5 minutes)
2. `Blender -b --python lighter.py -- ../public/live` (phone copy, seconds)

## Sources

1. [Belle Oaks: 8 GB district as a 13 MB map](https://discourse.threejs.org/t/belle-oaks-an-8-gb-district-rebuilt-as-a-13-mb-3d-map-with-baked-light/97586) (Awwwards honours)
2. [Kitchen configurator with baked light on phones](https://discourse.threejs.org/t/kitchen-configurator-with-baked-lighting-you-can-still-recolour-runs-on-phones/97564)
3. [three.js forum: practices for phones](https://discourse.threejs.org/t/what-are-your-best-practices-for-keeping-three-js-scenes-performant-on-mobile-devices/95775)
4. [100 three.js tips, 2026](https://www.utsubo.com/blog/threejs-best-practices-100-tips)
5. [Adaptive pixel ratio on phones](https://discourse.threejs.org/t/adaptive-pixel-ratio-on-phones-step-up-only-what-the-device-sustains/96534)
6. [Discover three.js: tips and tricks](https://discoverthreejs.com/tips-and-tricks/) (older, still sound on these two points)

Codrops case studies could not be opened (the site asks automated readers to pass a check), so they are not used.

## One temple on every page (30 December 2026)

The temple is made once and stays on screen. Going to another page changes only the words over it, while the camera glides to that page's view and the light changes with it. This replaced separate scenes per page with a curtain between them (commits `614658d` and `876e84d`).

- `src/lib/stage.js`: the one canvas and model, kept between pages. `src/lib/go.js`: page changes. It fetches the next page, swaps the words and footer, and handles addresses, back and forward, scroll places, focus and titles. `src/lib/scenes.js`: where each page looks from. `src/lib/cine.js` runs the inner pages, `src/lib/walk.js` runs Home; both only borrow the canvas.
- Views: Visit stands at the gate in the light of the hour, History is close to the carving by day, Festivals and Brahmotsavam are festival night in the street, About is the whole temple, turned by hand. The climb and the hall are on Home only.
- Leaving or re-entering Home at the courtyard or the hall uses a short fade, because the camera would otherwise fly through walls.
- Every page has Home's header: clear at the top, gold once the page is scrolled. It stays in place during a page change.
- When leaving Home, its walk keeps running until the next page is in place; stopping it earlier shows the plain layout for a moment, which is a flicker. The mandala is moved by script, in step with the camera.
- Every page is still a full page at its own address. Without 3D (reduced motion, data saving, no WebGL2, lost graphics) links open pages normally and each shows a still picture from `public/cine/`. Take those again with `redesign/3d/stills.mjs` after changing the model, the light or a view.
- The words load first and the model after them. Home's loading screen shows only when Home is the first page opened.
- The silver chariot is not shown in Brahmotsavam or in the Festivals street, because April uses a different, wooden one. It has its own card under Ratha Saptami.

Measured at 1440 x 810 on an M4 Mac: six page changes at a steady 60 frames a second, with one dropped frame in all. Not measured on a real phone.

## History drawings
`src/components/Art.astro` holds every drawing on the History page: three scenes, the tower, three inscription pictures and the five menu icons. They are decoration and hidden from screen readers; the words say everything. No deity is drawn: the shrine is empty with a lamp. The two date bars are to scale.

## First screen on phones
On a real phone the picture is as tall as the screen without the browser's bars, but the words sit above the visible bar. `walk.js` measures the room between the title and the words, and `live.js` (`between`) fits the whole tower into it, so only a thin fade is needed. Test at 402x682 with the picture 74px taller than the window.

## Icons, sharing and search
`public/favicon.svg` is the drawing the other icons were made from; `src/assets/og-en.jpg` and `og-te.jpg` are the pictures shown when a link is shared. `Base.astro` tells search engines only facts that are on the pages. `robots.txt` counts only at the top of a domain, so it starts to work with the site's own domain.
