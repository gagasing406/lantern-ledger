#!/usr/bin/env node
// Submit Lantern Ledger to Kiroween Devpost using a Daytona sandbox browser.
// S1 only calls Daytona APIs; the actual browser egress is from the sandbox.
import fs from "node:fs";
import path from "node:path";

const out = (x) => console.log(JSON.stringify(x, null, 2));
const red = (s) => String(s || "").replace(/[A-Za-z0-9_\-]{20,}/g, "***").replace(/\b[A-Z2-7]{16,}\b/g, "***");

const DAYTONA_API = "https://app.daytona.io/api";
const DAYTONA_TOOLBOX = "https://proxy.app.daytona.io/toolbox";
const KEY = fs.readFileSync(path.join(process.cwd(), "../.secrets/daytona_key"), "utf8").trim();

function headers() {
  return { authorization: `Bearer ${KEY}`, "content-type": "application/json", accept: "application/json", "user-agent": "lantern-ledger-driver/1.0" };
}

async function api(method, p, body) {
  const r = await fetch(DAYTONA_API + p, { method, headers: headers(), body: body == null ? undefined : JSON.stringify(body) });
  const t = await r.text();
  let j = {}; try { j = JSON.parse(t); } catch { j = { raw: t }; }
  if (!r.ok) throw new Error(`${method} ${p} ${r.status}: ${t.slice(0, 240)}`);
  return j;
}

async function toolboxExec(id, command, timeout = 60) {
  const r = await fetch(`${DAYTONA_TOOLBOX}/${encodeURIComponent(id)}/process/execute`, { method: "POST", headers: headers(), body: JSON.stringify({ command: String(command).slice(0, 800), timeout }) });
  const t = await r.text();
  let j = {}; try { j = JSON.parse(t); } catch { j = { result: t }; };
  if (!r.ok) throw new Error(`exec ${r.status}: ${t.slice(0, 240)}`);
  return { exitCode: j.exitCode ?? j.exit_code ?? null, result: String(j.result || j.stdout || "").slice(0, 30000), stderr: String(j.stderr || "").slice(0, 5000) };
}

async function toolboxUpload(id, dest, content) {
  const url = `${DAYTONA_TOOLBOX}/${encodeURIComponent(id)}/files/upload?path=${encodeURIComponent(dest)}`;
  const fd = new FormData();
  const name = dest.split("/").pop();
  fd.append("file", new Blob([content]), name);
  const h = headers(); delete h["content-type"];
  const r = await fetch(url, { method: "POST", headers: h, body: fd });
  if (!r.ok) throw new Error(`upload ${r.status}: ${(await r.text()).slice(0, 160)}`);
  return { ok: true };
}

const PYTHON_SCRIPT = `#!/usr/bin/env python3
import json, os, sys, base64, traceback
from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

EMAIL = os.environ.get("DEVPOST_EMAIL", "")
PASSWORD = os.environ.get("DEVPOST_PASSWORD", "")
REPO_URL = "https://github.com/gagasing406/lantern-ledger"
DEMO_URL = "https://lantern-ledger-7ds.pages.dev/"

RESULT = {"ok": False, "steps": []}

def log(step, **kw):
    RESULT["steps"].append({"step": step, **kw})

def try_click(page, pattern, skip_sso=True, timeout=5000):
    try:
        sel = "button, input[type=submit], a"
        els = page.locator(sel).all()
        skip_re = "google|github|microsoft|apple|facebook|discord|twitter|linkedin|sso|continue with"
        for el in els:
            txt = (el.inner_text() or el.get_attribute("value") or "").strip().lower()
            if pattern.search(txt):
                if skip_sso and any(s in txt for s in skip_sso.split("|")):
                    continue
                el.click()
                return txt
    except Exception as e:
        return None
    return None

def safe_fill(page, sel, text):
    try:
        loc = page.locator(sel).first()
        if loc.count():
            loc.fill(text)
            return True
    except Exception:
        pass
    try:
        page.evaluate("([s,t])=>{const el=document.querySelector(s);if(!el)return;el.focus();const proto=el.tagName==='TEXTAREA'?window.HTMLTextAreaElement.prototype:window.HTMLInputElement.prototype;const desc=Object.getOwnPropertyDescriptor(proto,'value');if(desc&&desc.set)desc.set.call(el,t);else el.value=t;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.blur();}", [sel, text])
        return True
    except Exception:
        return False

def save_screenshot(page, name):
    try:
        p = f"/tmp/{name}.png"
        page.screenshot(path=p, type="png")
        with open(p, "rb") as f:
            b = f.read()
        return {"path": p, "bytes": len(b), "b64": base64.b64encode(b).decode()[:2000]}
    except Exception as e:
        return {"error": str(e)}

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        log("login-start", url="https://devpost.com/users/sign_in")
        page.goto("https://devpost.com/users/sign_in", wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(3000)
        log("login-page", title=page.title(), url=page.url)
        safe_fill(page, 'input[type="email"], input[name*="email"], input[id*="email"]', EMAIL)
        safe_fill(page, 'input[type="password"], input[name*="password"], input[id*="password"]', PASSWORD)
        page.wait_for_timeout(800)
        import re
        clicked = try_click(page, re.compile(r"sign\\s*in|log\\s*in"), timeout=5000)
        log("login-click", clicked=clicked)
        page.wait_for_timeout(5000)
        try:
            page.wait_for_load_state("domcontentloaded", timeout=15000)
        except PWTimeout:
            pass
        log("after-login", title=page.title(), url=page.url)
        if "/users/sign_in" in page.url:
            RESULT["ok"] = False
            RESULT["error"] = "login did not redirect"
            RESULT["screenshot"] = save_screenshot(page, "login")
            browser.close()
            print(json.dumps(RESULT))
            sys.exit(0)
        # Navigate to submission
        sub_url = "https://kiroween.devpost.com/submissions/new"
        log("submission-start", url=sub_url)
        page.goto(sub_url, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_timeout(3000)
        log("submission-page", title=page.title(), url=page.url)
        safe_fill(page, 'input[name*="name" i], input[id*="name" i], input[placeholder*="project name" i]', "Lantern Ledger")
        safe_fill(page, 'input[name*="tagline" i], input[id*="tagline" i], input[placeholder*="tagline" i]', "Local-first deadline and evidence tracker")
        safe_fill(page, 'textarea[name*="description" i], textarea[id*="description" i], textarea[placeholder*="description" i]', 
                  "Lantern Ledger is a local-first, browser-based deadline and evidence tracker. It demonstrates a shared TypeScript domain across two apps: household maintenance and open-source release prep. Data stays in the browser (IndexedDB) and is portable via deterministic JSON import/export.")
        safe_fill(page, 'input[name*="github" i], input[id*="github" i], input[placeholder*="github" i]', REPO_URL)
        safe_fill(page, 'input[name*="website" i], input[id*="website" i], input[name*="demo" i], input[placeholder*="website" i]', DEMO_URL)
        page.wait_for_timeout(1000)
        log("submission-filled", title=page.title(), url=page.url)
        clicked = try_click(page, re.compile(r"submit|save|next|continue"), skip_sso="", timeout=5000)
        log("submission-click", clicked=clicked)
        page.wait_for_timeout(5000)
        try:
            page.wait_for_load_state("domcontentloaded", timeout=15000)
        except PWTimeout:
            pass
        log("after-submit", title=page.title(), url=page.url)
        RESULT["ok"] = bool(clicked)
        RESULT["final_url"] = page.url
        RESULT["final_title"] = page.title()
        RESULT["screenshot"] = save_screenshot(page, "submit")
        browser.close()
except Exception as e:
    RESULT["ok"] = False
    RESULT["error"] = str(e)
    RESULT["trace"] = traceback.format_exc()

print(json.dumps(RESULT))
`;

