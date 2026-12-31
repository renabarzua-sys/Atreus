#!/usr/bin/env python3
"""CopiPlanner: genera una cartelera pública a partir de fuentes enlazadas.
No usa datos personales, cuentas de Supabase, ni claves de servicios externos.
Solo incluye fechas explícitas; respeta robots.txt y conserva la última copia de cada fuente si falla.
"""
import argparse, datetime as dt, hashlib, html, json, re, time, unicodedata
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request,urlopen
from urllib.robotparser import RobotFileParser
from zoneinfo import ZoneInfo

USER_AGENT="CopiPlannerEvents/1.0 (cartelera local; enlaces a fuentes)"
MONTHS={m:i for i,m in enumerate(("enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"),1)}
SHORT={m[:3].upper():i for m,i in MONTHS.items()}
WORDS=r"feria|festival|fiesta|taller|curso|escuela|seminario|concierto|recital|danza|teatro|exposici[oó]n|corrida|deport|cicl|nataci[oó]n|yoga|panorama|pasacalle|m[uú]sica|cultura|libro|tour|cine|campeonato|encuentro"
CATS=[("feria",r"feria|expo miel|emprendedor"),("taller",r"taller|escuela|curso|laboratorio|seminario|capacitaci"),("deporte",r"corrida|deport|running|nataci|cicl|yoga|campeonato|aguas abiertas|surf"),("fiesta",r"fiesta|festival|baile|carnaval"),("musica",r"m[uú]sica|concierto|recital|jazz|orquesta|banda|sunset"),("airelibre",r"tour|sender|recorrido|parque|naturaleza"),("cultura",r"arte|danza|teatro|exposici|libro|cine|patrimonio|cultural")]
ROBOT_CACHE={}
FETCH_CACHE={}
TODAY=dt.datetime.now(ZoneInfo("America/Santiago")).date()

def norm(s):
 return "".join(c for c in unicodedata.normalize("NFD",str(s or "")).lower() if not unicodedata.combining(c))
def clean(s,n=200):
 return re.sub(r"\s+"," ",html.unescape(str(s or ""))).strip()[:n]
def iso(s):
 try:return dt.date.fromisoformat(str(s)[:10]).isoformat()
 except (ValueError,TypeError):return ""
def local_time(s):
 try:
  d=dt.datetime.fromisoformat(str(s).replace("Z","+00:00"))
  if "T" not in str(s):return ""
  if d.tzinfo:d=d.astimezone(ZoneInfo("America/Santiago"))
  return d.strftime("%H:%M")
 except (ValueError,TypeError):return ""
def cat(title):
 return next((k for k,v in CATS if re.search(v,title,re.I)),"otro")
def safe(url):
 try:
  u=urlsplit(url);return u.scheme=="https" and bool(u.hostname) and not u.username and not u.password and not u.port
 except (ValueError,TypeError):return False
def same_site(url,base):
 return safe(url) and urlsplit(url).hostname.removeprefix("www.")==urlsplit(base).hostname.removeprefix("www.")
def robots(url):
 u=urlsplit(url);origin=f"{u.scheme}://{u.netloc}"
 if origin not in ROBOT_CACHE:
  p=RobotFileParser();p.set_url(origin+"/robots.txt")
  try:
   with urlopen(Request(p.url,headers={"User-Agent":USER_AGENT}),timeout=6) as r:p.parse(r.read(150000).decode("utf-8","replace").splitlines())
  except Exception as error:
   # A missing robots.txt allows access; access denial or a server error is not circumvented.
   if getattr(error,"code",None) in (404,410):p.allow_all=True;p.last_checked=time.time()
   else:p.disallow_all=True;p.last_checked=time.time()
  ROBOT_CACHE[origin]=p
 return ROBOT_CACHE[origin].can_fetch(USER_AGENT,url)
def fetch(url,maxsize=2000000):
 if url in FETCH_CACHE:return FETCH_CACHE[url]
 if not safe(url) or not robots(url):raise ValueError("URL no permitida por robots.txt")
 time.sleep(.15)
 with urlopen(Request(url,headers={"User-Agent":USER_AGENT,"Accept":"text/html,application/json,application/xml;q=0.8"}),timeout=10) as r:
  if not same_site(r.url,url):raise ValueError("Redirección fuera de fuente")
  raw=r.read(maxsize+1)
  if len(raw)>maxsize:raise ValueError("Respuesta demasiado grande")
  text=raw.decode(r.headers.get_content_charset() or "utf-8","replace");FETCH_CACHE[url]=text;return text

