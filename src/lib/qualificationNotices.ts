export const wjecDanceNotice = "There are no past exam papers for WJEC GCSE Dance yet. The first written exam is scheduled for summer 2028. Use the sample assessment materials to practise in the meantime.";

export function qualificationNotice(level: string, subject: string, board: string): string | undefined {
  return level === "gcse" && subject === "dance" && board === "wjec" ? wjecDanceNotice : undefined;
}
