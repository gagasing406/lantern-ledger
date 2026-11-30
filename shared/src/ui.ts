// Minimal shared DOM helpers for both Lantern Ledger apps.
// No framework; everything is typed and pure enough to unit-test indirectly.

export function $(id: string): HTMLElement | null { return document.getElementById(id); }

export function el(tag: keyof HTMLElementTagNameMap, attrs: Record<string, string | number | boolean | Function> = {}, children: (Node | string)[] = []): HTMLElement {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") { e.textContent = String(v); continue; }
    if (k === "html") { e.innerHTML = String(v); continue; }
    if (k.startsWith("on") && typeof v === "function") {
      const evt = k.slice(2).toLowerCase();
      e.addEventListener(evt, v as EventListener);
    } else if (typeof v === "boolean") {
      if (v) e.setAttribute(k, "");
    } else {
      e.setAttribute(k, String(v));
    }
  }
  for (const c of children) e.append(c);
  return e;
}

export function inputVal(id: string): string {
  const e = $(id) as HTMLInputElement | null;
  return e ? e.value.trim() : "";
}

export function setInputVal(id: string, value: string): void {
  const e = $(id) as HTMLInputElement | null;
  if (e) e.value = value;
}
