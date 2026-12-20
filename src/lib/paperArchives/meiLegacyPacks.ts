import packs from "./addons/mei-legacy-packs.json";

export type MeiLegacyPack = Readonly<{
  curriculum: number;
  code: string;
  title: string;
  start: number;
  end: number;
  sittings: number;
  url: string;
  source: string;
}>;

const membership = {
  "mathematics": {
    "as": [
      "2602",
      "2607",
      "4751",
      "4752",
      "4761",
      "4766",
      "4771",
      "4776",
      "2601",
      "2613",
      "2620"
    ],
    "a": [
      "4753",
      "4754",
      "4762",
      "4767",
      "4772",
      "2603",
      "2608",
      "2614",
      "2621"
    ]
  },
  "further-mathematics": {
    "as": [
      "2604",
      "2605",
      "2607",
      "2609",
      "4755",
      "4761",
      "4762",
      "4763",
      "4766",
      "4767",
      "4768",
      "4771",
      "4776",
      "2606",
      "2608",
      "2613",
      "2614",
      "2615",
      "2618",
      "2620",
      "2623"
    ],
    "a": [
      "2610",
      "2622",
      "4756",
      "4757",
      "4758",
      "4764",
      "4769",
      "4772",
      "4773",
      "4777",
      "4798",
      "2611",
      "2612",
      "2616",
      "2617",
      "2621",
      "2624",
      "2625"
    ]
  }
} as const;

export function getMeiLegacyPacks(archive: string, qualification?: "as-level" | "a-level"): readonly MeiLegacyPack[] {
  const match = /^(as-level|a-level)\/(mathematics|further-mathematics)\/ocr-b$/.exec(archive);
  if (!match || (match[1] === "as-level" && qualification === "a-level")) return [];
  const routes = membership[match[2] as keyof typeof membership];
  const codes = new Set<string>(
    match[1] === "as-level" || qualification === "as-level" ? routes.as
      : qualification === "a-level" ? routes.a : [...routes.as, ...routes.a],
  );
  return packs.filter((pack) => codes.has(pack.code));
}
