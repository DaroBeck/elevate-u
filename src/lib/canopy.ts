export const canopyDurations = [15, 25, 45] as const;
// Longer group sessions can be tried in the isolated browser demo. The existing
// SQL constraints still need an authorized migration for hosted rooms.
export const canopyPreviewDurations = [15,25,45,50,75,100] as const;
export const canopyInvitePattern = /^[a-f0-9]{24}$/;
export function parseCanopyInvite(input: string): string | undefined {
  const value=input.trim().toLowerCase();
  if (canopyInvitePattern.test(value)) return value;
  try {
    const link=new URL(value);
    if (!["https:","http:"].includes(link.protocol)) return undefined;
    const code=new URLSearchParams(link.hash.slice(1)).get("invite");
    if (code && canopyInvitePattern.test(code)) return code;
  } catch { /* not an invite link */ }
  return undefined;
}
export const canopyIdPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
export type TimerAction = "start" | "pause" | "resume" | "finish" | "reset";
export type CanopyTimer = { status: "ready" | "running" | "paused" | "finished"; remainingMs: number; deadline: number | null };
export type CanopyRoom = CanopyTimer & {
  collaboration?: { agenda:string; tasks:{id:string; title:string; done:boolean; removable:boolean}[] } | null;
  id: string; name: string; host: boolean; publicGroup: boolean; durationMs: number; members: {seat: number; you: boolean}[];
};
export type CanopyListItem = Pick<CanopyRoom, "id" | "name" | "status" | "publicGroup">;
export type CanopyDirectoryGroup = {id:string;name:string;members:number;joined:boolean};

export function remainingTime(timer: CanopyTimer, now: number) {
  return timer.status === "running" && timer.deadline !== null ? Math.max(0, timer.deadline - now) : timer.remainingMs;
}

export function visibleTimer(timer: CanopyTimer, now: number): CanopyTimer {
  return timer.status === "running" && remainingTime(timer, now) === 0
    ? { status: "finished", remainingMs: 0, deadline: null } : timer;
}

export function transitionTimer(timer: CanopyTimer, action: TimerAction, now: number, durationMs = timer.remainingMs): CanopyTimer | null {
  const t = visibleTimer(timer, now);
  if (action === "reset" && t.status === "finished") return { status:"ready", remainingMs:durationMs, deadline:null };
  if ((action === "start" && t.status === "ready") || (action === "resume" && t.status === "paused")) {
    return { status: "running", remainingMs: t.remainingMs, deadline: now + t.remainingMs };
  }
  if (action === "pause" && t.status === "running") {
    return { status: "paused", remainingMs: remainingTime(t, now), deadline: null };
  }
  if (action === "finish" && (t.status === "running" || t.status === "paused")) {
    return { status: "finished", remainingMs: remainingTime(t, now), deadline: null };
  }
  return null;
}

export const canopyReportReasons = [
  ["personal-details","Personal details are being shared"],
  ["harassment","Harassment or bullying"],
  ["unsafe-content","Unsafe or inappropriate content"],
  ["other","Another safety concern"],
] as const;

export function cleanCanopyPlanText(input: unknown, max: number, min = 0) {
  if(typeof input !== "string" || /[\u0000-\u001f\u007f]/u.test(input)) return;
  const text=input.trim().replace(/\s+/gu," ");
  if(text.length<min || text.length>max || /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:https?:\/\/|www\.|\b[a-z\d-]+\.(?:com|org|net|app|co\.uk)\b)|\+?\d(?:[\s().-]?\d){7,}/iu.test(text)) return;
  return text;
}

export function freeCanopySeat(members: {seat:number}[]): number | undefined {
  const occupied = new Set(members.map(m=>m.seat));
  return [2,3,4,5,6,7,8].find(seat=>!occupied.has(seat));
}
