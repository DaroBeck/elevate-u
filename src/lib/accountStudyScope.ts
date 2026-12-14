export const studyScopeChanged="elevateu:study-account-scope";
export const studyDataKey="elevateu:study-workspace:v1";
export const studyDataChanged="elevateu:study-changed";
export const paperDataChanged="elevateu:paper-checklist-change";
export const paperRecordPrefix="elevateu:paper-checklist:v1:";
let currentScope:string|null=null;
export const getStudyAccountScope=()=>currentScope;
export const scopedStudyPrefix=(user:string)=>"elevateu:study-account:v1:"+user+":";
export const scopedStudyKey=(key:string)=>currentScope?scopedStudyPrefix(currentScope)+key:key;
export function changeStudyAccountScope(user:string|null) {
  if(currentScope===user)return;
  currentScope=user;
  window.dispatchEvent(new Event(studyScopeChanged));
  window.dispatchEvent(new Event(studyDataChanged));
  window.dispatchEvent(new Event(paperDataChanged));
}
