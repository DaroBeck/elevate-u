"""Index factual fixed exam slots from the six named official 2027 files.
Usage: pdftotext -layout for the four PDFs; run with local file directory.
Review any new qualification codes and optional components against the board.
Generated rows have original generic labels and no publisher document content.
"""
import datetime as dt
import json
import re
import sys
from pathlib import Path
import openpyxl

SOURCE_DIR = Path(sys.argv[1])
SOURCES = {
 "aqa-gcse":"https://www.aqa.org.uk/files/449f89fe-eb10-43c4-9f7f-d94906b16007/7e84a1d0831354cf3946b90ad0ce80bc06741ef0.pdf",
 "aqa-al":"https://www.aqa.org.uk/files/f8837da9-1846-4e7f-89a3-fb265c42f2e5/0ada6c345d4c272c8a4a42e48a5986983bfb0d56.pdf",
 "ocr-gcse":"https://www.ocr.org.uk/Images/758618-june-2027-final-exam-timetable-gcse-and-cambridge-nationals.pdf",
 "ocr-al":"https://www.ocr.org.uk/Images/758622-june-2027-final-exam-timetable-as-a-level-core-maths-and-fsmq.pdf",
 "ed-gcse":"https://qualifications.pearson.com/content/dam/pdf/Support/Examination-timetables-for-UK-Edexcel-GCSE/gcse-summer-2027final.pdf",
 "ed-al":"https://qualifications.pearson.com/content/dam/pdf/Support/Examination-timetables/gce-summer-2027-final.pdf",
}
# Each entry is mapped by exact board qualification code, verified against its
# subject heading. Exclude variant/option papers unless a single common paper.
MAP = {}
def add(source, level, board, specs):
 for line in specs.split(";"):
  code, subject, label, count = line.strip().split(":")
  MAP[(source,code)]=(level,subject,board,label,int(count))

add("aqa-gcse","gcse","aqa","8461:biology:Biology:2;8462:chemistry:Chemistry:2;8463:physics:Physics:2;8300:mathematics:Mathematics:3;8700:english-language:English Language:2;8702:english-literature:English Literature:2;8525:computer-science:Computer Science:2;8132:business:Business:2;8035:geography:Geography:3;8182:psychology:Psychology:2;8192:sociology:Sociology:2")
add("aqa-gcse","level-2","aqa","8365:further-maths:Further Mathematics:2")
add("aqa-al","a-level","aqa","7402:biology:Biology:3;7405:chemistry:Chemistry:3;7408:physics:Physics:3;7357:mathematics:Mathematics:3;7517:computer-science:Computer Science:2;7136:economics:Economics:3;7182:psychology:Psychology:3;7192:sociology:Sociology:3;7172:philosophy:Philosophy:2;7037:geography:Geography:2;7132:business:Business:3")
add("aqa-al","as-level","aqa","7401:biology:Biology:2;7404:chemistry:Chemistry:2;7407:physics:Physics:2;7356:mathematics:Mathematics:2;7516:computer-science:Computer Science:2;7135:economics:Economics:2;7181:psychology:Psychology:2;7191:sociology:Sociology:2;7036:geography:Geography:2;7137:business:Business:2")
add("ocr-gcse","gcse","ocr-a","J247:biology:Biology:2;J248:chemistry:Chemistry:2;J249:physics:Physics:2")
add("ocr-gcse","gcse","ocr-b","J257:biology:Biology:2;J258:chemistry:Chemistry:2;J259:physics:Physics:2")
add("ocr-gcse","gcse","ocr","J277:computer-science:Computer Science:2;J560:mathematics:Mathematics:3;J351:english-language:English Language:2;J352:english-literature:English Literature:2;J204:business:Business:2;J203:economics:Economics:2;J270:citizenship-studies:Citizenship Studies:3")
for level, codes in [
 ("a-level",("H420","H432","H556","H422","H433","H557","H240","H640","H446","H431","H460","Y420")),
 ("as-level",("H020","H032","H156","H022","H033","H157","H230","H630","H046","H031","H060","Y410")),
]:
 for i,(code,(subject,label)) in enumerate(zip(codes,[
   ("biology","Biology A"),("chemistry","Chemistry A"),("physics","Physics A"),
   ("biology","Biology B"),("chemistry","Chemistry B"),("physics","Physics B"),
   ("mathematics","Mathematics A"),("mathematics","Mathematics B (MEI)"),("computer-science","Computer Science"),
   ("business","Business"),("economics","Economics"),("further-mathematics","Further Mathematics B (MEI)")])):
  board="ocr-a" if i in [0,1,2,6] else "ocr-b" if i in [3,4,5,7,11] else "ocr"
  count=1 if i==11 else 2 if level=="as-level" or i==8 else 3
  add("ocr-al",level,board,f"{code}:{subject}:{label}:{count}")
