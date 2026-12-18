import type { Metadata } from "next";
import { Lookbook } from "./Lookbook";
import { looks } from "./looks-data";
import "./looks.css";

export const metadata: Metadata = {
  title: "Study space lookbook | ElevateU",
  robots: { index: false, follow: false },
};

export default async function LooksPage({searchParams}: {searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const params = await searchParams;
  const initial = looks.find(look => look.id === params.look)?.id ?? "desk";
  return <Lookbook initial={initial} />;
}