class Node:
 def __init__(self,tag="",attrs=None,parent=None):self.tag=tag;self.attrs=dict(attrs or []);self.parent=parent;self.children=[]
 def text(self):
  if self.tag in ("script","style","nav","footer","noscript"):return ""
  return clean(" ".join(n.text() if isinstance(n,Node) else n for n in self.children),150000)
 def direct(self):return "".join(n for n in self.children if isinstance(n,str))
 def walk(self,tag=None):
  for n in self.children:
   if isinstance(n,Node):
    if tag is None or n.tag==tag:yield n
    yield from n.walk(tag)

class Doc(HTMLParser):
 VOID={"br","hr","meta","link","img","input","area","base","embed","param","source","track","wbr","col"}
 def __init__(self,body):
  super().__init__(convert_charrefs=True);self.root=Node("root");self.current=self.root;self.feed(body)
 def handle_starttag(self,tag,attrs):
  n=Node(tag,attrs,self.current);self.current.children.append(n)
  if tag not in self.VOID:self.current=n
 def handle_startendtag(self,tag,attrs):
  n=Node(tag,attrs,self.current);self.current.children.append(n)
 def handle_endtag(self,tag):
  p=self.current
  while p is not self.root:
   if p.tag==tag:self.current=p.parent;return
   p=p.parent
 def handle_data(self,data):self.current.children.append(data)
 def find(self,tag):return next(self.root.walk(tag),None)

def descendants(obj):
 if isinstance(obj,list):
  for v in obj:yield from descendants(v)
 elif isinstance(obj,dict):
  yield obj
  for v in obj.values():
   if isinstance(v,(list,dict)):yield from descendants(v)

def structured(doc):
 for n in doc.root.walk("script"):
  if "ld+json" in n.attrs.get("type",""):
   try:yield from descendants(json.loads(n.direct()))
   except (ValueError,TypeError):continue

def identify_commune(location,fallback,communes):
 blob=norm(location)
 for c in sorted(communes,key=len,reverse=True):
  if re.search(r"\b"+re.escape(norm(c))+r"\b",blob):return c
 return fallback if fallback in communes else ""

def item(source,title,commune,day,url,venue="",time="",end="",price="unknown",cost="",description="",category="",month=""):
 title=clean(title,160)
 if not title or not commune or not safe(url) or not day and not month:return None
 finish=end or day
 if (finish or month+"-31")<TODAY.isoformat():return None
 return dict(id=hashlib.sha256((norm(title)+"|"+commune+"|"+(day or month)+"|"+time).encode()).hexdigest()[:20],title=title,commune=commune,category=category or cat(title),start=day,end=finish,time=time,venue=clean(venue,180),source=source["name"],url=url,price=price,cost=clean(cost,100),description=clean(description,300),month=month,sourceId=source["id"],verified=TODAY.isoformat(),kind="event")

def schema_events(doc,source,url,communes):
 result=[]
 for node in structured(doc):
  typ=node.get("@type",[]);typ=[typ] if isinstance(typ,str) else typ
  if not isinstance(typ,list) or not any(isinstance(t,str) and (t.endswith("Event") or t=="Event") for t in typ):continue
  if "cancel" in norm(node.get("eventStatus")) or "postpon" in norm(node.get("eventStatus")):continue
  start=iso(node.get("startDate"));end=iso(node.get("endDate"))
  if not start:continue
  loc=node.get("location",{});loc=loc[0] if isinstance(loc,list) and loc else loc
  if isinstance(loc,dict):
   if norm(loc.get("@type"))=="virtuallocation":continue
   address=loc.get("address",{});place=loc.get("name") or "";address=address if isinstance(address,str) else ", ".join(clean(address.get(k)) for k in ("streetAddress","addressLocality","addressRegion") if isinstance(address,dict) and address.get(k))
   venue=", ".join(filter(None,[clean(place),clean(address)]))
  else:venue=clean(loc)
  commune=identify_commune(venue,source["commune"],communes)
  if not commune:continue
  free=node.get("isAccessibleForFree");price="free" if free is True or free=="true" else "unknown";offers=node.get("offers",[])
  offers=[offers] if isinstance(offers,dict) else offers
  if isinstance(offers,list):
   for o in offers:
    if not isinstance(o,dict):continue
    try:
     if float(o.get("price"))==0:price="free"
     elif float(o.get("price"))>0 and price!="free":price="paid"
    except (TypeError,ValueError):pass
  dest=node.get("url") or url;dest=urljoin(url,dest) if isinstance(dest,str) else url
  if not same_site(dest,url):dest=url
  event=item(source,node.get("name"),commune,start,dest,venue,local_time(node.get("startDate")),end,price)
  if event:result.append(event)
 return result

