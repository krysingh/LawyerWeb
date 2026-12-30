import { z } from "zod";
import type { WorkspaceResource } from "@/lib/database";

const optionalText = z.string().trim().max(2000).optional();
const requiredText = z.string().trim().min(1).max(200);
const email = z.string().trim().email().max(254);

const resourceSchemas = {
  cases: z.object({
    caseNumber: requiredText,
    caseTitle: requiredText,
    client: requiredText,
    caseType: z.enum(["civil", "criminal", "family", "property", "other"]),
    court: requiredText,
    judge: optionalText,
    caseStatus: z.enum(["active", "pending", "disposed", "closed"]),
    filingDate: requiredText,
    nextHearingDate: optionalText,
    caseNotes: optionalText,
  }),
  clients: z.object({
    clientName: requiredText,
    clientId: optionalText,
    clientPhone: requiredText,
    clientEmail: z.union([email, z.literal("")]).optional(),
    clientType: z.enum(["individual", "business", "organisation"]),
    occupation: optionalText,
    clientAddress: optionalText,
    clientCity: optionalText,
    clientState: optionalText,
    clientPin: optionalText,
    clientNotes: optionalText,
  }),
  hearings: z.object({
    hearingCaseNumber: requiredText,
    hearingClient: requiredText,
    hearingDate: requiredText,
    hearingTime: requiredText,
    hearingCourt: requiredText,
    courtroom: optionalText,
    hearingPurpose: z.enum(["arguments", "evidence", "mention", "final", "other"]),
    hearingJudge: optionalText,
    hearingNotes: optionalText,
    status: z.enum(["scheduled", "completed", "adjourned"]).optional(),
  }),
  calendar: z.object({
    eventTitle: requiredText,
    eventType: z.enum(["hearing", "meeting", "deadline", "reminder", "other"]),
    eventCase: optionalText,
    eventDate: requiredText,
    eventStart: requiredText,
    eventEnd: optionalText,
    eventLocation: optionalText,
    eventReminder: z.enum(["none", "15-min", "1-hour", "1-day"]).or(z.literal("")).optional(),
    eventNotes: optionalText,
  }),
  reports: z.object({
    reportType: z.enum(["case-summary", "hearing-register", "client-directory", "case-status"]),
    reportStatus: z.enum(["all", "active", "pending", "disposed"]).or(z.literal("")).optional(),
    reportFrom: optionalText,
    reportTo: optionalText,
    reportCourt: optionalText,
    reportFormat: z.enum(["pdf", "csv"]).or(z.literal("")).optional(),
    reportClientDetails: z.boolean().optional(),
    reportNextDates: z.boolean().optional(),
    reportCaseNotes: z.boolean().optional(),
  }),
  settings: z.object({
    firmName: optionalText,
    firmAdvocate: optionalText,
    firmEmail: z.union([email, z.literal("")]).optional(),
    firmPhone: optionalText,
    firmAddress: optionalText,
    firmCity: optionalText,
    firmState: optionalText,
    timezone: z.enum(["asia-kolkata", "utc"]).optional(),
    dateFormat: z.enum(["dd-mm-yyyy", "yyyy-mm-dd"]).optional(),
    notifyHearing: z.boolean().optional(),
    notifyDeadline: z.boolean().optional(),
    notifyCaseUpdate: z.boolean().optional(),
    notifyEmail: z.boolean().optional(),
  }).refine((value) => Object.keys(value).length > 0, "Provide at least one setting."),
} satisfies Record<WorkspaceResource, z.ZodType>;

