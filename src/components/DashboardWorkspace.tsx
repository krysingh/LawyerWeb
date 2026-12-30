"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode, type RefObject } from "react";
import { Icon, type IconName } from "@/components/Icon";
import type { SessionUser } from "@/lib/auth";

type WorkspaceSection = "Cases" | "Clients" | "Hearings" | "Calendar" | "Reports" | "Users" | "Settings";

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type Option = {
  value: string;
  label: string;
};

const caseTypes: Option[] = [
  { value: "civil", label: "Civil" },
  { value: "criminal", label: "Criminal" },
  { value: "family", label: "Family" },
  { value: "property", label: "Property" },
  { value: "other", label: "Other" },
];

const courts: Option[] = [
  { value: "district", label: "District Court" },
  { value: "high", label: "High Court" },
  { value: "supreme", label: "Supreme Court" },
  { value: "consumer", label: "Consumer Court" },
  { value: "other", label: "Other" },
];

function TextField({
  label,
  name,
  type = "text",
  placeholder,
  required = false,
  wide = false,
  defaultValue,
  inputMode,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  wide?: boolean;
  defaultValue?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: InputHTMLAttributes<HTMLInputElement>["autoComplete"];
}) {
  return (
    <label className={`workspace-field${wide ? " workspace-field-wide" : ""}`}>
      <span>{label}{required && <i aria-hidden="true"> *</i>}</span>
      <input name={name} type={type} placeholder={placeholder} required={required} defaultValue={defaultValue} inputMode={inputMode} autoComplete={autoComplete} />
    </label>
  );
}

