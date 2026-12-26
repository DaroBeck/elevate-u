// Personal planting is a cosmetic receipt for measured study, not a second timer.
export const forestSpecies = ["Oak","Cherry","Pine","Maple","Willow","Birch"] as const;
export type Planting = { species:number; goalMs:number };
export type PlantReceipt = { species:number; goalSeconds:number; result:"grown"|"unfinished" };

export function validSpecies(x:unknown):x is number {
  return typeof x==="number"&&Number.isInteger(x)&&x>=0&&x<forestSpecies.length;
}
export function cleanPlanting(x:unknown):Planting|undefined {
  if(!x||typeof x!=="object")return;
  const {species,goalMs}=x as Partial<Planting>;
  if(validSpecies(species)&&typeof goalMs==="number"&&Number.isSafeInteger(goalMs)&&goalMs>=300000&&goalMs<=36_000_000&&goalMs%60000===0)return {species,goalMs};
}
export function cleanPlantReceipt(x:unknown):PlantReceipt|undefined {
  if(!x||typeof x!=="object")return;
  const {species,goalSeconds,result}=x as Partial<PlantReceipt>;
  if(validSpecies(species)&&typeof goalSeconds==="number"&&Number.isSafeInteger(goalSeconds)&&goalSeconds>=300&&goalSeconds<=36000&&goalSeconds%60===0&&(result==="grown"||result==="unfinished"))return{species,goalSeconds,result};
}
export function plantingReceipt(plant:Planting,activeMs:number):PlantReceipt {
  return {species:plant.species,goalSeconds:plant.goalMs/1000,result:activeMs>=plant.goalMs?"grown":"unfinished"};
}
export function growthProgress(plant:Planting,activeMs:number) {
  const progress=Math.max(0,Math.min(1,activeMs/plant.goalMs));
  return {progress,stage:progress===1?4:Math.min(3,Math.floor(progress*4))};
}