def links(doc,base,adapter):
 seen=set();out=[]
 for a in doc.root.walk("a"):
  href=a.attrs.get("href","");u=urljoin(base,href).split("#")[0];label=a.text()
  if not same_site(u,base) or u in seen or u==base or re.search(r"\.(pdf|jpg|jpeg|png|zip|ics)(\?|$)",u,re.I):continue
  path=urlsplit(u).path
  if adapter=="conce":wanted=bool(re.search(r"/evento/[^/]+",path))
  elif adapter=="social_public":wanted=bool(re.search(r"/eventos/[^/]+",path))
  else:wanted=bool(re.search(WORDS,label,re.I) and len(label)>12 and path not in ("/","/noticias","/noticias/") and not re.search(r"/(category|categoria|tag|author)/",path))
  if wanted:seen.add(u);out.append(u)
 return out

def conce_detail(doc,source,url):
 title=doc.find("h1")
 if not title:return []
 body=doc.root.text()
 hit=re.search(r"\b(\d{2})/(\d{2})/(20\d{2})\b\s*(?:([0-2]\d:[0-5]\d)\s*(?:horas|h\.?))?\s*([^\n]{0,120})",body)
 if not hit:return []
 d,m,y,h,tail=hit.groups()
 day=iso(f"{y}-{m}-{d}")
 if not day:return []
 venue=clean(re.split(r"Visitar web evento|Suscr[ií]bete|Leer m[aá]s|Men[uú]",tail,flags=re.I)[0],100)
 v=item(source,title.text(),"Concepción",day,url,venue,h or "")
 return [v] if v else []

def lota_events(doc,source,url):
 y=re.search(r"/(20\d{2})/",url)
 if not y:return []
 result=[]
 for h in doc.root.walk("h3"):
  box=h.parent
  while box and box is not doc.root:
   txt=box.text()
   dat=re.search(r"\b(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\s+(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|OCT|NOV|DIC)\b",txt,re.I)
   if dat and len(list(box.walk("h3")))==1:break
   if len(list(box.walk("h3")))>1:box=None;break
   box=box.parent
  if not box or not dat:continue
  if re.search(r"\befem[eé]ride\b",txt,re.I):continue
  d,e,m=dat.groups();m=SHORT[m.upper()]
  start=iso(f"{y.group(1)}-{m:02d}-{int(d):02d}");end=iso(f"{y.group(1)}-{m:02d}-{int(e or d):02d}")
  if not start:continue
  pre=txt[dat.end():].split(h.text(),1)[0];match=re.search(r"\b([0-2]\d:[0-5]\d)",pre);hour=match.group(1) if match else ""
  venue=clean(pre.split("·")[-1] if "·" in pre else re.sub(r"(?i)(?:desde las )?\d{2}:\d{2}(?:\s*[-–]\s*\d{2}:\d{2})?\s*h?","",pre),120)
  v=item(source,h.text(),"Lota",start,url,venue,hour,end)
  if v:result.append(v)
 return result

def municipal_announcement(doc,source,url):
 # Only explicit dates preceded by future wording. Publication or registration
 # dates, uncertain ranges, past recaps, and image-only posts are not events.
 if source["commune"]=="Todas":return []
 title=doc.find("h1");article=doc.find("article") or doc.find("main")
 if not title or not article or not re.search(WORDS,title.text(),re.I):return []
 headline=title.text()
 if re.search(r"se realiz[oó]|realizad[oa]|finaliz[oó]|concluy[oó]|balance|resultados|postulaci[oó]n|inscripciones|licitaci[oó]n|convocatoria",headline,re.I):return []
 text=article.text()
 months="|".join(MONTHS)
 pattern=rf"(?:se realizar[aá]|se llevar[aá] a cabo|tendr[aá] lugar|se efectuar[aá]|se desarrollar[aá])[^.!?]{{0,90}}?\b(?:el|del)\s+(\d{{1,2}})(?:\s+al\s+(\d{{1,2}}))?\s+de\s+({months})\s+(?:de\s+)?(20\d{{2}})"
 matches=list(re.finditer(pattern,text,re.I))
 if len(matches)!=1:return []
 d,e,m,y=matches[0].groups();month=MONTHS[m.lower()]
 start=iso(f"{y}-{month:02d}-{int(d):02d}");end=iso(f"{y}-{month:02d}-{int(e or d):02d}")
 if not start:return []
 v=item(source,headline,source["commune"],start,url,"","","" if not e else end,description="Anuncio publicado por la organización; revisa ubicación, horarios, inscripción y precio en la fuente.")
 return [v] if v else []