add("ocr-al","level-3","ocr","6993:additional-maths:Additional Mathematics (FSMQ):1")
add("ed-gcse","gcse","edexcel","1BI0:biology:Biology:2;1CH0:chemistry:Chemistry:2;1PH0:physics:Physics:2;1MA1:mathematics:Mathematics:3;1EN0:english-language:English Language:2;1ET0:english-literature:English Literature:2;1CP2:computer-science:Computer Science:2;1BS0:business:Business:2;1PS0:psychology:Psychology:2;1SC0:combined-science:Combined Science:6;1ST0:statistics:Statistics:2")
for level,prefix,count in [("a-level","9",3),("as-level","8",2)]:
 add("ed-al",level,"edexcel",f"{prefix}MA0:mathematics:Mathematics:{count};{prefix}CH0:chemistry:Chemistry:{count};{prefix}PH0:physics:Physics:{count};{prefix}BS0:business:Business:{count}")
 add("ed-al",level,"edexcel-a",f"{prefix}BN0:biology:Biology A:{count};{prefix}EC0:economics:Economics A:{count}")
 add("ed-al",level,"edexcel-b",f"{prefix}BI0:biology:Biology B:{count}")
add("ed-al","a-level","edexcel-b","9EB0:economics:Economics B:3")
add("ed-al","level-3","edexcel","9811:aea-mathematics:AEA Mathematics:1")

slots={}
def keep(src,code,date,session):
 bits=code.replace(" ","/").split("/",1)
 base=bits[0]
 if (src,base) not in MAP:return
 suffix=bits[1] if len(bits)>1 else ""
 if not re.fullmatch(r"(?:[A-Z]*\d{1,2}[A-H]?|[1-2][BCP][FH])?",suffix):
  return
 key=(src,base,date,session)
 entry=slots.setdefault(key,set())
 entry.add(code.replace(" ","/"))
 
for src in ["aqa-gcse","aqa-al","ocr-gcse","ocr-al"]:
 rows=(SOURCE_DIR/(src+".txt")).read_text().replace("\f","\n").splitlines()
 for line in rows:
  m=re.match(r"^\s*([A-Z0-9]{4}(?:/[A-Z0-9/]+)?)\*?\s{2,}.+?\s{2,}(\d{1,2})\s+(May|June)(?:\s+2027)?\s+(am|pm)\s*$",line)
  if not m:continue
  code,day,month,ampm=m.groups()
  keep(src,code,dt.date(2027,5 if month=="May" else 6,int(day)).isoformat(),ampm.upper())
for src in ["ed-gcse","ed-al"]:
 doc=openpyxl.load_workbook(SOURCE_DIR/(src+".xlsx"),read_only=True,data_only=True)
 for d,series,board,qual,code,subject,title,time,duration,*_ in doc["All papers"].values:
  if isinstance(d,dt.datetime) and d.year==2027 and time in ["Morning","Afternoon"] and isinstance(code,str):
   keep(src,code,d.date().isoformat(),"AM" if time=="Morning" else "PM")
 
