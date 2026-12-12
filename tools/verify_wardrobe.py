"""Verify authored outfit art against source design and all original avatar heads."""
from PIL import Image
from pathlib import Path
import json, hashlib, math
root=Path(__file__).resolve().parent.parent
atlas=Image.open(root/'assets/wardrobe-v17.png').convert('RGBA')
original=Image.open(root/'assets/roster-30.png').convert('RGBA')
spec=json.loads((root/'assets/wardrobe-v17.design.json').read_text())
assert atlas.size==(288,224) and original.size==(720,112)
assert len(spec['layers'])==24 and spec['outfits']==[30,31,32,33,34,60]
seen=set()
for layer in spec['layers']:
    x,y=layer['col']*48,layer['row']*56
    tile=atlas.crop((x,y,x+48,y+56))
    assert tile.crop((0,0,48,31)).getbbox() is None
    assert tile.getbbox() and len(set(tile.getdata()))>=6
    sig=hashlib.sha256(tile.tobytes()).hexdigest()
    assert sig not in seen, (layer['row'],layer['col'])
    seen.add(sig)
    # Reconstruct exact scanline raster from the editable original design.
    rebuilt=Image.new('RGBA',(48,56))
    def rect(x,y,w,h,color):
        for yy in range(max(31,y),min(56,y+h)):
            for xx in range(max(0,x),min(48,x+w)):
                rebuilt.putpixel((xx,yy),tuple(bytes.fromhex(color[1:]))+(255,))
    def line(x,y,u,v,color,width=1):
        dx,dy=abs(u-x),-abs(v-y)
        sx,sy=(1 if x<u else -1),(1 if y<v else -1)
        err=dx+dy
        for _ in range(200):
            rect(x-width//2,y-width//2,width,width,color)
            if x==u and y==v: break
            t=2*err
            if t>=dy: err+=dy; x+=sx
            if t<=dx: err+=dx; y+=sy
    def polygon(points,color,edge):
        for y in range(min(p[1] for p in points),max(p[1] for p in points)+1):
            xs=[]
            for i,(u,z) in enumerate(points):
                x,v=points[i-1]
                if (v<=y<z) or (z<=y<v):
                    xs.append(x+(y-v)*(u-x)/(z-v))
            xs.sort()
            for j in range(0,len(xs)-1,2):
                x=math.ceil(xs[j]); rect(x,y,math.floor(xs[j+1])-x+1,1,color)
        if edge:
            for i,p in enumerate(points):
                line(*p,*points[(i+1)%len(points)],edge)
    for op,*args in layer['commands']:
        {'r':rect,'p':polygon,'l':line}[op](*args)
    assert rebuilt.tobytes()==tile.tobytes(), (layer['row'],layer['col'],'art differs from authored design')
    for i in range(30):
        base=original.crop((i%15*48,i//15*56,i%15*48+48,i//15*56+56))
        dressed=Image.alpha_composite(base,tile)
        assert dressed.crop((0,0,48,31)).tobytes()==base.crop((0,0,48,31)).tobytes()
print('Verified 24 authored costume layers, editable design reproduction, and unchanged head pixels across all 30 original avatars.')
