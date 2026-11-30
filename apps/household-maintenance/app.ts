import { IdbStore } from "../../shared/src/idb-store.js";
import { validateImport, exportLedger, newUuid, statusOf, formatDue } from "../../shared/src/domain.js";
import { $, el, inputVal, setInputVal } from "../../shared/src/ui.js";
import { HOUSEHOLD_FIXTURES } from "../../shared/src/fixtures.js";
import type { Item, Ledger } from "../../shared/src/domain.js";

const store = new IdbStore("household");
let ledger: Ledger = { defaultZone: "America/Los_Angeles", items: [] };

async function load() {
  ledger = await store.load(ledger.defaultZone);
  render();
}

function render() {
  const list = $("list") as HTMLUListElement;
  const filter = inputVal("filter").toLowerCase();
  list.innerHTML = "";
  const now = new Date().toISOString();
  const sorted = ledger.items.slice().sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  for (const item of sorted) {
    if (filter && !item.title.toLowerCase().includes(filter) && !item.tags.some(t => t.toLowerCase().includes(filter))) continue;
    const status = statusOf(item, now);
    const li = el("li", {}, [
      el("strong", { text: item.title }),
      el("span", { class: `badge ${status}`, text: status }),
      el("div", { class: "meta", text: `Due: ${formatDue(item.dueAt, item.zone)} · ${item.zone}` }),
      item.detail ? el("div", { class: "meta", text: item.detail }) : "",
      item.tags.length ? el("div", { class: "meta", text: `Tags: ${item.tags.join(", ")}` }) : "",
      item.evidence.length ? el("div", { class: "evidence" }, item.evidence.map(e => {
        if (e.url) {
          const a = el("a", { href: e.url, target: "_blank", rel: "noopener noreferrer", text: e.label });
          return el("span", {}, [a]);
        }
        return el("span", { text: e.label });
      })) : "",
      el("button", { type: "button", class: "danger small", text: "Delete", onclick: () => remove(item.id) }),
    ]);
    list.appendChild(li);
  }
  if (!list.children.length) {
    list.appendChild(el("li", { class: "meta", text: "No tasks yet." }));
  }
}

async function addItem(e: Event) {
  e.preventDefault();
  const title = inputVal("title");
  if (!title) return;
  const local = inputVal("due");
  const zone = inputVal("zone") || ledger.defaultZone;
  const due = local ? new Date(local).toISOString() : new Date().toISOString();
  const tags = inputVal("tags").split(",").map(t => t.trim()).filter(Boolean);
  const item: Item = {
    id: newUuid(),
    title,
    detail: inputVal("detail"),
    dueAt: due,
    zone,
    tags,
    evidence: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  ledger.items.push(item);
  await store.save(ledger);
  setInputVal("title", "");
  setInputVal("detail", "");
  setInputVal("tags", "");
  render();
}

async function remove(id: string) {
  ledger.items = ledger.items.filter(i => i.id !== id);
  await store.save(ledger);
  render();
}

async function exportData() {
  const blob = new Blob([exportLedger(ledger)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `lantern-ledger-household-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
  URL.revokeObjectURL(a.getAttribute("href") || "");
  setStatus("Exported.");
}

async function importData(file: File) {
  const text = await file.text();
  const r = validateImport(text);
  if (r.ledger) {
    ledger = r.ledger;
    await store.save(ledger);
    render();
    setStatus(`Imported ${r.ledger.items.length} task(s).`);
  } else {
    setStatus("Import failed:\n" + r.errors.map(e => `- ${e.field}: ${e.message}`).join("\n"));
  }
}

async function seed() {
  ledger = structuredClone(HOUSEHOLD_FIXTURES);
  await store.save(ledger);
  render();
  setStatus("Loaded household fixtures.");
}

async function clear() {
  await store.clear();
  ledger = { defaultZone: ledger.defaultZone, items: [] };
  render();
  setStatus("Cleared local data.");
}

function setStatus(msg: string) {
  const s = $("io-status");
  if (s) s.textContent = msg;
}

$("add-form")?.addEventListener("submit", addItem);
$("export-btn")?.addEventListener("click", exportData);
$("seed-btn")?.addEventListener("click", seed);
$("clear-btn")?.addEventListener("click", clear);
$("filter")?.addEventListener("input", render);
$("import-file")?.addEventListener("change", (e) => {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (f) importData(f);
});

load().catch(console.error);
