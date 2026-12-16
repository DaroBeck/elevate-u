import type { PackFile, PackMode } from "./paperPack";

export type PackFileResult = {
  status: "included" | "link only" | "available to package";
  bytes?: number;
};

export function paperPackManifest(course: string, mode: PackMode, files: readonly PackFile[], results: ReadonlyMap<string, PackFileResult>, packaged: boolean) {
  const count = files.filter(file => results.get(file.url)?.status === "included").length;
  return [
    "ElevateU past paper file manifest",
    course,
    mode === "questions" ? "Questions only: question-paper PDFs only. Mark schemes, reports, inserts and other extras were omitted."
      : "Full pack: includes published supporting documents where available and may contain answers.",
    "Past-paper documents remain the property of the awarding body. Only eligible ElevateU-hosted PDFs can be included; other public documents remain links.",
    ...(packaged ? [
      `${count} PDFs included; ${files.length - count} documents provided as links only.`,
      "For large selections, download a year or sitting separately for smaller packs.",
    ] : ["A standalone manifest lists sources; it does not include any PDFs."]),
    "File sizes are in bytes; ‘unknown’ means no verified size was available.", "",
    ...files.flatMap(file => {
      const result = results.get(file.url);
      return [
        file.label,
        `Status: ${result?.status ?? (packaged || !file.hosted ? "link only" : "available to package")}`,
        `Size: ${result?.bytes?.toLocaleString("en-GB") ?? "unknown"}${result?.bytes === undefined ? "" : " bytes"}`,
        ...(result?.status === "included" ? [`ZIP path: ${file.name}`] : []),
        `Source: ${file.url}`,
        "",
      ];
    }),
  ].join("\n");
}
