// Create github.com/gagasing406/lantern-ledger via the GitHub web UI in a remote browser.
import fs from "node:fs";
import path from "node:path";
import { openRemote, wmGet } from "/home/devmaster/src/wt-orchestrator-e2e-20261118/apps/repay-fleet/tools/rep_lib.mjs";

const root = "f/repay_fleet/secrets/repay_fleet/human_rep";
const report = (x) => console.log(JSON.stringify(x));

async function wmSet(wpath, value, description) {
  const envTxt = fs.readFileSync(process.env.HOME + "/.config/ventureos/windmill.env", "utf8");
  const cfg = Object.fromEntries(envTxt.split("\n").filter(l => l.includes("=")).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
  }));
  const tok = cfg.WINDMILL_TOKEN || cfg.WM_REST_TOKEN || cfg.WM_TOKEN;
  const base = cfg.WINDMILL_URL.replace(/\/$/, "");
  const ws = cfg.WINDMILL_WORKSPACE || "intefusion";
  const WH = { Authorization: `Bearer ${tok}`, "content-type": "application/json" };
  const v = typeof value === "string" ? value : JSON.stringify(value);
  const ex = await fetch(`${base}/api/w/${ws}/variables/exists/${wpath}`, { headers: WH }).then(r => r.json()).catch(() => false);
  const r = ex
    ? await fetch(`${base}/api/w/${ws}/variables/update/${wpath}`, { method: "POST", headers: WH, body: JSON.stringify({ value: v }) })
    : await fetch(`${base}/api/w/${ws}/variables/create`, { method: "POST", headers: WH, body: JSON.stringify({ path: wpath, value: v, is_secret: true, description }) });
  return r.ok;
}

let session;
try {
  session = await openRemote("steel");
  if (!session.browser) throw new Error("REMOTE_UNAVAILABLE");
  const context = session.browser.contexts()[0] || await session.browser.newContext();
  const saved = await wmGet(`${root}/github_browser_state_json`);
  if (saved?.cookies) await context.addCookies(saved.cookies);
  const page = context.pages()[0] || await context.newPage();

  await page.goto("https://github.com/new", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(3000);

  const nameInput = page.locator("#repository-name-input");
  if (await nameInput.count() === 0) {
    report({ step: "name-input-missing", url: page.url(), title: await page.title() });
    throw new Error("NAME_INPUT_MISSING");
  }
  await nameInput.first().fill("lantern-ledger");
  await page.waitForTimeout(800);

  const descInput = page.locator('input[name="Description"]');
  if (await descInput.count()) await descInput.first().fill("Local-first deadline and evidence tracker (Kiroween Skeleton Crew)");

  // Visibility is Public by default; re-check the radio just in case.
  const publicRadio = page.locator('input[type=radio][value="public"]').or(page.locator('input#repository_visibility_public'));
  if (await publicRadio.count()) await publicRadio.first().check();

  // Open license dropdown and pick MIT.
  const licenseBtn = page.locator('#_r_11_');
  if (await licenseBtn.count()) {
    await licenseBtn.first().click();
    await page.waitForTimeout(800);
    const mit = page.locator('text=MIT License');
    if (await mit.count()) await mit.first().click();
    await page.waitForTimeout(500);
  }

  const submit = page.locator('button:has-text("Create repository")');
  if (await submit.count() === 0) {
    report({ step: "submit-missing", url: page.url(), title: await page.title() });
    throw new Error("SUBMIT_MISSING");
  }
  await submit.first().click();
  await page.waitForTimeout(6000);

  const url = page.url();
  const title = await page.title().catch(() => "");
  const shot = `/tmp/opencode/lantern-ledger-repo.png`;
  try {
    await fs.promises.mkdir(path.dirname(shot), { recursive: true });
    await page.screenshot({ path: shot, fullPage: true });
  } catch {}

  await wmSet(`${root}/github_browser_state_json`, await context.storageState(), "lantern-ledger repo creation session");

  report({ step: "done", url, title, screenshot: shot });
} catch (e) {
  report({ step: "error", error: String(e.message || e).replace(/\s+/g, " ").slice(0, 200) });
} finally {
  if (session?.close) await session.close().catch(() => {});
}
