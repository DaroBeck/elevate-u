import { writeFileSync } from "node:fs";
import { buildCoverageCatalogue, catalogueSheets } from "../src/lib/courseCoverageCatalogue";

const data=catalogueSheets(buildCoverageCatalogue());
const output=JSON.stringify(data);
const file=process.argv[2];
if(file){
  writeFileSync(file,output+"\n");
  console.log(`Wrote ${data.courseCount} exact courses to ${file} (one row per course on each sheet).`);
}else{
  console.log(output);
}
