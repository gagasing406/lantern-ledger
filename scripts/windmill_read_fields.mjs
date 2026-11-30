// Read a Windmill secret object and print only its keys (never values).
import fs from "node:fs";
const envTxt = fs.readFileSync(process.env.HOME + "/.config/ventureos/windmill.env", "utf8");
const cfg = Object.fromEntries(envTxt.split("\n").filter(l => l.includes("=")).map((l) => {
  const i = l.indexOf("=");
  return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
}));
const tok = cfg.WINDMILL_TOKEN || cfg.WM_REST_TOKEN || cfg.WM_TOKEN;
const base = cfg.WINDMILL_URL.replace(/\/$/, "");
const ws = cfg.WINDMILL_WORKSPACE || "intefusion";
const path = process.argv[2];
const r = await fetch(`${base}/api/w/${ws}/variables/get_value/${path}`, { headers: { Authorization: `Bearer ${tok}` } });
if (!r.ok) throw new Error(`windmill: ${r.status}`);
const raw = await r.text();
let v;
try { v = JSON.parse(raw); } catch { v = raw; }
if (v && typeof v === "object" && "value" in v) v = v.value;
if (typeof v === "string") { try { v = JSON.parse(v); } catch {} }
console.log("type:", typeof v);
if (v && typeof v === "object") console.log("keys:", Object.keys(v).join(", "));
else console.log("has value:", !!v);
