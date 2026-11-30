// Fetch GitHub PAT from Windmill and run `gh api` without printing the token.
// Usage: node scripts/windmill_gh.mjs [gh api args...]
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const envTxt = fs.readFileSync(process.env.HOME + "/.config/ventureos/windmill.env", "utf8");
const cfg = Object.fromEntries(envTxt.split("\n").filter(l => l.includes("=")).map((l) => {
  const i = l.indexOf("=");
  return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
}));
const tok = cfg.WINDMILL_TOKEN || cfg.WM_REST_TOKEN || cfg.WM_TOKEN;
const base = cfg.WINDMILL_URL.replace(/\/$/, "");
const ws = cfg.WINDMILL_WORKSPACE || "intefusion";
const path = "f/repay_fleet/secrets/repay_fleet/human_rep/github_pat_txt";
const r = await fetch(`${base}/api/w/${ws}/variables/get_value/${path}`, {
  headers: { Authorization: `Bearer ${tok}` },
});
if (!r.ok) throw new Error(`windmill: ${r.status}`);
const raw = await r.text();
let v;
try { v = JSON.parse(raw); } catch { v = raw; }
if (v && typeof v === "object" && "value" in v) v = v.value;
const pat = typeof v === "string" ? v.trim() : String(v.value || "").trim();
if (!pat) { console.error("pat type:", typeof v); throw new Error("empty pat"); }

const args = process.argv.slice(2);
const out = execFileSync("gh", args, {
  env: { ...process.env, GH_TOKEN: pat, GH_HOST: "github.com" },
  encoding: "utf8",
  stdio: ["inherit", "pipe", "pipe"],
});
console.log(out.split(pat).join("***"));
