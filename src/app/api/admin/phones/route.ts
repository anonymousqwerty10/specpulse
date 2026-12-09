import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const VerifyPatchSchema = z.object({
  smartphoneId: z.string().min(5),
  dataStatus: z.enum(["VERIFIED", "MANUFACTURER_REPORTED", "ESTIMATED", "DEMO_DATA", "UNAVAILABLE"]),
  currentPriceGbp: z.number().int().positive().optional(),
  sourceUrl: z.string().url().optional(),
  notes: z.string().max(300).optional(),
});

function isAuthorized(req: NextRequest): boolean {
  const token = req.headers.get("x-admin-secret");
  return Boolean(process.env.ADMIN_API_SECRET && token === process.env.ADMIN_API_SECRET);
}

export async function PATCH(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = VerifyPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 });
  }

  const { smartphoneId, dataStatus, currentPriceGbp } = parsed.data;
  const updated = await prisma.smartphone.update({
    where: { id: smartphoneId },
    data: {
      dataStatus,
      ...(currentPriceGbp ? { currentPriceGbp } : {}),
      lastVerifiedAt: new Date(),
    },
  });

  return NextResponse.json({ updated });
}

