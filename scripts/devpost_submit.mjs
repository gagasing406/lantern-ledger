#!/usr/bin/env node
// Attempt Kiroween Devpost submission via remote browser.
// S1 only drives the browser; page egress is from the remote sandbox.
import * as L from "/home/devmaster/src/wt-orchestrator-e2e-20261118/apps/repay-fleet/tools/rep_lib.mjs";

const out = (x) => console.log(JSON.stringify(x, null, 2));
const red = (s) => String(s || "").replace(/[A-Za-z0-9_\-]{20,}/g, "***").replace(/\b[A-Z2-7]{16,}\b/g, "***");
const HACKATHON = "https://kiroween.devpost.com";
const LOGIN_URL = HACKATHON + "/users/sign_in";
const NEW_SUB_URL = HACKATHON + "/submissions/new";

async function facts(page, tag) {
  const f = await L.pageFacts(page);
  const o = { tag, url: f.url.replace(/\?.*/, ""), title: f.title, inputs: f.inputs.slice(0, 20), buttons: f.buttons.slice(0, 20), captcha: f.captcha, text: red(f.text) };
  out(o);
  return f;
}

async function fill(page, sel, text) {
  try {
    const loc = page.locator(sel).first();
    if (await loc.count()) await loc.fill(text);
    else {
      await page.evaluate((s, t) => {
        const el = document.querySelector(s);
        if (!el) return;
        el.focus();
        const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        const desc = Object.getOwnPropertyDescriptor(proto, "value");
        if (desc && desc.set) desc.set.call(el, t); else el.value = t;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        el.blur();
      }, sel, text);
    }
  } catch (e) { out({ step: "fill-error", selector: sel, error: red(e.message) }); }
}

(async () => {
  const login = await L.wmGet("f/repay_fleet/secrets/repay_fleet/human_rep/devpost_login_json");
  if (!login?.password) { out({ ok: false, step: "config", error: "devpost login missing" }); process.exit(1); }
  const email = login.email || "gagandeep.singh@agentfirstinbox.com";
  const password = login.password;
  const session = await L.openRemote(process.env.RB || "steel");
  if (!session.browser) { out({ ok: false, step: "browser", error: red(session.error) }); process.exit(1); }
  const ctx = session.browser.contexts()[0] || await session.browser.newContext();
  const page = ctx.pages()[0] || await ctx.newPage();
  try {
    // 1. Login
    await page.goto(LOGIN_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(2500);
    let f = await facts(page, "login-page");
    if (f.captcha && f.captcha.length) {
      out({ ok: false, step: "captcha", stage: "login", provider: session.provider });
      return;
    }
    await fill(page, 'input[type="email"], input[name*="email"], input[id*="email"]', email);
    await fill(page, 'input[type="password"], input[name*="password"], input[id*="password"]', password);
    await page.waitForTimeout(500);
    const clickedLogin = await page.evaluate(() => {
      const re = /sign\s*in|log\s*in/i;
      const el = [...document.querySelectorAll('button, input[type=submit], a')].find(e => re.test((e.innerText || e.value || "").trim()));
      if (el) { el.click(); return (el.innerText || el.value || "").trim().slice(0, 40); }
      return null;
    });
    await page.waitForTimeout(4000);
    try { await page.waitForLoadState("domcontentloaded", { timeout: 15000 }); } catch {}
    f = await facts(page, "after-login");
    if (f.url.includes("/users/sign_in")) {
      out({ ok: false, step: "login", error: "still on login page", provider: session.provider });
      return;
    }
    // 2. Open submission form
    await page.goto(NEW_SUB_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(3000);
    f = await facts(page, "submission-form");
    if (f.captcha && f.captcha.length) {
      out({ ok: false, step: "captcha", stage: "submission", provider: session.provider });
      return;
    }
    // Fill known fields. Devpost forms change; this is best-effort.
    await fill(page, 'input[name*="name" i], input[id*="name" i], input[placeholder*="project name" i]', "Lantern Ledger");
    await fill(page, 'input[name*="tagline" i], input[id*="tagline" i], input[placeholder*="tagline" i]', "Local-first deadline and evidence tracker");
    await fill(page, 'textarea[name*="description" i], textarea[id*="description" i], textarea[placeholder*="description" i]', "Lantern Ledger is a local-first, browser-based deadline and evidence tracker. It demonstrates a shared TypeScript domain across two apps: household maintenance and open-source release prep. Data stays in the browser (IndexedDB) and is portable via deterministic JSON import/export.");
    // URLs
    const repoUrl = "https://github.com/gagasing406/lantern-ledger";
    const demoUrl = "https://lantern-ledger-7ds.pages.dev/";
    await fill(page, 'input[name*="github" i], input[id*="github" i], input[placeholder*="github" i]', repoUrl);
    await fill(page, 'input[name*="website" i], input[id*="website" i], input[name*="demo" i], input[placeholder*="website" i]', demoUrl);
    await page.waitForTimeout(1000);
    f = await facts(page, "filled-submission");
    // Try to submit / save.
    const submitClicked = await page.evaluate(() => {
      const re = /submit|save|next|continue/i;
      const el = [...document.querySelectorAll('button, input[type=submit]')].find(e => re.test((e.innerText || e.value || "").trim()));
      if (el) { el.click(); return (el.innerText || el.value || "").trim().slice(0, 40); }
      return null;
    });
    await page.waitForTimeout(5000);
    try { await page.waitForLoadState("domcontentloaded", { timeout: 15000 }); } catch {}
    f = await facts(page, "after-submit");
    out({ ok: submitClicked ? true : false, step: "after-submit", submitClicked, email_used: email, provider: session.provider, final_url: f.url, captcha: f.captcha });
  } catch (e) {
    out({ ok: false, step: "error", error: red(e.message).slice(0, 300), provider: session.provider });
  } finally {
    try { await session.close(); } catch {}
  }
})();
