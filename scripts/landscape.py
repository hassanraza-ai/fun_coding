"""Render the original sunset scene. Run from the project root with Pillow."""
import random, math, sys
portrait = '--portrait' in sys.argv
from PIL import Image, ImageDraw, ImageColor
random.seed(39)
r=random.randint
chance=random.random
w,h=560,226
scene=Image.new('RGB',(w,h))
d=ImageDraw.Draw(scene)
rect=d.rectangle
poly=d.polygon
def line(x,y,n,c): rect((x,y,x+n-1,y),c)
def mix(a,b,f):
    if isinstance(a,str): a=ImageColor.getrgb(a)
    if isinstance(b,str): b=ImageColor.getrgb(b)
    return tuple(int(x+(y-x)*min(max(f,0),1)) for x,y in zip(a,b))
def ramp(stops,y):
    for (a,c),(b,k) in zip(stops,stops[1:]):
        if y<=b: return mix(c,k,(y-a)/(b-a))
    return stops[-1][1]
sun=413
stops=[(0,'#10112a'),(40,'#1d1b48'),(85,'#47327a'),(112,'#905197'),(135,'#de6487'),(153,'#ff926c'),(177,'#ffc578'),(178,'#ff9a80'),(188,'#96519e'),(211,'#412975')]
for y in range(h):
    for x in range(w):
        dist=math.hypot(x-sun,y-142)
        c=ramp(stops,y)
        if y<178:
            c=mix(c,'#ff7c55',.64*math.exp(-((dist/67)**2)))
            c=mix(c,'#ffb469',.57*math.exp(-((dist/38)**2)))
        else: c=mix(c,'#ffae6c',.95*math.exp(-(((x-sun)/42)**2)))
        scene.putpixel((x,y),c)
for i in range(325):
    x,y=r(0,559),r(1,125)
    f=chance()**3
    c=mix(scene.getpixel((x,y)),'#ffeefc',f*.7+.14)
    d.point((x,y),c)
    if f>.94 and y<95:
        line(x-1,y,3,c)
        d.line((x,y-1,x,y+1),c)
        d.point((x,y),'white')
for y in range(-33,34):
    width=int(math.sqrt(33.4**2-y**2))
    if y not in (4,10,11,17,18,19,24,25,26,27):
        line(sun-width,140+y,width*2+1,mix('#fff4ad','#ff954f',(y+30)/57))
