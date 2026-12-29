# A porch scene drawn entirely from shapes, in the flat style of 1960s magazine illustration.
o=[]
A=o.append
W,H=1280,720
sky='#8fd0d6';sun='#f7c948';cream='#fbf0d9';teal='#1f7f86';dteal='#13555c';ink='#1b2440';coral='#ef6a4c';red='#c93a34';must='#e2a32b';grass='#7fae5a';dgrass='#5f9148';brown='#7a4a2f';skinJ='#e9ae84';skinD='#e3a57e'
R=lambda x,y,w,h,f,e='':A(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" {e}/>')
P=lambda d,f,e='':A(f'<path d="{d}" fill="{f}" {e}/>')
C=lambda x,y,r,f,e='':A(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" {e}/>')
L=lambda d,s,w,e='':A(f'<path d="{d}" fill="none" stroke="{s}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>')
R(0,0,W,H,sky); C(1090,110,62,sun); C(1090,110,84,sun,'opacity=".25"')
for x,y,s in[(120,90,1),(260,150,.7),(880,70,.8)]: A(f'<g transform="translate({x} {y}) scale({s})" fill="#fdf8ea"><rect x="-70" y="0" width="150" height="22" rx="11"/><rect x="-35" y="-18" width="95" height="24" rx="12"/></g>')
# far houses and trees
for x,c in[(0,'#d98f6a'),(1130,'#caa3b8')]:
  R(x,350,150,130,c); P(f'M{x-20} 352 L{x+75} 285 L{x+170} 352Z',ink,'opacity=".75"'); R(x+30,385,28,36,cream); R(x+92,385,28,36,cream)
def tree(x,y,s,c,d):
  A(f'<g transform="translate({x} {y}) scale({s})">'); R(-5,0,10,120,brown); P('M0 -150 C60 -150 70 -30 0 20 C-70 -30 -60 -150 0 -150Z',c); P('M0 -150 C60 -150 70 -30 0 20Z',d); 
  for i in range(5): L(f'M0 {-10-i*24} l{26-i*3} -20 M0 {-10-i*24} l{-26+i*3} -20',ink,2,'opacity=".45"')
  A('</g>')
tree(190,400,1.1,'#5c9c78','#417e62'); tree(1165,410,1.25,'#e0a13c','#c7842c'); tree(1240,430,.9,'#5c9c78','#417e62')
P('M0 480 Q640 440 1280 480 L1280 720 L0 720Z',grass); P('M0 560 Q500 520 1280 585 L1280 720 L0 720Z',dgrass)
# house
P('M285 235 L640 95 L995 235Z',ink); P('M285 235 L640 95 L640 110 L320 235Z','#2c3a63'); R(320,232,640,300,teal)
for y in range(258,532,22): L(f'M320 {y} H960',dteal,2.5)
R(320,226,640,16,cream)
# windows
for x in(362,812):
  R(x-14,292,126,150,cream); R(x,306,98,122,'#ffd97a'); P(f'M{x} 306 h40 q-6 70 -40 100Z',coral); P(f'M{x+98} 306 h-40 q6 70 40 100Z',coral); L(f'M{x+49} 306 v122 M{x} 366 h98',cream,6); R(x-20,440,138,24,brown)
  for i in range(6): C(x+4+i*18,436-(i%2)*8,9,[red,'#fff3da',must][i%3])
# door
R(560,262,160,272,cream); R(575,277,130,257,'#f6c86a'); R(600,400,46,6,brown); R(604,406,4,60,brown);R(638,406,4,60,brown); P('M606 372 h34 l-8 -30 h-18Z',cream); R(620,372,6,28,dteal)
P('M705 277 L765 262 L765 548 L705 534Z',red); P('M716 296 l38 -8 v92 l-38 6Z','#a52b2b'); P('M716 404 l38 -4 v112 l-38 -8Z','#a52b2b'); C(716,412,6,sun)
R(520,318,20,34,ink); P('M516 318 h28 l-8 -14 h-12Z',ink); R(524,322,12,24,sun)
# porch
for x in(330,520,752,934): pass
R(330,242,16,292,cream); R(934,242,16,292,cream); R(300,530,680,18,cream); R(300,548,680,20,'#b9a98a')
R(520,560,240,20,cream); R(500,580,280,20,'#d9c8a4'); R(480,600,320,20,cream); P('M480 620 H800 L880 720 H400Z','#e8d9b8')
for x,s in((300,1),(420,.7),(860,.75),(985,1.05)):
  C(x,540,52*s,'#2f7d57'); C(x-34*s,556,36*s,'#3f9468'); C(x+36*s,556,36*s,'#276b4a')
  for i in range(5): C(x-40*s+i*20*s,530+(i%2)*22,5*s,'#f2a7a0')
def eye(x,y,look=2,c='#1b2440'):
  A(f'<ellipse cx="{x}" cy="{y}" rx="7.5" ry="6" fill="#fffaf0"/>'); C(x+look,y,4.2,c); L(f'M{x-9} {y-4} Q{x} {y-11} {x+9} {y-4}',ink,3)
# June, on the left, facing right
A('<g transform="translate(255 170)">')
P('M-92 550 L-62 300 L62 300 L98 550Z',dteal); L('M-20 330 L-34 550 M24 330 L40 550','#0e4147',4)
P('M-72 310 Q-90 190 -46 168 L46 168 Q88 190 70 310Z',must); P('M-20 160 L0 306 L22 160Z',cream); P('M-24 158 L-2 196 L-34 206Z','#fffaf0'); P('M24 158 L2 196 L36 206Z','#fffaf0')
for y in(222,250,278): C(1,y,3.4,'#c9b68f')
P('M-14 120 h30 v42 q-15 18 -30 0Z','#d4946b')
P('M-70 200 Q-112 260 -84 322 L-58 308 Q-74 260 -46 216Z','#cc8d1e'); P('M-86 318 q-6 26 22 24 l14 -10 -12 -26Z',skinJ)
P('M64 200 Q104 262 128 262 L150 236 L134 222 L116 230 Q98 200 78 186Z','#cc8d1e'); P('M136 226 q16 -26 34 -28 q12 0 2 10 q14 2 2 12 q6 8 -8 12 q-10 6 -18 8Z',skinJ)
P('M-40 40 Q-44 -8 4 -12 Q54 -8 48 48 Q48 104 14 128 Q-2 134 -16 120 Q-40 96 -40 40Z',skinJ)
P('M4 -66 C70 -70 78 -4 62 30 Q52 4 24 -4 Q-22 -2 -34 26 Q-34 60 -30 84 C-76 70 -84 -10 -46 -40 C-34 -58 -14 -66 4 -66Z','#4a2a26'); C(-18,-70,30,'#4a2a26'); L('M-40 -74 Q-20 -96 4 -76 M-36 -58 Q-14 -76 10 -62 M-54 20 Q-52 -20 -20 -34 M20 -44 Q46 -36 52 -8','#79473a',3.5)
eye(4,44,3); eye(34,44,3); L('M-6 30 q10 -8 18 -3 M27 27 q9 -5 16 2','#4a2a26',4.5); L('M22 50 q9 14 -1 18','#c27f57',3.5); P('M2 86 Q18 90 36 84 Q30 106 16 105 Q6 102 2 86Z',red); P('M7 88 Q18 91 32 87 L29 92 Q18 95 9 92Z','#fffaf0'); C(-2,72,9,coral,'opacity=".35"'); C(-32,72,5,sun)
A('</g>')
# Dutch, on the right, facing left
A('<g transform="translate(1010 178)">')
P('M-104 550 L-78 200 Q-60 164 0 164 Q64 164 84 204 L112 550Z',brown); P('M-12 176 L-30 550 H-8 L8 176Z','#5d3622'); 
for y in(300,370,440): C(-34,y,7,'#d8b27c')
P('M74 206 Q128 280 108 400 L74 396 Q84 300 58 240Z','#663b25'); C(92,408,20,skinD)
P('M-80 200 Q-134 246 -150 196 L-136 138 L-108 146 L-112 184 Q-92 176 -40 170 L-50 214Z','#8a5637'); P('M-140 142 q-12 -34 2 -46 q8 -4 8 14 l4 -26 q12 -4 10 24 q18 2 8 36Z',skinD)
P('M-24 90 h50 v90 h-50Z','#c98560'); P('M-54 158 Q0 206 58 156 L62 190 Q4 236 -56 192Z',dteal); L('M-40 178 L-24 204 M-8 186 L0 212 M30 182 L36 200','#3f9aa0',5); P('M20 196 l34 -6 14 104 -32 6Z',dteal); L('M28 240 l34 -6 M32 268 l34 -6','#3f9aa0',5)
L('M-34 196 Q-46 230 -40 262 M-20 200 Q-8 232 -2 258',cream,3); P('M-66 262 q4 -14 30 -8 l12 26 q-4 14 -22 12 l-30 -4 q-8 -8 10 -26Z',ink); P('M-20 262 q6 -14 28 -6 l12 26 q-4 14 -22 12 l-26 -4 q-8 -8 8 -28Z',ink); L('M-62 290 h40 M-14 292 h38',must,4)
A('<g transform="translate(0 26)">'); P('M-50 40 Q-52 -14 0 -16 Q50 -12 48 46 Q46 110 8 128 Q-20 134 -36 108 Q-50 84 -50 40Z',skinD); P('M46 20 q18 -2 14 22 q-4 16 -16 14Z',skinD)
P('M30 0 Q60 20 48 74 L36 70 Q40 36 28 14Z','#e9e3d6'); P('M-66 -8 Q-54 -58 6 -60 Q64 -58 62 0 Q4 -26 -66 -8Z','#7d6a4d'); P('M-84 6 Q-60 -18 10 -14 L8 2 Q-44 -4 -84 6Z','#5f5038'); C(4,-60,6,'#5f5038'); L('M-20 -54 Q-30 -34 -32 -16 M30 -54 Q38 -34 38 -12','#5f5038',3)
eye(-34,42,-3); eye(-4,42,-3); L('M-46 24 q10 -9 20 -2 M-14 22 q12 -8 22 1','#e9e3d6',7); P('M-26 44 Q-46 68 -30 74 Q-16 78 -12 66Z','#c98560'); 
P('M-60 88 Q-44 70 -24 78 Q0 66 20 92 Q-2 96 -22 90 Q-44 98 -60 88Z','#f4eee0'); P('M-36 96 Q-20 100 -2 96 Q-8 112 -22 112 Q-34 110 -36 96Z','#7c2d2a'); C(12,70,10,coral,'opacity=".3"'); L('M14 34 l12 -4 M14 42 l13 2','#8a5637',3)
A('</g></g>')
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'+''.join(o)+'</svg>'
open('scene.svg','w').write(svg); print(len(svg))
