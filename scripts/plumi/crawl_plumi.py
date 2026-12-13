import re, json, html, time, urllib.request, sys, os
OUT=sys.argv[1]
def get(u):
    for a in range(4):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=40)
            return r.read().decode('utf-8','replace')
        except Exception as e:
            time.sleep(2*(a+1)); err=e
    print("FAIL",u,err,file=sys.stderr); return ""
idx=get("https://tryplumi.app/past-papers")
subjects=sorted(set(re.findall(r'href="(/past-papers/[a-z0-9-]+)"',idx)))
print(len(subjects),"subject pages",file=sys.stderr)
boards=set()
for s in subjects:
    page=get("https://tryplumi.app"+s); time.sleep(0.3)
    for b in re.findall(r'href="(%s/[a-z0-9-]+)"'%re.escape(s),page): boards.add(b)
print(len(boards),"board pages",file=sys.stderr)
rows=[]
for b in sorted(boards):
    page=get("https://tryplumi.app"+b); time.sleep(0.3)
    title=html.unescape((re.findall(r'<h1[^>]*>(.*?)</h1>',page,re.S) or [""])[0]); title=re.sub(r'<[^>]+>','',title).strip()
    for m in re.finditer(r'<a\b([^>]*href="(https://papers\.tryplumi\.app/[^"]+)"[^>]*)>',page):
        attrs=m.group(1)
        g=lambda k: html.unescape((re.findall(k+r'="([^"]*)"',attrs) or [""])[0])
        rows.append({"page":b,"pageTitle":title,"url":m.group(2),"label":g("aria-label"),"paper":g("data-paper"),"kind":g("data-kind"),"session":g("data-session")})
json.dump(rows,open(OUT,"w"),indent=0)
print(len(rows),"links;",len({r['url'] for r in rows}),"unique",file=sys.stderr)
