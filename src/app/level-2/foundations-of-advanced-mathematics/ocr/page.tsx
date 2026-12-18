import { redirect } from "next/navigation";
import { ocrFoundations } from "@/lib/paperArchives/ocrFsmqRoutes";

export default function FoundationsArchiveRedirect() {
  redirect(ocrFoundations + "/past-papers");
}
