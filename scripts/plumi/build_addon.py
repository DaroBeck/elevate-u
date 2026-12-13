import json, re, sys, collections
new = json.load(open(sys.argv[1])); cat = json.load(open(sys.argv[2])); out_path = sys.argv[3]
def norm(s): return re.sub(r"[^a-z0-9]", "", (s or "").lower())
exec(open(sys.argv[4]).read().split("# ---- index our catalogue")[0])  # reuse file_code / season

# existing papers per route keyed by norm code + season, and display codes
existing = collections.defaultdict(list)
display_code = {}
for route, papers in cat.items():
    for p in papers:
        codes = {norm(p.get("code"))} if p.get("code") else set()
        for k in ("qp", "ms", "er"):
            if p.get(k): codes.add(file_code(p[k]))
        for c in codes:
            if len(c) >= 4:
                existing[(route, c)].append(p)
                if p.get("code"): display_code.setdefault(c, p["code"])

def same(a, b):
    if a == b: return True
    if min(len(a), len(b)) < 5: return False
    if a.startswith(b) or b.startswith(a): return abs(len(a) - len(b)) <= 2
    return a.endswith(b) or b.endswith(a)

def find_existing(route, code, ss):
    for (r, c), ps in existing.items():
        if r == route and same(c, code):
            for p in ps:
                if season(p["session"]) == ss: yield p

def sibling_variant(route, code):
    for (r, c), ps in existing.items():
        if r == route and len(code) >= 5 and c[:len(code) - 1] == code[:-1]:
            for p in ps:
                if p.get("variant"): return p["variant"]

def pretty_code(url, code):
    if code in display_code: return display_code[code]
    base = url.rsplit("/", 1)[1].rsplit(".", 1)[0]
    base = re.sub(r"^(AQA|EDX|OCR|CIE|EDUQAS|WJEC|legacy-stem)-", "", base, flags=re.I)
    toks = [t for t in re.split(r"[-_]", base) if t and norm(t) in code and not re.match(r"^(qp|ms|er|ins|report)$", t, re.I)]
    return "/".join(t.upper() for t in toks) or None

def clean_session(s):
    s = re.sub(r"\s*\((?!variant).*?\)", "", s).strip()
    return s

def title_from(label, page_title):
    t = label.split(", ")[0]
    pt = re.sub(r"\s*past papers\s*$", "", page_title.replace("‑", "-")).strip()
    words = pt.split()
    tw = t.replace("‑", "-").split()
    i = 0
    while i < len(tw) and i < len(words) + 3 and tw[i] in set(words) | {"International", "A-Level", "GCSE", "IGCSE", "Cambridge", "Edexcel", "AQA", "OCR", "MEI", "WJEC", "Eduqas", "OxfordAQA", "Level", "3", "2", "1/2", "Maths", "Further"}:
        i += 1
    return " ".join(tw[i:]) or t

def group_from(title):
    m = re.match(r"(?:AS |Legacy )?(Paper|Unit|Component|Module|Section)\s+([0-9A-Za-z.]+)", title)
    if m: return f"{m.group(1)} {m.group(2)}"
    m = re.match(r"([A-Z]+[0-9]+[A-Z]?)\b", title)
    return m.group(1) if m else title.split(" (")[0][:40]

groups = collections.OrderedDict()
for r in new:
    sess = clean_session(r["session"])
    key = (r["route"], r["paper"], sess)
    groups.setdefault(key, []).append(r)

addon = collections.defaultdict(lambda: {"papers": []})
counts = collections.Counter()
for (route, slug, sess), files in groups.items():
    # files with a component code; reports/inserts without one are shared across the group
    by_code = collections.OrderedDict()
    shared = []
    codes = [f["code"] for f in files if f["kind"] in ("qp", "ms")]
    for f in files:
        home = next((c for c in codes if same(c, f["code"])), None) if f["kind"] in ("er", "ins") else f["code"]
        (by_code.setdefault(home, []) if home else shared).append(f)
    if not by_code and shared:
        # only a report/insert: attach to existing papers of this series
        by_code = {shared[0]["code"]: shared}; shared = []
    for code, fs in by_code.items():
        pick = {k: next((f for f in fs if f["kind"] == k), None) for k in ("qp", "ms", "er")}
        er = pick["er"] or next((f for f in shared if f["kind"] == "er"), None)
        inserts = [f for f in fs + shared if f["kind"] == "ins"]
        any_f = next(f for f in fs)
        ss = any_f["season"]
        ex = next(find_existing(route, code, ss), None)
        title = title_from(any_f["label"], any_f["pageTitle"])
        yr = re.search(r"(?:19|20)\d{2}", sess)
        specimen = bool(re.search(r"specimen|sample", sess, re.I))
        legacy = bool(re.search(r"old spec|legacy", any_f["label"] + " " + slug, re.I))
        paper = {}
        if ex:
            # fill gaps on a paper we already list: same official question paper link merges the files in
            if not ex.get("qp") and not pick["qp"]:
                continue
            paper = {k: v for k, v in {"year": ex["year"], "session": ex["session"], "group": ex["group"], "title": ex["title"],
                     "code": ex.get("code"), "variant": ex.get("variant"), "legacy": ex.get("legacy")}.items() if v is not None}
            paper["questionPaper"] = ex.get("qp") or pick["qp"]["url"]
            counts["enriched"] += 1
        else:
            if not yr and not specimen:
                counts["no-year"] += 1; continue
            paper = {"year": int(yr.group(0)) if yr else 0, "session": sess, "group": group_from(title), "title": title}
            if specimen: paper["kind"] = "specimen"
            c = pretty_code((pick["qp"] or pick["ms"] or fs[0])["url"], code)
            if c: paper["code"] = c
            v = sibling_variant(route, code)
            if v: paper["variant"] = v
            if legacy: paper["legacy"] = True
            if pick["qp"]: paper["questionPaper"] = pick["qp"]["url"]
            counts["new-paper"] += 1
        if pick["ms"]: paper["markScheme"] = pick["ms"]["url"]
        if er: paper["examinerReport"] = er["url"]
        if inserts: paper["extras"] = [{"label": "Insert", "url": f["url"]} for f in dict((f["url"], f) for f in inserts).values()]
        if not (paper.get("questionPaper") or paper.get("markScheme") or paper.get("examinerReport")): continue
        if paper.get("year") == 0:
            paper["year"] = int(re.search(r"(?:19|20)\d{2}", json.dumps(fs)).group(0)) if re.search(r"(?:19|20)\d{2}", json.dumps(fs)) else 2000
        addon[route]["papers"].append(paper)

for route in addon:
    addon[route]["papers"].sort(key=lambda p: (-p["year"], p.get("group", ""), p.get("title", "")))
json.dump(dict(sorted(addon.items())), open(out_path, "w"), indent=1, ensure_ascii=False)
print(counts, len(addon), "routes", sum(len(v["papers"]) for v in addon.values()), "entries")
