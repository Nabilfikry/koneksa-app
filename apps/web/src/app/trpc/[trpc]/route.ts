import type { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/proxy";

export const dynamic = "force-dynamic";

export const GET = (req: NextRequest) => proxyToBackend(req);
export const POST = (req: NextRequest) => proxyToBackend(req);
