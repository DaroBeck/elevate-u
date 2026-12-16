import { redirect } from "next/navigation";

type Props = { params: Promise<{ level: string; subject: string; board: string }> };

// The Course Overview prints in place from the subject page now; old links open it there.
export default async function CourseOverviewRedirect({ params }: Props) {
  const { level, subject, board } = await params;
  redirect(`/${level}/${subject}/${board}?overview=1`);
}
