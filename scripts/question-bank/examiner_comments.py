"""Split an OCR examiners' report into its comments on each question.

    from examiner_comments import comments
    comments("examiners-report.pdf")  ->  {"16(b)(ii)": ["Responses to this…", …], …}

Each report has a heading per question part, set larger than the body text
("Question 16 (b) (ii)"); the text under it, up to the next heading, is the
examiners' comment on that part. Other large headings ("Section B overview")
end a comment. The contents list (headings followed by dot leaders), running
headers and footers, and the captions of candidate exemplars (which are images)
are left out. Superscripts and subscripts are kept as <sup>…</sup> and
<sub>…</sub>; any other "<" or ">" is escaped.
"""
import html
from collections import Counter
import re
import sys

import pymupdf

HEADING = re.compile(r"^Questions?\s+(\d{1,2})\s*((?:\(\s*[a-z]+\s*\)\s*)*)\*?\s*(?:,?\s*(?:and|&|to)\b.*)?$")
# Pearson: "Question 2aii", "Q10(b)(i)", in bold at the body's size.
COMPACT = re.compile(r"^(?:Question|Q)\s*(\d{1,2})\s*\(?([a-h])?\)?\s*\(?(i{1,3}|iv|vi{0,3}|ix|x)?\)?\s*\*?$", re.I)
SECTION = re.compile(r"^(General Comments?|Introduction|(Paper )?Summary|Grade Boundaries)\b", re.I)
LEADER = re.compile(r"\.{6,}")
RUNNING = re.compile(r"^(OCR Level \d|Examiners[’'] report$|©\s*OCR|\d{1,3}$)")
NOISE = re.compile(r"^(Exemplar \d+.*|\[?\d+\]?|Examiner (Comments?|Tips?)|Results\s*Plus.*)$")
END = re.compile(r"^(Supporting you|Copyright information|Need to get in touch)", re.I)


def ref_of(m):
    labels = re.findall(r"\(\s*([a-z]+)\s*\)", m.group(2) or "")
    return m.group(1) + "".join(f"({x})" for x in labels)


def line_markup(line):
    """A line's text, with raised or lowered small spans marked up."""
    spans = [s for s in line["spans"] if s["text"]]
    if not spans:
        return "", 0
    size = max(s["size"] for s in spans)
    base = max((s["origin"][1] for s in spans if s["size"] >= size - 0.5), default=0)
    out = []
    for s in spans:
        t = html.escape(s["text"], quote=False)
        small = s["size"] < size - 1.5 and t.strip()
        if small and (s["flags"] & 1 or s["origin"][1] < base - 1.5):
            t = f"<sup>{t.strip()}</sup>"
        elif small and s["origin"][1] > base + 0.8:
            t = f"<sub>{t.strip()}</sub>"
        out.append(t)
    return "".join(out).strip(), size


def comments(path, pearson=False):
    """pearson: Pearson's reports, whose question headings are bold at the body's
    size ("Question 2aii") or sit in the page's top margin."""
    doc = pymupdf.open(path)
    out, current, para = {}, None, []

    def flush():
        if current and para:
            text = re.sub(r"\s+", " ", " ".join(para)).strip()
            text = re.sub(r"\s+(</su[bp]>)", r"\1", text)
            if text:
                out.setdefault(current, []).append(text)
        para.clear()

    sizes = Counter()
    for page in doc:
        for b in page.get_text("dict")["blocks"]:
            for line in b.get("lines", []):
                for sp in line["spans"]:
                    sizes[round(sp["size"])] += len(sp["text"].strip())
    body = sizes.most_common(1)[0][0] if sizes else 11       # the body text's size
    for page in doc:
        H = page.rect.height
        for b in page.get_text("dict")["blocks"]:
            if b["type"] != 0 or b["bbox"][1] > 0.94 * H or (b["bbox"][1] < 0.06 * H and not pearson):
                continue
            edge = b["bbox"][1] < 0.06 * H                # running header: only a question heading counts there
            for line in b["lines"]:
                text, size = line_markup(line)
                plain = re.sub(r"</?su[bp]>", "", html.unescape(text)).strip()
                if edge and not (COMPACT.match(plain) or HEADING.match(plain)):
                    continue
                if not plain or LEADER.search(plain):
                    continue
                if END.match(plain):
                    flush(); current = None
                    continue
                bold = all("Bold" in sp["font"] or sp["flags"] & 16 for sp in line["spans"] if sp["text"].strip())
                if pearson and bold and len(plain) < 60 and size >= body - 0.5:
                    m = COMPACT.match(plain) or HEADING.match(plain)
                    if m or (size < body + 0.9 and SECTION.match(plain)):   # Pearson's headings are bold, not larger
                        flush()
                        current = None
                        if m and m.re is COMPACT:
                            current = str(int(m.group(1))) + "".join(f"({x.lower()})" for x in m.groups()[1:] if x)
                        elif m:
                            current = ref_of(m)
                        continue
                # AQA's science reports: "Question 1 (low demand)", then each part "01.1" in bold
                first = next((sp for sp in line["spans"] if sp["text"].strip()), None)
                if first and ("Bold" in first["font"] or first["flags"] & 16) and size >= body - 0.5 \
                        and (m := re.match(r"(\d\d)\s*\.\s*(\d{1,2})(?=\s|$)", plain)) and m.end() <= len(first["text"].strip()) + 1:
                    flush()
                    current = f"{m.group(1)}.{int(m.group(2))}"
                    rest = re.sub(r"^\s*(?:<[^>]+>)*\s*\d\d\s*\.\s*\d{1,2}\s*", "", text)
                    if rest.strip():
                        para.append(rest)          # the comment starts on the label's line
                    continue
                if (bold or size >= body + 0.9) and (m := re.match(r"Questions?\s+(\d{1,2})\s*\((?:[a-z ]*demand|[a-z ]*tier)[^)]*\)\s*$", plain, re.I)):
                    flush()
                    current = f"{int(m.group(1)):02d}"
                    continue
                if size >= body + 0.9 and (bold or size >= body + 2.5 or not pearson):   # a heading
                    flush()
                    m = HEADING.match(plain)
                    current = ref_of(m) if m else None
                    continue
                if size < body - 2 or RUNNING.match(plain) or NOISE.match(plain):
                    continue                              # running header, footer, caption
                para.append(text)
            flush()                                       # a block is a paragraph
    flush()
    return out


if __name__ == "__main__":
    import json
    print(json.dumps(comments(sys.argv[1]), indent=1, ensure_ascii=False)[:5000])
