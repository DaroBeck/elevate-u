import { test } from "node:test";
import assert from "node:assert/strict";
import { getIndexedQuestionRefs } from "../src/lib/questionBankIndexed";
import { localQuestionBankCrop, questionBankCropUrl, cambridgeCropBank } from "../src/lib/questionBankCropUrl";
import files from "../src/lib/questionBankData/cambridge-local-crops.json";
test("all 755 new Cambridge Biology crops map to the verified local image bundle",()=>{
  const refs=[...getIndexedQuestionRefs("as-level","biology","cambridge"),...getIndexedQuestionRefs("a-level","biology","cambridge")];
  const used=new Set<string>();
  for(const ref of refs) {
    if(!ref.images)continue;
    for(const [key] of [...ref.images.stem,...ref.images.question,...ref.images.scheme]) {
      const url=questionBankCropUrl(ref.images.base,key);
      if (url.startsWith("/question-bank/local-crops/")) used.add(key+".webp");
      else assert.equal(url,ref.images.base+key+".webp");
    }
  }
  assert.equal(files.length,755);
  assert.equal(refs.filter(q=>!q.codes.length).length,0);
  assert.deepEqual([...used].sort(),files);
  assert.equal(localQuestionBankCrop("aqa-gcse-biology",files[0]),undefined);
  assert.equal(localQuestionBankCrop(cambridgeCropBank,"../"+files[0]),undefined);
});
