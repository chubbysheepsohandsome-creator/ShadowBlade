#!/bin/bash
# Runs the AUTOPILOT gates two at a time (more than ~4 parallel Chromes crash in the sandbox).
# Usage (from brisbane-src, after python3 build.py): bash tests/gates.sh   -> logs in /tmp/gates/
cd "$(dirname "$0")/.." || exit 1
mkdir -p /tmp/gates
# Serve the live radio folder next to dist/index.html (as on GitHub Pages), so the radio finds radio/wm/index.json
# instead of falling back to commons.wikimedia.org (blocked here; that fallback is never used on the live site).
[ -e dist/radio ] || ln -s ../../brisbane/radio dist/radio
(cd dist && python3 -m http.server 8766 >/dev/null 2>&1 &) ; sleep 1
export B3D=${B3D:-http://localhost:8766/index.html}
run(){ timeout 480 python3 "tests/$1.py" > "/tmp/gates/$1.txt" 2>&1; echo "$1 exit=$? :: $(grep -v 'agent-proxy\|accounts.google\|Allowed domains\|Use the Read' /tmp/gates/$1.txt | tail -n 2 | tr '\n' ' ' | cut -c1-220)"; }
for pair in "t14 t2" "t20 t22" "mob tui" "tauto treset" "tems tsteal" "tvib tbound" "tleak tpole" "tsearch ttreelod" "tped tsolid" "tdeliv ttaxi" "tshadow tjobui" "tpark tblock" "tdetail tmenu" "tyield thud" "tbg tpedjump" "tdynflash tevent" "tblob tslide" "tpauserot tprop" "tfarch ttoastbox" "tovl tpanel" "tpedstatic twreck" "tfireui treturn" "tcop tlamp" "tnighttree tram" "tpedbatch tjobprop" "tfarcar tstorybust" "tlampb tmapdrag" "tjourney tpush" "tneargb tcamclip" "ttreecam tglow" "tstealfoot tjobtoast" "tfclod thallsh" "tjpbtoast tcrownnear" "tracefoot tmapfill" "ttaxicar thalllod" "tdlg tradiomap" "tbustfoot tlmroad" "tfartree tmaparrow" "tpolecam troofwet" "tfartrunk tmapicons" "trobblock trailroad" "tmerivale thero" "twallwet trobnarrow" "ttoastov tlineov" "tdash tpropwet" "tpalmlod tbigfit" "tzebline twetpaint" "tmapzoom tbankwet" "tfootchase tcopfoot" "tshlod tplaza" "tcopyield tfarhide" "tferrywet tpavedir" "tferrydraft tplate" "tbeads tcopshoot" "tfcbm tfcbmzoom" "tmapme tmapkeep"; do set -- $pair; run "$1" & { [ -n "$2" ] && run "$2"; }; wait; done

node tests/tdynres.mjs | tail -n 1
node tests/tfogcull.mjs | tail -n 1
node tests/tstorm.mjs 2>/dev/null | tail -n 1
node tests/tmoon.mjs 2>/dev/null | tail -n 1

# Summary: any python gate that printed a FAIL result, a Traceback or a non-empty pageerror list
bad=$(grep -lE "RESULT FAIL|Traceback|^FAIL" /tmp/gates/*.txt 2>/dev/null | xargs -r -n1 basename | tr '\n' ' ')
echo "SUMMARY: ${bad:-all python gates clean (check t2 404s are only sw/radio)}"
