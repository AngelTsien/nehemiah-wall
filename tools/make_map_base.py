import json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
G='assets/geo/'
W,H=1450,1320   # 7.25 x 6.6 in @200dpi
LON0,LON1,LAT0,LAT1=27.5,51.0,22.5,40.5
K=math.cos(math.radians(31.5))
def P(lon,lat,box=(0,0,W,H),ext=(LON0,LON1,LAT0,LAT1)):
    x0,y0,x1,y1=box; a,b,c,d=ext
    return (x0+(lon-a)/(b-a)*(x1-x0), y0+(d-lat)/(d-c)*(y1-y0))
def polys(fn):
    out=[]
    for f in json.load(open(G+fn))['features']:
        g=f['geometry']; 
        if g is None: continue
        cs=g['coordinates']
        if g['type']=='Polygon': cs=[cs]
        if g['type'] in('Polygon','MultiPolygon'):
            for p in cs: out.append((f['properties'],p))
    return out
def lines(fn,names):
    out=[]
    for f in json.load(open(G+fn))['features']:
        if f['properties'].get('name') not in names: continue
        g=f['geometry']; cs=g['coordinates']
        if g['type']=='LineString': cs=[cs]
        for l in cs: out.append((f['properties']['name'],l))
    return out
LAND=polys('ne_50m_land.geojson'); LAKES=polys('ne_50m_lakes.geojson')
RIV=lines('ne_50m_rivers_lake_centerlines.geojson',{'Nile','Euphrates','Tigris','Jordan','Indus'})
rng=np.random.default_rng(7)
def noise(w,h,scale,amp):
    n=rng.random((h//scale+2,w//scale+2))
    im=Image.fromarray((n*255).astype('uint8')).resize((w,h),Image.BICUBIC)
    return im
def mask_from(ps,box,ext,size):
    m=Image.new('L',size,0); d=ImageDraw.Draw(m)
    for pr,p in ps:
        d.polygon([P(*c[:2],box=box,ext=ext) for c in p[0]],fill=255)
        for hole in p[1:]: d.polygon([P(*c[:2],box=box,ext=ext) for c in hole],fill=0)
    return m
def wash(base,mask,color,alpha,edge=6,soft=3):
    # watercolor: uneven pigment + darker edge
    m=mask.filter(ImageFilter.GaussianBlur(soft))
    n=noise(base.width,base.height,60,1); n2=noise(base.width,base.height,12,1)
    a=np.asarray(m,float)/255*alpha*(0.82+0.18*np.asarray(n,float)/255)*(0.93+0.07*np.asarray(n2,float)/255)
    er=mask.filter(ImageFilter.GaussianBlur(edge)); e=np.asarray(mask,float)/255-np.asarray(er,float)/255
    a=np.clip(a+np.clip(e,0,1)*alpha*0.9,0,1)
    layer=Image.new('RGB',base.size,color)
    return Image.composite(layer,base,Image.fromarray((a*255).astype('uint8')))
EMPIRE=[(20,32.6),(22,30),(25,29),(29,25),(31.5,22.5),(33.5,23.5),(34.6,28),(35,29.5),(36.6,30.3),(38.2,31.3),(40.5,31.4),(43,30.6),(45.5,29.8),(48.2,29.6),(52,27.2),(56,26.5),(58,25),(62,25),(66,24.5),(68,23.3),(71,24),(72.5,28),(73.2,31.5),(72,34.5),(71,36.5),(69.5,38.5),(69.5,41),(66,43),(62,42.3),(58,41.2),(55,41.5),(52,42.3),(49,42.3),(47,42.8),(44,42),(41.5,41.6),(36,42),(32,42.2),(28,41.6),(26,40.6),(26.3,39),(27,37),(28,36.3),(31,36.2),(33,34),(30,31.4),(25,31.9),(20,32.6)]
FONT_B='/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'; FONT_R='/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc'
def F(s,b=True): return ImageFont.truetype(FONT_B if b else FONT_R,s,index=2)  # index 2 = SC
SEA=(200,206,196); PAPER=(241,231,213); LANDC=(234,219,192); GOLD=(218,182,113); RUST=(133,55,40); INK=(64,64,64); RIVC=(120,140,140)
def draw_map(size,ext,detail=True):
    w,h=size; box=(0,0,w,h)
    img=Image.new('RGB',size,PAPER)
    # paper grain
    g=np.asarray(noise(w,h,3,1),float)/255; arr=np.asarray(img,float)*(0.97+0.03*g[...,None]); img=Image.fromarray(arr.astype('uint8'))
    land=mask_from(LAND,box,ext,size); lakes=mask_from([x for x in LAKES if x[0].get('name') in('Caspian Sea','Dead Sea','Sea of Galilee','Lake Nasser') or x[0].get('scalerank',9)<=1],box,ext,size)
    land=ImageChops.subtract(land,lakes)
    sea=ImageChops.invert(land)
    img=wash(img,sea,SEA,0.85,edge=10 if detail else 4,soft=2)
    img=wash(img,land,LANDC,0.55,edge=3,soft=1)
    emp=mask_from([({},[EMPIRE])],box,ext,size)
    emp=ImageChops.multiply(emp,land)
    img=wash(img,emp,GOLD,0.55,edge=12 if detail else 4,soft=3)
    d=ImageDraw.Draw(img)
    # coast line, soft
    edge=land.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(0.8))
    img=Image.composite(Image.new('RGB',size,(150,140,120)),img,edge.point(lambda v:min(255,v*2)))
    d=ImageDraw.Draw(img)
    for name,l in RIV:
        if not detail and name!='Indus' and name!='Nile' and name not in('Euphrates','Tigris'): continue
        pts=[P(*c[:2],box=box,ext=ext) for c in l]
        d.line(pts,fill=RIVC,width=4 if detail else 2,joint='curve')
    return img
img=draw_map((W,H),(LON0,LON1,LAT0,LAT1))
d=ImageDraw.Draw(img)
def txt(lon,lat,s,size,color=INK,b=True,anchor='mm',halo=True,spacing=0,xy=None):
    x,y=xy if xy else P(lon,lat); f=F(size,b)
    if spacing: s=(' '*spacing).join(s)
    if halo: d.text((x,y),s,font=f,fill=color,anchor=anchor,stroke_width=max(3,size//9),stroke_fill=PAPER)
    else: d.text((x,y),s,font=f,fill=color,anchor=anchor)
# region labels
txt(45.2,36.6,'波斯帝国',64,(150,90,40),spacing=1,halo=False)
txt(30.6,27.0,'埃及',56,(120,85,50),halo=False)
txt(38.6,28.6,'阿拉伯',52,(120,85,50),halo=False); txt(38.6,27.4,'基善',38,RUST,b=False,halo=False)
txt(30.2,33.6,'地中海',44,(95,115,115),b=False,halo=False,spacing=1)
txt(49.7,28.0,'波斯湾',38,(95,115,115),b=False,halo=False)
txt(41.3,35.15,'幼发拉底河',36,(85,110,110),b=False,halo=False)
# route
route=[(48.26,32.19),(47.0,32.6),(45.6,32.75),(44.42,32.54),(43.7,33.2),(42.83,33.64),(41.98,34.37),(40.89,34.55),(40.14,35.33),(39.0,35.95),(38.1,36.05),(37.16,36.2),(36.75,35.13),(36.29,33.51),(35.75,32.75),(35.45,32.2),(35.23,31.78)]
def smooth(pts,n=12):
    out=[]; p=[pts[0]]+pts+[pts[-1]]
    for i in range(1,len(p)-2):
        p0,p1,p2,p3=p[i-1],p[i],p[i+1],p[i+2]
        for t in np.linspace(0,1,n,endpoint=False):
            t2,t3=t*t,t*t*t
            out.append(tuple(0.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3) for k in range(2)))
    out.append(pts[-1]); return out
sp=[P(*c) for c in smooth(route)]
import json as _j
_j.dump([[round(x,1),round(y,1)] for x,y in sp],open('/workspace/nehemiah-wall/tools/route.json','w'))
# cities
def city(lon,lat,r=11,main=False):
    x,y=P(lon,lat)
    if main: d.ellipse([x-r-6,y-r-6,x+r+6,y+r+6],outline=RUST,width=4)
    d.ellipse([x-r,y-r,x+r,y+r],fill=RUST if main else INK,outline=PAPER,width=3)
    return x,y
def leader(p,q): d.line([p,q],fill=INK,width=2)
xs,ys=city(48.26,32.19,r=13,main=True); txt(0,0,'书珊',56,RUST,xy=(xs-4,ys-58))
xb,yb=city(44.42,32.54,r=12); txt(0,0,'巴比伦',48,INK,xy=(xb+6,yb+52))
xj,yj=city(35.23,31.78,r=12,main=True)
lj=(xj+150,yj+92); leader((xj+14,yj+14),(lj[0]-90,lj[1]-24)); txt(0,0,'耶路撒冷',52,RUST,xy=lj)
xa,ya=city(34.65,31.80,r=9); la=(xa-120,ya+40); leader((xa-8,ya+5),(la[0]+56,la[1]-12)); txt(0,0,'亚实突',40,INK,xy=la)
xsm,ysm=city(35.20,32.28,r=9); ls=(xsm-150,ysm-58); leader((xsm-8,ysm-6),(ls[0]+70,ls[1]+26)); txt(0,0,'撒玛利亚',40,INK,xy=ls); txt(0,0,'参巴拉',40,RUST,b=False,xy=(ls[0],ls[1]-46))
xm,ym=city(35.93,31.95,r=9); lm=(xm+100,ym-30); leader((xm+10,ym-3),(lm[0]-46,lm[1]+6)); txt(0,0,'亚扪',40,INK,xy=lm); txt(0,0,'多比雅',40,RUST,b=False,xy=(lm[0]+14,lm[1]-44))
xu,yu=P(34.75,30.95); txt(0,0,'犹大',40,(110,70,40),xy=(xu-30,yu+20))
# inset: whole empire
IW,IH=580,334; ext=(18,76,18,46)
ins=draw_map((IW,IH),ext,detail=False); di=ImageDraw.Draw(ins)
bx0,by0=P(LON0,LAT1,box=(0,0,IW,IH),ext=ext); bx1,by1=P(LON1,LAT0,box=(0,0,IW,IH),ext=ext)
di.rectangle([bx0,by0,bx1,by1],outline=RUST,width=3)
fi=F(30); di.text(P(69.5,26.2,box=(0,0,IW,IH),ext=ext),'印度河',font=F(28,False),fill=(85,110,110),anchor='mm')
di.text((IW-12,IH-10),'波斯帝国全境',font=fi,fill=(130,80,40),anchor='rd')
di.rectangle([0,0,IW-1,IH-1],outline=INK,width=2)
img.paste(ins,(W-IW-24,H-IH-24))
# frame + compass
d=ImageDraw.Draw(img)
d.rectangle([2,2,W-3,H-3],outline=RUST,width=4)
cx,cy=70,90; d.polygon([(cx,cy-46),(cx-14,cy),(cx,cy-10),(cx+14,cy)],fill=RUST); d.text((cx,cy-62),'北',font=F(28),fill=RUST,anchor='mm')
img.save('/workspace/nehemiah-wall/tools/map-base.png'); print('ok',img.size)
