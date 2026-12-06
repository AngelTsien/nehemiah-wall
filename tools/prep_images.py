# 将牧师讲道幻灯片里的水彩图压缩成带“羽化边缘”的 webp（透明渐隐，免去运行时的 mask/overlay）
from PIL import Image, ImageEnhance
import numpy as np, os
SRC='/workspace/slides/nehemiah-vXOqR4/assets/'
OUT='/workspace/nehemiah-wall/img/'
os.makedirs(OUT,exist_ok=True)
# name: (src, dark, fx, fy)
J={'cover':('cover-wall.jpg',0,.10,.08),'ruins':('section1-ruins.jpg',0,.15,.14),'s4':('s4-weeping.jpg',0,.14,.14),'s5':('s5-cupbearer.jpg',0,.14,.14),
'night':('s6-night.jpg',0,.14,.14),'vision':('s7-vision.jpg',0,.14,.14),'build':('s8-build.jpg',0,.14,.14),'wall':('s9-wall.jpg',0,.14,.14),
'plot':('s10-plot.jpg',0,.14,.14),'fox':('s11-fox.jpg',.5,.14,.14),'surround':('s12-surround.jpg',.45,.14,.14),'shem':('s13-shemaiah.jpg',.55,.14,.14),
'bribe':('s14-bribe.jpg',.5,.14,.14),'growth':('s15-growth.jpg',0,.14,.14),'sword':('s16-sword.jpg',0,.14,.14),'prayer':('prayer.jpg',0,.14,.14),
'prayer2':('s18-prayer-wall.jpg',0,.14,.14),'ono':('s19-ono.jpg',0,.14,.14),'gates':('s20-gates.jpg',0,.14,.14),'restored':('s21-restored.jpg',0,.14,.14)}
def ss(t): t=np.clip(t,0,1); return t*t*(3-2*t)
for k,(f,dark,fx,fy) in J.items():
    im=Image.open(SRC+f).convert('RGB')
    if im.width>1280: im=im.resize((1280,round(im.height*1280/im.width)),Image.LANCZOS)
    if dark:
        a=np.asarray(im).astype(np.float32)/255
        a=a*(1-dark)+a*np.array([.62,.42,.34])*dark*1.6*0+0   # 先压亮度
        a=a*np.array([1,.86,.78])                               # 偏暖红
        a=np.clip(a*(1.0-dark*.55),0,1)
        im=Image.fromarray((a*255).astype(np.uint8))
        im=ImageEnhance.Contrast(im).enhance(1.12)
    w,h=im.size
    x=np.linspace(0,1,w)[None,:]; y=np.linspace(0,1,h)[:,None]
    al=ss(x/fx)*ss((1-x)/fx)*ss(y/fy)*ss((1-y)/fy)
    rgba=np.dstack([np.asarray(im),(al*255).astype(np.uint8)])
    Image.fromarray(rgba,'RGBA').save(OUT+k+'.webp',quality=84,method=5)
    print(k,im.size,os.path.getsize(OUT+k+'.webp')//1024,'KB')
m=Image.open('/workspace/nehemiah-wall/tools/map-base.png').convert('RGB'); m.save(OUT+'map.webp',quality=80,method=5); print('map',os.path.getsize(OUT+'map.webp')//1024,'KB')
