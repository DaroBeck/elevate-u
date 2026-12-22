export type PracticeKeyAction = "previous" | "next" | "flag" | "exit";
/** Shortcuts should never steal writing, drawing, native controls, modal input,
 * browser shortcuts or a pending confirmation. F is enabled only in Focus mode. */
export function practiceKeyAction(input: {
  key:string; defaultPrevented:boolean; altKey:boolean; ctrlKey:boolean; metaKey:boolean; shiftKey:boolean;
  repeat:boolean; isComposing:boolean; interactive:boolean; modal:boolean; pendingConfirmation:boolean;
  selection:boolean; focusMode:boolean; locked:boolean;
}):PracticeKeyAction|undefined {
  if(input.defaultPrevented || input.altKey || input.ctrlKey || input.metaKey || input.shiftKey || input.repeat || input.isComposing ||
    input.interactive || input.modal || input.pendingConfirmation || input.selection) return;
  if(input.focusMode && input.key==="Escape") return "exit";
  if(input.locked) return;
  if(input.key==="ArrowLeft") return "previous";
  if(input.key==="ArrowRight") return "next";
  if(input.focusMode && input.key.toLowerCase()==="f") return "flag";
}
