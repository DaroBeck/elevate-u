import {emptyRunway,mergeRunway,type Runway,type BoardExam} from "./examRunway";
import {applyExamRoutesToRunway,type ExamRoutes} from "./myExamRoute";

/** A published timetable is read from the board rows, never from a saved
 * personal date, start time, venue, or manually entered exam. Keep previously
 * selected optional papers and valid course routes without modifying storage. */
export function officialExamEntries(
  settings: Pick<Runway,"selected">,
  rows: readonly BoardExam[],
  preferences: ExamRoutes,
  paths: readonly string[],
) {
  const source=applyExamRoutesToRunway({...emptyRunway,selected:settings.selected},rows,preferences,paths);
  return mergeRunway(source,rows,paths).flatMap(row=>row.official?[{exam:row.exam,official:row.official}]:[]);
}
