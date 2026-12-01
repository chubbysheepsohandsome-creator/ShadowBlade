# 布里斯班夜驰 · 夜间自动修复手册

Each scheduled run follows this runbook. Each run is a fresh session. The source code is in this folder, and the live build is in `../brisbane/`.

## Time window
- Brisbane time (UTC+10). Runs are scheduled hourly each night from 22:00 to 05:00 until **2027-01-27 23:59**.
- After that date, do nothing. If you can delete the scheduled task (delete_trigger), delete it. Then end the run.

## Environment setup
```bash
cd ShadowBlade/brisbane-src
npm ci            # three r170 / esbuild / gltf-transform / meshoptimizer
python3 -c "import playwright" || pip install playwright --break-system-packages
# Use /usr/bin/google-chrome if it exists. Otherwise run: python3 -m playwright install chromium (and change executable_path in the tests)
python3 build.py  # -> dist/index.html
```
Network: only GitHub and npm/pip are reachable. Sketchfab, Steam, Kenney's site and Poly Pizza are blocked. Do not try to get around the block.

## Focus for each hour (pick by the current Brisbane hour)
| Hour | Focus |
|---|---|
| 22 | Full-map bug scan: `tests/t14.py` (pedestrians/cars inside buildings, in water, wrong heights, popping), `tests/t17.py` junctions, `tests/top.py` ortho map. Fix the worst one |
| 23 | Ugly textures: take screenshots with `tests/t12.py` / `tests/t21.py`, look at them with Read, pick the ugliest material (src/bnetex.js / world.js) and make it more realistic |
| 00 | **Realistic car models** (see the vehicle model section below) |
| 01 | Weather and lighting: rain, fog, dusk, night, reflections, clouds, lamp glow. Keep it phone-friendly |
| 02 | Gameplay: missions, police, events, properties, combat feel, balance |
| 03 | Performance and battery: draw calls, triangles, texture memory, frame cap, dynamic resolution |
| 04 | Phone UI and controls: `tests/mob.py`, portrait/landscape, safe areas, buttons overlapping |
| 05 | Full regression run + cleanup + tidy up this week's log |

Each run makes **one** clear improvement, or fixes a few small bugs. Keep the diff small and roll back easily.

## Gates that must pass (if any fails, do not deploy; only write the log)
1. `python3 build.py` succeeds, and dist/index.html is under 8 MB.
2. `tests/t14.py`: no new anomalies (it can only get better).
3. `tests/t2.py`, `tests/t20.py`, `tests/t22.py`: no pageerror (the radio CORS errors under file:// are expected and can be ignored, or run with `B3D=http://localhost:8766/index.html` on a local http.server).
4. `tests/mob.py`: phone sizes 844×390 / 667×375 / portrait all load, and no overlay is stuck.
5. Performance budget: `renderer.info.render.triangles` and `.calls` at the spawn point must not rise more than 15% compared with the previous run (record them in the log).
6. Take screenshots of the change, then **look at them yourself** with Read to confirm they really look better.

## Deploy
```bash
cp dist/index.html ../brisbane/index.html
# Bump ../brisbane/sw.js: brisbane3d-vN -> v(N+1)
git pull --rebase && git add -A . ../brisbane && git commit -m "brisbane autopilot: <one-line summary>" && git push
```
If the rebase conflicts, abort (`git rebase --abort`), write the log and end the run. Do not force-push. Do not touch other games in the repo.

## Vehicle model upgrade (2-month goal: a big jump over today's Kenney low-poly cars)
- Sources must have a clear licence: CC0, CC-BY, or MIT. Record the source, author, licence and link in `ASSETS.md`, and credit CC-BY assets on the in-game help page.
- **Do not use** Steam Workshop models or models ripped from commercial games; their licences do not allow reuse.
- Reachable sources: GitHub repos (for example the three.js example models, KhronosGroup glTF-Sample-Assets, and CC0/CC-BY packs mirrored on GitHub), plus models inside npm packages. If the licence cannot be confirmed, do not use it.
- Real cars are fine, but in the game UI use generic names (for example "意式超跑"). Remove or blur brand logos where possible.
- Phone budget: hero car ≤ 20k triangles, traffic car ≤ 6k (use LOD/decimation). Each car ≤ 500 KB after `gltf-transform` meshopt compression + 512 px webp/jpg textures. Wheels must be separate nodes so they can spin. Body paint must still work with Vehicle.setPaint.
- Pipeline: put the processed model at `assets/car_<type>.glb` (type = id in CARS, e.g. `super`). build.py embeds every `assets/car_*.glb` as `window.CAR_HQ`; `loadHQ` in src/assets.js uses it when it has a `car_<type>` node with children `body`, `wheel-front-left/right`, `wheel-back-left/right` (wheels at their hub, identity rotation, front = +Z) and a material named `paint`. Otherwise the Kenney car is used. See `tools/build_carconcept.mjs` for a worked example and `tests/tcar.py` (CAR=<type>) for chase-cam day/night shots.
- Replace one car type per night at most. Keep the Kenney model as the fallback so a failed load does not break the game.

## Log
Add one entry per run to `AUTOPILOT_LOG.md`: time, focus, what changed / why it was not deployed, triangles/calls, sw version.
