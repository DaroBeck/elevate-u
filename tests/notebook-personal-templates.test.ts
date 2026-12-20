import test from "node:test";
import assert from "node:assert/strict";
import {addNotebookExample} from "../src/lib/notebookExample";
import {initialNotebookState} from "../src/lib/notebook";
import {isPersonalNotebookTemplate,savePersonalNotebookTemplate} from "../src/lib/notebookPersonalTemplates";

test("reusable templates are independent editable pages and avoid copying study history or source attachments",()=>{
  const result=addNotebookExample(initialNotebookState());
  const microscopy=result.state.notes.find(p=>p.title==="Microscopy")!;
  const saved=savePersonalNotebookTemplate(result.state,microscopy.id,"Practical template");
  assert.ok(saved.id&&saved.sectionId);
  const template=saved.state.notes.find(p=>p.id===saved.id)!;
  assert.equal(template.title,"Practical template");
  assert.deepEqual(template.content,microscopy.content);
  assert.ok(isPersonalNotebookTemplate(template.tags));
  assert.equal(template.recall,undefined);
  assert.equal(template.resource,undefined);
  assert.equal(template.archivedAt,null);
  assert.equal(saved.state.sections.find(s=>s.id===saved.sectionId)?.title,"Reusable templates");
  assert.equal(savePersonalNotebookTemplate(result.state,"missing","Untitled").id,undefined);
});
