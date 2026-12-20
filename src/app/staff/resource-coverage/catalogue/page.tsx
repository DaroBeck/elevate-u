import type { Metadata } from "next";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { getCoverageCatalogue } from "@/lib/courseCoverageCatalogue";
import { CoverageCatalogueView } from "./CoverageCatalogueView";

export const metadata:Metadata={title:"Course Coverage Catalogue | Admin View | ElevateU",robots:{index:false,follow:false}};

export default async function CourseCoverageCataloguePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  await requireStaffResourceAdmin(true);
  return <CoverageCatalogueView rows={getCoverageCatalogue()} params={await searchParams}/>;
}
