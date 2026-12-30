import type { Db } from "mongodb";
import type { SessionUser } from "@/lib/auth";
import { ObjectId, type AuditAction, type AuditDocument } from "@/lib/database";

export async function writeAuditEvent(
  database: Db,
  actor: SessionUser,
  event: {
    resource: string;
    recordId: string;
    action: AuditAction;
    summary: string;
    changedFields: string[];
  },
) {
  const document: AuditDocument = {
    _id: new ObjectId(),
    practiceId: new ObjectId(actor.practiceId),
    actorId: new ObjectId(actor.id),
    actorName: actor.name,
    resource: event.resource,
    recordId: event.recordId,
    action: event.action,
    summary: event.summary,
    changedFields: event.changedFields,
    createdAt: new Date(),
  };
  await database.collection<AuditDocument>("auditLogs").insertOne(document);
}

export function auditSummary(resource: string, data: Record<string, unknown>) {
  const labelKeys = ["caseNumber", "caseTitle", "clientName", "eventTitle", "reportType", "firmName"];
  const label = labelKeys
    .map((key) => data[key])
    .find((value): value is string => typeof value === "string" && value.trim().length > 0);
  return label ? `${resource}: ${label}` : `${resource} record`;
}
