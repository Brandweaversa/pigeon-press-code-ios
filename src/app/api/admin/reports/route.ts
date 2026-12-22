import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, bad, auth } from "@/lib/api-helpers";

export const dynamic = "force-dynamic";

/** Admin list of reader reports with the reported content joined in, so the
 *  console can act without a second round-trip. Newest first; pass
 *  ?status=OPEN to filter (default: everything, newest first). */
export async function GET(req: NextRequest) {
  const { res } = await auth(["ADMIN"]);
  if (res) return res;

  const status = req.nextUrl.searchParams.get("status") || "";
  const where = status === "OPEN" || status === "RESOLVED" || status === "DISMISSED" ? { status } : {};

  const rows = await db.report.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { reporter: { select: { name: true, email: true } } },
  });

  const magIds = [...new Set(rows.filter((r) => r.kind === "magazine").map((r) => r.targetId))];
  const edIds = [...new Set(rows.filter((r) => r.kind === "edition").map((r) => r.targetId))];

  const magRows = magIds.length
    ? await db.magazine.findMany({
        where: { id: { in: magIds } },
        select: { id: true, name: true, logoImageId: true, publisher: { select: { companyName: true, status: true } } },
      })
    : [];
  const edRows = edIds.length
    ? await db.edition.findMany({
        where: { id: { in: edIds } },
        select: {
          id: true, title: true, issueNumber: true, thumbnailImageId: true,
          magazine: { select: { id: true, name: true, publisher: { select: { companyName: true, status: true } } } },
        },
      })
    : [];

  const magMap = new Map(magRows.map((m) => [m.id, m]));
  const edMap = new Map(edRows.map((e) => [e.id, e]));

  const items = rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    targetId: r.targetId,
    reason: r.reason,
    note: r.note,
    status: r.status,
    createdAt: r.createdAt,
    reporter: r.reporter,
    magazine:
      r.kind === "magazine"
        ? magMap.get(r.targetId) ?? null
        : r.kind === "edition" && edMap.get(r.targetId)
          ? edMap.get(r.targetId)!.magazine
          : null,
    edition: r.kind === "edition" ? edMap.get(r.targetId) ?? null : null,
    // contentGone: the reported magazine/edition has since been deleted
    contentGone: r.kind === "magazine" ? !magMap.has(r.targetId) : !edMap.has(r.targetId),
  }));

  return ok({ items, open: rows.filter((r) => r.status === "OPEN").length });
}
