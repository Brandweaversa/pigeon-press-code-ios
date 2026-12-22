import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, bad, auth } from "@/lib/api-helpers";

/** Resolve or dismiss a report. RESOLVED means action was taken (content
 *  deleted, publisher warned/revoked…); DISMISSED means no action needed. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { res } = await auth(["ADMIN"]);
  if (res) return res;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const status = String(body?.status || "");
  if (status !== "RESOLVED" && status !== "DISMISSED" && status !== "OPEN") {
    return bad("Status must be RESOLVED, DISMISSED or OPEN.");
  }

  const exists = await db.report.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return bad("Report not found.", 404);

  const updated = await db.report.update({ where: { id }, data: { status }, select: { id: true, status: true } });
  return ok(updated);
}
