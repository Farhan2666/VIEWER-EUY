from pathlib import Path
import json
from PIL import Image
p=Path('sprites')
m=json.loads((p/'manifest.json').read_text())
assert m['characters']==30 and m['bosses']==6
assert len(list(p.glob('*.png')))==126
assert sum(sum(g.values()) for g in m['groups'].values())==948
for i in range(30):
 for g,actions in m['groups'].items():
  with Image.open(p/f'{i:02d}-{g}.png') as im:
   assert im.mode=='RGBA' and im.size==(24*72,len(actions)*76)
   for y,(a,count) in enumerate(actions.items()):
    for x in range(count):
     frame=im.crop((x*72,y*76,(x+1)*72,(y+1)*76))
     assert frame.getbbox(),(i,g,a,x)
for i in range(6):
 with Image.open(p/f'boss-{i}.png') as im:
  assert im.mode=='RGBA' and im.size==(24*112,5*112)
print('Verified 126 PNG sheets, frame dimensions and nonempty avatar cells')
