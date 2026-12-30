import { hash } from "bcryptjs";
import { MongoServerError } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { canAccessWorkspaceResource, canUserPermission, getRequestUser, isAdministrator } from "@/lib/auth";
import { auditSummary, writeAuditEvent } from "@/lib/audit";
import { backendConfigurationError } from "@/lib/backend-config";
import { getDatabase, ObjectId, type AuditDocument, type UserDocument, type WorkspaceDocument } from "@/lib/database";
import {
  isWorkspaceResource,
  parseUserCreate,
  parseWorkspaceData,
} from "@/lib/workspace-validation";

type RouteContext = { params: Promise<{ resource: string }> };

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

  const { resource } = await context.params;
  const database = await getDatabase();
  const practiceId = new ObjectId(user.practiceId);

  if (resource === "hearings") {
    const caseNumber = new URL(request.url).searchParams.get("caseNumber")?.trim();
    if (caseNumber) {
      if (!canAccessWorkspaceResource(user, resource)) {
        return NextResponse.json({ error: "You do not have permission to access hearing records." }, { status: 403 });
      }
      const escapedCaseNumber = caseNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const record = await database.collection<WorkspaceDocument>("workspaceRecords").findOne({
        practiceId,
        resource: "cases",
        "data.caseNumber": { $regex: `^${escapedCaseNumber}$`, $options: "i" },
      });
      if (!record) return NextResponse.json({ item: null });
      return NextResponse.json({
        item: {
          caseNumber: record.data.caseNumber,
          client: record.data.client,
          court: record.data.court,
          judge: record.data.judge,
          nextHearingDate: record.data.nextHearingDate,
        },
      });
    }
  }

  if (resource === "audit") {
    if (!isAdministrator(user)) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    const events = await database.collection<AuditDocument>("auditLogs")
      .find({ practiceId })
      .sort({ createdAt: -1 })
      .limit(150)
      .toArray();
    return NextResponse.json({
      items: events.map((event) => ({
        id: event._id.toHexString(),
        actorName: event.actorName,
        resource: event.resource,
        recordId: event.recordId,
        action: event.action,
        summary: event.summary,
        changedFields: event.changedFields,
        createdAt: event.createdAt.toISOString(),
      })),
    });
  }

  if (resource === "users") {
    if (!isAdministrator(user)) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    const users = await database.collection<UserDocument>("users")
      .find({ practiceId })
      .sort({ createdAt: -1 })
      .limit(250)
      .toArray();
    return NextResponse.json({ items: users.map(publicUser) });
  }

  if (!isWorkspaceResource(resource)) return NextResponse.json({ error: "Unknown workspace resource." }, { status: 404 });
  if (!canAccessWorkspaceResource(user, resource)) return NextResponse.json({ error: "You do not have permission to access this resource." }, { status: 403 });

  const records = await database.collection<WorkspaceDocument>("workspaceRecords")
    .find({ practiceId, resource })
    .sort({ updatedAt: -1 })
    .limit(250)
    .toArray();
  return NextResponse.json({ items: records.map((record) => publicRecord(record, user.id)) });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const setupError = backendConfigurationError();
  if (setupError) return NextResponse.json({ error: setupError }, { status: 503 });

  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { resource } = await context.params;
  const body = await readJson(request);
  const database = await getDatabase();
  const practiceId = new ObjectId(user.practiceId);

  if (resource === "users") {
    if (!isAdministrator(user)) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
    const parsedUser = parseUserCreate(body);
    if (!parsedUser.success) return NextResponse.json({ error: parsedUser.message }, { status: 400 });

    const email = parsedUser.data.userEmail.toLowerCase();
    const users = database.collection<UserDocument>("users");
    const duplicate = await users.findOne({ email });
    if (duplicate) return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });

    const now = new Date();
    const newUser: UserDocument = {
      _id: new ObjectId(),
      practiceId,
      name: parsedUser.data.userName,
      email,
      passwordHash: await hash(parsedUser.data.temporaryPassword, 12),
      role: parsedUser.data.userRole,
      accessLevel: parsedUser.data.userAccess,
      phone: parsedUser.data.userPhone ?? "",
      active: true,
      startDate: parsedUser.data.userStartDate ?? "",
      permissions: {
        cases: parsedUser.data.permissionCases === true,
        clients: parsedUser.data.permissionClients === true,
        reports: parsedUser.data.permissionReports === true,
        calendar: parsedUser.data.permissionCalendar === true,
        casesView: parsedUser.data.permissionCasesView ?? parsedUser.data.permissionCases === true,
        casesAdd: parsedUser.data.permissionCasesAdd ?? parsedUser.data.permissionCases === true,
        casesEdit: parsedUser.data.permissionCasesEdit ?? parsedUser.data.permissionCases === true,
        casesDelete: parsedUser.data.permissionCasesDelete ?? parsedUser.data.permissionCases === true,
        clientsView: parsedUser.data.permissionClientsView ?? parsedUser.data.permissionClients === true,
        clientsAdd: parsedUser.data.permissionClientsAdd ?? parsedUser.data.permissionClients === true,
        clientsEdit: parsedUser.data.permissionClientsEdit ?? parsedUser.data.permissionClients === true,
        clientsDelete: parsedUser.data.permissionClientsDelete ?? parsedUser.data.permissionClients === true,
        reportsView: parsedUser.data.permissionReportsView ?? parsedUser.data.permissionReports === true,
        reportsAdd: parsedUser.data.permissionReportsAdd ?? parsedUser.data.permissionReports === true,
        reportsEdit: parsedUser.data.permissionReportsEdit ?? parsedUser.data.permissionReports === true,
        reportsDelete: parsedUser.data.permissionReportsDelete ?? parsedUser.data.permissionReports === true,
        calendarView: parsedUser.data.permissionCalendarView ?? parsedUser.data.permissionCalendar === true,
        calendarAdd: parsedUser.data.permissionCalendarAdd ?? parsedUser.data.permissionCalendar === true,
        calendarEdit: parsedUser.data.permissionCalendarEdit ?? parsedUser.data.permissionCalendar === true,
        calendarDelete: parsedUser.data.permissionCalendarDelete ?? parsedUser.data.permissionCalendar === true,
      },
      createdAt: now,
      updatedAt: now,
    };

    try {
      await users.insertOne(newUser);
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
      }
      throw error;
    }
    await writeAuditEvent(database, user, {
      resource: "users",
      recordId: newUser._id.toHexString(),
      action: "created",
      summary: `Created user: ${newUser.name}`,
      changedFields: ["name", "email", "role", "access level", "permissions"],
    });
    return NextResponse.json({ item: publicUser(newUser) }, { status: 201 });
  }

  if (!isWorkspaceResource(resource)) return NextResponse.json({ error: "Unknown workspace resource." }, { status: 404 });
  if (!canAccessWorkspaceResource(user, resource)) return NextResponse.json({ error: "You do not have permission to access this resource." }, { status: 403 });
  if (!canUserPermission(user, resource, "add")) return NextResponse.json({ error: "You do not have permission to add this record." }, { status: 403 });
  if (resource === "settings" && !isAdministrator(user)) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  const parsed = parseWorkspaceData(resource, body);
  if (!parsed.success) return NextResponse.json({ error: parsed.message }, { status: 400 });

  const records = database.collection<WorkspaceDocument>("workspaceRecords");
  const now = new Date();
  if (resource === "settings") {
    const setData = Object.fromEntries(Object.entries(parsed.data).map(([key, value]) => [`data.${key}`, value]));
    const result = await records.updateOne(
      { practiceId, resource },
      {
        $set: { ...setData, updatedAt: now },
        $setOnInsert: { _id: new ObjectId(), practiceId, resource, createdBy: new ObjectId(user.id), createdAt: now },
      },
      { upsert: true },
    );
    const saved = await records.findOne({ practiceId, resource });
    if (!saved) return NextResponse.json({ error: "Settings could not be loaded after saving." }, { status: 500 });
    await writeAuditEvent(database, user, {
      resource,
      recordId: saved._id.toHexString(),
      action: result.upsertedCount > 0 ? "created" : "updated",
      summary: auditSummary(resource, parsed.data),
      changedFields: Object.keys(parsed.data),
    });
    return NextResponse.json({ item: publicRecord(saved, user.id) }, { status: 200 });
  }

  const record: WorkspaceDocument = {
    _id: new ObjectId(),
    practiceId,
    resource,
    data: parsed.data,
    createdBy: new ObjectId(user.id),
    createdAt: now,
    updatedAt: now,
  };
  await records.insertOne(record);
  await writeAuditEvent(database, user, {
    resource,
    recordId: record._id.toHexString(),
    action: "created",
    summary: auditSummary(resource, record.data),
    changedFields: Object.keys(record.data),
  });
  return NextResponse.json({ item: publicRecord(record, user.id) }, { status: 201 });
}
