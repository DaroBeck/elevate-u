import { Prisma } from "@prisma/client";

// Turns a caught error into an accurate, user-facing save message. It only
// claims "can't reach the database" when the error genuinely is a connection /
// init failure — every other case reports what actually went wrong, so a real
// bug isn't hidden behind a misleading "database down" message.
export function describeSaveError(error: unknown): string {
  // Connection / startup problems (wrong URL, DB paused, host unreachable).
  if (error instanceof Prisma.PrismaClientInitializationError) {
    switch (error.errorCode) {
      case "P1000":
        return "Database sign-in failed — check the connection string (DATABASE_URL).";
      case "P1001":
      case "P1002":
        return "Can't reach the database — it may be paused or the connection string is wrong.";
      case "P1003":
        return "The database or schema doesn't exist — run the migrations.";
      default:
        return "Can't connect to the database — check it's running and DATABASE_URL is set.";
    }
  }

  // A query ran but the database rejected it.
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P1001" || error.code === "P1002" || error.code === "P1017") {
      return "Can't reach the database — it may be paused or the connection dropped.";
    }
    if (error.code === "P2002") {
      return "That record already exists (duplicate).";
    }
    if (error.code === "P2025") {
      return "That record no longer exists — refresh and try again.";
    }
    return `The database rejected the change (${error.code}).`;
  }

  // We built a bad query — a real code bug, not an outage.
  if (error instanceof Prisma.PrismaClientValidationError) {
    return "Couldn't save — the data didn't match the database schema (this is a bug, not an outage).";
  }

  // Fallback: sniff the message for obvious network signatures, otherwise stay
  // honestly generic rather than guessing "database down".
  const message = error instanceof Error ? error.message : "";
  if (/can'?t reach database|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|connection (refused|timed out|closed)/i.test(message)) {
    return "Can't reach the database — it may be paused or unreachable.";
  }
  return "Couldn't save — please try again.";
}
