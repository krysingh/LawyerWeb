import { jwtVerify, SignJWT } from "jose";
import type { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDatabase, ObjectId, type UserDocument, type UserRole } from "@/lib/database";

export const SESSION_COOKIE = "lawyerweb_session";
const SESSION_ISSUER = "lawyerweb";
const SESSION_AUDIENCE = "lawyerweb-workspace";
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

export type SessionUser = {
  id: string;
  practiceId: string;
  name: string;
  email: string;
  role: UserRole;
  accessLevel: UserDocument["accessLevel"];
  permissions: UserDocument["permissions"];
};

export function isAdministrator(user: Pick<SessionUser, "role" | "accessLevel">) {
  return user.role === "admin" || user.accessLevel === "admin";
}

function getSigningKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error("AUTH_SECRET must be set to a random value of at least 32 bytes.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: Pick<UserDocument, "_id" | "practiceId" | "role">) {
  return new SignJWT({ practiceId: user.practiceId.toHexString(), role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user._id.toHexString())
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSigningKey());
}

type SessionClaims = { userId: ObjectId; practiceId: ObjectId; role: UserRole };

function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "advocate" || value === "associate" || value === "clerk" || value === "staff";
}

async function verifySessionToken(token: string): Promise<SessionClaims | null> {
  const key = getSigningKey();
  try {
    const { payload } = await jwtVerify(token, key, { issuer: SESSION_ISSUER, audience: SESSION_AUDIENCE });
    const userId = payload.sub;
    const practiceId = payload.practiceId;
    const role = payload.role;
    if (
      !userId ||
      !ObjectId.isValid(userId) ||
      typeof practiceId !== "string" ||
      !ObjectId.isValid(practiceId) ||
      !isUserRole(role)
    ) {
      return null;
    }
    return { userId: new ObjectId(userId), practiceId: new ObjectId(practiceId), role };
  } catch {
    return null;
  }
}

async function findSessionUser(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  const claims = await verifySessionToken(token);
  if (!claims) return null;

  const database = await getDatabase();
  const user = await database.collection<UserDocument>("users").findOne({
    _id: claims.userId,
    practiceId: claims.practiceId,
    active: true,
  });
  if (!user || user.role !== claims.role) return null;

  return {
    id: user._id.toHexString(),
    practiceId: user.practiceId.toHexString(),
    name: user.name,
    email: user.email,
    role: user.role,
    accessLevel: user.accessLevel,
    permissions: user.permissions,
  };
}

export function canAccessWorkspaceResource(user: SessionUser, resource: string) {
  if (isAdministrator(user)) return true;
  return canUserPermission(user, resource, "view");
}

function workspacePermissionKey(resource: string, action: "view" | "add" | "edit" | "delete") {
  if (resource === "cases" || resource === "hearings") return `cases${action[0].toUpperCase()}${action.slice(1)}`;
  if (resource === "clients") return `clients${action[0].toUpperCase()}${action.slice(1)}`;
  if (resource === "reports") return `reports${action[0].toUpperCase()}${action.slice(1)}`;
  if (resource === "calendar") return `calendar${action[0].toUpperCase()}${action.slice(1)}`;
  return "";
}

export function canUserPermission(user: SessionUser, resource: string, action: "view" | "add" | "edit" | "delete") {
  if (isAdministrator(user)) return true;
  const key = workspacePermissionKey(resource, action);
  if (key && user.permissions[key] !== undefined) return user.permissions[key] === true;
  if (resource === "cases" || resource === "hearings") return user.permissions.cases === true;
  if (resource === "clients") return user.permissions.clients === true;
  if (resource === "reports") return user.permissions.reports === true;
  if (resource === "calendar") return user.permissions.calendar === true;
  if (action === "edit" || action === "delete") return false;
  return false;
}

export async function getRequestUser(request: NextRequest) {
  return findSessionUser(request.cookies.get(SESSION_COOKIE)?.value);
}

export async function getCookieUser() {
  const cookieStore = await cookies();
  return findSessionUser(cookieStore.get(SESSION_COOKIE)?.value);
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
