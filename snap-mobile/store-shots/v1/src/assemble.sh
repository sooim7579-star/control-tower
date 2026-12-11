#!/bin/bash
# usage: assemble.sh L
L=$1; S=/tmp/sf/i18n/$L; A=/tmp/sf/fr/$L; mkdir -p $A /tmp/sf/outL/$L/and /tmp/sf/outL/$L/ios
cp /tmp/sf/a/*.ttf $A/; cp /tmp/harness/out/doc/fonts/*.ttf $A/ 2>/dev/null
cp $S/cafe1.jpg $A/cafe1.jpg; cp $S/brunch1.jpg $A/br1.jpg; for i in 2 3 4; do cp $S/br$i.jpg $A/; done
cp $S/beach1.jpg $A/; cp $S/thumb_brunch.jpg $A/thumb_br.jpg; cp $S/thumb_beach.jpg $A/thumb_be.jpg
ffmpeg -v error -y -ss 2.2 -i $S/reel.mp4 -frames:v 1 $A/reel_1.jpg
ffmpeg -v error -y -ss ${REEL2:-8} -i $S/reel.mp4 -frames:v 1 $A/reel_8.jpg
cp $S/sh_title_bold.jpg $S/sh_duo_stack_bold.jpg $S/sh_duo_side_serif.jpg $A/; cp $S/shorts.png $A/shorts.png
cd $A && node /tmp/sf/gen.js /tmp/sf/i18n/fr_$L.json . 720 && cd /tmp/harness && node /tmp/sf/shoot.js $A /tmp/sf/outL/$L/and 720
cd $A && node /tmp/sf/gen.js /tmp/sf/i18n/fr_$L.json . 782 && cd /tmp/harness && node /tmp/sf/shoot.js $A /tmp/sf/outL/$L/ios 782 3.6667
python3 -c "
from PIL import Image
for i in range(1,7):
  p='/tmp/sf/outL/$L/ios/%d.png'%i; Image.open(p).convert('RGB').resize((1320,2868)).save(p)
"
