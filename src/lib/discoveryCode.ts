export function discoveryCode(value: string) {
  const code = value.trim().toUpperCase().replace(/[／]/g, "/").replace(/\s*([/-])\s*/g, "$1");
  return /^(?=[A-Z0-9/-]{3,19}$)(?=.*\d)[A-Z0-9]+(?:[/-][A-Z0-9]+){0,2}$/.test(code)
    ? code.replace(/-/g, "/")
    : undefined;
}
export function assessmentHasCode(value: string | undefined, code: string) {
  return value?.split(/\s*(?:,|;|\bor\b|\band\b|\s+\/\s+)\s*/i).some(part => discoveryCode(part) === code) ?? false;
}
export type DiscoveryShortcut = { label: string; href: string };
export type DiscoveryCodeResult = { path: string; heading: string; matches: string[]; shortcuts: DiscoveryShortcut[] };
export type ComparedRoute = { path: string; board: string; level: string; subject: string; shortcuts: DiscoveryShortcut[]; variants: {
  code: string; name: string; summary: string;
  assessments: {label:string; code?:string; minutes?:number; weight:string}[];
  requirements: {label:string;text:string}[];
}[] };
