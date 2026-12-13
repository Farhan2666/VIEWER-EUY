"""Create honest visual QA contact sheets/GIFs from the actual generated fallback atlas."""
from pathlib import Path
import json
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'sprites'
out=ROOT/'avatar-previews'
out.mkdir(exist_ok=True)
manifest=json.loads((src/'manifest.json').read_text())
w,h=manifest['cell']
cols,rows=10,3
stride_x,stride_y=w*2+12,h*2+23
size=(cols*stride_x,rows*stride_y)
directions=['front','front_right','right','back_right','back','back_left','left','front_left']
def render(group,frame,actions):
 board=Image.new('RGBA',size,'#252530')
 draw=ImageDraw.Draw(board)
 for i,a in enumerate(actions):
  row=list(manifest['groups'][group]).index(a)
  n=manifest['groups'][group][a]
  j=frame%n
  with Image.open(src/f'{i:02d}-{group}.png') as sheet:
   tile=sheet.crop((j*w,row*h,(j+1)*w,(row+1)*h)).resize((w*2,h*2),Image.Resampling.NEAREST)
  x=(i%cols)*stride_x+6;y=(i//cols)*stride_y+2
  draw.rectangle((x,y,x+w*2-1,y+h*2-1),fill='#30313e')
  board.alpha_composite(tile,(x,y))
  draw.text((x+3,y+h*2+3),f'{i+1:02d} {a.replace("walk_","")}',fill='#e6e5ed')
 return board.convert('RGB')
render('move',0,['idle']*30).save(out/'original-roster-animated-rig-fallback.png')
for name,group,actions,ms in [('walk','move',['walk_'+directions[i%8] for i in range(30)],60),('dance','dance',['dance'+str(i%10) for i in range(30)],110)]:
 frames=[render(group,j,actions) for j in range(24)]
 frames[0].save(out/f'{name}-30-avatars.gif',save_all=True,append_images=frames[1:],duration=ms,loop=0,optimize=True)
print('Rendered QA previews of all 30 generated fallback sprites; native canvas rig still needs browser inspection.')
