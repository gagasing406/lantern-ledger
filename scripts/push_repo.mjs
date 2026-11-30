// Clone gagasing406/lantern-ledger, copy the local project, commit and push.
// Never prints credentials.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { wmGet } from "/home/devmaster/src/wt-orchestrator-e2e-20261118/apps/repay-fleet/tools/rep_lib.mjs";

const root = "f/repay_fleet/secrets/repay_fleet/human_rep";

const envTxt = fs.readFileSync(process.env.HOME + "/.config/ventureos/windmill.env", "utf8");
const cfg = Object.fromEntries(envTxt.split("\n").filter(l => l.includes("=")).map((l) => {
  const i = l.indexOf("=");
  return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
}));
const tok = cfg.WINDMILL_TOKEN || cfg.WM_REST_TOKEN || cfg.WM_TOKEN;
const base = cfg.WINDMILL_URL.replace(/\/$/, "");
const ws = cfg.WINDMILL_WORKSPACE || "intefusion";

async function secretText(p) {
  const r = await fetch(`${base}/api/w/${ws}/variables/get_value/${p}`, { headers: { Authorization: `Bearer ${tok}` } });
  if (!r.ok) throw new Error(`windmill: ${r.status}`);
  const raw = await r.text();
  let v; try { v = JSON.parse(raw); } catch { v = raw; }
  if (v && typeof v === "object" && "value" in v) v = v.value;
  if (typeof v === "string") return v.trim();
  return String(v.value || "").trim();
}

async function secretJson(p) {
  const s = await secretText(p);
  try { return JSON.parse(s); } catch { return {}; }
}

const pat = await secretText(`${root}/github_pat_txt`);
const inbox = await secretJson(`${root}/gagan_inbox_json`);
const email = inbox.email || "gagandeep.singh@agentfirstinbox.com";
if (!pat) throw new Error("empty pat");

const repoUrl = `https://gagasing406:${pat}@github.com/gagasing406/lantern-ledger.git`;
const cloneDir = "/tmp/opencode/lantern-ledger-clone";

// Remove previous clone.
if (fs.existsSync(cloneDir)) fs.rmSync(cloneDir, { recursive: true, force: true });

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: "utf8", stdio: "pipe", ...opts });

run("git", ["clone", repoUrl, cloneDir]);

const source = "/home/devmaster/work/kiroween/lantern-ledger";
const filesToCopy = [
  "package.json", "tsconfig.json", "README.md", "LICENSE",
  "shared", "apps", "scripts", ".kiro"
];
for (const f of filesToCopy) {
  const src = path.join(source, f);
  const dst = path.join(cloneDir, f);
  if (!fs.existsSync(src)) continue;
  if (fs.statSync(src).isDirectory()) {
    fs.rmSync(dst, { recursive: true, force: true });
    fs.cpSync(src, dst, { recursive: true, filter: (s) => !path.basename(s).startsWith(".") || path.basename(s) === ".kiro" });
  } else {
    fs.copyFileSync(src, dst);
  }
}

// Avoid pushing node_modules or dist.
const gitignore = `node_modules/\ndist/\n.DS_Store\n*.log\n`;
fs.writeFileSync(path.join(cloneDir, ".gitignore"), gitignore, "utf8");

run("git", ["-C", cloneDir, "config", "user.name", "Gagandeep Singh"]);
run("git", ["-C", cloneDir, "config", "user.email", email]);
run("git", ["-C", cloneDir, "add", "."]);
const status = run("git", ["-C", cloneDir, "status", "--short"]);
if (!status.trim()) {
  console.log(JSON.stringify({ ok: true, note: "no changes" }));
  process.exit(0);
}
run("git", ["-C", cloneDir, "commit", "-m", "Initial Lantern Ledger source: shared domain, two apps, tests, README, .kiro specs"]);
const pushOut = run("git", ["-C", cloneDir, "push", "origin", "main"]);
const sha = run("git", ["-C", cloneDir, "rev-parse", "HEAD"]).trim();
console.log(JSON.stringify({ ok: true, sha, push: pushOut.split(pat).join("***").slice(0, 200) }));
