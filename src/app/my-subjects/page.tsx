import { redirect } from "next/navigation";
import { deskSubjectsHref } from "@/lib/deskNavigation";

// Existing subject shortcuts now open the same workspace instead of a second desk.
export default function MySubjectsPage() {
  redirect(deskSubjectsHref);
}
