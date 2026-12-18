import { redirect } from "next/navigation";
import { examRouteHref } from "@/lib/myExamRoute";

export default async function LegacyExamRoute({params}:{params:Promise<{level:string;subject:string;board:string}>}) {
  const {level,subject,board}=await params;
  redirect(examRouteHref("/"+[level,subject,board].join("/")));
}
