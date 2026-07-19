import { StaffChatConsole } from "@/components/staff/StaffChatConsole";
import { listThreads } from "@/lib/chatStore";
import { isDatabaseConfigured } from "@/lib/prisma";

export const metadata = { title: "Live Chat | Staff | ElevateU" };

export default async function StaffChatPage() {
  const threads = isDatabaseConfigured ? await listThreads() : [];

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">Live Chat</h1>
      <p className="mt-1 text-sm text-secondary">
        Reply to students in real time. New messages appear automatically.
      </p>

      {!isDatabaseConfigured ? (
        <p className="mt-6 rounded-2xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-secondary">
          Live chat needs the database configured (set DATABASE_URL).
        </p>
      ) : (
        <StaffChatConsole initialThreads={threads} />
      )}
    </div>
  );
}
