#!/bin/sh
# Run from the project directory with the Blender Python environment available.
set -eu
python="${BLENDER_PYTHON:-.cache/blender/bin/python}"
for id in pinus-pinea ginkgo-biloba acer-saccharum sequoiadendron-giganteum cocos-nucifera
do
  node --import tsx scripts/studio.mjs "$id" 42 1
  extra=''
  if [ "$id" = pinus-pinea ]; then extra='--save'; fi
  "$python" scripts/blender/review.py ".cache/studio/current/$id-42-1" "reviews/$id" 6 $extra > ".cache/$id.log" 2>&1
  grep 'widthBandsTopFirst' ".cache/$id.log"
done
node --import tsx scripts/report.mjs
