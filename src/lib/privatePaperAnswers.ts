type AnswerStore = Pick<Storage,"getItem"|"setItem"|"removeItem">;
const answerKey=(scope:string,attempt:string)=>"elevateu:paper-private-answers:v1:"+JSON.stringify([scope,attempt]);

export function readPrivatePaperAnswers(storage:AnswerStore,scope:string,attempt:string) {
  const text=storage.getItem(answerKey(scope,attempt));
  return text===null ? undefined : text;
}
export function writePrivatePaperAnswers(storage:AnswerStore,scope:string,attempt:string,text:string|undefined) {
  if(text===undefined)storage.removeItem(answerKey(scope,attempt));
  else storage.setItem(answerKey(scope,attempt),text);
}

/** Retain old unclaimed text without exposing or attributing it to a signed-in student. */
export function legacyPaperAnswers(storage:Pick<Storage,"getItem">,attempt:string) {
  try {
    const value=JSON.parse(storage.getItem(attempt)??"null");
    return typeof value?.answers==="string" ? value.answers : "";
  }catch{return "";}
}
