import { redirect } from "next/navigation";
import { mistakeBankHref } from "@/lib/deskNavigation";

export default function MistakeBankPage() {
  redirect(mistakeBankHref);
}