def cloud(x,y,length,depth,c,edge):
    for i in range(length):
        f=i/length
        a=(math.sin(f*math.pi)**.7)*depth
        a*=.68+.23*math.cos(f*19)+.11*math.sin(f*53)
        if i%3==0: jitter=r(0,1)
        d.line((x+i,y-int(a)-jitter,x+i,y),c)
    for i in range(17):
        t=r(-length//5,length*4//5)
        line(x+t,y+r(-2,1),r(2,length//3),c)
    for i in range(10): line(x+r(0,length-6),y+r(1,4),r(3,24),edge)
for x,y,l,k in [(-24,51,84,15),(475,45,119,17),(70,80,127,10),(165,84,61,4),(330,69,70,6),(295,74,55,2),(-10,98,97,14),(437,98,137,14),(340,105,50,4),(180,121,114,9),(273,128,84,4),(486,113,90,6),(382,143,38,1),(38,125,108,8)]:
    cloud(x,y,l,k,mix(ramp(stops,y),'#301d57',.38),mix(ramp(stops,y),'#ff86a0',y/300))
for i in range(90):
    x,y=r(0,560),r(91,168)
    if abs(x-sun)>60: line(x,y,r(2,31),mix(ramp(stops,y),'#ffa293',chance()*.36))
for i in range(650):
    y=r(178,208)
    x=r(0,w-1)
    c=scene.getpixel((x,y))
    k=mix(c,'#361f69',chance()*.6)
    if abs(x-sun)<r(5,42): k=mix(c,'#ffd884',chance())
    line(x,y,r(1,17),k)
def ridge(coords,col,base,rough=2,light=None):
    points=[]
    dy=0
    for (x1,y1),(x2,y2) in zip(coords,coords[1:]):
        for x in range(x1,x2):
            dy=max(-3,min(3,dy*.94+r(-1,1)*.67))
            y=int(y1+(y2-y1)*(x-x1)/(x2-x1)+dy*rough)
            points.append((x,y))
            if y<=base: d.line((x,y,x,base),col)
    if light:
        for x,y in points:
            if x%6==0: size=r(1,9)
            for j in range(r(0,size)):
                if chance()>.22:
                    line(x-j//2,y+j,1,light)
    return points
ridge([(0,128),(55,130),(93,117),(123,132),(164,110),(200,136),(257,156),(327,130),(365,154),(385,158),(423,175),(460,144),(560,123)],'#b65586',177,1,'#e47785')
ridge([(0,126),(95,136),(138,149),(170,140),(232,163),(271,154),(290,158),(346,138),(368,153),(389,157),(401,168),(414,177),(438,162),(511,122),(560,135)],'#774185',177,1.1,'#994980')
def pine(x,y,height,c,lit=None):
    d.line((x,y,x,y-height),c,max(1,height//22))
    for j in range(1,int(height*.84)):
        width=(.6+j*.215)*(.72+.28*math.sin(j*28/height))
        for a in (-1,1):
            t=int(width*(.5+chance()*.75))
            d.line((x,y-height+j,x+t*a,y-height+j+t//2),lit if lit and a==-1 and chance()<.22 else c)
def bank(path,c,base,tree,light=None):
    pts=ridge(path,c,base,.6)
    for x,y in pts:
        if chance()<.37: pine(x,y+1,r(2,tree),c,light)
bank([(0,125),(60,147),(92,140),(127,144),(176,168),(218,170),(241,177),(271,181),(301,185)],'#4e3475',184,10)
bank([(421,182),(454,169),(504,146),(560,113)],'#57306f',182,10)
bank([(0,136),(88,137),(126,164),(180,173),(212,183),(256,189)],'#302450',189,15)
bank([(445,189),(480,167),(532,150),(560,123)],'#302050',188,16)
# Pagoda with swept eaves, railings and lanterns
ink='#1a1535'
def temple(x,y,u):
    d.line((x,y-66*u,x,y-43*u),ink)
    for i in range(4): line(x-1,y-(61-i*3)*u,3,ink)
    for i in range(3):
        z=y-(2-i)*15*u
        a=(8+i*2)*u
        rect((x-a,z-12*u,x+a,z),ink)
        for j in range(x-a+2,x+a-1,4*u):
            rect((j,z-6*u,j+u,z-4*u),random.choice(['#ff8854','#ffb14c','#bd4a48']))
        b=a+7*u
        poly([(x,z-23*u),(x+b//2,z-14*u),(x+b-2,z-12*u),(x+b+3,z-14*u),(x+b-1,z-9*u),(x-b+1,z-9*u),(x-b-3,z-14*u),(x-b+2,z-12*u),(x-b//2,z-14*u)],ink)
        line(x-a-3*u,z-2*u,2*a+6*u,ink)
        line(x-a-4*u,z,2*a+8*u,ink)
        line(x-b+3,z-10*u,b,'#72304b')
        for side in (1,-1):
            j=x+side*(b-3*u)
            d.line((j,z-10*u,j,z-6*u),ink)
            rect((j-1,z-7*u,j,z-6*u),'#fa6945')
temple(495,152,1)
bank([(415,201),(437,194),(463,176),(475,151),(502,148),(518,154),(545,130),(560,117)],ink,199,7)
for x,y,n in [(466,170,29),(474,161,30),(521,158,47),(536,153,64),(548,145,39),(559,147,83),(149,184,35),(133,168,38),(94,165,52),(14,137,55),(122,160,30),(509,165,25)]: pine(x,y,n,ink,'#522449')
bank([(0,127),(52,146),(87,152),(120,158),(144,182),(174,187),(206,193),(267,202)],ink,202,11)
# Vermilion gate
def gate(x,y):
    for i in (-1,1):
        a=x+16*i
        poly([(a-3,y-40),(a+2,y-40),(a+2+i*3,y),(a-3+i*3,y)],'#35132e')
        d.line((a+2,y-35,a+2+i*3,y-9),'#f05945',2)
        rect((a-5+i*3,y-9,a+4+i*3,y),'#130f26')
    rect((x-24,y-31,x+24,y-28),'#341128')
    line(x-24,y-31,49,'#ec5337')
    rect((x-2,y-40,x+2,y-30),'#44102b')
    poly([(x-30,y-44),(x-12,y-41),(x+12,y-41),(x+30,y-44),(x+25,y-38),(x+12,y-36),(x-12,y-36),(x-25,y-38)],'#221126')
    line(x-23,y-38,47,'#c5353a')
    line(x-12,y-37,25,'#fc6038')
    for j in range(-14,15):
        z=y-23-j*j//40
        d.point((x+j,z),'#421739')
        if j%6==0: d.line((x+j,z,x+j,z+3),'#381736')
    for i in (-1,1):
        a=x+23*i
        d.line((a,y-28,a,y-20),'#381333')
        rect((a-2,y-24,a+2,y-19),'#ef492d')
        rect((a-1,y-24,a+1,y-20),'#ffb746')
        line(a-1,y-18,3,'#391637')
gate(72,157)
deep='#0d0d22'
bank([(0,128),(42,156),(91,157),(118,171),(153,194),(202,202),(303,209)],deep,210,6)
bank([(341,209),(442,202),(476,189),(504,183),(530,162),(560,146)],deep,210,7)
# Sakura branches
def branch(path):
    for i,(a,b) in enumerate(zip(path,path[1:])):
        d.line((a,b),deep,max(1,(len(path)-i-1)*3))
branch([(-7,156),(9,142),(15,118),(34,107),(47,85),(84,78)])
branch([(8,137),(5,113),(17,79),(53,61)])
branch([(11,123),(26,103),(20,85),(-7,66)])
branch([(21,117),(52,103),(93,102)])
branch([(39,96),(56,92),(70,69)])
def blossom(x,y,s):
    for layer,c in enumerate(['#21102e','#4b173f','#872056','#c62960','#e94670','#ff807e']):
        for j in range([60,42,37,23,12,6][layer]):
            a=r(-s,s)
            b=int(math.sqrt(s*s-a*a)*.36)
            z=y+r(-b,b)-layer*2
            line(x+a,z,r(1,7),c)
            line(x+a-1,z+1,r(2,6),c)
for x,y,s in [(11,100,32),(0,122,19),(20,89,27),(33,75,28),(7,65,33),(41,63,21),(56,76,18),(76,80,18),(96,83,9),(63,91,10),(46,103,14),(84,104,16),(105,99,9),(1,51,22),(26,54,15),(12,108,22)]: blossom(x,y,s)
for i in range(100):
    x,y=r(0,140),r(59,137)
    if chance()>x/180: line(x,y,r(1,2),random.choice(['#ff766f','#f43f6a','#d9396f']))
for x,y,n in [(552,177,75),(531,181,53),(516,192,33),(143,200,34),(12,178,57)]: pine(x,y,n,deep)
for x,y in [(102,171),(119,181),(472,194),(485,189),(524,175),(32,161)]:
    rect((x-1,y-14,x+1,y+3),deep)
    rect((x-3,y-12,x+3,y-7),deep)
    rect((x-2,y-11,x+2,y-8),'#ff6b39')
    line(x-1,y-10,3,'#fff57d')
    line(x-5,y-13,11,deep)
    line(x-3,y-14,7,deep)
# A closer ridge for portrait screens.
if portrait:
    temple(458,165,1)
    bank([(418,192),(447,163),(463,160),(493,136)],ink,196,6)
    bank([(395,206),(437,190),(462,179),(490,152)],deep,208,8)
    bank([(201,131),(240,161),(263,185),(320,203)],deep,210,8)
    branch([(209,152),(221,127),(228,104),(250,97),(265,83)])
    branch([(213,136),(220,91),(212,77),(247,58)])
    for x,y,s in [(211,96,26),(229,85,19),(231,62,20),(221,76,21),(241,100,14),(257,94,18),(266,86,12),(228,118,18)]:
        blossom(x,y,s)
    for x,y,n in [(466,191,47),(441,189,36),(474,174,75),(248,176,35),(262,190,26)]:
        pine(x,y,n,deep)
# Stone platform
rect((0,207,559,225),'#0e0e1c')
for y in (208,216,224):
    x=-r(1,22)
    while x<w:
        n=r(9,28)
        c=random.choice(['#211937','#19162f','#19172c','#282139'])
        rect((x,y,x+n-2,y+6),c)
        for i in range(5):
            line(x+r(0,n-4),y+r(0,6),r(1,3),'#100f22')
        line(x,y,n-1,'#3c2842')
        x+=n
for i in range(760):
    x=r(0,w)
    y=206-int(chance()**4*5)
    d.line((x,208,x+r(-2,2),y),random.choice([deep,'#331b39','#7b294b']))
line(0,206,560,'#c54454')
line(0,207,560,'#782d49')
for i in range(150):
    line(r(0,w),r(205,206),r(1,6),random.choice(['#ff934f','#ff5d48','#3d1c3d']))
if portrait:
    scene.crop((222,0,472,h)).save('assets/portrait.png')
else:
    scene.save('assets/sunset.png')
