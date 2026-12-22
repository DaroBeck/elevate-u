import cambridgeLocalCrops from "./questionBankData/cambridge-local-crops.json";
const localCrops = new Set(cambridgeLocalCrops);
export const cambridgeCropBank = "cambridge-a-level-biology";
export function localQuestionBankCrop(bank: string, file: string) {
  if (bank !== cambridgeCropBank || !localCrops.has(file)) return undefined;
  return `/question-bank/local-crops/${cambridgeCropBank}/${file}`;
}
export function questionBankCropUrl(base: string, key: string) {
  const bank = base.replace(/\/+$/, "").split("/").pop() ?? "";
  return localQuestionBankCrop(bank, key + ".webp") ?? `${base}${key}.webp`;
}
