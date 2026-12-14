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
LEADER = re.compile(r"\.{6,}")
RUNNING = re.compile(r"^(OCR Level \d|Examiners[’'] report$|©\s*OCR|\d{1,3}$)")
NOISE = re.compile(r"^(Exemplar \d+.*|\[?\d+\]?)$")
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


def comments(path):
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
            if b["type"] != 0 or b["bbox"][1] < 0.06 * H or b["bbox"][1] > 0.94 * H:
                continue
            for line in b["lines"]:
                text, size = line_markup(line)
                plain = re.sub(r"</?su[bp]>", "", html.unescape(text)).strip()
                if not plain or LEADER.search(plain):
                    continue
                if END.match(plain):
                    flush(); current = None
                    continue
                if size >= body + 0.9:                    # a heading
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