def tcultura(source,communes):
 endpoint="https://tcultura.com/datos/agenda.json";data=json.loads(fetch(endpoint));cols=data.get("columnas",[]);result=[];seen=set()
 for raw in data.get("filas",[])[:600]:
  row=dict(zip(cols,raw)) if isinstance(raw,list) else raw
  if not isinstance(row,dict):continue
  commune=identify_commune(row.get("comuna"),"",communes);day=iso(row.get("inicio"));url=row.get("enlace")
  if not commune or not day or day<TODAY.isoformat() or not isinstance(url,str) or not same_site(url,endpoint) or url in seen:continue
  seen.add(url)
  if len(seen)>15:break
  try:doc=Doc(fetch(url));h=doc.find("h1");title=h.text() if h else ""
  except Exception:continue
  free=norm(row.get("gratuito"));price="free" if free in ("true","si","1") else "paid" if free in ("false","no","0") else "unknown"
  v=item(source,title,commune,day,url,"",local_time(row.get("inicio")),iso(row.get("fin")),price,description="Fuente: TCultura, de Data Cultura EIRL (CC BY 4.0). Corte: "+clean(data.get("fecha_de_corte"),10))
  if v:result.append(v)
 return result

def social_public_detail(doc,source,url,communes):
 # Extract only structured facts in publicly accessible event detail pages.
 # Never fetch Instagram/TikTok themselves. The link serves as attribution.
 title=doc.find("h1")
 if not title:return []
 body=doc.root.text()
 details=re.search(r"Detalles del evento\s+Fecha\s+(.{1,180}?)\s+Lugar\s+(.{1,240}?)\s+Publicado\s+",body,re.I)
 if not details:return []
 datetext,venue=details.groups()
 # Never turn a regional festival interval into a precise local date.
 matched=[c for c in communes if re.search(r"\b"+re.escape(norm(c))+r"\b",norm(venue))]
 if len(matched)!=1 or re.search(r"\b(los angeles|cabrero|mulchen|arauco|nacimiento|yumbel|quillon|canete|lebu|laja|santa barbara)\b",norm(venue)):return []
 commune=matched[0]
 monthpat="|".join(MONTHS)
 # Same-month exact date or range; omit unsupported/ambiguous ranges.
 match=re.search(rf"\b(\d{{1,2}})(?:\s+al\s+(\d{{1,2}}))?\s+de\s+({monthpat})\s+de\s+(20\d{{2}})\b",datetext,re.I)
 if not match:return []
 a,b,m,y=match.groups()
 if re.search(r"\bal\s+\d{1,2}\s+de\s+",datetext[:match.start()]):return []
 day=iso(f"{y}-{MONTHS[m.lower()]:02d}-{int(a):02d}");end=iso(f"{y}-{MONTHS[m.lower()]:02d}-{int(b or a):02d}")
 if not day or not end or end<day:return []
 social_url="";account=""
 for link in doc.root.walk("a"):
  href=link.attrs.get("href","");host=urlsplit(href).hostname or ""
  if not safe(href) or host not in ("instagram.com","www.instagram.com","tiktok.com","www.tiktok.com","vm.tiktok.com","vt.tiktok.com"):continue
  text=link.text()
  if re.search(r"publicaci[oó]n original",text,re.I):social_url=href
  if re.fullmatch(r"@[\w.]+",text):account=clean(text,100)
 if not social_url:return []
 hour=re.search(r"\b([01]\d|2[0-3]):[0-5]\d\b",datetext)
 # Free only when the source explicitly describes the admission as free.
 price="free" if re.search(r"entrada (?:es )?(?:liberada|gratuita)|inscripci[oó]n (?:es )?gratuita|\bGratuito\b",body,re.I) else "unknown"
 v=item(source,title.text(),commune,day,url,venue,hour.group() if hour else "",end,price,description="Anuncio referenciado por una cartelera pública. Confirma condiciones en la publicación original.")
 if v:v.update(socialUrl=social_url,socialAccount=account)
 return [v] if v else []


