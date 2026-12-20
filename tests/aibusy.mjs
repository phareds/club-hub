// The "AI is working" sign: shows while an AI request runs, says when it's done or stopped, then goes away.
// Run: node tests/aibusy.mjs <path to docs>
import { parseHTML } from "linkedom";
const root = process.argv[2];
const { window, document } = parseHTML("<!doctype html><html><body><main id=main></main></body></html>");
Object.assign(globalThis, { window, document, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} } });
const AI = await import(root + "/js/ai.js");
const errs = [], ok = (c, m) => { if (!c) errs.push("FAIL " + m); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sign = () => document.getElementById("ai-busy");
const text = () => sign()?.textContent.replace(/\s+/g, " ").trim() || "";
let fail = false;
AI.setDemoAI(async () => { await wait(1200); if (fail) throw new Error("no"); return "{}"; });
// 1. A request: the sign shows while it runs.
const p1 = AI.askAI({ system: "s", user: "u" });
await wait(50);
ok(sign() && sign().classList.contains("show"), "sign shows while the AI works");
ok(/is working/.test(text()) && /Sending your request/.test(text()), "says it's working: " + text());
ok(sign()?.getAttribute("role") === "status", "screen readers hear it");
await p1; await wait(20);
ok(/is done/.test(text()) && sign().classList.contains("done"), "says done: " + text());
await wait(2400);
ok(!sign().classList.contains("show"), "goes away after it's done");
// 2. Two at once: it stays until both finish.
const a = AI.askAI({ system: "s", user: "u" }); await wait(600);
const b = AI.askAI({ system: "s", user: "u" });
await a; await wait(20);
ok(/is working/.test(text()) && !sign().classList.contains("done"), "still working while the second runs: " + text());
await b; await wait(20);
ok(/is done/.test(text()), "done after both");
await wait(2400);
// 3. A failure says it stopped.
fail = true;
await AI.askAI({ system: "s", user: "u" }).catch(() => {});
await wait(20);
ok(/stopped/.test(text()) && sign().classList.contains("failed"), "says it stopped: " + text());
console.log(errs.length ? "aibusy FAIL" : "aibusy: all passed", "ERRORS", errs);
process.exit(errs.length ? 1 : 0);
