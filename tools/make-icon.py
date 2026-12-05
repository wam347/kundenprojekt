import os
from PIL import Image, ImageDraw
N=32
BG=(27,31,59); OUT=(58,32,20); CRUST=(214,140,58); CRUSTL=(240,180,90)
CHEESE=(244,211,94); CHEESED=(226,180,60); PEP=(214,40,57); PEPL=(240,110,110); BASIL=(82,183,136)
g=[[None]*N for _ in range(N)]
def P(x,y,c):
    if 0<=x<N and 0<=y<N: g[y][x]=c
# Slice: top edge y=8 from x=5..26, tip at (15.5, 28)
top,tip=8,28
for y in range(top,tip+1):
    t=(y-top)/(tip-top)
    half=10.5*(1-t)+0.5
    x0=round(15.5-half); x1=round(15.5+half)
    for x in range(x0,x1+1): P(x,y,CHEESE)
    if x1-x0>=2: P(x1,y,CHEESED); P(x1-1,y,CHEESED)
# Crust band (slightly arched)
for x in range(4,28):
    d=abs(x-15.5)
    yt=4 if d<7 else (5 if d<10 else 6)
    for y in range(yt,9): P(x,y,CRUST)
    P(x,yt,CRUSTL) if d<11 else None
# Cheese drip
for (x,y) in [(9,25),(9,26),(20,23),(20,24),(20,25)]: pass
for (x,y) in [(8,22),(8,23),(22,21),(22,22),(23,21)]: pass
# Pepperoni
def pep(cx,cy):
    for dx in range(-2,3):
        for dy in range(-2,3):
            if abs(dx)+abs(dy)<=3 and not (abs(dx)==2 and abs(dy)==2): P(cx+dx,cy+dy,PEP)
    P(cx-1,cy-2+1-1,PEPL); P(cx-2,cy-1,PEPL) if False else None
    P(cx-1,cy-1,PEPL)
pep(11,12); pep(20,14); pep(14,20); pep(16,24) if False else None
# Basil
for (x,y) in [(16,11),(17,11),(9,16)] : pass
P(17,10,BASIL);P(18,10,BASIL);P(17,11,BASIL)
P(9,17,BASIL);P(10,17,BASIL)
P(15,24,BASIL)
# Outline
src=[row[:] for row in g]
for y in range(N):
    for x in range(N):
        if src[y][x] is None:
            for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                xx,yy=x+dx,y+dy
                if 0<=xx<N and 0<=yy<N and src[yy][xx] is not None: g[y][x]=OUT;break
def render(size, rounded=True, pad=0):
    s=size//N if size>=N else 1
    base=Image.new('RGBA',(N,N),BG+(255,))
    for y in range(N):
        for x in range(N):
            if g[y][x]: base.putpixel((x,y),g[y][x]+(255,))
    im=base.resize((N*max(1,size//N),)*2,Image.NEAREST).resize((size,size),Image.NEAREST)
    if rounded:
        m=Image.new('L',(size,size),0); ImageDraw.Draw(m).rounded_rectangle([0,0,size-1,size-1],radius=size//5,fill=255)
        o=Image.new('RGBA',(size,size),(0,0,0,0)); o.paste(im,(0,0),m); im=o
    return im

out=os.path.join(os.path.dirname(__file__),'..','public')
render(512,False).save(f'{out}/icon-512.png')
render(192,False).save(f'{out}/icon-192.png')
render(180,False).save(f'{out}/apple-touch-icon.png')   # iOS rundet selbst
render(64).save(f'{out}/favicon.png')
render(64).save(f'{out}/favicon.ico',sizes=[(16,16),(32,32),(48,48),(64,64)])

