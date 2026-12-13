import json,sys
from pathlib import Path
import fitz
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.lib.utils import ImageReader,simpleSplit
from io import BytesIO

root=Path(sys.argv[1])
source=root/'public/grade-boundaries/ocr-fsmq/additional-maths-2019-2025.pdf'
data=json.loads((root/'src/lib/gradeBoundaries/ocr-gcse.json').read_text())
with fitz.open(source) as template:
 page=template[0]; img,mask,*_=page.get_images(full=True)[0]
 logo=fitz.Pixmap(fitz.Pixmap(template,img),fitz.Pixmap(template,mask))
 logo.shrink(2)
 emblem=ImageReader(BytesIO(logo.tobytes('png')))

fonts=Path('/usr/share/fonts/truetype/artifacts/carlito')
pdfmetrics.registerFont(TTFont('C',str(fonts/'Carlito_400Regular.ttf')))
pdfmetrics.registerFont(TTFont('CB',str(fonts/'Carlito_700Bold.ttf')))
bg=HexColor('#000030'); stripes=[HexColor('#0A0A3C'),HexColor('#141450')]
white=HexColor('#FFFFFF'); pale=HexColor('#DDDDEE'); muted=HexColor('#AAAACC'); link=HexColor('#BAC5FF')
head=HexColor('#1E1E64'); black=HexColor('#000000')
w,h=596,842
def color_text(c,s,x,y,size=11,col=white,bold=False,align='left'):
 c.setFont('CB' if bold else 'C',size);c.setFillColor(col)
 (c.drawCentredString if align=='center' else c.drawString)(x,h-y,s)
 return pdfmetrics.stringWidth(s,'CB' if bold else 'C',size)
for item in data:
 s=item['series']; path=root/('public'+s['summaryPdf']);path.parent.mkdir(parents=True,exist_ok=True)
 c=canvas.Canvas(str(path),pagesize=(w,h),invariant=1,pageCompression=1)
 c.setTitle(s['title']+' | Grade Boundaries');c.setAuthor('ElevateU')
 c.setSubject(s['code']+' — qualification grade boundaries')
 grouped={k:[r for r in s['sittings'] if r.get('tier')==k] for k in dict.fromkeys(r.get('tier') for r in s['sittings'])}
 for group,rows in grouped.items():
  c.setFillColor(bg);c.rect(0,0,w,h,stroke=0,fill=1)
  c.drawImage(emblem,256.4,h-127.5,width=82.5,height=72,mask='auto')
  color_text(c,s['title'],w/2,157,size=20,bold=True,align='center')
  yrs=[int(r['sitting'].split()[-1]) for r in rows]
  subtitle='Grade Boundaries '+(f'{min(yrs)}–{max(yrs)}' if min(yrs)!=max(yrs) else str(max(yrs)))
  color_text(c,subtitle,w/2,178.7,size=14,align='center')
  context=s['code']+'  ·  Qualification overall marks'+('  ·  '+group+' tier' if group else '')
  color_text(c,context,w/2,193.9,size=10,col=muted,align='center')
  c.setStrokeColor(white); c.setLineWidth(2);c.line(54,h-203,541,h-203)
  x,y,width,rowh=54,219.5,470,21.75
  tw,mw=98,33
  gwidth=(width-tw-mw)/len(s['grades'])
  def table_row(i,items):
   c.setFillColor(head if i==0 else stripes[(i-1)%2]);c.setStrokeColor(black);c.setLineWidth(.7)
   top=y+i*rowh
   positions=[x,x+tw]+[x+tw+mw+i*gwidth for i in range(len(s['grades'])+1)]
   for j,(a,b) in enumerate(zip(positions,positions[1:])):
    c.setFillColor(head if i==0 else stripes[(i-1)%2]);c.setStrokeColor(black)
    c.rect(a,h-top-rowh,b-a,rowh,fill=1,stroke=1)
    color_text(c,items[j],(a+b)/2,top+15,size=8.7 if j>=2 and len(s['grades'])>10 else 10.4,bold=i==0 or j==0,align='center')
  table_row(0,['Sitting','Max',*s['grades']])
  for i,r in enumerate(rows,1):
   table_row(i,[r['sitting'],str(r['maxMark']),*['—' if v is None else str(v) for v in r['marks']]])
   top=y+i*rowh
   c.linkURL(r['source'],(x,h-top-rowh,x+tw,h-top),relative=0)
  yy=y+(len(rows)+1)*rowh+26
  color_text(c,'Notes',54,yy,bold=True,size=12);yy+=17
  for text in s['notes']+['Select a sitting in the table or a source below for the original OCR PDF.']:
   for st in simpleSplit(text,'C',10.2,482):
    color_text(c,st,54,yy,size=10.2,col=pale);yy+=12.5
   yy+=2
  yy+=8
  color_text(c,'Sources',54,yy,bold=True,size=12);yy+=17
  xx=54
  for r in rows:
   name='OCR '+r['sitting']; width=pdfmetrics.stringWidth(name,'C',9.3)
   if xx+width>540: xx=54;yy+=15
   color_text(c,name,xx,yy,size=9.3,col=link)
   c.setStrokeColor(link);c.setLineWidth(.4);c.line(xx,h-yy-2,xx+width,h-yy-2)
   c.linkURL(r['source'],(xx,h-yy-4,xx+width,h-yy+9),relative=0)
   xx+=width+13
  color_text(c,'ElevateU',w/2,yy+31,size=9,bold=True,align='center')
  assert yy<795,(s['code'],yy)
  c.showPage()
 c.save()
print(f'{len(data)} branded GCSE summaries written.')
