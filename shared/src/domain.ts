// Shared TypeScript domain for Lantern Ledger.
// Pure functions: no DOM, no network, no storage. Safe for Node/browser tests.

export type Evidence = {
  id: string;
  label: string;
  url?: string;
};

export type Item = {
  id: string;
  title: string;
  detail: string;
  dueAt: string; // ISO 8601 UTC
  zone: string; // IANA time zone, e.g. "America/Los_Angeles"
  tags: string[];
  evidence: Evidence[];
  createdAt: string;
  updatedAt: string;
};

export type Ledger = {
  defaultZone: string;
  items: Item[];
  exportedAt?: string;
};

export type ValidationError = { field: string; message: string };

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

export function newUuid(): string {
  // Simple RFC 4122 v4-like UUID without crypto dependency for shared tests.
  const hex = "0123456789abcdef";
  let s = "";
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) { s += "-"; continue; }
    const r = Math.floor(Math.random() * 16);
    // version nibble at position 14
    if (i === 14) { s += "4"; continue; }
    // variant nibble at position 19: 8, 9, a, b
    if (i === 19) { s += hex[(8 + Math.floor(Math.random() * 4))]; continue; }
    s += hex[r];
  }
  return s;
}

function validIsoTs(v: unknown): string | null {
  if (typeof v !== "string" || !v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function validZone(v: unknown): string | null {
  if (typeof v !== "string" || !v) return null;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: v });
    return v;
  } catch { return null; }
}

export function validateItem(input: unknown, existingIds?: Set<string>): { item?: Item; errors: ValidationError[] } {
  const errors: ValidationError[] = [];
  if (!input || typeof input !== "object") {
    return { errors: [{ field: "", message: "item must be an object" }] };
  }
  const src = input as Record<string, unknown>;

  const id = typeof src.id === "string" ? src.id.trim() : "";
  if (!id) errors.push({ field: "id", message: "id is required" });
  else if (!isUuid(id)) errors.push({ field: "id", message: "id must be a UUID" });
  else if (existingIds && existingIds.has(id)) errors.push({ field: "id", message: `duplicate id ${id}` });

  const title = typeof src.title === "string" ? src.title.trim() : "";
  if (!title) errors.push({ field: "title", message: "title is required" });
  else if (title.length > 200) errors.push({ field: "title", message: "title must be 200 chars or fewer" });

  const detail = typeof src.detail === "string" ? src.detail : "";
  if (detail.length > 2000) errors.push({ field: "detail", message: "detail must be 2000 chars or fewer" });

  const dueAt = validIsoTs(src.dueAt);
  if (!dueAt) errors.push({ field: "dueAt", message: "dueAt must be a valid ISO 8601 timestamp" });

  const zone = validZone(src.zone ?? "UTC") ?? "UTC";
  if (!validZone(src.zone)) errors.push({ field: "zone", message: "zone must be a valid IANA time zone" });

  const tags = Array.isArray(src.tags)
    ? src.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 20)
    : [];
  if (tags.some((t) => t.length > 40)) errors.push({ field: "tags", message: "each tag must be 40 chars or fewer" });

  const evidence: Evidence[] = [];
  if (src.evidence !== undefined && !Array.isArray(src.evidence)) {
    errors.push({ field: "evidence", message: "evidence must be an array" });
  } else if (Array.isArray(src.evidence)) {
    for (let i = 0; i < src.evidence.length; i++) {
      const e = src.evidence[i];
      if (!e || typeof e !== "object") { errors.push({ field: `evidence[${i}]`, message: "evidence entry must be an object" }); continue; }
      const eid = typeof (e as Record<string, unknown>).id === "string" ? String((e as Record<string, unknown>).id).trim() : "";
      const label = typeof (e as Record<string, unknown>).label === "string" ? String((e as Record<string, unknown>).label).trim() : "";
      const url = typeof (e as Record<string, unknown>).url === "string" ? String((e as Record<string, unknown>).url).trim() : undefined;
      if (!eid) errors.push({ field: `evidence[${i}].id`, message: "evidence id is required" });
      if (!label) errors.push({ field: `evidence[${i}].label`, message: "evidence label is required" });
      if (label.length > 100) errors.push({ field: `evidence[${i}].label`, message: "evidence label must be 100 chars or fewer" });
      if (url !== undefined && url.length > 1000) errors.push({ field: `evidence[${i}].url`, message: "evidence url must be 1000 chars or fewer" });
      if (eid && label) evidence.push({ id: eid, label, ...(url ? { url } : {}) });
    }
  }

  const now = new Date().toISOString();
  const createdAt = validIsoTs(src.createdAt) ?? now;
  const updatedAt = validIsoTs(src.updatedAt) ?? now;

  if (errors.length) return { errors };

  const item: Item = {
    id,
    title,
    detail,
    dueAt: dueAt as string,
    zone,
    tags,
    evidence,
    createdAt,
    updatedAt,
  };
  return { item, errors: [] };
}

export function validateImport(text: string): { ledger?: Ledger; errors: ValidationError[] } {
  let raw: unknown;
  try { raw = JSON.parse(text); }
  catch (e) { return { errors: [{ field: "", message: `invalid JSON: ${e}` }] }; }
  if (!raw || typeof raw !== "object") return { errors: [{ field: "", message: "root must be an object" }] };
  const root = raw as Record<string, unknown>;
  if (!Array.isArray(root.items)) return { errors: [{ field: "items", message: "items array is required" }] };

  const defaultZone = validZone(root.defaultZone) ?? "UTC";
  const seen = new Set<string>();
  const items: Item[] = [];
  const errors: ValidationError[] = [];

  for (let i = 0; i < root.items.length; i++) {
    const v = validateItem(root.items[i], seen);
    if (v.item) {
      items.push(v.item);
      seen.add(v.item.id);
    } else {
      for (const e of v.errors) errors.push({ field: `items[${i}].${e.field}`, message: e.message });
    }
  }

  if (errors.length) return { errors };
  return { ledger: { defaultZone, items, exportedAt: new Date().toISOString() }, errors: [] };
}

export function exportLedger(ledger: Ledger): string {
  const items = ledger.items
    .slice()
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt) || a.id.localeCompare(b.id))
    .map((item) => {
      const evidence = item.evidence
        .slice()
        .sort((a, b) => a.id.localeCompare(b.id))
        .map((e) => {
          const out: Record<string, string> = { id: e.id, label: e.label };
          if (e.url) out.url = e.url;
          return out;
        });
      // Build the object with a fixed key order for deterministic output.
      const out: Record<string, unknown> = {};
      out.id = item.id;
      out.title = item.title;
      out.detail = item.detail;
      out.dueAt = item.dueAt;
      out.zone = item.zone;
      out.tags = item.tags.slice().sort();
      out.evidence = evidence;
      out.createdAt = item.createdAt;
      out.updatedAt = item.updatedAt;
      return out;
    });
  const clone: Record<string, unknown> = {};
  clone.defaultZone = ledger.defaultZone;
  clone.items = items;
  clone.exportedAt = new Date().toISOString();
  return JSON.stringify(clone, null, 2);
}

export function statusOf(item: Item, nowIso?: string): "overdue" | "today" | "upcoming" | "done" {
  const now = new Date(nowIso ?? new Date().toISOString());
  const due = new Date(item.dueAt);
  const sameDay = (a: Date, b: Date) =>
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate();
  if (due < now && !sameDay(due, now)) return "overdue";
  if (sameDay(due, now)) return "today";
  return "upcoming";
}

export function formatDue(iso: string, zone: string): string {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(d);
  } catch { return iso; }
}
