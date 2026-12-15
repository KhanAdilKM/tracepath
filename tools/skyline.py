"""Rebuild the original, low resolution skyline artwork. Requires Pillow."""
from PIL import Image, ImageDraw, ImageColor
from math import hypot,sin,pi
from random import Random
from pathlib import Path

random=Random(14021)
r=random.randint
pick=random.choice
width,height=480,136
im=Image.new("RGB",(width,height))
d=ImageDraw.Draw(im)
def rect(x,y,w,h,c): d.rectangle((x,y,x+w-1,y+h-1),c)
def line(points,c,w=1): d.line(points,fill=c,width=w)
def dot(x,y,c): d.point((x,y),c)
def poly(points,c): d.polygon(points,c)
def rgb(c): return ImageColor.getrgb(c) if isinstance(c,str) else c
def mix(a,b,p): return tuple(round(u+(v-u)*min(1,max(0,p))) for u,v in zip(rgb(a),rgb(b)))
def sun(x,y,dx,dy,c,strength=1):
    for i in range(max(0,x-dx),min(width,x+dx)):
        for j in range(max(0,y-dy),min(height,y+dy)):
            a=max(0,1-hypot((i-x)/dx,(j-y)/dy))**2
            dot(i,j,mix(im.getpixel((i,j)),c,a*strength))
def sky(y):
    stops=[(0,'#121639'),(26,'#362474'),(56,'#7346b7'),(75,'#bd61ce'),(88,'#fe86b5'),(100,'#ffb892'),(136,'#b959b9')]
    for (a,c),(b,q) in zip(stops,stops[1:]):
        if a<=y<=b: return mix(c,q,(y-a)/(b-a))
