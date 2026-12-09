#!/bin/sh
# Downloads the FluidR3 guitar recordings (CC BY 3.0, via gleitz/midi-js-soundfonts) the Guitar uses.
set -e
D="$(cd "$(dirname "$0")/.." && pwd)/public/labs/guitar/fluidr3"
mkdir -p "$D"
for inst in acoustic_guitar_steel acoustic_guitar_nylon electric_guitar_clean electric_guitar_jazz electric_guitar_muted overdriven_guitar distortion_guitar guitar_harmonics guitar_fret_noise; do
  mkdir -p "$D/$inst"
  for oct in 1 2 3 4 5 6 7; do for n in C Db D Eb E F Gb G Ab A Bb B; do echo "$inst $n$oct"; done; done
done | xargs -P 24 -n 2 sh -c 'f="'"$D"'/$0/$1.mp3"; [ -s "$f" ] || curl -sf -o "$f" "https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/$0-mp3/$1.mp3" || true'
find "$D" -name "*.mp3" -size -1k -delete
echo "Guitar samples in $D"
