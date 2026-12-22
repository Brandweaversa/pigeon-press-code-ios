import { NextRequest } from "next/server";
import { compare } from "bcryptjs";
import { db } from "@/lib/db";
import { ok, bad, auth } from "@/lib/api-helpers";

/** In-app, self-service account deletion (App Review 5.1.1(v): any app that
 *  supports account creation must let users delete the account inside the
 *  app). The caller re-enters their password as the confirmation step.
 *
 *  Cascade behaviour comes from the schema relations:
 *  - favourites, ratings, notifications, push subscriptions → deleted with the user
 *  - a publisher's profile, magazines and editions → deleted with the user
 *  - reports they filed stay (reporter is cleared), so moderation history is kept
 *
 *  The very last ADMIN on the platform cannot self-delete, otherwise nobody
 *  could approve publishers or moderate anything. */
export async function DELETE(req: NextRequest) {
  const { user, res } = await auth();
  if (res || !user) return res ?? bad("Please sign in.", 401);

  const body = await req.json().catch(() => null);
  const password = String(body?.password || "");
  if (!password) return bad("Please confirm your password to delete your account.");

  const row = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true, role: true } });
  if (!row) return bad("Account not found.", 404);

  const match = await compare(password, (row.passwordHash || "").trim()).catch(() => false);
  if (!match) return bad("That password is not correct.", 403);

  if (row.role === "ADMIN") {
    const admins = await db.user.count({ where: { role: "ADMIN" } });
    if (admins <= 1) {
      return bad("You are the last administrator. Promote another admin in Admin → Accounts before deleting this account.");
    }
  }

  await db.user.delete({ where: { id: user.id } });
  return ok({ deleted: true });
}