def parse_numeric_date(text):
 match=re.fullmatch(r"(\d{1,2})/(\d{1,2})/(20\d\d)",text.strip())
 if not match:return ""
 d,m,y=match.groups()
 return iso(f"{y}-{int(m):02d}-{int(d):02d}")

def portal_detail(doc,source,url,communes):
 # Use only the ticket listing's explicit Fecha and Lugar fields, not dates in descriptions.
 title=doc.find("h1");body=doc.root.text()
 if not title:return []
 dat=re.search(r"\bFecha\s*:\s*(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)?\s*(\d{1,2})\s+de\s+("+"|".join(MONTHS)+r")\s+(?:de\s+)?(20\d{2})\s*,?\s*([01]\d|2[0-3]):([0-5]\d)",body,re.I)
 location=re.search(r"\bLugar\s*:\s*(.{3,220}?)(?=\s*(?:\(\+\)|Descripci[oó]n|Comprar|Entradas|Tickets|Fecha:))",body,re.I)
 if not dat or not location:return []
 venue=clean(location.group(1),180)
 # Regional listings must include an actual Gran Concepción commune; no fallback to Concepción.
 commune=identify_commune(venue,"",communes)
 if not commune and source.get("commune") in communes and source["id"].startswith("portal-"):
  commune=source["commune"]
 if not commune or re.search(r"\b(los angeles|cabrero|mulchen|arauco|nacimiento|yumbel|quillon|canete|lebu|laja|santa barbara)\b",norm(venue)):return []
 d,m,y,h,minute=dat.groups();day=iso(f"{y}-{MONTHS[m.lower()]:02d}-{int(d):02d}")
 if not day:return []
 v=item(source,title.text(),commune,day,url,venue,h+":"+minute,price="unknown",description="Fecha anunciada por PortalTickets. Consulta precio y disponibilidad en la fuente.")
 return [v] if v else []

def prime_detail(doc,source,url,communes):
 title=doc.find("h1");body=doc.root.text()
 if not title:return []
 matched=re.search(r"Fecha y hora\s*(\d{1,2}/\d{1,2}/20\d\d)\s+([01]\d|2[0-3]):([0-5]\d)[^\n]{0,75}?Ubicaci[oó]n\s+(.{3,220}?)(?:\s+Apertura de puertas|\s+COMPRAR ENTRADAS|\s+M[aá]s eventos)",body,re.I)
 if not matched:return []
 raw,h,m,venue=matched.groups();day=parse_numeric_date(raw);venue=clean(venue,180)
 commune=identify_commune(venue,"",communes)
 if not day or not commune:return []
 if source["id"]=="prime-lihuen" and "lihuen" not in norm(venue):return []
 category="cultura" if re.search(r"comedia|stand.?up|humor",norm(body[:body.lower().find("fecha y hora")])) else cat(title.text())
 if category=="otro":category="musica" if re.search(r"musica|tributo|concierto",norm(body[:2500])) else "cultura"
 v=item(source,title.text(),commune,day,url,venue,h+":"+m,category=category,description="Función publicada en Prime Ticket. Consulta el precio y la disponibilidad en la fuente.")
 return [v] if v else []

