#!/usr/bin/env node
// Static build: compile TypeScript, copy HTML and shared assets into dist/.

import fs from "node:fs/promises";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const dist = path.join(root, "dist");

await fs.rm(dist, { recursive: true, force: true });
await fs.mkdir(dist, { recursive: true });

// Compile TypeScript.
execSync("npx tsc", { stdio: "inherit", cwd: root });

// Copy HTML entry points.
for (const app of ["household-maintenance", "release-prep"]) {
  const src = path.join(root, "apps", app, "index.html");
  const dst = path.join(dist, "apps", app, "index.html");
  await fs.mkdir(path.dirname(dst), { recursive: true });
  await fs.copyFile(src, dst);
}

// Add a root landing page.
const landing = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lantern Ledger</title>
<style>
body{font:18px/1.6 system-ui,sans-serif;max-width:720px;margin:4vh auto;padding:0 20px;background:#0f172a;color:#e2e8f0}
h1{font-size:2rem;margin-bottom:.3em;color:#38bdf8}
a{display:block;padding:1rem;margin:1rem 0;background:#1e293b;border:1px solid #334155;border-radius:8px;color:#7dd3fc;text-decoration:none}
a:hover,a:focus{background:#334155;outline:3px solid #38bdf8}
p{color:#94a3b8}
</style>
</head>
<body>
<h1>Lantern Ledger</h1>
<p>Local-first deadline and evidence tracker. Open either demo app:</p>
<a href="apps/household-maintenance/index.html">🏠 Household Maintenance</a>
<a href="apps/release-prep/index.html">🚀 Open-source Release Prep</a>
<p style="margin-top:2rem;font-size:.9rem">MIT · built for Kiroween Skeleton Crew · source on GitHub</p>
</body>
</html>`;
await fs.writeFile(path.join(dist, "index.html"), landing, "utf8");

console.log("Built dist/");
