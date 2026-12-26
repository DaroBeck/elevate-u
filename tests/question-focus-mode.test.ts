import test from "node:test";
import assert from "node:assert/strict";
import {practiceKeyAction} from "../src/lib/questionFocusMode";

const state={key:"ArrowRight",defaultPrevented:false,altKey:false,ctrlKey:false,metaKey:false,shiftKey:false,repeat:false,isComposing:false,interactive:false,modal:false,pendingConfirmation:false,selection:false,focusMode:true,locked:false};
test("focus shortcuts navigate, flag, and exit without altering an exam lock",()=>{
  assert.equal(practiceKeyAction(state),"next");
  assert.equal(practiceKeyAction({...state,key:"ArrowLeft"}),"previous");
  assert.equal(practiceKeyAction({...state,key:"f"}),"flag");
  assert.equal(practiceKeyAction({...state,key:"Escape"}),"exit");
  assert.equal(practiceKeyAction({...state,locked:true}),undefined);
  assert.equal(practiceKeyAction({...state,locked:true,key:"f"}),undefined);
  assert.equal(practiceKeyAction({...state,locked:true,key:"Escape"}),"exit");
  assert.equal(practiceKeyAction({...state,key:"f",focusMode:false}),undefined);
  assert.equal(practiceKeyAction({...state,key:"Escape",focusMode:false}),undefined);
});
test("typing, selection, modal or open submit confirmation and browser shortcuts cannot move or flag",()=>{
  for(const key of ["ArrowRight","ArrowLeft","f","Escape"]) {
    for(const guard of ["interactive","modal","pendingConfirmation","selection","isComposing","repeat","defaultPrevented","altKey","ctrlKey","metaKey","shiftKey"] as const) {
      assert.equal(practiceKeyAction({...state,key,[guard]:true}),undefined,`${guard} blocks ${key}`);
    }
  }
});
