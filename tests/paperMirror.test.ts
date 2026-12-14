import assert from "node:assert/strict";
import { test } from "node:test";
import { hostedCopyNote, withMirroredFiles } from "../src/lib/paperMirror";

const official = "https://www.aqa.org.uk/files/sample-papers-and-mark-schemes/2024/june/AQA-84611H-QP-JUN24.PDF";
const scheme = "https://www.aqa.org.uk/files/sample-papers-and-mark-schemes/2024/june/AQA-84611H-MS-JUN24.PDF";
const archive = {
  source: { label: "Official resources", url: "https://www.aqa.org.uk/" },
  papers: [{ year: 2024, session: "June 2024", group: "Paper 1", title: "Paper 1H", questionPaper: official, markScheme: scheme, questionPaperOutboundOnly: true }],
};
const mirror = { base: "https://files.example.com/", files: { [official]: "papers/gcse/biology/aqa/abc-qp.pdf" } };

test("hosted copies replace official links and keep the board credited", () => {
  const result = withMirroredFiles(archive, mirror)!;
  assert.equal(result.papers[0].questionPaper, "https://files.example.com/papers/gcse/biology/aqa/abc-qp.pdf");
  assert.equal(result.papers[0].markScheme, scheme, "files without a hosted copy keep the official link");
  assert.equal(result.papers[0].questionPaperOutboundOnly, undefined, "our copy can be shown inside the exam desk");
  assert.equal(result.source, archive.source);
  assert.equal(result.hostedCopyNote, hostedCopyNote);
});

test("archives are untouched until a bucket is configured or a file is hosted", () => {
  assert.equal(withMirroredFiles(archive, { base: "", files: mirror.files }), archive);
  assert.equal(withMirroredFiles(archive, { base: mirror.base, files: {} }), archive);
});

test("hosted copies keep the page a link jumps to", () => {
  const booklet = "https://apcentral.collegeboard.org/media/pdf/ced.pdf#page=418";
  const result = withMirroredFiles({ ...archive, papers: [{ ...archive.papers[0], questionPaper: booklet }] },
    { base: mirror.base, files: { [booklet]: "papers/ap/x/collegeboard/abc-ced.pdf" } })!;
  assert.equal(result.papers[0].questionPaper, "https://files.example.com/papers/ap/x/collegeboard/abc-ced.pdf#page=418");
});