def tbb_detail(doc,source,url,communes):
 title=doc.find("h1");body=doc.root.text()
 if not title:return []
 dates=[parse_numeric_date(n.text()) for tag in ("h2","h3") for n in doc.root.walk(tag)]
 day=next((d for d in dates if d),"")
 if not day:return []
 schedule=re.search(r"Fechas? y horarios? de funciones\s*:\s*(.{1,220}?)(?=\s*(?:Sala\s*:|Nacionalidad\s*:|Duraci[oó]n\s*:|P[uú]blico\s*:|Advertencias\s*:|Tickets\s*:|A[nñ]o de estreno\s*:))",body,re.I)
 if not schedule:return []
 sched=schedule.group(1)
 hour=re.search(r"\b([01]\d|2[0-3]):[0-5]\d\b",sched)
 m=re.search(r"\bde\s+("+"|".join(MONTHS)+r")\b",sched,re.I)
 if not m or MONTHS[m.group(1).lower()]!=int(day[5:7]):return []
 dates_in=[int(x) for x in re.findall(r"(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\s+(\d{1,2})\b",sched,re.I)]
 # Only accept a shared explicit time on listed dates, and the date on the event's heading.
 if not dates_in or int(day[8:]) not in dates_in or not hour:return []
 times=re.findall(r"\b(?:[01]\d|2[0-3]):[0-5]\d\b",sched)
 if len(set(times))!=1:return []
 days=sorted(set(iso(day[:7]+f"-{d:02d}") for d in dates_in))
 if not all(days):return []
 category="musica" if re.search(r"L[ií]nea tem[aá]tica o curatorial\s*:\s*M[uú]sica",body,re.I) else "cultura"
 venue="Teatro Biobío"
 price="free" if re.search(r"Tickets\s*:\s*(?:Tickets )?gratuitos|Entrada liberada",body,re.I) else "paid" if re.search(r"Tickets\s*:\s*[^\n]{0,100}\$\s*\d",body,re.I) else "unknown"
 result=[]
 # Do not turn nonconsecutive sessions into a continuous event.
 intervals=[]
 for d in days:
  if intervals and dt.date.fromisoformat(d)-dt.date.fromisoformat(intervals[-1][1])==dt.timedelta(days=1):intervals[-1][1]=d
  else:intervals.append([d,d])
 for begin,end in intervals:
  v=item(source,title.text(),"Concepción",begin,url,venue,hour.group(),end,price,category=category)
  if v:result.append(v)
 return result

def specific_links(doc,base,adapter):
 out=[]
 for a in doc.root.walk("a"):
  u=urljoin(base,a.attrs.get("href","")).split("#")[0]
  if not same_site(u,base):continue
  path=urlsplit(u).path
  if adapter=="portal" and re.fullmatch(r"/evento/[^/]+/?",path):out.append(u)
  elif adapter=="prime" and re.fullmatch(r"/(?:evento|details)/[^/]+/?",path):out.append(u)
  elif adapter=="tbb":
   # WordPress's official program links use a root-level show slug.
   parent=a.parent
   if re.fullmatch(r"/[\w-]+/?",path) and parent and parent.tag in ("h2","h3") and len(a.text())>3:out.append(u)
 return list(dict.fromkeys(out))

def collect_venue(source,communes,doc,url,adapter):
 parser={"portal":portal_detail,"prime":prime_detail,"tbb":tbb_detail}[adapter]
 result=[];candidates=specific_links(doc,url,adapter)
 if adapter=="prime":
  # Follow the actual next-page link when present (bounded to one additional page).
  for a in doc.root.walk("a"):
   dest=urljoin(url,a.attrs.get("href",""))
   if same_site(dest,url) and urlsplit(dest).path==urlsplit(url).path and "page=2" in urlsplit(dest).query:
    try:candidates+=specific_links(Doc(fetch(dest)),url,adapter)
    except Exception:pass
    break
 if not candidates:
  # A failed/changed source must not report a confirmed empty calendar.
  raise ValueError("No se encontraron enlaces reconocibles de cartelera")
 for dest in list(dict.fromkeys(candidates))[:(36 if adapter=="prime" else 28)]:
  try:result+=parser(Doc(fetch(dest)),source,dest,communes)
  except Exception as err:print("  detalle no disponible:",urlsplit(dest).hostname,type(err).__name__,flush=True)
 return result,"ok" if result else "unverified"


def collect(source,communes):
 adapter=source.get("adapter","link")
 if adapter=="link":return [],"link"
 if adapter=="tcultura":return tcultura(source,communes),"ok"
 url=source["url"];doc=Doc(fetch(url))
 if adapter in ("portal","prime","tbb"):return collect_venue(source,communes,doc,url,adapter)
 result=[] if adapter=="social_public" else schema_events(doc,source,url,communes)
 if adapter=="lota":return result+lota_events(doc,source,url),"ok"
 candidates=links(doc,url,adapter)
 if adapter=="conce":
  # Some event cards are loaded in the home page or in category pages.
  home="https://www.concepcioncultural.cl/"
  try:candidates+=links(Doc(fetch(home)),home,adapter)
  except Exception:pass
 for dest in list(dict.fromkeys(candidates))[:(16 if adapter in ("conce","social_public") else 5)]:
  try:
   child=Doc(fetch(dest));parsed=social_public_detail(child,source,dest,communes) if adapter=="social_public" else schema_events(child,source,dest,communes)
   if not parsed and adapter=="conce":parsed=conce_detail(child,source,dest)
   if not parsed and adapter in ("municipio","structured"):parsed=municipal_announcement(child,source,dest)
   result+=parsed
  except Exception as err:print("  fuente secundaria no disponible:",urlsplit(dest).hostname,type(err).__name__)
 return result,"ok"

