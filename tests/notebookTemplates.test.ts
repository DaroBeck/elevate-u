import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeNotebookContent } from "../src/lib/notebook";
import { notebookTemplates } from "../src/lib/notebookTemplates";

test("every template survives the notebook's content check unchanged", () => {
  for (const template of notebookTemplates) {
    const content = template.content();
    assert.deepEqual(sanitizeNotebookContent(content), content, template.id);
  }
});