const userCreateSchema = z.object({
  userName: requiredText,
  userEmail: email,
  temporaryPassword: z.string().min(12).max(128),
  userPhone: optionalText,
  userRole: z.enum(["advocate", "associate", "clerk", "staff"]),
  userAccess: z.enum(["admin", "associate"]),
  userStartDate: optionalText,
  permissionCases: z.boolean().optional(),
  permissionClients: z.boolean().optional(),
  permissionReports: z.boolean().optional(),
  permissionCalendar: z.boolean().optional(),
  permissionCasesView: z.boolean().optional(),
  permissionCasesAdd: z.boolean().optional(),
  permissionCasesEdit: z.boolean().optional(),
  permissionCasesDelete: z.boolean().optional(),
  permissionClientsView: z.boolean().optional(),
  permissionClientsAdd: z.boolean().optional(),
  permissionClientsEdit: z.boolean().optional(),
  permissionClientsDelete: z.boolean().optional(),
  permissionReportsView: z.boolean().optional(),
  permissionReportsAdd: z.boolean().optional(),
  permissionReportsEdit: z.boolean().optional(),
  permissionReportsDelete: z.boolean().optional(),
  permissionCalendarView: z.boolean().optional(),
  permissionCalendarAdd: z.boolean().optional(),
  permissionCalendarEdit: z.boolean().optional(),
  permissionCalendarDelete: z.boolean().optional(),
});

const userPatchSchema = z.object({
  userName: requiredText.optional(),
  userEmail: email.optional(),
  userPhone: optionalText,
  userRole: z.enum(["advocate", "associate", "clerk", "staff"]).optional(),
  userAccess: z.enum(["admin", "associate"]).optional(),
  userStartDate: optionalText,
  temporaryPassword: z.string().min(12).max(128).optional(),
  active: z.boolean().optional(),
  permissionCases: z.boolean().optional(),
  permissionClients: z.boolean().optional(),
  permissionReports: z.boolean().optional(),
  permissionCalendar: z.boolean().optional(),
  permissionCasesView: z.boolean().optional(),
  permissionCasesAdd: z.boolean().optional(),
  permissionCasesEdit: z.boolean().optional(),
  permissionCasesDelete: z.boolean().optional(),
  permissionClientsView: z.boolean().optional(),
  permissionClientsAdd: z.boolean().optional(),
  permissionClientsEdit: z.boolean().optional(),
  permissionClientsDelete: z.boolean().optional(),
  permissionReportsView: z.boolean().optional(),
  permissionReportsAdd: z.boolean().optional(),
  permissionReportsEdit: z.boolean().optional(),
  permissionReportsDelete: z.boolean().optional(),
  permissionCalendarView: z.boolean().optional(),
  permissionCalendarAdd: z.boolean().optional(),
  permissionCalendarEdit: z.boolean().optional(),
  permissionCalendarDelete: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one user field.");

export type UserCreateData = z.infer<typeof userCreateSchema>;
export type UserUpdateData = z.infer<typeof userPatchSchema>;

export const workspaceResources = ["cases", "clients", "hearings", "calendar", "reports", "settings"] as const;

export function isWorkspaceResource(value: string): value is WorkspaceResource {
  return workspaceResources.some((resource) => resource === value);
}

export type ParsedData =
  | { success: true; data: Record<string, unknown> }
  | { success: false; message: string };

function toRecord(value: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value));
}

function validationMessage(error: z.ZodError) {
  return error.issues.map((issue) => issue.message).join(" ");
}

export function parseWorkspaceData(resource: WorkspaceResource, input: unknown): ParsedData {
  const result = resourceSchemas[resource].safeParse(input);
  if (!result.success) return { success: false, message: validationMessage(result.error) };
  return { success: true, data: toRecord(result.data) };
}

export function parseWorkspaceUpdate(resource: WorkspaceResource, current: Record<string, unknown>, input: unknown): ParsedData {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { success: false, message: "Request body must be an object." };
  }
  return parseWorkspaceData(resource, { ...current, ...input });
}

export function parseUserCreate(input: unknown): { success: true; data: UserCreateData } | { success: false; message: string } {
  const result = userCreateSchema.safeParse(input);
  if (!result.success) return { success: false, message: validationMessage(result.error) };
  return { success: true, data: result.data };
}

export function parseUserUpdate(input: unknown): { success: true; data: UserUpdateData } | { success: false; message: string } {
  const result = userPatchSchema.safeParse(input);
  if (!result.success) return { success: false, message: validationMessage(result.error) };
  return { success: true, data: result.data };
}