def merge(seed,previous,generated,statuses):
 # Keep the manually verified snapshot and non-expired results from the last
 # successful run. Never wipe the feed just because some sources were blocked.
 base={}
 for entry in [*seed.get("events",[]),*previous.get("events",[]),*generated]:
  if not isinstance(entry,dict) or not entry.get("title") or not entry.get("id"):continue
  if (entry.get("end") or entry.get("start") or (entry.get("month","")+"-31"))<TODAY.isoformat():continue
  key=(norm(entry["title"]),entry["commune"],entry.get("start") or entry.get("month"),entry.get("time",""))
  def canonical_url(v):
   u=urlsplit(str(v.get("url") or ""));return u.hostname.removeprefix("www.")+u.path.rstrip("/") if u.hostname else ""
  def same_session(v):
   if v.get("commune")!=entry.get("commune") or (v.get("start") or v.get("month"))!=(entry.get("start") or entry.get("month")):return False
   if v.get("time") and entry.get("time") and v.get("time")!=entry.get("time"):return False
   same_title=norm(v.get("title"))==norm(entry.get("title"))
   # A detail page can be shared between several dates, but not a regional listing.
   url=canonical_url(entry)
   detail=bool(re.search(r"/(?:evento|details)/[^/]+$",url) or ("teatrobiobio.cl/" in url and not url.endswith("/noticias")))
   return same_title or (detail and url==canonical_url(v))
  key=next((k for k,v in base.items() if same_session(v)),key)
  # Keep the known price/venue from human-verified cards if an automatic
  # extract lacks them. Updates from the same link can supplement new facts.
  if entry.get("socialUrl"):
   key=next((k for k,v in base.items() if str(v.get("socialUrl") or "").rstrip("/")==entry["socialUrl"].rstrip("/") and v.get("commune")==entry.get("commune")),key)
  old=base.get(key)
  if old:entry={**old,**{k:v for k,v in entry.items() if k!="id" and v not in ("",None) and not(k=="price" and v=="unknown" and old.get("price")!="unknown")}}
  base[key]=entry
 return dict(schema=1,mode="automatic",generatedAt=TODAY.isoformat(),communes=seed["communes"],sources=seed["sources"],sourceStatus=statuses,events=sorted(base.values(),key=lambda e:(e.get("start") or e.get("month","")+"-32",e.get("time",""),e["title"]))[:1500])

def main():
 p=argparse.ArgumentParser();p.add_argument("--seed",default="events-data.json");p.add_argument("--previous",default="");p.add_argument("--output",required=True)
 a=p.parse_args();seed=json.loads(Path(a.seed).read_text(encoding="utf-8"));previous={}
 if a.previous and Path(a.previous).is_file():
  try:previous=json.loads(Path(a.previous).read_text(encoding="utf-8"))
  except ValueError:pass
 results=[];statuses=[]
 for source in seed["sources"]:
  try:
   events,status=collect(source,seed["communes"]);results+=events
   statuses.append(dict(id=source["id"],status=status,count=len(events)));print(source["name"],status,len(events),flush=True)
  except Exception as ex:
   statuses.append(dict(id=source["id"],status="error",count=0));print(source["name"],"no disponible",type(ex).__name__,flush=True)
 if not any(s["status"]=="ok" for s in statuses):
  # A complete connectivity outage must not masquerade as a fresh catalog.
  raise SystemExit("Ninguna fuente automática respondió; se conserva el catálogo anterior.")
 output=merge(seed,previous,results,statuses)
 Path(a.output).write_text(json.dumps(output,ensure_ascii=False,indent=2),encoding="utf-8")
 print("Eventos publicados:",len(output["events"]))
if __name__=="__main__":main()
