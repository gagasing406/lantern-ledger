#!/usr/bin/env node
// Attempt AWS Builder ID creation for the fleet email using a remote browser.
// S1 only drives the remote browser; page egress is from the sandbox.
import * as L from "/home/devmaster/src/wt-orchestrator-e2e-20261118/apps/repay-fleet/tools/rep_lib.mjs";
import fs from "node:fs";

const out = (x) => console.log(JSON.stringify(x, null, 2));
const red = (s) => String(s || "").replace(/[A-Za-z0-9_\-]{20,}/g, "***").replace(/\b[A-Z2-7]{16,}\b/g, "***");
const SIGNUP_URL = "https://signin.aws.amazon.com/signup?request_type=builderId";

async function facts(page, tag) {
  const f = await L.pageFacts(page);
  const o = { tag, url: f.url.replace(/\?.*/, ""), title: f.title, inputs: f.inputs.slice(0, 16), buttons: f.buttons.slice(0, 16), captcha: f.captcha, text: red(f.text) };
  out(o);
  return f;
}

(async () => {
  const inbox = await L.wmGet("f/repay_fleet/secrets/repay_fleet/human_rep/gagan_inbox_json");
  const email = inbox?.address;
  if (!email) { out({ ok: false, step: "config", error: "fleet inbox not found" }); process.exit(1); }
  const password = L.newPassword();
  const session = await L.openRemote(process.env.RB || "steel");
  if (!session.browser) { out({ ok: false, step: "browser", error: red(session.error) }); process.exit(1); }
  const ctx = session.browser.contexts()[0] || await session.browser.newContext();
  const page = ctx.pages()[0] || await ctx.newPage();
  try {
    await page.goto(SIGNUP_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(2500);
    let f = await facts(page, "landing");
    if (f.captcha && f.captcha.length) {
      out({ ok: false, step: "captcha", error: "captcha present on landing", provider: session.provider });
      return;
    }
    // Fill email with robust evaluate.
    await page.evaluate((em) => {
      const set = (el, v) => {
        if (!el) return;
        el.focus();
        const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        const desc = Object.getOwnPropertyDescriptor(proto, "value");
        if (desc && desc.set) desc.set.call(el, v); else el.value = v;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        el.blur();
      };
      set(document.querySelector('#email-address'), em);
      set(document.querySelector('input[type="email"]'), em);
      set(document.querySelector('input[name="email"]'), em);
    }, email);
    await page.waitForTimeout(800);
    f = await facts(page, "filled");
    if (f.captcha && f.captcha.length) {
      out({ ok: false, step: "captcha", error: "captcha present after fill", provider: session.provider });
      return;
    }
    // Click Continue with email.
    const clicked = await page.evaluate(() => {
      const re = /^\s*Continue with email\s*$/i;
      const el = [...document.querySelectorAll('button, a, input[type=submit]')].find(e => re.test((e.innerText || e.value || "").trim()));
      if (el) { el.click(); return (el.innerText || el.value || "").trim().slice(0, 40); }
      return null;
    });
    await page.waitForTimeout(3000);
    // Wait for navigation.
    try { await page.waitForLoadState("domcontentloaded", { timeout: 15000 }); } catch {}
    f = await facts(page, "after-submit");
    out({ ok: clicked ? true : false, step: "after-submit", clicked, email_used: email, provider: session.provider, blocked_by_captcha: !!(f.captcha && f.captcha.length) });
  } catch (e) {
    out({ ok: false, step: "error", error: red(e.message).slice(0, 300), provider: session.provider });
  } finally {
    try { await session.close(); } catch {}
  }
})();
