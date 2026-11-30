import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateItem, validateImport, exportLedger, statusOf, formatDue, newUuid, isUuid } from "../../dist/shared/src/domain.js";

const goodItem = {
  id: newUuid(),
  title: "Sample task",
  detail: "details",
  dueAt: new Date("2026-12-01T12:00:00Z").toISOString(),
  zone: "UTC",
  tags: ["a", "b"],
  evidence: [{ id: newUuid(), label: "photo", url: "https://example.com/p.jpg" }],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("domain validation", () => {
  it("accepts a valid item", () => {
    const r = validateItem(goodItem);
    assert.ok(r.item);
    assert.equal(r.errors.length, 0);
  });

  it("rejects missing title", () => {
    const r = validateItem({ ...goodItem, title: "  " });
    assert.equal(r.item, undefined);
    assert.ok(r.errors.some((e) => e.field === "title"));
  });

  it("rejects bad dueAt", () => {
    const r = validateItem({ ...goodItem, dueAt: "not-a-date" });
    assert.equal(r.item, undefined);
    assert.ok(r.errors.some((e) => e.field === "dueAt"));
  });

  it("rejects bad time zone", () => {
    const r = validateItem({ ...goodItem, zone: "Mars/Station" });
    assert.equal(r.item, undefined);
    assert.ok(r.errors.some((e) => e.field === "zone"));
  });

  it("rejects duplicate ids", () => {
    const id = newUuid();
    const a = { ...goodItem, id };
    const b = { ...goodItem, id };
    const seen = new Set();
    const ra = validateItem(a, seen);
    assert.ok(ra.item);
    seen.add(id);
    const rb = validateItem(b, seen);
    assert.equal(rb.item, undefined);
    assert.ok(rb.errors.some((e) => e.field === "id" && /duplicate/i.test(e.message)));
  });

  it("rejects evidence that is not an array", () => {
    const r = validateItem({ ...goodItem, evidence: "oops" });
    assert.equal(r.item, undefined);
    assert.ok(r.errors.some((e) => e.field === "evidence"));
  });
});

describe("import / export round trip", () => {
  it("exports deterministically and re-imports", () => {
    const ledger = { defaultZone: "America/New_York", items: [goodItem] };
    const json = exportLedger(ledger);
    const back = validateImport(json);
    assert.ok(back.ledger, back.errors.map((e) => `${e.field}: ${e.message}`).join("; "));
    assert.equal(back.ledger.items.length, 1);
    assert.equal(back.ledger.items[0].id, goodItem.id);
    assert.equal(back.ledger.items[0].title, goodItem.title);
    assert.equal(back.ledger.items[0].dueAt, goodItem.dueAt);
    assert.deepEqual(back.ledger.items[0].tags, ["a", "b"]);
  });

  it("rejects invalid JSON", () => {
    const r = validateImport("{ broken");
    assert.equal(r.ledger, undefined);
    assert.ok(r.errors.length > 0);
  });

  it("rejects missing items array", () => {
    const r = validateImport('{"defaultZone":"UTC"}');
    assert.equal(r.ledger, undefined);
    assert.ok(r.errors.some((e) => e.field === "items"));
  });

  it("rejects duplicate ids in import", () => {
    const id = newUuid();
    const json = JSON.stringify({ defaultZone: "UTC", items: [{ ...goodItem, id }, { ...goodItem, id }] });
    const r = validateImport(json);
    assert.equal(r.ledger, undefined);
    assert.ok(r.errors.some((e) => /duplicate/i.test(e.message)));
  });

  it("round-trips time-zone boundaries", () => {
    const iso = "2026-12-31T23:59:00-10:00";
    const item = { ...goodItem, dueAt: iso, zone: "Pacific/Honolulu" };
    const ledger = { defaultZone: "Pacific/Honolulu", items: [item] };
    const json = exportLedger(ledger);
    const back = validateImport(json);
    assert.ok(back.ledger);
    assert.equal(back.ledger.items[0].zone, "Pacific/Honolulu");
    // Should preserve the instant.
    assert.equal(new Date(back.ledger.items[0].dueAt).toISOString(), new Date(iso).toISOString());
  });
});

describe("status helpers", () => {
  it("marks past dates overdue", () => {
    const item = { ...goodItem, dueAt: "2020-01-01T00:00:00Z" };
    assert.equal(statusOf(item, "2025-01-01T00:00:00Z"), "overdue");
  });

  it("marks same-day as today", () => {
    const item = { ...goodItem, dueAt: "2025-01-15T23:59:00Z" };
    assert.equal(statusOf(item, "2025-01-15T08:00:00Z"), "today");
  });

  it("formats due date with zone", () => {
    const s = formatDue("2026-06-15T18:00:00Z", "America/New_York");
    assert.ok(s.includes("Jun"));
    assert.ok(s.includes("2026"));
  });
});

describe("uuid helper", () => {
  it("newUuid produces valid uuids", () => {
    for (let i = 0; i < 20; i++) assert.ok(isUuid(newUuid()));
  });
});
