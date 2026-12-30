import { hash } from "bcryptjs";
import { MongoServerError } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { canAccessWorkspaceResource, canUserPermission, getRequestUser, isAdministrator } from "@/lib/auth";
import { auditSummary, writeAuditEvent } from "@/lib/audit";
import { backendConfigurationError } from "@/lib/backend-config";
import { getDatabase, ObjectId, type UserDocument, type WorkspaceDocument } from "@/lib/database";
import {
  isWorkspaceResource,
  parseUserUpdate,
  parseWorkspaceUpdate,
} from "@/lib/workspace-validation";

type RouteContext = { params: Promise<{ resource: string; id: string }> };

function publicRecord(record: WorkspaceDocument, userId: string) {
  return {
    id: record._id.toHexString(),
    ...record.data,
    createdBy: record.createdBy?.toHexString(),
    ownedByMe: record.createdBy?.toHexString() === userId,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function publicUser(user: UserDocument) {
  return {
    id: user._id.toHexString(),
    name: user.name,
    email: user.email,
    role: user.role,
    accessLevel: user.accessLevel,
    phone: user.phone,
    active: user.active,
    permissions: user.permissions,
    startDate: user.startDate ?? "",
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

async function readJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  const setupError = backendConfigurationError();
  if (setupError) return NextResponse.json({ error: setupError }, { status: 503 });

  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { resource, id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
  const database = await getDatabase();
  const _id = new ObjectId(id);
  const practiceId = new ObjectId(user.practiceId);

  if (resource === "users") {
    if (!isAdministrator(user)) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    const record = await database.collection<UserDocument>("users").findOne({ _id, practiceId });
    if (!record) return NextResponse.json({ error: "User not found." }, { status: 404 });
    return NextResponse.json({ item: publicUser(record) });
  }

  if (!isWorkspaceResource(resource)) return NextResponse.json({ error: "Unknown workspace resource." }, { status: 404 });
  if (!canAccessWorkspaceResource(user, resource)) return NextResponse.json({ error: "You do not have permission to access this resource." }, { status: 403 });
  const record = await database.collection<WorkspaceDocument>("workspaceRecords").findOne({ _id, practiceId, resource });
  if (!record) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  return NextResponse.json({ item: publicRecord(record, user.id) });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const setupError = backendConfigurationError();
  if (setupError) return NextResponse.json({ error: setupError }, { status: 503 });

  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { resource, id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
  const body = await readJson(request);
  const database = await getDatabase();
  const _id = new ObjectId(id);
  const practiceId = new ObjectId(user.practiceId);

  if (resource === "users") {
    if (!isAdministrator(user)) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    if (user.id === id) return NextResponse.json({ error: "You cannot change your own account through this screen." }, { status: 400 });
    const parsed = parseUserUpdate(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.message }, { status: 400 });
    const users = database.collection<UserDocument>("users");
    const existing = await users.findOne({ _id, practiceId });
    if (!existing) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const update: Partial<UserDocument> = { updatedAt: new Date() };
    const fields = parsed.data;
    if (fields.userName !== undefined) update.name = fields.userName;
    if (fields.userEmail !== undefined) update.email = fields.userEmail.toLowerCase();
    if (fields.userPhone !== undefined) update.phone = fields.userPhone;
    if (fields.userRole !== undefined) update.role = fields.userRole;
    if (fields.userAccess !== undefined) update.accessLevel = fields.userAccess;
    if (fields.userStartDate !== undefined) update.startDate = fields.userStartDate;
    if (fields.active !== undefined) update.active = fields.active;
    if (fields.temporaryPassword !== undefined) update.passwordHash = await hash(fields.temporaryPassword, 12);

    const permissions = { ...existing.permissions };
    if (fields.permissionCases !== undefined) permissions.cases = fields.permissionCases;
    if (fields.permissionClients !== undefined) permissions.clients = fields.permissionClients;
    if (fields.permissionReports !== undefined) permissions.reports = fields.permissionReports;
    if (fields.permissionCalendar !== undefined) permissions.calendar = fields.permissionCalendar;
    const permissionFields = [
      "permissionCasesView", "permissionCasesAdd", "permissionCasesEdit", "permissionCasesDelete",
      "permissionClientsView", "permissionClientsAdd", "permissionClientsEdit", "permissionClientsDelete",
      "permissionReportsView", "permissionReportsAdd", "permissionReportsEdit", "permissionReportsDelete",
      "permissionCalendarView", "permissionCalendarAdd", "permissionCalendarEdit", "permissionCalendarDelete",
    ] as const;
    for (const field of permissionFields) {
      const value = fields[field];
      if (value !== undefined) {
        const key = field.replace("permission", "").replace(/^([A-Z])/, (letter) => letter.toLowerCase());
        permissions[key] = value;
      }
    }
    if (
      fields.permissionCases !== undefined ||
      fields.permissionClients !== undefined ||
      fields.permissionReports !== undefined ||
      fields.permissionCalendar !== undefined ||
      permissionFields.some((field) => fields[field] !== undefined)
    ) {
      update.permissions = permissions;
    }

    try {
      await users.updateOne({ _id, practiceId }, { $set: update });
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
      }
      throw error;
    }
    await writeAuditEvent(database, user, {
      resource: "users",
      recordId: id,
      action: "updated",
      summary: `Updated user: ${existing.name}`,
      changedFields: Object.keys(fields).map((field) => field === "temporaryPassword" ? "password" : field),
    });
    const saved = await users.findOne({ _id, practiceId });
    if (!saved) return NextResponse.json({ error: "User could not be loaded after updating." }, { status: 500 });
    return NextResponse.json({ item: publicUser(saved) });
  }

  if (!isWorkspaceResource(resource)) return NextResponse.json({ error: "Unknown workspace resource." }, { status: 404 });
  if (!canAccessWorkspaceResource(user, resource)) return NextResponse.json({ error: "You do not have permission to access this resource." }, { status: 403 });
  if (!canUserPermission(user, resource, "edit")) return NextResponse.json({ error: "You do not have permission to edit this record." }, { status: 403 });
  if (resource === "settings" && !isAdministrator(user)) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  const records = database.collection<WorkspaceDocument>("workspaceRecords");
  const existing = await records.findOne({ _id, practiceId, resource });
  if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  if (!isAdministrator(user) && existing.createdBy.toHexString() !== user.id) {
    return NextResponse.json({ error: "You can edit only records created by you." }, { status: 403 });
  }
  const parsed = parseWorkspaceUpdate(resource, existing.data, body);
  if (!parsed.success) return NextResponse.json({ error: parsed.message }, { status: 400 });
  const changedFields = Object.keys(parsed.data).filter((key) => JSON.stringify(parsed.data[key]) !== JSON.stringify(existing.data[key]));
  await records.updateOne({ _id, practiceId, resource }, { $set: { data: parsed.data, updatedAt: new Date() } });
  if (changedFields.length > 0) {
    await writeAuditEvent(database, user, {
      resource,
      recordId: id,
      action: "updated",
      summary: auditSummary(resource, parsed.data),
      changedFields,
    });
  }
  const saved = await records.findOne({ _id, practiceId, resource });
  if (!saved) return NextResponse.json({ error: "Record could not be loaded after updating." }, { status: 500 });
  return NextResponse.json({ item: publicRecord(saved, user.id) });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const setupError = backendConfigurationError();
  if (setupError) return NextResponse.json({ error: setupError }, { status: 503 });

  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { resource, id } = await context.params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
  const database = await getDatabase();
  const _id = new ObjectId(id);
  const practiceId = new ObjectId(user.practiceId);

  if (resource === "users") {
    if (!isAdministrator(user)) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    if (user.id === id) return NextResponse.json({ error: "You cannot deactivate your own account." }, { status: 400 });
    const result = await database.collection<UserDocument>("users").updateOne(
      { _id, practiceId },
      { $set: { active: false, updatedAt: new Date() } },
    );
    if (result.matchedCount === 0) return NextResponse.json({ error: "User not found." }, { status: 404 });
    const deactivated = await database.collection<UserDocument>("users").findOne({ _id, practiceId });
    if (!deactivated) return NextResponse.json({ error: "User could not be loaded after deactivation." }, { status: 500 });
    await writeAuditEvent(database, user, {
      resource: "users",
      recordId: id,
      action: "deactivated",
      summary: `Deactivated user: ${deactivated.name}`,
      changedFields: ["active"],
    });
    return NextResponse.json({ ok: true, active: false });
  }

  if (!isWorkspaceResource(resource)) return NextResponse.json({ error: "Unknown workspace resource." }, { status: 404 });
  if (!canAccessWorkspaceResource(user, resource)) return NextResponse.json({ error: "You do not have permission to access this resource." }, { status: 403 });
  if (!canUserPermission(user, resource, "delete")) return NextResponse.json({ error: "You do not have permission to delete this record." }, { status: 403 });
  if (resource === "settings" && !isAdministrator(user)) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }
  const records = database.collection<WorkspaceDocument>("workspaceRecords");
  const existing = await records.findOne({ _id, practiceId, resource });
  if (!existing) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  if (!isAdministrator(user) && existing.createdBy.toHexString() !== user.id) {
    return NextResponse.json({ error: "You can delete only records created by you." }, { status: 403 });
  }
  const result = await records.deleteOne({ _id, practiceId, resource });
  if (result.deletedCount === 0) return NextResponse.json({ error: "Record not found." }, { status: 404 });
  await writeAuditEvent(database, user, {
    resource,
    recordId: id,
    action: "deleted",
    summary: auditSummary(resource, existing.data),
    changedFields: Object.keys(existing.data),
  });
  return NextResponse.json({ ok: true });
}
