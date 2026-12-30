cd $(dirname $0); rm -rf f60; python3 anim.py f60 60 || exit 1; node snap.mjs f60 1920 1200 8; rm -f f60/*.svg
one(){ ffmpeg -v error -y -framerate 60 -i f60/$1%04d.png -c:v libx264 -preset medium -crf 22 -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -an $2.mp4
python3 - $1 $2 <<'P'
import sys,glob
from PIL import Image,ImageChops,ImageStat
k,n=sys.argv[1:]; fs=sorted(glob.glob(f'f60/{k}*.png')); Image.open(fs[-1]).convert('RGB').save(n+'-end.webp',quality=88); Image.open(fs[0]).convert('RGB').save(n+'-start.webp',quality=86)
im=[Image.open(f).convert('L').resize((480,300)) for f in fs]; d=[ImageStat.Stat(ImageChops.difference(a,b)).mean[0] for a,b in zip(im,im[1:])]
print(n,len(fs),'max',round(max(d),1),'jumps',[(i+1,round(d[i],1)) for i in range(1,len(d)-1) if d[i]>1.6*(d[i-1]+d[i+1])/2+.4],[round(x,1) for x in d[::24]])
P
}
one t trojan & one b bear & wait; ls -l *.mp4 *-end.webp *-start.webp | awk '{print $5,$NF}'
