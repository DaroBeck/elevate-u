export const plannerColors = ["blue","mint","lavender","peach","rose","slate"] as const;
export type PlannerColor = (typeof plannerColors)[number];
export const isPlannerColor = (value: unknown): value is PlannerColor => typeof value==="string" && (plannerColors as readonly string[]).includes(value);