for y in range(height): rect(0,y,width,1,sky(y))
sun(392,51,102,97,'#fb7199',0.64)
# Wide, terraced clouds with illuminated undersides.
def clouds(x,y,w,h,c,lit):
    skyline=[0]*w
    for a in range(w//4+2):
        m=r(0,w-1)
        top=r(1,h)*sin((m/w)*pi)
        reach=r(3,h+5)
        for i in range(max(0,m-reach),min(w,m+reach)):
            skyline[i]=max(skyline[i],int(top*(1-((i-m)/reach)**2)**.45))
    for i,k in enumerate(skyline):
        if k>0: rect(x+i,y-k,1,k,c)
    for j in range(7):
        xx=r(0,w-2)
        rect(x+xx,y-r(1,2),r(2,min(w-xx,22)),1,lit)
    for j in range(4): rect(x+r(-4,w),y+r(0,4),r(3,13),1,c)
for x,y,w,h,c,l in [(73,30,178,23,'#241f5c','#382970'),(185,48,94,15,'#473087','#7348af'),
(235,53,70,9,'#563499','#8651b2'),(270,65,98,10,'#8f48ae','#e470c4'),
(353,69,70,5,'#e372bb','#ff96c0'),(390,59,134,14,'#8741a3','#d66bba'),
(451,30,80,14,'#432578','#643690'),(150,74,133,15,'#9e51b1','#dd6ec1'),
(194,82,58,7,'#c763c1','#ff88ba'),(418,76,100,10,'#c257ac','#f682b1')]:
    clouds(x,y,w,h,c,l)
for i in range(190):
    x,y=r(115,479),r(0,76)
    dot(x,y,pick(['#af8ad6','#7365ad','#907fdc','#7266c7','#dfbaff','#f3c9ff']))
for x,y in [(253,21),(302,32),(429,21),(353,12),(283,48),(202,35),(368,56),(456,41)]:
    sun(x,y,6,6,'#e2aeff',.45)
    line([(x-1,y),(x+1,y)],'#ffdfec')
    line([(x,y-2),(x,y+2)],'#ffdfec')
    dot(x,y,'#ffffff')
for x,y,m in [(265,36,34),(357,29,14),(191,19,21)]:
    for i in range(m): dot(x+i,y-int(i*.48),mix('#eee5fe',im.getpixel((x+i,y-int(i*.48))),i/m))
# Moon and slivers of cloud.
mx,my=393,40
sun(mx,my,53,53,'#ffcda0',.94)
for rad,col in [(23,'#f398b1'),(22,'#ffc3ae'),(21,'#fff1cb')]:
    d.ellipse((mx-rad,my-rad,mx+rad,my+rad),col)
for y in range(my-20,my+22):
    for x in range(mx-21,mx+22):
        if im.getpixel((x,y))==rgb('#fff1cb'): dot(x,y,mix('#fff6d2','#ffbfad',((y-my+21)/42)**1.8))
for x,y,w in [(410,39,18),(402,41,17),(358,51,21),(365,53,26),(401,57,31),(395,59,25),(368,61,34),(379,62,20)]:
    rect(x,y,w,1,mix(sky(y),'#ffa3aa',.68))
for y in (73,78,81,83,86,88):
    for i in range(5): rect(r(235,469),y,r(4,25),1,mix('#ff83ad','#ffce99',r(0,6)/10))

def building(x,y,w,h,face,side,trim,windows,lanes=2):
    k=max(2,w//4)
    rect(x,y,w,h,face); rect(x+w-k,y,k,h,side)
    rect(x,y,w,1,trim)
    if r(0,2)==0: rect(x+w-1,y,1,h,trim)
    rect(x+2,y-r(1,4),max(1,w//3),4,face)
    if r(0,4)<2:
        m=x+w//2
        rect(m,y-r(4,9),1,10,face)
        if w>9: rect(m-1,y-4,2,5,face)
    for j in range(y+3,y+h-1,lanes+1):
        if r(0,10)==1: continue
        for i in range(x+2,x+w-k,3):
            if r(0,10)>5: continue
            rect(i,j,pick([1,2,2]),pick([1,lanes]),pick(windows))
        if r(0,3)==0: rect(x+w-k+1,j,max(1,k-2),1,pick(windows))
for i in range(3):
    x=90
    palette=[('#af5eaa','#cc6ab2','#ffb3bd',['#e989bf','#e990be','#ffbfaa']),
       ('#754897','#9e54a8','#e47db6',['#fc8acd','#faaf9e','#de73c0','#9456be']),
       ('#502f86','#72439f','#b76ec5',['#db73d1','#ff85c2','#a769e8','#ffcb9e','#88b8f3'])][i]
    while x<width:
        w=r(4+i,10+i*2)
        y=r(78+i*8,99+i*8)+int(4*sin(x/17))
        building(x,y,w,140-y,*palette,1)
        x+=w+r(0,2)
win=['#9160db','#8353b6','#c468c9','#4d419e','#fc8dc1','#67baf0','#5349a0']
def beacon(x,y):
    sun(x,y,6,6,'#f92267',.7)
    rect(x,y,2,1,'#ff859e')
    dot(x,y,'#ffe59b')
def tower(x,y,w):
    c='#211a51'
    edge='#aa5cbd'
    rect(x+w//2,y-23,1,25,c);beacon(x+w//2,y-23)
    rect(x+w//2-1,y-13,3,16,c);rect(x+w//2+1,y-13,1,13,edge)
    rect(x+3,y-5,w-6,8,c);rect(x+3,y-4,w-6,1,'#f75c9c')
    rect(x+1,y-1,w-2,4,c)
    building(x,y,w,139-y,c,'#3e2b81',edge,win)
    for yy in range(y+2,125,5): rect(x+1,yy,1,4,'#c45aff')
    rect(x+4,y+3,1,25,'#7f66ea');rect(x+w-4,y+1,1,23,'#f477de')
    rect(x+w-2,y-9,1,10,c);beacon(x+w-2,y-9)
tower(258,58,16);tower(421,65,14)
for x,y,w in [(205,59,20),(222,79,17),(246,87,12),(277,92,14),(293,77,10),(348,93,12),(359,81,13),(406,88,20),(435,80,13),(464,60,17),(184,88,20)]:
    building(x,y,w,139-y,'#29225c','#463188','#985ec8',win)
for x,y,w in [(225,94,22),(243,106,21),(262,85,18),(280,111,15),(292,101,18),(365,105,18),(382,99,22),(412,108,22),(400,76,11),(446,89,19),(457,71,20),(158,55,29),(185,83,21)]:
    building(x,y,w,139-y,'#161638','#2c215d','#7852a6',['#3754ae','#52409b','#6b44b6','#f386cc','#ff947b','#72baf2'])
for x,y in [(232,94),(390,99),(450,89),(173,55),(275,85)]:
    rect(x,y-8,1,9,'#12132f');beacon(x,y-8)
# Near cables and power lines.
ink='#0b0c20'
for x,y,w,h in [(464,4,5,135),(449,17,31,3),(447,26,33,2),(452,48,28,2),(460,54,13,16),(471,43,5,4)]:
    rect(x,y,w,h,ink)
for yy in (15,24,46):
    for x in (451,457,473,477):
        rect(x,yy-2,2,5,ink);rect(x-1,yy,4,1,ink)
rect(463,22,1,36,'#803d80');rect(459,55,1,15,'#8f4c8d')
for x,y,xx,yy,s in [(452,14,327,-14,17),(457,14,381,-14,10),(452,24,342,-13,11),(473,23,489,9,4),(453,45,335,73,15),(456,46,357,90,11),(452,47,377,84,6),(476,43,505,23,3),(228,71,300,92,10),(166,45,266,73,12),(156,38,264,73,15)]:
    points=[]
    for a in range(abs(x-xx)+1):
        t=a/abs(x-xx)
        points.append((round(x+(xx-x)*t),round(y+(yy-y)*t+4*t*(1-t)*s)))
    line(points,ink)
line([(460,27),(465,33),(476,27)],ink,2)
line([(451,28),(465,38),(480,28)],ink,2)
for x,y in [(220,78),(212,72),(204,71),(217,72)]:
    rect(x,y-32,2,56,ink);rect(x-4,y-24,10,1,ink)
# Rooftop ledge.
poly([(0,106),(210,108),(210,114),(260,114),(260,117),(408,117),(408,111),(480,111),(480,136),(0,136)],ink)
rect(259,116,149,2,'#b16cc0');rect(266,118,140,2,'#463881');rect(258,120,153,2,'#211d4a')
rect(409,110,71,2,'#724ca0');rect(410,113,69,4,'#2e255c')
for i in range(70):
    rect(r(258,408),r(116,120),r(1,7),1,pick(['#191c45','#774a96','#4a316e','#ad679b']))
for x in range(260,423,25):
    rect(x,117,1,4,ink)
for x in (258,274,283,401,421,435,454):
    for j in range(8):
        xx=x+r(-4,4)
        line([(xx,119),(xx+r(-4,4),r(109,119))],ink)
for x,y in [(432,100),(440,105),(419,106),(246,104)]:
    rect(x,y,13,14,ink);rect(x,y,12,1,'#573668')
# Cat, tail, two-tone rim light, headphones and a windswept scarf.
def stroke(points,colors):
    for c,size in colors: line(points,c,size)
stroke([(343,111),(352,114),(365,114),(370,117),(376,120),(382,119),(385,116),(385,112),(383,110)],
       [('#100f2a',7),('#161630',4)])
line([(349,110),(353,111),(365,111),(369,113),(375,116)],'#7d569b')
line([(381,109),(384,108),(387,111),(387,114)],'#e188a4')
poly([(316,81),(343,81),(344,90),(349,97),(351,105),(352,111),(349,116),(309,116),(309,109),(312,104),(312,95)],ink)
poly([(338,87),(343,87),(345,94),(349,101),(350,110),(348,114),(341,114),(345,108),(343,98)],'#29204c')
poly([(317,86),(320,89),(315,101),(315,107),(318,112),(311,112),(313,100)],'#1c2250')
line([(342,87),(345,93),(348,97),(350,103),(350,109)],'#bb6ab2',2)
line([(312,98),(314,92),(315,89)],'#5184c2')
rect(319,113,26,4,ink)
# ear silhouette
head=[(308,65),(307,44),(309,43),(322,52),(334,51),(348,42),(350,42),(350,65),(354,71),(354,77),(350,82),(344,86),(333,89),(317,87),(308,81),(303,74)]
poly(head,ink)
line([(308,61),(307,44),(309,43),(322,52)],'#7663ca',2)
line([(335,51),(348,42),(350,42),(350,63)],'#f29ab7',2)
poly([(340,53),(347,46),(346,59)],'#673568')
poly([(311,47),(318,53),(311,58)],'#332961')
poly([(319,59),(335,54),(343,59),(350,71),(347,80),(337,86),(344,77),(340,66),(335,64),(331,62)],'#211a41')
line([(350,64),(353,69),(353,75),(350,81),(343,85)],'#fd9fbd')
# Headset arch
arch=[(305,68),(306,59),(311,53),(319,49),(325,48),(334,48),(342,51),(348,57),(350,65)]
stroke(arch,[(ink,7),('#22436a',4),('#36cca9',2)])
line([(309,54),(318,49),(325,47),(334,47),(342,50)],'#83f5de')
line([(313,55),(318,52),(325,51),(336,51),(342,54)],'#31528b')
for x,y,w in [(302,61,11),(339,60,14)]:
    rect(x+2,y,w-4,21,ink);rect(x,y+3,w,15,ink)
    rect(x+2,y+2,w-4,17,'#294563');rect(x+1,y+4,w-2,13,'#21375b')
    rect(x+3,y+3,w-6,15,'#168e91');rect(x+2,y+5,w-4,11,'#31dbc2')
    rect(x+4,y+3,w-8,15,'#73f9d8')
    rect(x+4,y+5,w-8,11,'#142640')
    rect(x+5,y+4,w-10,13,'#142640')
    if x>320:
        line([(344,68),(346,70),(344,72)],'#7aefdc')
        rect(347,72,2,1,'#7aefdc')
sun(346,70,14,17,'#23ffcb',.16)
poly([(315,84),(329,87),(342,84),(346,86),(344,91),(332,94),(316,91),(311,87)],'#0d746e')
poly([(312,84),(329,87),(344,84),(346,86),(338,90),(325,91),(313,89)],'#30ccaa')
line([(314,84),(328,87),(340,85),(344,84)],'#80ffdb',2)
poly([(315,85),(303,87),(292,82),(283,82),(271,89),(259,88),(271,94),(287,88),(295,90),(301,94),(308,94),(316,90)],'#159989')
poly([(316,86),(302,86),(292,81),(283,81),(272,87),(260,87),(271,91),(287,86),(294,87),(303,91),(313,90)],'#3be7bc')
line([(261,87),(272,87),(284,81),(292,81),(302,86),(314,85)],'#96ffe1')
poly([(313,90),(305,96),(294,97),(285,93),(291,100),(300,102),(308,100),(316,91)],'#117973')
line([(286,94),(295,98),(304,97),(311,92)],'#29cda6',2)
# Fade under the copy, keep sky at the right.
for x in range(0,296):
    t=min(1,max(0,(x-112)/171))
    t=t*t*(3-2*t)
    for y in range(height):
        base=mix('#101428','#191938',.62*(x/296)+.25*(1-y/136))
        dot(x,y,mix(base,im.getpixel((x,y)),t))
for i in range(38):
    x,y=r(5,203),r(0,135)
    dot(x,y,mix(im.getpixel((x,y)),'#9a88df',r(1,5)/10))
im.save(Path(__file__).resolve().parents[1]/'assets'/'skyline.png')
