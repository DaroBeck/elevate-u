import type { Metadata } from "next";
import { redirect } from "next/navigation";
export const metadata:Metadata={title:"Revision Arcade | ElevateU"};
export default async function ArcadeRedirect({searchParams}:{searchParams:Promise<{game?:string}>}){const params=await searchParams;const game=["recall","rescue","boss","duels"].includes(params.game??"")?params.game:undefined;redirect("/hub?view=arcade"+(game?"&game="+game:""));}
