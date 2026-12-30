cd $(dirname $0); rm -rf i60; python3 idle.py i60 60 && node snap.mjs i60 1920 1000 8 font; rm -f i60/*.svg; ls i60 | wc -l
ffmpeg -v error -y -framerate 60 -i i60/i%04d.png -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -an title.mp4 &
python3 - <<'P'
import glob
from multiprocessing import Pool
from PIL import Image,ImageChops,ImageStat
def L(f): return Image.open(f).convert('L').resize((480,250))
if __name__=='__main__':
    fs=sorted(glob.glob('i60/*.png')); Image.open(fs[0]).convert('RGB').save('title-start.webp',quality=88)
    im=[L(f) for f in fs]; im.append(im[0]); d=[ImageStat.Stat(ImageChops.difference(a,b)).mean[0] for a,b in zip(im,im[1:])]
    print(len(fs),'max',round(max(d),1),'loop seam',round(d[-1],2),'before it',round(d[-2],2),'after',round(d[0],2),'jumps',[(i+1,round(d[i],1)) for i in range(1,len(d)-1) if d[i]>1.6*(d[i-1]+d[i+1])/2+.4])
P
wait; ls -l title.mp4
