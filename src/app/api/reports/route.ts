import { NextRequest } from "next/server";
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { ok, bad } from "@/lib/api-helpers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const REASONS = ["inappropriate", "copyright", "other"] as const;
const KINDS = ["magazine", "edition"] as const;

/** Salted fingerprint of the reporter (userId when signed in, else ip+ua).
 *  Used to dedupe repeat reports and to apply a light rate limit so the
 *  endpoint cannot be flooded. Not reversible, not stored with the raw IP. */
function reporterKey(userId: string | null | undefined, req: NextRequest): string {
  if (userId) return `u:${userId}`;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  const ua = req.headers.get("user-agent") || "";
  return `g:${createHash("sha256").update(`report|${ip}|${ua}`).digest("hex").slice(0, 32)}`;
}

/** Anyone — guests included — can report a magazine or edition (Apple UGC
 *  guideline 1.2: the report path must not sit behind registration). */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as { id?: string } | undefined;

    const body = await req.json().catch(() => null);
    const kind = String(body?.kind || "");
    const targetId = String(body?.targetId || "");
    const reason = String(body?.reason || "");
    const note = String(body?.note || "").trim();

    if (!KINDS.includes(kind as (typeof KINDS)[number])) return bad("Invalid report target.");
    if (!REASONS.includes(reason as (typeof REASONS)[number])) return bad("Please choose a reason.");
    if (note.length > 500) return bad("Please keep the description under 500 characters.");

    // The reported content must exist and be visible (its publisher approved).
    const exists =
      kind === "magazine"
        ? await db.magazine.findFirst({ where: { id: targetId, publisher: { status: "APPROVED" } }, select: { id: true } })
        : await db.edition.findFirst({
            where: { id: targetId, magazine: { publisher: { status: "APPROVED" } } },
            select: { id: true },
          });
    if (!exists) return bad("That content is no longer available.");

    const key = reporterKey(user?.id, req);

    // Light flood control: max 10 reports per reporter per hour.
    const recent = await db.report.count({
      where: { reporterKey: key, createdAt: { gte: new Date(Date.now() - 3600_000) } },
    });
    if (recent >= 10) return bad("You have filed several reports recently. Please try again later.", 429);

    // Same reporter already reported this exact target and it is still open —
    // treat as success so the UI can thank them without creating dupes.
    const dupe = await db.report.findFirst({
      where: { reporterKey: key, kind, targetId, status: "OPEN" },
      select: { id: true },
    });
    if (dupe) return ok({ id: dupe.id, duplicate: true });

    const report = await db.report.create({
      data: {
        kind,
        targetId,
        reason,
        note: note || null,
        reporterId: user?.id || null,
        reporterKey: key,
      },
      select: { id: true },
    });

    // Notify every admin so reports are acted on promptly. A push failure
    // must never fail the report itself.
    try {
      const { notifyUsers } = await import("@/lib/push");
      const admins = await db.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
      if (admins.length) {
        await notifyUsers(
          admins.map((a) => a.id),
          {
            title: "Content reported",
            body: `A ${kind} was reported (${reason}). Review it in Admin → Reports.`,
          }
        );
      }
    } catch {
      // non-critical
    }

    return ok({ id: report.id, duplicate: false }, 201);
  } catch {
    return bad("Could not file the report. Please try again.", 500);
  }
}
