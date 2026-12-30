#!/bin/zsh
# Renders every frame of the walk. Run: ./render-walk.sh FOLDER   (finished frames are kept, so it can be stopped and started again)
# It rests after each frame so the Mac stays usable. For full speed: REST=0 ./render-walk.sh FOLDER
# Without this limit Blender queues far too much work at once: 11 GB of memory instead of 5, and three times slower.
export CYCLES_CONCURRENT_STATES_FACTOR=0.1
set -e; cd "${0:A:h}"; OUT=${1:A}; NODE=${NODE:-$HOME/.local/node/bin/node}; B=/Applications/Blender.app/Contents/MacOS/Blender
# the chariot on its own, turning, for the festival pages
nice -n 10 $B -b --factory-startup --python-exit-code 1 --python car.py -- "$OUT/car" 1040 1220 64 40 -10 36 2>&1 | grep -E "Error|FRAME" || true
for step in 8 1; do $NODE shots.mjs "$OUT/spec$step" $step
  for m in wide-night tall-night wide-cut tall-cut wide-day tall-day wide-hall tall-hall; do nice -n 10 $B -b temple.blend --python-exit-code 1 --python real.py -- "$OUT/png" "$OUT/spec$step/$m.json" 2>&1 | grep -E "Error|FRAME" || true; echo "$m $step done $(date +%T)"; done; done
# how the pictures glide into each other
$NODE flow.mjs "$OUT"
