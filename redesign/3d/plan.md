# The 3D temple website: plan

The idea: visitors walk through the temple instead of only reading about it. Scrolling moves a camera up the tower, over the top, into the courtyard, through the pillared hall, and out to the lit tower on festival night. Hours, directions and the menu stay on screen the whole way.

## The walk (Home page)

| Step | What you see | What it tells you |
|---|---|---|
| 1. Arrive | The tower in front of a mandala of Vishnu's symbols, the name behind it | Which temple, where, and open or closed right now |
| 2. Climb | The camera rises beside the storeys while a number counts to nine | Height and age of the tower |
| 3. The top | Nine copper kalasas close up | What they are |
| 4. Through the gate | Over the tower, down to the painted shrine, hall and flagpole | What is inside, with a link to visiting advice |
| 5. The hall | Pillars, polished floor, low sunlight | The winter sunlight, with the dates still marked as uncertain |
| 6. Festival night | The tower with strings of lights | Rathotsavam, with a link to the programme |
| 7. Visit | An ordinary, fast page section | Hours today, address, directions, who made the site |

The other pages (Visit, Festivals, History, About, in Telugu and English) stay as already built. Only Home changes.

## How it is made

You asked for real-looking light and materials. A browser cannot draw that live, so Blender now draws every picture of the walk beforehand, tracing how light really bounces, and scrolling plays them back.

1. `blender/temple.py` builds the temple from proportions judged from photos.
2. `blender/render-walk.sh FOLDER` draws the walk: 194 pictures for wide screens and 194 for phones. It can be stopped and started again.
3. In `site/`, `node scripts/frames.mjs FOLDER` packs them into `public/walk/`.
4. `site/scripts/mandala.mjs` draws the mandala behind the tower: lotus petals round a discus, with Vishnu's conch, discus, mace and lotus in the outer ring. No deity is shown.

The camera path is in `blender/shots.mjs`. Light, stone and paint are in `blender/real.py`.

**Now:** the published site is `live-3d/`, which draws this model live; see `live-3d/PLAN.md`. The steps above are for the picture version in `site/`, removed on 30 December 2026. To bring it back: `git checkout d1dc2c2 -- site`, then draw the pictures again. `live-3d` still needs `temple.blend`, `real.py` and `chariot.py` from here to rebuild its model.

The silver chariot is in `blender/chariot.py`, its turning pictures in `blender/car.py`, and the single pictures for Visit and Brahmotsavam in `blender/pages.mjs`.
It belongs to Ratha Saptami. The April Rathotsavam uses a different, wooden chariot, so the Brahmotsavam page does not show the silver one.
`render-walk.sh` draws everything. `node scripts/frames.mjs FOLDER/png` then turns the pictures into web files.

## Keeping it smooth

- Pictures are spaced by how far things move on screen, not by scroll. The biggest step fell from 128 pixels to 27 on desktop.
- Between two pictures the page bends each one along a grid worked out from the 3D model (`flow.mjs`), so near pillars travel further than the far wall, as they would in a film. The graphics chip draws it (`site/src/lib/film.js`).
- One smoothing step only, a soft spring, and the walk rests on a whole picture only after scrolling has stopped.
- A few pictures around the current one are kept ready, more of them in the direction of travel.

## Keeping it useful

- The hours button and the menu never leave the screen, and "Hours and directions" is on the first screen.
- All words are real page text, so search, translation and screen readers can use them.
- People who ask for less motion, save data, or have no JavaScript get the same chapters as still pictures.
- Pictures load as you scroll, nearest first.

## What comes from photos, and what is a guess

| Part | Source |
|---|---|
| Tower: storeys, doorways, roof, nine kalasas, side view | Several photos, including one from above |
| Hall outside: eaves, arched niches with three finials each, front steps with steel rails, stone room, flagpole, dark paving | Photos |
| Hall inside: pillar rows, black polished floor with red diamond borders, grille gate with a painted panel above | Photos. The panel is left plain |
| Main shrine: carved stone walls, coloured storey, dome with leafy arches and lions | Your close-up photo. Older photos show red and white striped walls, so I followed the newer look |
| Side shrine with stone lattice walls, long white building with a gold parapet | Photos for the look. Their exact places are a guess |
| Sizes | Only the 135 ft height is reported. The rest is judged by eye |
| Layout inside the walls, back of the hall, outer walls | Partly guessed |
| Silver chariot: stepped base, pavilion, three-step roof, cap with crests, umbrella, horses, flower strings, strips of light | A photo and two videos you sent. Sizes judged from the people standing on it. The wheels are a guess, and the seat is left empty |
| Town, trees and street around the temple | Made up |
| Carved figures | Plain stand-ins on purpose. No deity is modelled |

## Next

1. Correct the model with your notes and photos, then draw the pictures again.
2. Test on real phones. Then you decide when to publish.

## Photos that would help most

- The tower from the back and the side, straight on
- The courtyard from two opposite corners
- One hall pillar, close up
- The courtyard side of the tower, and where the white building stands

Reference photos from the web were only looked at. None are saved in the project or used on the site.
Main sources: the photos you sent, Wikipedia (photo by Ramireddy), ourtemples.info, joonsquare.com, sanathanadharma.substack.com, mymarkapur.blogspot.com, gotirupati.blogspot.com, mana-raayalaseema.blogspot.com, jswtv.tv
