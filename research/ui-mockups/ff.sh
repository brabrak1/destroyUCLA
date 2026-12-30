cd $(dirname $0); python3 ff.py || exit 1
for a in f1 f2 f3 f4 g1 g2 g3 g4; do "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1.5 --user-data-dir=$PWD/prof --window-size=1440,900 --screenshot=$PWD/$a.png file://$PWD/$a.svg 2>/dev/null; done
python3 -c "
from PIL import Image
a=Image.new('RGB',(1500,1880))
for k,n in enumerate(['f1','f2','f3','f4','g1','g2','g3','g4']):
  i=Image.open(n+'.png').convert('RGB'); i.save(n+'.webp',quality=84); a.paste(i.resize((740,462)),((k%2)*750,(k//2)*470))
a.save('f.png')"
