"""Draw fictional photo and crop exhibits for the public-record labs."""
from PIL import Image,ImageDraw
from random import Random
from pathlib import Path
from math import sin
out=Path(__file__).resolve().parents[1]/'assets'
r=Random(185)
im=Image.new('RGB',(240,120))
d=ImageDraw.Draw(im)
def box(x,y,w,h,c): d.rectangle([x,y,x+w-1,y+h-1],fill=c)
def line(*p,c): d.line(p,c)
def oval(x,y,w,h,c):d.ellipse([x,y,x+w,y+h],fill=c)
def sky():
    for y in range(60):
        box(0,y,240,1,(125+y,155+y,189+y))
    for _ in range(14):
        x,y=r.randint(0,230),r.randint(6,38)
        for i in range(9):
            dx=r.randint(-19,21)
            box(x+dx,y-r.randint(0,4),r.randint(5,18),r.randint(1,4),'#c3d0da')
    for i in range(4):
        for x in range(240):
            v=int(36+6*sin((x+10*i)/(9+i*2))+4*sin(x/6)+i*6+r.randint(-2,2))
            box(x,v,1,70-v,['#97abbd','#758ba2','#557888','#395867'][i])
def tree(x,y,h):
    box(x-1,y-h,3,h,'#473e48')
    for j in range(5):
        dx,dy=r.randint(-6,3),r.randint(-5,4)
        oval(x+dx-3,y-h+dy,9,9,'#244952')
        oval(x+dx-3,y-h+dy-1,8,7,'#3f7966')
        oval(x+dx-2,y-h+dy-2,5,5,'#78a365')
def tower(x,y):
    for i in range(45):
        w=8-i//15
        box(x-w,y-i,2*w,1,['#c55c52','#f0e4ba'][i//7%2])
        box(x+3,y-i,w-3,1,['#804358','#9291a3'][i//7%2])
        box(x-w,y-i,1,1,'#ffe6a5')
    box(x-9,y-45,18,2,'#353749')
    box(x-5,y-53,10,8,'#272f4c')
    box(x-4,y-52,3,6,'#fff1ac')
    box(x,y-52,3,6,'#ffa169')
    for i in range(7):box(x-i,y-60+i,2*i+1,1,'#773d52')
    box(x,y-63,1,4,'#31334e')
    box(x-7,y-26,3,5,'#503646')
    box(x-4,y-8,5,9,'#4b3345')
def bridge(x,y,w,count):
    for idx in range(count):
        for j in range(w):
            t=j/(w-1)*2-1
            h=int(w*.63*(1-max(0,1-(t*1.14)**2)**.5))+5
            xx=x+idx*w+j
            box(xx,y-2,1,h+2,'#3e3e59')
            box(xx,y-1,1,h-3,'#a9877c')
            box(xx,y+h-4,1,2,'#e7c39a')
            if j%5==0:box(xx,y-6,1,5,'#46445c')
    box(x,y-7,count*w,1,'#46445c')
    box(x,y-2,count*w,2,'#f7d4a2')
    for i in range(count*4):
        box(x+r.randrange(count*w-3),y+1,3,1,'#7b6b75')
sky()
box(0,65,240,55,'#80a65b')
for x in range(5,244,12):tree(x,67,r.randint(8,21))
tower(38,70)
oval(44,67,119,41,'#46664a')
oval(45,67,115,39,'#cbcb7a')
oval(47,67,112,37,'#427c92')
oval(50,69,108,34,'#75b4c1')
for _ in range(110):
    x,y=r.randint(50,145),r.randint(69,104)
    if ((x-104)/51)**2+((y-86)/18)**2<1:
        box(x,y,r.randint(1,8),1,r.choice(['#55969c','#aed6c9','#8bd1cf']))
for _ in range(120):
    x,y=r.randrange(238),r.randint(71,119)
    if im.getpixel((x,y))==(128,166,91):box(x,y,3,1,r.choice(['#54865b','#bfd367']))
bridge(151,49,26,3)
for x in (0,11,21,227,236):tree(x,r.randint(83,98),r.randint(18,38))
for x in range(0,244,6):
    oval(x-3,r.randint(108,118),12,13,'#3c7254')
im.save(out/'park.png')
sky()
box(0,64,240,56,'#7199a9')
for i in range(120):box(r.randint(0,240),r.randint(68,119),r.randint(1,13),1,r.choice(['#b6d1cd','#669196']))
bridge(8,44,56,4)
im.crop((8,14,232,96)).save(out/'bridge.png')
im.crop((64,14,232,96)).save(out/'crop.png')
sky()
box(0,65,240,55,'#638453')
for x in range(5,245,10):tree(x,68,r.randint(12,30))
tower(30,71)
bridge(160,52,23,3)
box(59,40,100,50,'#292947')
box(63,47,92,34,'#692e68')
for x in range(64,152,10):
    box(x,48,3,30,'#a44881')
    box(x+4,48,2,29,'#c5648d')
for x in range(60,158,3):
    box(x,38,1,6,'#eeae83')
box(61,46,97,2,'#ffe5a4')
box(69,52,82,22,'#392756')
for x in (56,149):
    box(x,71,13,19,'#151d33')
    oval(x+2,75,8,8,'#34405a')
    oval(x+5,78,2,2,'#192139')
for i,ch in enumerate(['1000111011101011000110001','0111010001100011000101110','0111110001011100000111110','0111110001011100000111110','1111100001001000100011111','1111110000111100000111110']):
    x=73+12*i+(4 if i>3 else 0)
    for j,p in enumerate(ch):
        if p=='1':box(x+j%5*2,56+j//5*3,2,3,'#ffe7aa')
for _ in range(80):box(r.randrange(240),r.randint(91,119),3,1,r.choice(['#98b465','#457452']))
im.save(out/'stage.png')
