import { exactBankItem } from "./savedRevision";
import { studyLink } from "./studyWorkspace";

export function cleanQuestionHref(href: string | undefined) {
  const item = exactBankItem(href);
  const path = studyLink(href)?.split("?")[0];
  if (path && item) return path+"?"+new URLSearchParams({item,retry:"1"});
}

export function cleanPaperHref(archive: string, key: string) {
  const path = archive.startsWith("/") ? archive : "/"+archive;
  return studyLink(path+"/past-papers?"+new URLSearchParams({retryPaper:key}));
}

export function cleanPaperTarget(params: URLSearchParams) {
  const keys = params.getAll("retryPaper");
  return keys.length===1 && keys[0] && keys[0].length<=1300 ? keys[0] : undefined;
}

export function cleanRetryHref(href: string | undefined, questionRef?: string) {
  const question = cleanQuestionHref(href);
  if (question) return question;
  const path = studyLink(href);
  if (!path) return;
  const url = new URL(path,"https://study.local");
  const key = cleanPaperTarget(url.searchParams);
  if (url.pathname.endsWith("/past-papers") && key) {
    const target = cleanPaperHref(url.pathname.slice(0,-"/past-papers".length),key);
    const ref = cleanQuestionRef(questionRef);
    return target && ref ? target+"&"+new URLSearchParams({retryQuestion:ref}) : target;
  }
}

export function cleanQuestionRef(value: string | null | undefined) {
  return value?.trim().slice(0,80);
}
