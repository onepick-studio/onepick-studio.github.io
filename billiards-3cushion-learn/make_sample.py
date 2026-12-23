from PIL import Image, ImageDraw, ImageFilter
import random
W,H=1200,760
im=Image.new('RGB',(W,H),(60,45,35))
d=ImageDraw.Draw(im)
for i in range(4000):
    x=random.randrange(W); y=random.randrange(H); c=random.randrange(40,80); d.point((x,y),(c,c-12,c-22))
d.rounded_rectangle([90,70,1110,690],radius=30,fill=(92,55,28))
d.rectangle([170,150,1030,610],fill=(28,120,78))
for i in range(30000):
    x=random.randrange(170,1030); y=random.randrange(150,610)
    p=im.getpixel((x,y)); im.putpixel((x,y),tuple(max(0,min(255,v+random.randrange(-8,9))) for v in p))
for k in range(1,8):
    x=170+k*(860/8)
    for y in (110,650):
        d.polygon([(x,y-9),(x+6,y),(x,y+9),(x-6,y)],fill=(240,235,215))
for k in range(1,4):
    y=150+k*(460/4)
    for x in (130,1070):
        d.polygon([(x-9,y),(x,y-6),(x+9,y),(x,y+6)],fill=(240,235,215))
def ball(cx,cy,col,hi):
    d.ellipse([cx-22+4,cy-22+6,cx+22+4,cy+22+6],fill=(15,60,40))
    for rr in range(22,0,-1):
        t=rr/22
        c=tuple(int(hi[j]*(1-t)+col[j]*t) for j in range(3))
        off=int((22-rr)*0.35)
        d.ellipse([cx-rr-off,cy-rr-off,cx+rr-off,cy+rr-off],fill=c)
ball(690,540,(225,222,210),(255,255,255))
ball(930,420,(230,180,20),(255,250,190))
ball(380,200,(200,30,25),(255,160,150))
im=im.filter(ImageFilter.GaussianBlur(0.6))
# slight perspective: top narrower
import numpy as np
src=np.float32([[150,90],[1050,90],[1110,690],[90,690]])
dst=np.float32([[90,70],[1110,70],[1110,690],[90,690]])
def coeffs(dst,src):
    A=[];B=[]
    for (x,y),(u,v) in zip(dst,src):
        A.append([x,y,1,0,0,0,-u*x,-u*y]); B.append(u)
        A.append([0,0,0,x,y,1,-v*x,-v*y]); B.append(v)
    return np.linalg.solve(np.array(A,float),np.array(B,float))
c=coeffs(dst,src)
out=im.transform((W,H),Image.PERSPECTIVE,c,Image.BICUBIC,fillcolor=(50,38,30))
out.save('sample_table.jpg',quality=90)
print('saved')
