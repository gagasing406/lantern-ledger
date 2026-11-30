import { IdbStore } from "../../shared/src/idb-store.js";
import { validateImport, exportLedger, newUuid, statusOf, formatDue } from "../../shared/src/domain.js";
import { $, el, inputVal, setInputVal } from "../../shared/src/ui.js";
import { RELEASE_FIXTURES } from "../../shared/src/fixtures.js";
import type { Item, Ledger, Evidence } from "../../shared/src/domain.js";

const store = new IdbStore("release");
let ledger: Ledger = { defaultZone: "UTC", items: [] };

async function load() {
  ledger = await store.load(ledger.defaultZone);
  render();
}

function render() {
  const list = $("list") as HTMLUListElement;
  const filter = inputVal("filter").toLowerCase();
  list.innerHTML = "";
  const now = new Date().toISOString();
  const byTag: Record<string, Item[]> = {};
  const sorted = ledger.items.slice().sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  for (const item of sorted) {
    if (filter && !item.title.toLowerCase().includes(filter) && !item.tags.some(t => t.toLowerCase().includes(filter))) continue;
    for (const tag of item.tags) {
      if (!byTag[tag]) byTag[tag] = [];
      byTag[tag].push(item);
    }
  }
  const tags = Object.keys(byTag).sort();
  if (!tags.length) {
    list.appendChild(el("li", { class: "meta", text: "No items yet." }));
    return;
  }
  for (const tag of tags) {
    list.appendChild(el("li", {}, [el("strong", { text: tag.toUpperCase() })]));
    for (const item of byTag[tag]) {
      const status = statusOf(item, now);
      list.appendChild(el("li", { style: "padding-left:1rem" }, [
        el("strong", { text: item.title }),
        el("span", { class: `badge ${status}`, text: status }),
        el("div", { class: "meta", text: `Due: ${formatDue(item.dueAt, item.zone)} · ${item.zone}` }),
        item.evidence.length ? el("div", { class: "evidence" }, item.evidence.map(e => {
          if (e.url) {
            const a = el("a", { href: e.url, target: "_blank", rel: "noopener noreferrer", text: e.label });
            return el("span", {}, [a]);
          }
          return el("span", { text: e.label });
        })) : "",
        el("button", { type: "button", class: "danger small", text: "Delete", onclick: () => remove(item.id) }),
      ]));
    }
  }
}

async function addItem(e: Event) {
  e.preventDefault();
  const title = inputVal("title");
  if (!title) return;
  const local = inputVal("due");
  const zone = inputVal("zone") || ledger.defaultZone;
  const due = local ? new Date(local).toISOString() : new Date().toISOString();
  const tag = inputVal("tag") || "docs";
  const evidence: Evidence[] = [];
  const url = inputVal("evidence-url");
  if (url) evidence.push({ id: newUuid(), label: "Evidence", url });
  const item: Item = {
    id: newUuid(),
    title,
    detail: inputVal("detail"),
    dueAt: due,
    zone,
    tags: [tag],
    evidence,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  ledger.items.push(item);
  await store.save(ledger);
  setInputVal("title", "");
  setInputVal("detail", "");
  setInputVal("evidence-url", "");
  render();
}

async function remove(id: string) {
  ledger.items = ledger.items.filter(i => i.id !== id);
  await store.save(ledger);
  render();
}

async function exportData() {
  const blob = new Blob([exportLedger(ledger)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `lantern-ledger-release-${new Date().toISOString().slice(0, 10)}.json` });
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
    setStatus(`Imported ${r.ledger.items.length} item(s).`);
  } else {
    setStatus("Import failed:\n" + r.errors.map(e => `- ${e.field}: ${e.message}`).join("\n"));
  }
}

async function seed() {
  ledger = structuredClone(RELEASE_FIXTURES);
  await store.save(ledger);
  render();
  setStatus("Loaded release fixtures.");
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
