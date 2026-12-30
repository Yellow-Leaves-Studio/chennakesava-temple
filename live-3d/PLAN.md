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

## The other pages (30 December 2026)

Visit, History, Festivals, Brahmotsavam and About use the same model, light and mandala as Home.

- `src/lib/scenes.js`: the camera path and light of each scene. `src/lib/cine.js`: one fixed canvas behind the page; sections with `data-scene` are windows onto it. `src/lib/hold.js`: turning the model on About by hand. `src/styles/cine.css`: the look.
- The words load first. The model is fetched after the page has loaded, and only when a scene is within two screens. Nothing is drawn while nothing moves.
- Still pictures (`public/cine/`) show until then, and stay with reduced motion, data saving, no WebGL2, a failed download or a lost graphics chip. Take them again with `redesign/3d/stills.mjs` after changing the model, the light or a camera path.
- Visit's light follows the clock in Markapuram: day, dawn, dusk or night. Sunrise and sunset are worked out from the date, to within about ten minutes.
- The silver chariot is left out of the Brahmotsavam scenes, because April uses a different, wooden one.
- The curtain between pages is the browser's own page transition (Chrome and Safari). Other browsers simply open the page.

Measured at 1440 x 810, scrolling each page from top to bottom: worst frame 8.7 ms, none over 20 ms, at most 41 draw calls. 6.1 to 6.3 MB a page, 8.6 MB on Festivals with its chariot, mostly the shared model, which the browser keeps between pages.
