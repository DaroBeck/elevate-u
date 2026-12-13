import json, re, sys, collections
links = json.load(open(sys.argv[1])); cat = json.load(open(sys.argv[2]))
KIND_TOK = {"qp","ms","er","ins","report","key","answer","keys","paper","pre","rms","que","pef","mlp","a4","18","sams","resources","booklet","insert","spec","specimen"}
SESSION_TOK = re.compile(r"^(jan|feb|mar|may|jun|jul|oct|nov|sum|win|spec)\d{0,2}$|^s\d{2}$|^w\d{2}$|^z\d{2}$|^o\d{2}$")

def norm(s): return re.sub(r"[^a-z0-9]", "", (s or "").lower())

def file_code(url):
    base = url.rsplit("/", 1)[1].rsplit(".", 1)[0].lower()
    base = re.sub(r"^(aqa|edx|ocr|cie|eduqas|wjec|legacy-stem)-", "", base)
    base = re.sub(r"^legacy-stem-", "", base)
    toks = [t for t in re.split(r"[-_]", base) if t]
    keep = [t for i, t in enumerate(toks) if t not in KIND_TOK and not SESSION_TOK.match(t)
            and not (i > 0 and re.match(r"^20[0-3]\d$", t))]
    return norm("".join(keep))

def season(session):
    s = re.sub(r"\(.*?\)", "", session or "").strip().lower()
    y = re.findall(r"(19|20)\d{2}", s); yr = re.search(r"(?:19|20)\d{2}", s)
    yr = yr.group(0) if yr else ""
    if "spec" in s or "sample" in s: return "specimen" + yr
    m = re.match(r"([a-z]+)", s); m = m.group(1) if m else ""
    g = "early" if m[:3] in ("jan","feb","mar") else "autumn" if m[:3] in ("oct","nov","aut","dec") else "summer" if m[:3] in ("may","jun","jul","sum") else m
    return g + yr

# ---- index our catalogue
have = set()            # (code, season, kind)
have_spec_er = set()    # (code[:4], season) for whole-series reports
code_routes = collections.defaultdict(collections.Counter)
by_route_qp = {}        # (route, code, season) -> paper with qp
for route, papers in cat.items():
    for p in papers:
        codes = {norm(p.get("code"))} if p.get("code") else set()
        for k in ("qp","ms","er"):
            if p.get(k): codes.add(file_code(p[k]))
        codes = {c for c in codes if len(c) >= 4}
        ss = season(p["session"])
        for c in codes:
            code_routes[c][route] += 1
            for k in ("qp","ms","er"):
                if p.get(k): have.add((c, ss, k))
            if p.get("er"): have_spec_er.add((c[:4], ss))
            if p.get("qp"): by_route_qp.setdefault((route, c, ss), p)
our_codes = sorted(code_routes)

def same_code(a, b):
    if a == b: return True
    if min(len(a), len(b)) < 5: return False
    if a.startswith(b) or b.startswith(a): return abs(len(a) - len(b)) <= 2
    return a.endswith(b) or b.endswith(a)

prefix_index = collections.defaultdict(list)
for c in our_codes: prefix_index[c[:4]].append(c)

def matches(code):
    out = [c for c in prefix_index.get(code[:4], []) if same_code(code, c)]
    if not out and len(code) >= 5:   # e.g. CH2FP vs 4408CH2FP
        out = [c for c in our_codes if c.endswith(code)]
    return out

def already(code, ss, kind):
    if kind == "er" and len(code) <= 4: return (code[:4], ss) in have_spec_er
    k = {"qp":"qp","ms":"ms","er":"er"}.get(kind)
    if not k: return False
    return any((c, ss, k) in have for c in matches(code))

def route_for(code, page):
    cands = collections.Counter()
    for c in matches(code): cands.update(code_routes[c])
    if not cands and len(code) >= 6:   # same paper number, another variant/tier (e.g. 9696/13 vs 9696/11)
        for c in prefix_index.get(code[:4], []):
            if c[:len(code) - 1] == code[:-1]: cands.update(code_routes[c])
    if not cands and len(code) >= 4:
        for c in prefix_index.get(code[:4], []): cands.update(code_routes[c])
    lvl = "a-level" if page.split("/")[2].startswith("a-level") else None
    cands = collections.Counter({r: n for r, n in cands.items() if consistent(r, page)})
    if cands:
        return cands.most_common()[0][0]
    route = page_route(page)
    if route and route.endswith("/ocr-a") and re.search(r"salters|chemistry-b|physics-b|advancing-physics|twenty-first", PAPER[0]):
        alt = route[:-2] + "-b"; route = alt if alt in cat else route
    return route
PAPER = [""]

BOARD_FAMILY = {"cie": "cambridge", "cie-igcse": "cambridge", "edexcel-igcse": "edexcel", "edexcel-ial": "edexcel", "ocr-mei": "ocr", "oxfordaqa-ial": "oxfordaqa", "uat-uk": "-"}
def consistent(route, page):
    lvl, _, board = route.split("/"); psub, pboard = page.split("/")[2:4]
    fam = BOARD_FAMILY.get(pboard, pboard)
    if not board.startswith(fam): return False
    if pboard.endswith("-igcse"): return lvl in ("igcse", "o-level")
    if psub.startswith("a-level-"): return lvl in ("a-level", "as-level")
    if psub.startswith("gcse-"): return lvl in ("gcse", "level-2")
    if psub.startswith("level-3-"): return lvl == "level-3"
    if psub.startswith("level-1-2-"): return lvl in ("level-2", "gcse")
    return True

LEVELS = {"a-level": "a-level", "gcse": "gcse", "level-3": "level-3", "level-1-2": "level-2"}
SUBJ = {"maths": "mathematics", "further-maths": "further-mathematics"}
def page_route(page):
    _, _, subj, board = page.split("/")
    for pre, lvl in sorted(LEVELS.items(), key=lambda x: -len(x[0])):
        if subj.startswith(pre + "-"):
            subject = SUBJ.get(subj[len(pre) + 1:], subj[len(pre) + 1:]); break
    else: return None
    if board.endswith("-igcse"): lvl, board = "igcse", board[:-6]
    board = {"cie": "cambridge", "ocr-mei": "ocr-b", "oxfordaqa-ial": "oxfordaqa"}.get(board, board)
    for b in (board, board + "-a", board + "-b"):
        if f"{lvl}/{subject}/{b}" in cat: return f"{lvl}/{subject}/{b}"
    return None

stats = collections.Counter(); unrouted = collections.Counter(); new = []
for r in links:
    if r["kind"] not in ("qp","ms","er","ins"): stats["skip-kind"] += 1; continue
    code = file_code(r["url"]); ss = season(r["session"])
    if already(code, ss, r["kind"]): stats["have"] += 1; continue
    PAPER[0] = r["paper"]
    route = route_for(code, r["page"])
    if not route: unrouted[r["page"]] += 1; stats["unrouted"] += 1; continue
    stats["new"] += 1; new.append({**r, "code": code, "season": ss, "route": route})
print(stats)
print("unrouted pages:", unrouted.most_common(40))
json.dump(new, open(sys.argv[3], "w"))
print(collections.Counter(n["route"] for n in new).most_common(25))
