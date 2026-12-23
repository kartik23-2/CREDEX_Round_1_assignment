import { NextResponse } from "next/server";

import { getPublicReportBySlug } from "@/lib/db/reports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!slug || !/^[A-Za-z0-9_-]{6,32}$/.test(slug)) {
    return NextResponse.json({ status: "not_found", message: "Invalid report slug." }, { status: 404 });
  }

  const report = await getPublicReportBySlug(slug);
  if (!report) {
    return NextResponse.json({ status: "not_found", message: "Report not found." }, { status: 404 });
  }

  return NextResponse.json({ status: "ok", report });
}
