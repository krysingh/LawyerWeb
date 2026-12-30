import { compare } from "bcryptjs";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { backendConfigurationError } from "@/lib/backend-config";
import { getDatabase, type UserDocument } from "@/lib/database";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: NextRequest) {
  const setupError = backendConfigurationError();
  if (setupError) return NextResponse.json({ error: setupError }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address and password." }, { status: 400 });

  const database = await getDatabase();
  const user = await database.collection<UserDocument>("users").findOne({
    email: parsed.data.email.toLowerCase(),
    active: true,
  });

  if (!user || !(await compare(parsed.data.password, user.passwordHash))) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }

  const token = await createSessionToken(user);
  const response = NextResponse.json({
    user: {
      id: user._id.toHexString(),
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
  setSessionCookie(response, token);
  return response;
}
