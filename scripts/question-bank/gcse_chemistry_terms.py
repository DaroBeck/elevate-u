"""Shared keyword lists for the GCSE Chemistry banks of other boards.

Every GCSE Chemistry specification covers the same subject content (the DfE's
GCSE criteria), so a board's section is filed by the words of the AQA 8462
statements it covers (aqa_chemistry_topics), plus words of its own.

    terms("4.4.3", "4.1.3.2", extra=["cryolite:6"])

takes every AQA statement under each prefix and joins their terms, keeping a
term's highest weight; extra terms are added last, and set the weight of a
term already there.
"""
from aqa_chemistry_topics import TOPICS as AQA

# AQA terms reweighed or regrouped here: a bare "lithium" is no flame test, and
# names of ions alone say little about which test a question is on.
FIXES = {
    "lithium|sodium|potassium|calcium|copper.{0,30}flame": "(lithium|sodium|potassium|calcium|copper)\\b.{0,30}flame:5",
    "carbonates?": "carbonates?:1",
    "chloride|bromide|iodide": "chloride|bromide|iodide:1",
    "nitric acid": "nitric acid:1",
}


def _split(term):
    head, sep, weight = term.rpartition(":")
    return (head, int(weight)) if sep and weight.isdigit() else (term, 1)


def terms(*prefixes, extra=()):
    found = {}
    for prefix in prefixes:
        codes = [c for c in AQA if c == prefix or c.startswith(prefix + ".")]
        if not codes:
            raise KeyError(f"no AQA statement under {prefix}")
        for code in codes:
            for t in AQA[code]:
                pat, w = _split(t)
                if pat in FIXES:
                    pat, w = _split(FIXES[pat])
                found[pat] = max(w, found.get(pat, 0))
    for t in extra:
        pat, w = _split(t)
        found[pat] = w
    return [f"{pat}:{w}" if w != 1 else pat for pat, w in found.items()]
