import re,json,sys
from pathlib import Path
from docx import Document
from docx.text.paragraph import Paragraph
from docx.table import Table
D=Document(sys.argv[1]); lessons=[]; current=None; section='intro'
patterns=[('goal',r'Оқыту мақсаты|Сабақтың мақсаты'),('outcomes',r'Күтілетін нәтижелері|Күтілетін нәтижелер|Күтілетін нәтиже'),('theory',r'Теориялық материалдар|Теориялық материал'),('practice',r'[СC]абақ барысы'),('support',r'Дифференциация'),('method',r'Әд[іә]стемелік ұсыныстар|Әдістемелік ұсыныс'),('resources',r'Қосымша оқыту ресурстары|Қосымша оқу ресурстары')]
for el in D.element.body.iterchildren():
 if el.tag.endswith('}p'):
  t=Paragraph(el,D).text.strip()
  m=re.match(r'^(\d+)-САБАҚ\.\s*(.*)',t)
  if m:
   n=int(m[1]); title=re.sub(r'\s*\([23] САҒАТ\)','',m[2]).capitalize(); current={'id':n,'title':title,'hours':3 if n==19 else 2 if n in [4,9,14,17,21,23,25] else 1,'chapter':1 if n<=4 else 2 if n<=7 else 3 if n<=12 else 4 if n<=16 else 5,'sections':{}};lessons.append(current);section='intro';continue
  if t=='ҚОРЫТЫНДЫ': current=None
  if not current or not t:continue
  if re.match(r'^\d\s*[-–]?\s*ТАРАУ',t):continue
  combined='|'.join('(?:'+pat+')' for _,pat in patterns)
  chunks=re.split('('+combined+r')(?=$|[\s:])',t)
  if len(chunks)>1:
   if chunks[0].strip(): current['sections'].setdefault(section,[]).append({'type':'p','text':chunks[0].strip()})
   for j in range(1,len(chunks),2):
    for key,pat in patterns:
     if re.fullmatch(pat,chunks[j]): section=key;break
    remainder=chunks[j+1].lstrip(': ').strip()
    if remainder:current['sections'].setdefault(section,[]).append({'type':'p','text':remainder})
   continue
  t=t.replace('1,47 °C','1,53 °C').replace('1.47 °C','1.53 °C')
  if re.match(r'^\d+\s*[-–]?\s*ТАРАУ',t):continue
  current['sections'].setdefault(section,[]).append({'type':'p','text':t})
 elif el.tag.endswith('}tbl') and current:
  rows=[[c.text.strip() for c in row.cells] for row in Table(el,D).rows]
  current['sections'].setdefault(section,[]).append({'type':'table','rows':rows})
assert len(lessons)==25
assert sum(x['hours'] for x in lessons)==34
Path(__file__).parent.joinpath('dist/content.js').write_text('export const lessons = '+json.dumps(lessons,ensure_ascii=False)+';\n',encoding='utf8')
print([(x['id'],list(x['sections']),len(x['sections'].get('theory',[]))) for x in lessons])
