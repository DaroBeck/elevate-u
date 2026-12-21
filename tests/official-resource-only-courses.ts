import btecCurrent from "../src/lib/paperArchives/btec-current-suites.json";
import btecContinuing from "../src/lib/paperArchives/btec-continuing-nationals.json";
import { slugify } from "../src/lib/subjects";

const routes = new Set([
  ...[...btecCurrent,...btecContinuing].map(row => `${row.level}/${slugify(row.subject)}/${row.board.code}`),
  "igcse/american-history-us/cambridge",
  ...["city-and-guilds", "ncfe", "highfield"].flatMap(board => [
    `level-2/functional-skills-english/${board}`,
    `level-2/functional-skills-mathematics/${board}`,
  ]),
  "level-2/working-with-children-in-early-years-and-primary-settings/ncfe",
]);
export const isOfficialResourceOnlyCourse = (route: string) => routes.has(route.replace(/^\//, ""));