function SelectField({
  label,
  name,
  options,
  required = false,
  wide = false,
  defaultValue,
}: {
  label: string;
  name: string;
  options: Option[];
  required?: boolean;
  wide?: boolean;
  defaultValue?: string;
}) {
  return (
    <label className={`workspace-field${wide ? " workspace-field-wide" : ""}`}>
      <span>{label}{required && <i aria-hidden="true"> *</i>}</span>
      <select name={name} defaultValue={defaultValue ?? ""} required={required}>
        <option value="" disabled>Select {label.toLowerCase()}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

function TextAreaField({ label, name, placeholder }: { label: string; name: string; placeholder: string }) {
  return (
    <label className="workspace-field workspace-field-wide">
      <span>{label}</span>
      <textarea name={name} rows={4} placeholder={placeholder} />
    </label>
  );
}

function CheckOption({ children, name, defaultChecked = false }: { children: string; name: string; defaultChecked?: boolean }) {
  return <label className="workspace-check"><input type="checkbox" name={name} defaultChecked={defaultChecked} /><span>{children}</span></label>;
}

function WorkspaceForm({
  section,
  title,
  description,
  children,
  action,
  onSaved,
  recordId,
  formRef,
}: {
  section: WorkspaceSection;
  title: string;
  description: string;
  children: ReactNode;
  action: string;
  onSaved: () => void;
  recordId?: string;
  formRef?: RefObject<HTMLFormElement | null>;
}) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload: Record<string, string | boolean> = {};
    for (const [name, value] of new FormData(form).entries()) {
      if (typeof value !== "string") continue;
      const key = name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
      payload[key] = value;
    }
    for (const checkbox of form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name]')) {
      const key = checkbox.name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
      payload[key] = checkbox.checked;
    }

    setSaving(true);
    setMessage("");
    setHasError(false);
    try {
      const response = await fetch(recordId ? `/api/${section.toLowerCase()}/${recordId}` : `/api/${section.toLowerCase()}`, {
        method: recordId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const errorMessage = isPlainRecord(result) && typeof result.error === "string" ? result.error : "Unable to save this record.";
        setMessage(errorMessage);
        setHasError(true);
        return;
      }
      form.reset();
      setMessage("Saved successfully.");
      onSaved();
    } catch {
      setMessage("Unable to reach the server. Check your connection and try again.");
      setHasError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel workspace-form-panel">
      <div className="workspace-panel-heading">
        <div>
          <span className="eyebrow">DETAILS</span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <span className="workspace-required"><i>*</i> Required fields</span>
      </div>
      <form className="workspace-form" onSubmit={handleSubmit} ref={formRef}>
        <div className="workspace-fields">{children}</div>
        <div className="workspace-form-footer">
          <span className={hasError ? "workspace-form-error" : ""} role={hasError ? "alert" : "status"}>
            {message || "Required details will be saved to your practice database."}
          </span>
          <button className="workspace-submit" type="submit" disabled={saving}>{saving ? "Saving..." : action}</button>
        </div>
      </form>
    </section>
  );
}

function CaseForm({ onSaved }: { onSaved: () => void }) {
  return (
    <WorkspaceForm section="Cases" title="Case information" description="Add the matter, court and key dates to your case register." action="Save case" onSaved={onSaved}>
      <TextField label="Case number" name="case-number" placeholder="e.g. C.C. 124/2026" required />
      <TextField label="Case title" name="case-title" placeholder="Petitioner vs. Respondent" required />
      <TextField label="Client / party" name="client" placeholder="Select or enter client name" required />
      <SelectField label="Case type" name="case-type" options={caseTypes} required />
      <SelectField label="Court" name="court" options={courts} required />
      <TextField label="Judge / bench" name="judge" placeholder="Presiding judge" />
      <SelectField label="Case status" name="case-status" options={[
        { value: "active", label: "Active" },
        { value: "pending", label: "Pending" },
        { value: "disposed", label: "Disposed" },
        { value: "closed", label: "Closed" },
      ]} required />
      <TextField label="Filing date" name="filing-date" type="date" required />
      <TextField label="Next hearing date" name="next-hearing-date" type="date" />
      <TextAreaField label="Case notes" name="case-notes" placeholder="Brief facts, instructions or important case notes" />
    </WorkspaceForm>
  );
}

function ClientForm({ onSaved }: { onSaved: () => void }) {
  return (
    <WorkspaceForm section="Clients" title="Client profile" description="Keep contact information and client details together." action="Save client" onSaved={onSaved}>
      <TextField label="Full name" name="client-name" placeholder="Client's full legal name" required />
      <TextField label="Client ID" name="client-id" placeholder="Assigned reference (optional)" />
      <TextField label="Phone number" name="client-phone" type="tel" placeholder="+91 00000 00000" required />
      <TextField label="Email address" name="client-email" type="email" placeholder="name@example.com" />
      <SelectField label="Client type" name="client-type" options={[
        { value: "individual", label: "Individual" },
        { value: "business", label: "Business" },
        { value: "organisation", label: "Organisation" },
      ]} required />
      <TextField label="Occupation / organisation" name="occupation" placeholder="Profession or company name" />
      <TextField label="Address" name="client-address" placeholder="House / street / locality" wide />
      <TextField label="City" name="client-city" placeholder="City" />
      <TextField label="State" name="client-state" placeholder="State" />
      <TextField label="PIN code" name="client-pin" inputMode="numeric" placeholder="6-digit PIN code" />
      <TextAreaField label="Client notes" name="client-notes" placeholder="Additional contact preferences or notes" />
    </WorkspaceForm>
  );
}

function HearingForm({ onSaved }: { onSaved: () => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const fillHearingFromCase = useCallback((caseRecord: Record<string, unknown> | null) => {
    const form = formRef.current;
    if (!form) return;
    const fill = (name: string, value: unknown) => {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
        field.value = typeof value === "string" ? value : "";
      }
    };
    fill("hearing-client", caseRecord?.client);
    fill("hearing-date", caseRecord?.nextHearingDate);
    fill("hearing-court", caseRecord?.court);
    fill("hearing-judge", caseRecord?.judge);
  }, []);

  return (
    <WorkspaceForm section="Hearings" title="Hearing schedule" description="Enter a saved case number to fill its client, court, judge and next hearing date." action="Save hearing" onSaved={onSaved} formRef={formRef}>
      <CaseLookupField formRef={formRef} onCaseFound={fillHearingFromCase} />
      <TextField label="Client / party" name="hearing-client" placeholder="Client or party name" required />
      <TextField label="Hearing date" name="hearing-date" type="date" required />
      <TextField label="Hearing time" name="hearing-time" type="time" required />
      <SelectField label="Court" name="hearing-court" options={courts} required />
      <TextField label="Courtroom / room" name="courtroom" placeholder="Room or courtroom number" />
      <SelectField label="Purpose" name="hearing-purpose" options={[
        { value: "arguments", label: "Arguments" },
        { value: "evidence", label: "Evidence" },
        { value: "mention", label: "Mentioning" },
        { value: "final", label: "Final hearing" },
        { value: "other", label: "Other" },
      ]} required />
      <TextField label="Presiding judge" name="hearing-judge" placeholder="Judge name (if known)" />
      <TextAreaField label="Preparation notes" name="hearing-notes" placeholder="Documents, tasks or points to prepare before the hearing" />
    </WorkspaceForm>
  );
}

function CaseLookupField({
  formRef,
  onCaseFound,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  onCaseFound: (caseRecord: Record<string, unknown> | null) => void;
}) {
  const [caseNumber, setCaseNumber] = useState("");
  const [status, setStatus] = useState("");
  const lastLoadedNumber = useRef("");

  useEffect(() => {
    const normalized = caseNumber.trim();
    if (!normalized) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setStatus("Looking for this case…");
      try {
        const response = await fetch(`/api/hearings?caseNumber=${encodeURIComponent(normalized)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          const message = isPlainRecord(result) && typeof result.error === "string" ? result.error : "Case lookup failed.";
          setStatus(message);
          return;
        }
        const item = isPlainRecord(result) && isPlainRecord(result.item) ? result.item : null;
        if (!item) {
          lastLoadedNumber.current = "";
          onCaseFound(null);
          setStatus("No saved case found. You can enter the hearing details manually.");
          return;
        }
        const storedNumber = typeof item.caseNumber === "string" ? item.caseNumber : normalized;
        const storedClient = typeof item.client === "string" ? item.client : "";
        const storedCourt = typeof item.court === "string" ? item.court : "";
        const storedJudge = typeof item.judge === "string" ? item.judge : "";
        const storedDate = typeof item.nextHearingDate === "string" ? item.nextHearingDate : "";
        onCaseFound({
          caseNumber: storedNumber,
          client: storedClient,
          court: storedCourt,
          judge: storedJudge,
          nextHearingDate: storedDate,
        });
        lastLoadedNumber.current = storedNumber.toLowerCase();
        setStatus("Case found — matching details filled in.");
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setStatus("Could not look up the case. You can continue entering details manually.");
      }
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [caseNumber, formRef, onCaseFound]);

  return (
    <label className="workspace-field case-lookup-field">
      <span>Case number<i aria-hidden="true"> *</i></span>
      <input
        name="hearing-case-number"
        value={caseNumber}
        onChange={(event) => {
          const nextValue = event.target.value;
          if (lastLoadedNumber.current && nextValue.trim().toLowerCase() !== lastLoadedNumber.current) {
            onCaseFound(null);
            lastLoadedNumber.current = "";
          }
          if (!nextValue.trim()) setStatus("");
          setCaseNumber(nextValue);
        }}
        placeholder="Search or enter case number"
        autoComplete="off"
        required
        aria-describedby="case-lookup-status"
      />
      {status && <small id="case-lookup-status" className="case-lookup-status" role="status">{status}</small>}
    </label>
  );
}

function CalendarForm({ onSaved }: { onSaved: () => void }) {
  return (
    <WorkspaceForm section="Calendar" title="Schedule an event" description="Add a court date, meeting or reminder to your practice calendar." action="Add to calendar" onSaved={onSaved}>
      <TextField label="Event title" name="event-title" placeholder="e.g. Client consultation" required />
      <SelectField label="Event type" name="event-type" options={[
        { value: "hearing", label: "Court hearing" },
        { value: "meeting", label: "Client meeting" },
        { value: "deadline", label: "Filing deadline" },
        { value: "reminder", label: "Reminder" },
        { value: "other", label: "Other" },
      ]} required />
      <TextField label="Related case" name="event-case" placeholder="Case number (optional)" />
      <TextField label="Date" name="event-date" type="date" required />
      <TextField label="Start time" name="event-start" type="time" required />
      <TextField label="End time" name="event-end" type="time" />
      <TextField label="Location" name="event-location" placeholder="Court, office or meeting link" />
      <SelectField label="Reminder" name="event-reminder" options={[
        { value: "none", label: "No reminder" },
        { value: "15-min", label: "15 minutes before" },
        { value: "1-hour", label: "1 hour before" },
        { value: "1-day", label: "1 day before" },
      ]} />
      <TextAreaField label="Notes" name="event-notes" placeholder="Agenda or additional details" />
    </WorkspaceForm>
  );
}

function ReportsForm({ onSaved }: { onSaved: () => void }) {
  return (
    <WorkspaceForm section="Reports" title="Report criteria" description="Choose the period and filters for the report you want to review." action="Save report criteria" onSaved={onSaved}>
      <SelectField label="Report type" name="report-type" options={[
        { value: "case-summary", label: "Case summary" },
        { value: "hearing-register", label: "Hearing register" },
        { value: "client-directory", label: "Client directory" },
        { value: "case-status", label: "Case status overview" },
      ]} required />
      <SelectField label="Case status" name="report-status" options={[
        { value: "all", label: "All statuses" },
        { value: "active", label: "Active" },
        { value: "pending", label: "Pending" },
        { value: "disposed", label: "Disposed" },
      ]} />
      <TextField label="From date" name="report-from" type="date" />
      <TextField label="To date" name="report-to" type="date" />
      <SelectField label="Court" name="report-court" options={[
        { value: "all", label: "All courts" },
        ...courts,
      ]} />
      <SelectField label="Export format" name="report-format" options={[
        { value: "pdf", label: "PDF document" },
        { value: "csv", label: "CSV spreadsheet" },
      ]} />
      <div className="workspace-field workspace-field-wide">
        <span>Include in report</span>
        <div className="workspace-check-row">
          <CheckOption name="report-client-details">Client details</CheckOption>
          <CheckOption name="report-next-dates">Next hearing dates</CheckOption>
          <CheckOption name="report-case-notes">Case notes</CheckOption>
        </div>
      </div>
    </WorkspaceForm>
  );
}

function UsersForm({ onSaved }: { onSaved: () => void }) {
  return (
    <WorkspaceForm section="Users" title="User access" description="Role is the job title; access level controls authority across menus and records." action="Create user" onSaved={onSaved}>
      <TextField label="Full name" name="user-name" placeholder="Team member's name" required />
      <TextField label="Work email" name="user-email" type="email" placeholder="name@firm.com" required />
      <TextField label="Temporary password" name="temporary-password" type="password" autoComplete="new-password" placeholder="At least 12 characters" required />
      <TextField label="Phone number" name="user-phone" type="tel" placeholder="+91 00000 00000" />
      <SelectField label="Role" name="user-role" options={[
        { value: "advocate", label: "Advocate" },
        { value: "associate", label: "Associate" },
        { value: "clerk", label: "Court clerk" },
        { value: "staff", label: "Office staff" },
      ]} required />
      <SelectField label="Access level" name="user-access" options={[
        { value: "associate", label: "Associate" },
        { value: "admin", label: "Admin" },
      ]} required />
      <TextField label="Start date" name="user-start-date" type="date" />
      <UserPermissionFields />
    </WorkspaceForm>
  );
}

const userPermissionMenus = [
  { label: "Cases & hearings", key: "cases" },
  { label: "Clients", key: "clients" },
  { label: "Reports", key: "reports" },
  { label: "Calendar", key: "calendar" },
] as const;

const userPermissionActions = [
  { label: "View menu & records", key: "view" },
  { label: "Add records", key: "add" },
  { label: "Edit own records", key: "edit" },
  { label: "Delete own records", key: "delete" },
] as const;

function UserPermissionFields({ permissions, allGranted = false }: { permissions?: Record<string, unknown>; allGranted?: boolean }) {
  return (
    <fieldset className="user-permissions-fieldset workspace-field-wide">
      <legend>Menu permissions</legend>
      <p>Admin access grants every menu and action. For associates, select menu visibility and record actions below. Edit and delete are limited to their own records.</p>
      <div className="user-permission-grid" role="group" aria-label="Associate menu permissions">
        <div className="user-permission-header"><span>MENU</span>{userPermissionActions.map((action) => <span key={action.key}>{action.label}</span>)}</div>
        {userPermissionMenus.map((menu) => (
          <div className="user-permission-row" key={menu.key}>
            <strong>{menu.label}</strong>
            {userPermissionActions.map((action) => (
              <CheckOption
                key={action.key}
                name={`permission-${menu.key}-${action.key}`}
                defaultChecked={allGranted || permissions?.[`${menu.key}${action.key[0].toUpperCase()}${action.key.slice(1)}`] === true
                  || (permissions?.[menu.key] === true && permissions?.[`${menu.key}${action.key[0].toUpperCase()}${action.key.slice(1)}`] === undefined)}
              >
                {action.label}
              </CheckOption>
            ))}
          </div>
        ))}
      </div>
    </fieldset>
  );
}

function UserEditForm({ user, onSaved }: { user: Record<string, unknown>; onSaved: () => void }) {
  const permissions = isPlainRecord(user.permissions) ? user.permissions : undefined;
  const value = (key: string) => {
    const field = user[key];
    return typeof field === "string" ? field : "";
  };
  const id = value("id");
  return (
    <WorkspaceForm
      section="Users"
      title={`Update ${value("name") || "user"}`}
      description="Role is the job title; access level controls authority across menus and records."
      action="Save changes"
      onSaved={onSaved}
      recordId={id}
    >
      <TextField label="Full name" name="user-name" defaultValue={value("name")} required />
      <TextField label="Work email" name="user-email" type="email" defaultValue={value("email")} required />
      <TextField label="New password" name="temporary-password" type="password" autoComplete="new-password" placeholder="Leave blank to keep current password" />
      <TextField label="Phone number" name="user-phone" type="tel" defaultValue={value("phone")} />
      <SelectField label="Role" name="user-role" defaultValue={value("role")} options={[
        { value: "advocate", label: "Advocate" },
        { value: "associate", label: "Associate" },
        { value: "clerk", label: "Court clerk" },
        { value: "staff", label: "Office staff" },
      ]} required />
      <SelectField label="Access level" name="user-access" defaultValue={value("accessLevel")} options={[
        { value: "associate", label: "Associate" },
        { value: "admin", label: "Admin" },
      ]} required />
      <TextField label="Start date" name="user-start-date" type="date" defaultValue={value("startDate")} />
      <UserPermissionFields permissions={permissions} allGranted={user.accessLevel === "admin" || user.role === "admin"} />
    </WorkspaceForm>
  );
}

function SettingsForm({ onSaved }: { onSaved: () => void }) {
  return (
    <>
      <WorkspaceForm section="Settings" title="Practice profile" description="Maintain the contact details and regional preferences for your practice." action="Save profile" onSaved={onSaved}>
        <TextField label="Practice / firm name" name="firm-name" placeholder="Name displayed on your workspace" required />
        <TextField label="Primary advocate" name="firm-advocate" placeholder="Advocate name" />
        <TextField label="Contact email" name="firm-email" type="email" placeholder="office@firm.com" />
        <TextField label="Contact phone" name="firm-phone" type="tel" placeholder="+91 00000 00000" />
        <TextField label="Office address" name="firm-address" placeholder="Street address" wide />
        <TextField label="City" name="firm-city" placeholder="City" />
        <TextField label="State" name="firm-state" placeholder="State" />
        <SelectField label="Time zone" name="timezone" options={[
          { value: "asia-kolkata", label: "India Standard Time (UTC+05:30)" },
          { value: "utc", label: "UTC" },
        ]} required />
        <SelectField label="Date format" name="date-format" options={[
          { value: "dd-mm-yyyy", label: "DD-MM-YYYY" },
          { value: "yyyy-mm-dd", label: "YYYY-MM-DD" },
        ]} required />
      </WorkspaceForm>
      <WorkspaceForm section="Settings" title="Notifications" description="Choose which practice reminders you would like to receive." action="Save preferences" onSaved={onSaved}>
        <div className="workspace-field workspace-field-wide">
          <span>Notification preferences</span>
          <div className="workspace-check-list">
            <CheckOption name="notify-hearing">Upcoming hearing reminders</CheckOption>
            <CheckOption name="notify-deadline">Filing deadline reminders</CheckOption>
            <CheckOption name="notify-case-update">Case activity updates</CheckOption>
            <CheckOption name="notify-email">Email notifications</CheckOption>
          </div>
        </div>
      </WorkspaceForm>
    </>
  );
}

type WorkspaceRecord = {
  id?: string;
  ownedByMe?: boolean;
  source?: Record<string, unknown>;
  name: string;
  detail: string;
  values: string[];
  filter: string;
  tone: "green" | "gold" | "gray";
  updatedAt?: string;
};

type ListingConfig = {
  title: string;
  summary: { label: string; value: string; detail: string }[];
  columns: string[];
  searchPlaceholder: string;
  filterLabel: string;
  filters: Option[];
  addLabel: string;
  records: WorkspaceRecord[];
};

type WorkspaceFormRenderer = (onSaved: () => void) => ReactNode;

const sectionContent: Record<WorkspaceSection, { description: string; form: WorkspaceFormRenderer; listing: ListingConfig }> = {
  Cases: {
    description: "Review matters, track case status and manage court records.",
    form: (onSaved) => <CaseForm onSaved={onSaved} />,
    listing: {
      title: "Case register",
      summary: [
        { label: "Total matters", value: "128", detail: "in practice register" },
        { label: "Active cases", value: "92", detail: "across all courts" },
        { label: "Upcoming hearings", value: "18", detail: "next seven days" },
      ],
      columns: ["Case / matter", "Client", "Court", "Next date", "Status"],
      searchPlaceholder: "Search case number, title or client",
      filterLabel: "Case status",
      filters: [{ value: "all", label: "All statuses" }, { value: "active", label: "Active" }, { value: "pending", label: "Pending" }, { value: "disposed", label: "Disposed" }],
      addLabel: "Add case",
      records: [
        { name: "C.C. 112/2025", detail: "Sita Devi vs Ram Kumar", values: ["Sita Devi", "Civil Court", "02 Jan 2027", "Active"], filter: "active", tone: "green" },
        { name: "S.C. 245/2024", detail: "State vs Rahul Verma", values: ["Rahul Verma", "JMFC Court", "31 Dec 2026", "Active"], filter: "active", tone: "green" },
        { name: "M.C. 67/2025", detail: "Amit Singh vs State", values: ["Amit Singh", "CJ (JD) Court", "06 Jan 2027", "Pending"], filter: "pending", tone: "gold" },
        { name: "O.S. 77/2024", detail: "Pradeep Sharma vs N.K. Traders", values: ["Pradeep Sharma", "District Court", "—", "Disposed"], filter: "disposed", tone: "gray" },
      ],
    },
  },
  Clients: {
    description: "Review client contacts and their active matters.",
    form: (onSaved) => <ClientForm onSaved={onSaved} />,
    listing: {
      title: "Client directory",
      summary: [
        { label: "Total clients", value: "74", detail: "in your directory" },
        { label: "Added this month", value: "05", detail: "new client profiles" },
        { label: "Shown below", value: "04", detail: "sample records" },
      ],
      columns: ["Client", "Phone", "Active matters", "Last activity", "Status"],
      searchPlaceholder: "Search client name, email or phone",
      filterLabel: "Client type",
      filters: [{ value: "all", label: "All clients" }, { value: "individual", label: "Individuals" }, { value: "business", label: "Businesses" }],
      addLabel: "Add client",
      records: [
        { name: "Rahul Verma", detail: "rahul.verma@example.com · Individual", values: ["+91 98765 43210", "2 matters", "Today", "Active"], filter: "individual", tone: "green" },
        { name: "Sita Devi", detail: "sita.devi@example.com · Individual", values: ["+91 98765 12345", "1 matter", "Yesterday", "Active"], filter: "individual", tone: "green" },
        { name: "N.K. Traders", detail: "accounts@nktraders.example · Business", values: ["+91 98100 11223", "3 matters", "24 Dec 2026", "Active"], filter: "business", tone: "green" },
        { name: "Amit Singh", detail: "amit.singh@example.com · Individual", values: ["+91 98989 12121", "1 matter", "20 Dec 2026", "Inactive"], filter: "individual", tone: "gray" },
      ],
    },
  },
  Hearings: {
    description: "Review the hearing schedule, court and matter details.",
    form: (onSaved) => <HearingForm onSaved={onSaved} />,
    listing: {
      title: "Hearing register",
      summary: [
        { label: "Today", value: "06", detail: "scheduled hearings" },
        { label: "Next seven days", value: "18", detail: "upcoming matters" },
        { label: "Courts", value: "03", detail: "in the sample schedule" },
      ],
      columns: ["Hearing", "Case / client", "Court", "Purpose", "Status"],
      searchPlaceholder: "Search case, client or court",
      filterLabel: "Schedule",
      filters: [{ value: "all", label: "All hearings" }, { value: "upcoming", label: "Upcoming" }, { value: "completed", label: "Completed" }],
      addLabel: "Add hearing",
      records: [
        { name: "30 Dec 2026 · 10:30 AM", detail: "C.C. 198/2024 · Ramesh Yadav", values: ["Civil Court", "Arguments", "Scheduled"], filter: "upcoming", tone: "gold" },
        { name: "31 Dec 2026 · 11:00 AM", detail: "S.C. 322/2025 · Neha Singh", values: ["JMFC Court", "Evidence", "Scheduled"], filter: "upcoming", tone: "gold" },
        { name: "26 Dec 2026 · 02:00 PM", detail: "C.C. 112/2025 · Sita Devi", values: ["Civil Court", "Order", "Completed"], filter: "completed", tone: "gray" },
      ],
    },
  },
  Calendar: {
    description: "Review scheduled hearings, meetings and practice deadlines.",
    form: (onSaved) => <CalendarForm onSaved={onSaved} />,
    listing: {
      title: "Calendar events",
      summary: [
        { label: "This week", value: "18", detail: "scheduled events" },
        { label: "Court dates", value: "06", detail: "hearings and mentions" },
        { label: "Event types", value: "03", detail: "in the sample calendar" },
      ],
      columns: ["Event", "Date & time", "Related matter", "Location", "Type"],
      searchPlaceholder: "Search event, matter or location",
      filterLabel: "Event type",
      filters: [{ value: "all", label: "All events" }, { value: "hearing", label: "Hearings" }, { value: "meeting", label: "Meetings" }, { value: "deadline", label: "Deadlines" }],
      addLabel: "Add event",
      records: [
        { name: "Arguments", detail: "Court appearance", values: ["30 Dec · 10:30 AM", "C.C. 198/2024", "Civil Court", "Hearing"], filter: "hearing", tone: "gold" },
        { name: "Client consultation", detail: "Case preparation", values: ["30 Dec · 03:00 PM", "S.C. 245/2024", "Chamber 2", "Meeting"], filter: "meeting", tone: "green" },
        { name: "Reply filing deadline", detail: "Submit documents", values: ["02 Jan · 05:00 PM", "M.C. 67/2025", "District Court", "Deadline"], filter: "deadline", tone: "gray" },
      ],
    },
  },
  Reports: {
    description: "Review available practice summaries and report history.",
    form: (onSaved) => <ReportsForm onSaved={onSaved} />,
    listing: {
      title: "Reports",
      summary: [
        { label: "Report templates", value: "03", detail: "available to review" },
        { label: "Ready", value: "02", detail: "sample report records" },
        { label: "In progress", value: "01", detail: "draft report" },
      ],
      columns: ["Report", "Period", "Created", "Format", "Status"],
      searchPlaceholder: "Search reports by name or period",
      filterLabel: "Report status",
      filters: [{ value: "all", label: "All reports" }, { value: "ready", label: "Saved" }, { value: "draft", label: "Draft" }],
      addLabel: "Create report",
      records: [
        { name: "Monthly case summary", detail: "Case activity and status", values: ["Dec 2026", "29 Dec 2026", "PDF", "Ready"], filter: "ready", tone: "green" },
        { name: "Hearing register", detail: "Upcoming court schedule", values: ["Dec 2026 – Jan 2027", "28 Dec 2026", "CSV", "Ready"], filter: "ready", tone: "green" },
        { name: "Client directory", detail: "Client contact overview", values: ["All records", "—", "PDF", "Draft"], filter: "draft", tone: "gold" },
      ],
    },
  },
  Users: {
    description: "Review team members, roles and workspace access.",
    form: (onSaved) => <UsersForm onSaved={onSaved} />,
    listing: {
      title: "Workspace users",
      summary: [
        { label: "Team members", value: "03", detail: "sample workspace users" },
        { label: "Active", value: "02", detail: "currently enabled" },
        { label: "Invitations", value: "01", detail: "awaiting response" },
      ],
      columns: ["Team member", "Role", "Last active", "Access", "Status"],
      searchPlaceholder: "Search name, email or role",
      filterLabel: "User status",
      filters: [{ value: "all", label: "All users" }, { value: "active", label: "Active" }, { value: "pending", label: "Invitation pending" }, { value: "inactive", label: "Inactive" }],
      addLabel: "Add user",
      records: [
        { name: "Kaushal Raj Singh", detail: "kaushal.singh@firm.example", values: ["Super Admin", "Now", "Full access", "Active"], filter: "active", tone: "green" },
        { name: "Ananya Mehta", detail: "ananya.mehta@firm.example", values: ["Associate", "Today", "Standard", "Active"], filter: "active", tone: "green" },
        { name: "Rohit Sharma", detail: "rohit.sharma@firm.example", values: ["Court clerk", "—", "Limited", "Invitation pending"], filter: "pending", tone: "gold" },
      ],
    },
  },
  Settings: {
    description: "Review practice profile and workspace preferences.",
    form: (onSaved) => <SettingsForm onSaved={onSaved} />,
    listing: {
      title: "Practice settings",
      summary: [
        { label: "Setting groups", value: "03", detail: "practice preferences" },
        { label: "Configured", value: "02", detail: "ready for review" },
        { label: "Needs review", value: "01", detail: "notification settings" },
      ],
      columns: ["Setting", "Details", "Last updated", "Configuration", "Status"],
      searchPlaceholder: "Search practice settings",
      filterLabel: "Configuration",
      filters: [{ value: "all", label: "All settings" }, { value: "configured", label: "Configured" }, { value: "review", label: "Needs review" }],
      addLabel: "Edit settings",
      records: [
        { name: "Practice profile", detail: "Office contact and practice details", values: ["Advocate Case Manager", "29 Dec 2026", "Firm details", "Configured"], filter: "configured", tone: "green" },
        { name: "Regional preferences", detail: "Time zone and date format", values: ["Asia/Kolkata · DD-MM-YYYY", "29 Dec 2026", "Locale", "Configured"], filter: "configured", tone: "green" },
        { name: "Notifications", detail: "Hearing and deadline reminders", values: ["Email reminders", "—", "Preferences", "Needs review"], filter: "review", tone: "gold" },
      ],
    },
  },
};

const sectionIcons: Record<WorkspaceSection, IconName> = {
  Cases: "briefcase",
  Clients: "users",
  Hearings: "gavel",
  Calendar: "calendar",
  Reports: "chart",
  Users: "users",
  Settings: "settings",
};

function StatusPill({ tone, children }: { tone: WorkspaceRecord["tone"]; children: string }) {
  return <span className={`workspace-status workspace-status-${tone}`}><i />{children}</span>;
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function EmptyResults({ title = "No matching records", detail = "Try changing your search or filter." }: { title?: string; detail?: string }) {
  return <div className="workspace-empty-state"><Icon name="search" size={22} /><strong>{title}</strong><span>{detail}</span></div>;
}

function CaseRecords({ records }: { records: WorkspaceRecord[] }) {
  if (!records.length) return <EmptyResults />;
  return (
    <div className="workspace-case-register">
      <div className="workspace-register-caption"><span>MATTER REGISTER</span><span>Last updated 29 Dec 2026</span></div>
      <div className="workspace-table-scroll">
        <table className="workspace-table">
          <thead><tr><th>Case reference</th><th>Client</th><th>Court</th><th>Next hearing</th><th>Case status</th></tr></thead>
          <tbody>{records.map((record) => (
            <tr key={record.name}>
              <td className="workspace-record-primary"><span className="workspace-record-mark"><Icon name="folder" size={15} /></span><span><strong>{record.name}</strong><small>{record.detail}</small></span></td>
              {record.values.slice(0, -1).map((value, index) => <td key={`${record.name}-${index}`}>{value}</td>)}
              <td><StatusPill tone={record.tone}>{record.values[record.values.length - 1]}</StatusPill></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

function ClientRecords({ records }: { records: WorkspaceRecord[] }) {
  if (!records.length) return <EmptyResults />;
  return (
    <div className="workspace-client-grid">
      {records.map((record, index) => (
        <article className="workspace-client-card" key={record.name}>
          <div className="workspace-client-card-top">
            <span className={`workspace-client-avatar workspace-avatar-${index % 4}`}>{initials(record.name)}</span>
            <StatusPill tone={record.tone}>{record.values[record.values.length - 1]}</StatusPill>
          </div>
          <h3>{record.name}</h3>
          <p>{record.detail}</p>
          <div className="workspace-client-facts">
            <span><small>PHONE</small><strong>{record.values[0]}</strong></span>
            <span><small>MATTERS</small><strong>{record.values[1]}</strong></span>
          </div>
          <div className="workspace-client-card-foot"><span>Last activity</span><strong>{record.values[2]}</strong></div>
        </article>
      ))}
    </div>
  );
}

function HearingRecords({ records }: { records: WorkspaceRecord[] }) {
  if (!records.length) return <EmptyResults />;
  return (
    <div className="workspace-hearing-list">
      <div className="workspace-register-caption"><span>UPCOMING SCHEDULE</span><span>December 2026 – January 2027</span></div>
      {records.map((record, index) => {
        const [date, time] = record.name.split(" · ");
        return (
          <article className="workspace-hearing-row" key={record.name}>
            <div className="workspace-hearing-date"><small>{date?.split(" ")[1] ?? "DATE"}</small><strong>{date?.split(" ")[0] ?? "—"}</strong><span>{time ?? ""}</span></div>
            <span className={`workspace-hearing-rail workspace-hearing-rail-${index % 3}`} />
            <div className="workspace-hearing-copy"><strong>{record.detail}</strong><span>{record.values[0]} <i>·</i> {record.values[1]}</span></div>
            <StatusPill tone={record.tone}>{record.values[2]}</StatusPill>
          </article>
        );
      })}
    </div>
  );
}

function CalendarRecords({ records }: { records: WorkspaceRecord[] }) {
  if (!records.length) return <EmptyResults />;
  const days = [
    { day: "29", muted: true }, { day: "30", muted: true }, { day: "1" },
    { day: "2" }, { day: "3" }, { day: "4" }, { day: "5" },
    { day: "6" }, { day: "7" }, { day: "8" }, { day: "9" }, { day: "10" }, { day: "11" }, { day: "12" },
    { day: "13" }, { day: "14" }, { day: "15" }, { day: "16" }, { day: "17" }, { day: "18" }, { day: "19" },
    { day: "20" }, { day: "21" }, { day: "22" }, { day: "23" }, { day: "24" }, { day: "25" }, { day: "26" },
    { day: "27" }, { day: "28" }, { day: "29", active: true }, { day: "30", marked: true }, { day: "31", marked: true }, { day: "1", muted: true }, { day: "2", muted: true },
    { day: "3", muted: true }, { day: "4", muted: true }, { day: "5", muted: true }, { day: "6", muted: true }, { day: "7", muted: true }, { day: "8", muted: true }, { day: "9", muted: true },
  ];
  return (
    <div className="workspace-calendar-layout">
      <section className="workspace-month-card" aria-label="December 2026 calendar">
        <div className="workspace-month-heading"><span><small>MONTH VIEW</small><strong>December 2026</strong></span><span className="workspace-month-arrows"><button type="button" aria-label="Previous month">‹</button><button type="button" aria-label="Next month">›</button></span></div>
        <div className="workspace-month-grid">
          {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => <span className="workspace-month-weekday" key={`${day}-${index}`}>{day}</span>)}
          {days.map((date, index) => <span key={`${date.day}-${index}`} className={`workspace-month-day${date.muted ? " is-muted" : ""}${date.active ? " is-active" : ""}${date.marked ? " has-mark" : ""}`}>{date.day}</span>)}
        </div>
        <div className="workspace-month-legend"><span><i /> Hearing or event scheduled</span><span>All times in IST</span></div>
      </section>
      <section className="workspace-calendar-agenda">
        <div className="workspace-agenda-heading"><span><small>YOUR DIARY</small><strong>Upcoming events</strong></span><span>{records.length} shown</span></div>
        {records.map((record) => (
          <article className="workspace-agenda-item" key={record.name}>
            <span className={`workspace-agenda-dot agenda-${record.tone}`} />
            <div><strong>{record.name}</strong><small>{record.detail}</small><span>{record.values[0]} <i>·</i> {record.values[1]}</span></div>
            <span className="workspace-agenda-kind">{record.values[3]}</span>
          </article>
        ))}
      </section>
    </div>
  );
}

function ReportRecords({ records }: { records: WorkspaceRecord[] }) {
  if (!records.length) return <EmptyResults />;
  return (
    <div className="workspace-report-grid">
      {records.map((record, index) => (
        <article className="workspace-report-card" key={record.name}>
          <div className="workspace-report-card-top">
            <span className={`workspace-report-icon report-icon-${index % 3}`}><Icon name="document" size={19} /></span>
            <StatusPill tone={record.tone}>{record.values[3]}</StatusPill>
          </div>
          <h3>{record.name}</h3>
          <p>{record.detail}</p>
          <div className="workspace-report-meta"><span><small>PERIOD</small><strong>{record.values[0]}</strong></span><span><small>FORMAT</small><strong>{record.values[2]}</strong></span></div>
          <div className="workspace-report-foot"><span>Created {record.values[1]}</span><Icon name="chevron-right" size={16} /></div>
        </article>
      ))}
    </div>
  );
}

function UserRecords({ records, currentUserId, onEdit }: {
  records: WorkspaceRecord[];
  currentUserId: string;
  onEdit: (user: Record<string, unknown>) => void;
}) {
  if (!records.length) return <EmptyResults />;
  return (
    <div className="workspace-user-list">
      <div className="workspace-user-list-head"><span>TEAM MEMBER</span><span>ROLE &amp; ACCESS</span><span>LAST ACTIVE</span><span>STATUS</span><span>ACTIONS</span></div>
      {records.map((record, index) => (
        <article className="workspace-user-row" key={record.name}>
          <div className="workspace-user-identity"><span className={`workspace-user-avatar user-avatar-${index % 4}`}>{initials(record.name)}</span><span><strong>{record.name}</strong><small>{record.detail}</small></span></div>
          <div className="workspace-user-role"><strong>{record.values[0]}</strong><small>{record.values[2]}</small></div>
          <span className="workspace-user-last">{record.values[1]}</span>
          <StatusPill tone={record.tone}>{record.values[3]}</StatusPill>
          <div className="workspace-user-actions">
            {record.id !== currentUserId && record.source && (
              <button type="button" className="workspace-user-edit" onClick={() => {
                if (record.source) onEdit(record.source);
              }}>Edit user</button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

type UserActivityEvent = {
  id: string;
  actorName: string;
  resource: string;
  action: string;
  summary: string;
  changedFields: string[];
  createdAt: string;
};

function UserActivity({ refreshToken }: { refreshToken: number }) {
  const [events, setEvents] = useState<UserActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/audit", { cache: "no-store" })
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok) {
          throw new Error(isPlainRecord(result) && typeof result.error === "string" ? result.error : "Activity could not be loaded.");
        }
        if (!isPlainRecord(result) || !Array.isArray(result.items)) {
          throw new Error("The server returned an invalid activity response.");
        }
        return result.items.filter((item): item is Record<string, unknown> => isPlainRecord(item)).map((item) => ({
          id: textValue(item, "id"),
          actorName: textValue(item, "actorName", "Workspace user"),
          resource: textValue(item, "resource"),
          action: textValue(item, "action"),
          summary: textValue(item, "summary"),
          changedFields: Array.isArray(item.changedFields) ? item.changedFields.filter((field): field is string => typeof field === "string") : [],
          createdAt: textValue(item, "createdAt"),
        }));
      })
      .then((loadedEvents) => {
        if (active) {
          setEvents(loadedEvents);
          setError("");
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Activity could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [refreshToken]);

  return (
    <section className="workspace-user-activity" aria-label="Recent user activity">
      <div className="workspace-user-activity-heading">
        <div><span className="workspace-list-kicker">AUDIT HISTORY</span><h3>Recent activity</h3></div>
        <span>Last {events.length} events</span>
      </div>
      {loading ? (
        <p className="workspace-activity-empty">Loading activity history…</p>
      ) : error ? (
        <p className="workspace-activity-error" role="alert">{error}</p>
      ) : events.length === 0 ? (
        <p className="workspace-activity-empty">No activity recorded yet. User and workspace changes will appear here.</p>
      ) : (
        <div className="workspace-activity-list">
          {events.map((event) => (
            <article className="workspace-activity-row" key={event.id}>
              <span className={`workspace-activity-mark activity-${event.action}`} aria-hidden="true" />
              <div className="workspace-activity-main">
                <strong>{event.summary}</strong>
                <span><b>{event.actorName}</b> {event.action} · {readableValue(event.resource)}</span>
                {event.changedFields.length > 0 && <small>Changed: {event.changedFields.join(", ")}</small>}
              </div>
              <time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function SettingsRecords({ records }: { records: WorkspaceRecord[] }) {
  if (!records.length) return <EmptyResults />;
  return (
    <div className="workspace-settings-list">
      {records.map((record, index) => (
        <article className="workspace-setting-row" key={record.name}>
          <span className={`workspace-setting-icon setting-icon-${index % 3}`}><Icon name={index === 0 ? "briefcase" : index === 1 ? "settings" : "bell"} size={18} /></span>
          <span className="workspace-setting-copy"><strong>{record.name}</strong><small>{record.detail}</small></span>
          <span className="workspace-setting-detail"><small>{record.values[2]}</small><strong>{record.values[0]}</strong></span>
          <StatusPill tone={record.tone}>{record.values[3]}</StatusPill>
        </article>
      ))}
    </div>
  );
}

function SectionRecords({
  section,
  records,
  currentUserId,
  onEditUser,
}: {
  section: WorkspaceSection;
  records: WorkspaceRecord[];
  currentUserId: string;
  onEditUser: (user: Record<string, unknown>) => void;
}) {
  switch (section) {
    case "Cases": return <CaseRecords records={records} />;
    case "Clients": return <ClientRecords records={records} />;
    case "Hearings": return <HearingRecords records={records} />;
    case "Calendar": return <CalendarRecords records={records} />;
    case "Reports": return <ReportRecords records={records} />;
    case "Users": return <UserRecords records={records} currentUserId={currentUserId} onEdit={onEditUser} />;
    case "Settings": return <SettingsRecords records={records} />;
  }
}

function textValue(record: Record<string, unknown>, key: string, fallback = "") {
  const value = record[key];
  return typeof value === "string" ? value : fallback;
}

function displayDate(value: string) {
  if (!value) return "—";
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function readableValue(value: string) {
  if (!value) return "—";
  return value.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function recordsFromApi(section: WorkspaceSection, result: unknown): WorkspaceRecord[] {
  if (!isPlainRecord(result) || !Array.isArray(result.items) || !result.items.every(isPlainRecord)) {
    throw new Error("The server returned an invalid records response.");
  }

  return result.items.flatMap((record): WorkspaceRecord[] => {
    const updatedAt = textValue(record, "updatedAt");
    const updated = displayDate(updatedAt);
    const id = textValue(record, "id");
    const ownedByMe = record.ownedByMe === true;
    if (section === "Cases") {
      const status = textValue(record, "caseStatus", "active");
      return [{
        id,
        ownedByMe,
        name: textValue(record, "caseNumber", "Untitled case"),
        detail: textValue(record, "caseTitle", textValue(record, "client")),
        values: [textValue(record, "client", "—"), textValue(record, "court", "—"), displayDate(textValue(record, "nextHearingDate")), readableValue(status)],
        filter: status,
        tone: status === "active" ? "green" : status === "pending" ? "gold" : "gray",
        updatedAt,
      }];
    }
    if (section === "Clients") {
      const clientType = textValue(record, "clientType", "individual");
      const email = textValue(record, "clientEmail", "Email not added");
      return [{
        id,
        ownedByMe,
        name: textValue(record, "clientName", "Unnamed client"),
        detail: `${email} · ${readableValue(clientType)}`,
        values: [textValue(record, "clientPhone", "—"), "—", updated, "Active"],
        filter: clientType,
        tone: "green",
        updatedAt,
      }];
    }
    if (section === "Hearings") {
      const status = textValue(record, "status", "scheduled");
      return [{
        id,
        ownedByMe,
        name: `${displayDate(textValue(record, "hearingDate"))} · ${textValue(record, "hearingTime", "Time not set")}`,
        detail: `${textValue(record, "hearingCaseNumber", "Case not linked")} · ${textValue(record, "hearingClient", "Client not set")}`,
        values: [textValue(record, "hearingCourt", "—"), readableValue(textValue(record, "hearingPurpose", "hearing")), readableValue(status)],
        filter: status === "completed" ? "completed" : "upcoming",
        tone: status === "completed" ? "gray" : "gold",
        updatedAt,
      }];
    }
    if (section === "Calendar") {
      const type = textValue(record, "eventType", "other");
      return [{
        id,
        ownedByMe,
        name: textValue(record, "eventTitle", "Untitled event"),
        detail: textValue(record, "eventNotes", readableValue(type)),
        values: [`${displayDate(textValue(record, "eventDate"))} · ${textValue(record, "eventStart", "—")}`, textValue(record, "eventCase", "—"), textValue(record, "eventLocation", "—"), readableValue(type)],
        filter: type,
        tone: type === "hearing" ? "gold" : type === "meeting" ? "green" : "gray",
        updatedAt,
      }];
    }
    if (section === "Reports") {
      const kind = textValue(record, "reportType", "case-summary");
      const from = displayDate(textValue(record, "reportFrom"));
      const to = displayDate(textValue(record, "reportTo"));
      return [{
        id,
        ownedByMe,
        name: readableValue(kind),
        detail: "Saved report criteria",
        values: [`${from} – ${to}`, updated, readableValue(textValue(record, "reportFormat", "pdf")), "Saved"],
        filter: "ready",
        tone: "green",
        updatedAt,
      }];
    }
    if (section === "Users") {
      const active = record.active === true;
      const status = active ? "Active" : "Inactive";
      return [{
        id,
        ownedByMe,
        source: record,
        name: textValue(record, "name", "Workspace user"),
        detail: textValue(record, "email", "—"),
        values: [readableValue(textValue(record, "role", "staff")), "—", readableValue(textValue(record, "accessLevel", "associate")), status],
        filter: active ? "active" : "inactive",
        tone: active ? "green" : "gray",
        updatedAt,
      }];
    }

    const settings: WorkspaceRecord[] = [];
    const firmName = textValue(record, "firmName");
    const email = textValue(record, "firmEmail");
    if (firmName || email) {
      settings.push({ id, ownedByMe, name: "Practice profile", detail: "Office contact and practice details", values: [firmName || email, updated, "Firm details", "Configured"], filter: "configured", tone: "green", updatedAt });
    }
    const timezone = textValue(record, "timezone");
    const dateFormat = textValue(record, "dateFormat");
    if (timezone || dateFormat) {
      settings.push({ id, ownedByMe, name: "Regional preferences", detail: "Time zone and date format", values: [`${readableValue(timezone)} · ${readableValue(dateFormat)}`, updated, "Locale", "Configured"], filter: "configured", tone: "green", updatedAt });
    }
    if (["notifyHearing", "notifyDeadline", "notifyCaseUpdate", "notifyEmail"].some((key) => typeof record[key] === "boolean")) {
      settings.push({ id, ownedByMe, name: "Notifications", detail: "Hearing, deadline and case reminders", values: [record.notifyEmail === true ? "Email reminders enabled" : "Reminder preferences saved", updated, "Preferences", "Configured"], filter: "configured", tone: "green", updatedAt });
    }
    return settings;
  });
}

async function requestWorkspaceRecords(section: WorkspaceSection) {
  const response = await fetch(`/api/${section.toLowerCase()}`, { cache: "no-store" });
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }
  if (!response.ok) {
    const message = isPlainRecord(result) && typeof result.error === "string" ? result.error : "Unable to load records.";
    throw new Error(message);
  }
  return recordsFromApi(section, result);
}

export default function DashboardWorkspace({ section, user }: { section: WorkspaceSection; user: SessionUser }) {
  const content = sectionContent[section];
  const permissionPrefix = section === "Cases" || section === "Hearings"
    ? "cases"
    : section === "Clients"
      ? "clients"
      : section === "Reports"
        ? "reports"
        : section === "Calendar"
          ? "calendar"
          : "";
  const isAdmin = user.role === "admin" || user.accessLevel === "admin";
  const canAdd = isAdmin || (permissionPrefix
    ? user.permissions[`${permissionPrefix}Add`] === true
      || (user.permissions[`${permissionPrefix}Add`] === undefined && user.permissions[permissionPrefix] === true)
    : false);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<Record<string, unknown> | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [records, setRecords] = useState<WorkspaceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    requestWorkspaceRecords(section)
      .then((loadedRecords) => {
        if (!active) return;
        setRecords(loadedRecords);
        setConnected(true);
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setRecords([]);
        setConnected(false);
        setLoadError(error instanceof Error ? error.message : "Unable to load records.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [refreshKey, section]);

  const filteredRecords = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    return records.filter((record) => {
      const matchesSearch = !searchTerm || [record.name, record.detail, ...record.values].some((value) => value.toLowerCase().includes(searchTerm));
      const matchesFilter = filter === "all" || record.filter === filter;
      return matchesSearch && matchesFilter;
    });
  }, [filter, records, search]);

  const summary = [
    { label: "Saved records", value: String(records.length).padStart(2, "0"), detail: `in ${section.toLowerCase()}` },
    { label: "Current results", value: String(filteredRecords.length).padStart(2, "0"), detail: "matching this view" },
    { label: "Database", value: connected ? "Online" : loading ? "Checking" : "Offline", detail: "practice storage" },
  ];

  const refreshRecords = useCallback(() => {
    setLoading(true);
    setLoadError("");
    setRefreshKey((current) => current + 1);
  }, []);

  const handleSaved = () => {
    setShowForm(false);
    setEditingUser(null);
    refreshRecords();
  };

  return (
    <div className="workspace-view">
      <div className="workspace-page-heading">
        <div className="workspace-heading-copy">
          <div className="workspace-breadcrumb"><span>Advocate Case Manager</span><i>/</i><strong>{section}</strong></div>
          <h1>{section}</h1>
          <p>{content.description}</p>
        </div>
        <div className="workspace-heading-aside">
          <span className="workspace-heading-seal"><Icon name={sectionIcons[section]} size={25} /></span>
          <span className={`workspace-mode${connected ? " workspace-mode-connected" : ""}`}><i />{connected ? "DATABASE CONNECTED" : "DATABASE STATUS"}</span>
        </div>
      </div>
      <div className="workspace-summary" aria-label={`${section} overview`}>
        {summary.map((metric, index) => (
          <article className="workspace-summary-card" key={metric.label}>
            <span className={`workspace-summary-mark workspace-summary-mark-${index + 1}`}><Icon name={sectionIcons[section]} size={18} /></span>
            <div><small>{metric.label}</small><strong>{metric.value}</strong><span>{metric.detail}</span></div>
            <i aria-hidden="true" />
          </article>
        ))}
      </div>
      {showForm && canAdd && section === "Users" && editingUser
        ? <UserEditForm user={editingUser} onSaved={handleSaved} />
        : showForm && canAdd && content.form(handleSaved)}
      <section className={`panel workspace-list-panel workspace-list-${section.toLowerCase()}`}>
        <div className="workspace-list-heading">
          <div className="workspace-list-title">
            <span className="workspace-list-icon"><Icon name={sectionIcons[section]} size={19} /></span>
            <div>
              <span className="workspace-list-kicker">RECORDS &amp; ACTIVITY</span>
              <h2>{content.listing.title}</h2>
              <p>Showing {filteredRecords.length} of {records.length} records</p>
            </div>
          </div>
          {canAdd && (
            <button
              className="workspace-add-button"
              type="button"
              onClick={() => {
                if (showForm) {
                  setShowForm(false);
                  setEditingUser(null);
                } else {
                  setEditingUser(null);
                  setShowForm(true);
                }
              }}
              aria-expanded={showForm}
            >
              <Icon name={showForm ? "chevron-down" : "plus"} size={17} />
              {showForm ? "Close form" : content.listing.addLabel}
            </button>
          )}
        </div>
        <div className="workspace-list-toolbar">
          <label className="workspace-search">
            <Icon name="search" size={17} />
            <span className="workspace-sr-only">Search records</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={content.listing.searchPlaceholder} />
          </label>
          <label className="workspace-filter">
            <span>{content.listing.filterLabel}</span>
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              {content.listing.filters.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        </div>
        {loading ? (
          <div className="workspace-empty-state"><span className="workspace-loader" /><strong>Loading records</strong><span>Checking your practice database.</span></div>
        ) : loadError ? (
          <div className="workspace-api-error" role="alert">
            <Icon name="shield" size={21} />
            <span><strong>Records could not be loaded</strong><small>{loadError}</small></span>
            <button type="button" onClick={refreshRecords}>Try again</button>
          </div>
        ) : filteredRecords.length === 0 ? (
          <EmptyResults title={search || filter !== "all" ? "No matching records" : "No records yet"} detail={search || filter !== "all" ? "Try changing your search or filter." : `Add your first ${section.toLowerCase().replace(/s$/, "")} to this workspace.`} />
        ) : (
          <>
            <SectionRecords
              section={section}
              records={filteredRecords}
              currentUserId={user.id}
              onEditUser={(selectedUser) => {
                setEditingUser(selectedUser);
                setShowForm(true);
              }}
            />
            {section === "Users" && isAdmin && <UserActivity refreshToken={refreshKey} />}
          </>
        )}
        <div className="workspace-list-foot">
          <span>{connected ? "Records are saved to the practice MongoDB database." : "Records will appear here after the database is configured."}</span>
          <span>{filteredRecords.length} records</span>
        </div>
      </section>
    </div>
  );
}

export type { WorkspaceSection };