async function main() {
  const loginRaw = fs.readFileSync(path.join(process.cwd(), "../.secrets/devpost_login.json"), "utf8");
  const login = JSON.parse(loginRaw);
  const email = login.email || "gagandeep.singh@agentfirstinbox.com";
  const password = String(login.password || "");
  if (!password) { out({ ok: false, error: "devpost password missing" }); process.exit(1); }

  let sandboxId = null;
  try {
    out({ step: "daytona-create" });
    const created = await api("POST", "/sandbox", { snapshot: "daytona-small", autoStopInterval: 5, labels: { fleet: "repay", purpose: "devpost-submit" } });
    sandboxId = created.id || created.sandboxId || created.sandbox_id;
    if (!sandboxId) throw new Error("no sandbox id");
    out({ step: "sandbox-created", sandbox_id_prefix: sandboxId.slice(0, 8) });

    // Wait for start
    let state = "";
    for (let i = 0; i < 30; i++) {
      const st = await api("GET", "/sandbox/" + encodeURIComponent(sandboxId));
      state = String(st.state || st.status || "").toLowerCase();
      if (["started", "running", "ready"].includes(state)) break;
      await new Promise(r => setTimeout(r, 2000));
    }
    if (!["started", "running", "ready"].includes(state)) throw new Error("sandbox start timeout: " + state);

    // Install playwright and chromium if needed
    out({ step: "ensure-deps" });
    const chromeCheck = await toolboxExec(sandboxId, "command -v chromium || command -v chromium-browser || command -v google-chrome || echo no-chrome", 20);
    if (chromeCheck.result.includes("no-chrome")) {
      out({ step: "install-chrome" });
      const inst = await toolboxExec(sandboxId, "export DEBIAN_FRONTEND=noninteractive; apt-get update -qq && apt-get install -y -qq chromium-browser chromium 2>/tmp/apt.log || true; python3 -m pip install --quiet playwright 2>/tmp/pip.log; python3 -m playwright install --with-deps chromium 2>/tmp/pw.log || true; echo done", 300);
      out({ step: "install-result", exit: inst.exitCode, result: red(inst.result).slice(0, 300) });
    } else {
      await toolboxExec(sandboxId, "python3 -m pip install --quiet playwright 2>/tmp/pip.log || true; python3 -m playwright install --with-deps chromium 2>/tmp/pw.log || true; echo done", 300);
    }

    // Upload env and script
    await toolboxUpload(sandboxId, "/tmp/devpost_env.json", JSON.stringify({ email, password }));
    await toolboxUpload(sandboxId, "/tmp/devpost_submit.py", PYTHON_SCRIPT);

    // Run
    out({ step: "run-submit" });
    const run = await toolboxExec(sandboxId, "python3 /tmp/devpost_submit.py", 240);
    const output = red(run.result).slice(0, 15000);
    out({ step: "run-done", exit: run.exitCode, output });
    try {
      const parsed = JSON.parse(run.result.split("\n").filter(l => l.trim().startsWith("{")).pop() || "{}");
      out({ ...parsed, sandbox_id_prefix: sandboxId.slice(0, 8), provider: "daytona" });
    } catch (e) {
      out({ ok: false, error: "could not parse output", raw: output.slice(0, 500) });
    }
  } catch (e) {
    out({ ok: false, error: red(e.message).slice(0, 300), provider: "daytona" });
  } finally {
    if (sandboxId) {
      try { await api("DELETE", "/sandbox/" + encodeURIComponent(sandboxId)); out({ step: "sandbox-deleted" }); }
      catch (e2) { out({ step: "sandbox-delete-error", error: red(e2.message).slice(0, 200) }); }
    }
  }
}

main();