out=[]
for (src,base),(level,subject,board,label,count) in MAP.items():
 matches=sorted((date,session,sorted(codes)) for (s,b,date,session),codes in slots.items() if (s,b)==(src,base))
 if len(matches)!=count:
  print(f"REVIEW {src} {base} {subject}: expected {count}, found {len(matches)}; not added",file=sys.stderr)
  continue
 for index,(date,session,codes) in enumerate(matches,1):
  seq=index
  # Some boards timetable papers out of numeric order. Extract printed component code
  # for standard consecutive codes; OCR tier pairs and combined science retain a neutral label.
  if len(codes)==1 and "/" in codes[0] and codes[0].split("/")[-1].isdigit():
   seq=int(codes[0].split("/")[-1])
  elif src in ("aqa-gcse","ed-gcse") and all(re.fullmatch(r"\d[FH]",c.split("/")[-1]) for c in codes):
   seq=int(codes[0].split("/")[-1][0])
  neutral=src=="ocr-gcse" and len(codes)>1
  if base=="1SC0":
   component=codes[0].split("/")[-1]
   seq="BCP".index(component[1])+1+(int(component[0])-1)*3
  title=label+(" · Core Pure" if base in ["Y420","Y410"] else "" if count==1 else " · Exam sitting" if neutral else f" · Paper {seq}")
  stable=re.sub("[^a-z0-9]+","-",codes[0].lower()).strip("-")
  out.append(dict(id=f"board-2027-summer-{src}-{stable}",title=title,date=date,session=session,subjectPath=f"/{level}/{subject}/{board}",codes=codes,source=src))
# OCR MEI routes don't reveal a candidate's options. These are opt-in only.
options = [
 ("as-level","Y411","Mechanics A"),("as-level","Y412","Statistics A"),("as-level","Y413","Modelling with Algorithms"),("as-level","Y414","Numerical Methods"),
 ("a-level","Y421","Mechanics Major"),("a-level","Y422","Statistics Major"),("a-level","Y431","Mechanics Minor"),("a-level","Y432","Statistics Minor"),
 ("a-level","Y433","Modelling with Algorithms"),("a-level","Y434","Numerical Methods"),("a-level","Y435","Extra Pure"),("a-level","Y436","Further Pure with Technology"),
]
ocr_text=(SOURCE_DIR/"ocr-al.txt").read_text()
for level,code,label in options:
 found=set(re.findall(r"(?m)^\s*"+code+r"\s{2,}[^\n]+?\s{2,}(\d{1,2})\s+(May|June)\s+(am|pm)[ \t]*$",ocr_text))
 if len(found)!=1:raise ValueError(code)
 day,month,session=found.pop()
 out.append(dict(id=f"board-2027-summer-ocr-al-{code.lower()}",title=f"Further Mathematics B (MEI) · {label}",date=dt.date(2027,5 if month=="May" else 6,int(day)).isoformat(),session=session.upper(),subjectPath=f"/{level}/further-mathematics/ocr-b",codes=[code],source="ocr-al",optional=True))
# AQA 8145 has four independent choices but two common fixed sessions.
# Only the publisher's aggregate two-hour rows count as exams, not the
# one-hour lines for individual choices, which sit within those same slots.
aqa_gcse=(SOURCE_DIR/"aqa-gcse.txt").read_text()
for n,label in [(1,"Understanding the modern world"),(2,"Shaping the nation")]:
 found=set(re.findall(r"(?m)^\s*"+re.escape(label)+r"[^\n]+?\b2h\s+(\d{1,2})\s+(May|June)\s+2027\s+(am|pm)[ \t]*$",aqa_gcse))
 if len(found)!=1:raise ValueError("AQA 8145 aggregate timetable row "+str(n))
 day,month,session=found.pop()
 out.append(dict(id=f"board-2027-summer-aqa-gcse-8145-{n}",title=f"History · Paper {n}: {label}",
  date=dt.date(2027,5 if month=="May" else 6,int(day)).isoformat(),session=session.upper(),
  subjectPath="/gcse/history/aqa",codes=[f"8145/{n}"],source="aqa-gcse"))
print('{"sources":'+json.dumps(SOURCES)+',"exams":[')
print(",\n".join(json.dumps(row,ensure_ascii=False,separators=(",",":")) for row in out))
print("]}")
