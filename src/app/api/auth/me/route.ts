import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { backendConfigurationError } from "@/lib/backend-config";

export async function GET(request: NextRequest) {
  const setupError = backendConfigurationError();
  if (setupError) return NextResponse.json({ error: setupError }, { status: 503 });

  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  return NextResponse.json({ user });
}
