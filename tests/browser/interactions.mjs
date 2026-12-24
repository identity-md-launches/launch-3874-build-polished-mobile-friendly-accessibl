// Drives the built export (dist/) in Chromium, or WebKit with BROWSER=webkit, at a gateway-style subpath and checks the primary flows.
// Needs Playwright, which is not a project dependency:
//   npm install --prefix /some/dir playwright && /some/dir/node_modules/.bin/playwright install chromium
//   PLAYWRIGHT_MODULE=/some/dir/node_modules/playwright/index.mjs npm run test:browser
// The Ink RPC is mocked so results do not depend on the network. LIVE_RPC=1 uses the real one.
// SHOTS=dir also saves screenshots there.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";

const playwright = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright");
const ENGINE = process.env.BROWSER === "webkit" ? "webkit" : "chromium";
const SHOTS = process.env.SHOTS;
if (SHOTS) await mkdir(SHOTS, { recursive: true });

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  if (!path.startsWith("/ipfs/site/")) return res.writeHead(404).end();
  const rel = normalize(path.slice("/ipfs/site/".length));
  try {
    const file = join("dist", rel === "." || rel.endsWith("/") ? join(rel, "index.html") : rel);
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(0, "127.0.0.1");
await new Promise((ok) => server.once("listening", ok));
const BASE = `http://127.0.0.1:${server.address().port}/ipfs/site/`;

const proxy = process.env.LIVE_RPC && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "127.0.0.1" } : undefined;
const browser = await playwright[ENGINE].launch({ ...(proxy && { proxy }) });
const problems = [];

const word = (n) => BigInt(n).toString(16).padStart(64, "0");
const str = (s) => word(32) + word(s.length) + Buffer.from(s).toString("hex").padEnd(64, "0");
const CALLS = { "0x06fdde03": str("Donink"), "0x95d89b41": str("DONINK"), "0x18160ddd": word(999999999999999999999999978n), "0x313ce567": word(18) };

async function open(path, { width = 1440, height = 900, wallet, rpc = "ok", mobile = false, locale = "en-US", context: shared } = {}) {
  const context = shared ?? await browser.newContext({ locale, viewport: { width, height }, isMobile: mobile, hasTouch: mobile, acceptDownloads: true, ...(mobile && { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15" }) });
  if (wallet) await context.addInitScript(mockWallet, wallet);
  if (!process.env.LIVE_RPC) await context.route("https://rpc-gel.inkonchain.com/**", async (route) => {
    if (rpc === "down") return route.abort();
    const one = ({ id, method, params }) => ({ jsonrpc: "2.0", id, result: method === "eth_call" ? `0x${CALLS[params[0].data]}` : method === "eth_blockNumber" ? "0x1e8480" : "0xdef1" });
    const body = route.request().postDataJSON();
    return route.fulfill({ json: Array.isArray(body) ? body.map(one) : one(body) });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(`${path}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && rpc !== "down") problems.push(`${path}: ${m.text()}`); });
  page.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(BASE)) problems.push(`${r.status()} ${r.url()}`); });
  await page.goto(BASE + path);
  await page.locator("h1").waitFor();
  return page;
}

// Two EIP-6963 wallets that share state. Ink is unknown until wallet_addEthereumChain.
function mockWallet({ chain, reject, rejectSwitch }) {
  const listeners = {};
  const state = { move: (id) => move(id), chain, known: chain === "0xdef1", calls: [], authorized: false };
  window.__wallet = state;
  const account = "0x506AEC168001d147af25844cCa71d53ca8235C52";
  const move = (id) => { state.chain = id; (listeners.chainChanged ?? []).forEach((f) => f(id)); };
  const provider = {
    on: (n, f) => { (listeners[n] ??= []).push(f); }, removeListener: (n, f) => { listeners[n] = (listeners[n] ?? []).filter((x) => x !== f); },
    request: async ({ method, params }) => {
      state.calls.push({ method, params });
      const fail = (code, message) => { throw Object.assign(new Error(message), { code }); };
      switch (method) {
        case "eth_requestAccounts": case "wallet_requestPermissions":
          if (reject) fail(4001, "User rejected the request.");
          state.authorized = true;
          return method === "eth_requestAccounts" ? [account] : [{ parentCapability: "eth_accounts", caveats: [{ type: "restrictReturnedAccounts", value: [account] }] }];
        case "eth_accounts": return state.authorized ? [account] : [];
        case "eth_chainId": return state.chain;
        case "wallet_switchEthereumChain": if (rejectSwitch && !state.allow) { await new Promise((ok) => setTimeout(ok, 600)); fail(4001, "User rejected the request."); } if (!state.known) fail(4902, "Unrecognized chain ID"); move(params[0].chainId); return null;
        case "wallet_addEthereumChain": state.known = true; move(params[0].chainId); return null;
        case "wallet_revokePermissions": state.authorized = false; return null;
        default: return fail(4200, `Unsupported ${method}`);
      }
    },
  };
  const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='28'%3E%3Crect width='28' height='28' fill='orange'/%3E%3C/svg%3E";
  const announce = () => [["MetaMask", "io.metamask"], ["Rabby Wallet", "io.rabby"]].forEach(([name, rdns]) =>
    window.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: Object.freeze({ info: { uuid: rdns, name, rdns, icon }, provider }) })));
  window.addEventListener("eip6963:requestProvider", announce);
  announce();
}

const shot = async (page, name, fullPage = true) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage }); };
const results = [];
const check = async (name, run) => {
  const started = Date.now();
  try { await run(); results.push([true, name]); console.log(`ok    ${name} (${Date.now() - started} ms)`); }
  catch (error) { results.push([false, name]); console.log(`FAIL  ${name}\n      ${String(error.message ?? error).split("\n").slice(0, 8).join("\n      ")}`); }
};
const NOTICE = "Swap fees are not tax-deductible donations. DONINK is not affiliated with or endorsed by any charity unless a signed agreement says so.";
const FOOTER = "Swap fees routed on Donink are not tax-deductible charitable contributions. Community-routed campaigns are unaffiliated unless a signed partnership is displayed. Community tokens carry high risk with zero promise of yield, equity, or return.";
const PATHS = { home: "", submit: "submit/", launch: "launch/", impact: "impact/" };

for (const [name, path] of Object.entries(PATHS)) await check(`${name}: notice above the fold, footer, one h1, no horizontal scroll at 320 to 1440`, async () => {
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [900, 800], [1440, 900]]) {
    const page = await open(path, { width, height });
    const box = await page.getByText(NOTICE, { exact: true }).boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= height, `notice is off the first screen at ${width}`);
    assert.equal(await page.getByText(FOOTER, { exact: true }).count(), 1);
    assert.equal(await page.locator("h1").count(), 1);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 0, `${over}px overflow at ${width}`);
    const header = (await page.locator(".site-header").boundingBox()).height;
    assert.ok(header <= 72, `header wraps to ${header}px at ${width}`);
    if (width !== 768) { await shot(page, `${name}-${width}`); if (width === 390) await shot(page, `${name}-390-fold`, false); }
    await page.context().close();
  }
});

await check("home: both hero actions are on the first screen at 390 and reach their sections", async () => {
  const page = await open("", { width: 390, height: 844 });
  for (const [label, id] of [["Explore Campaign #1: $FINK", "fink"], ["About $DONINK", "donink"]]) {
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    const link = page.getByRole("link", { name: label });
    const box = await link.boundingBox();
    assert.ok(box.y + box.height <= 844, `${label} ends at ${box.y + box.height}`);
    await link.click();
    await page.waitForFunction((x) => { const y = document.getElementById(x).getBoundingClientRect().top; return y > -40 && y < 200; }, id);
  }
  await page.context().close();
});

await check("home: token facts load from Ink; a failed read says so and can be retried", async () => {
  const page = await open("");
  await page.getByText(/read from Ink at block/).waitFor();
  assert.match(await page.locator("#donink dl").innerText(), /Donink[\s\S]*DONINK[\s\S]*999,999,999\.99/);
  await page.context().close();
  if (process.env.LIVE_RPC) return;
  const down = await open("", { rpc: "down" });
  await down.getByText("Unable to reach the Ink RPC.").waitFor();
  assert.equal(await down.locator("#donink dd", { hasText: "Unavailable" }).count(), 3);
  await down.context().unroute("https://rpc-gel.inkonchain.com/**");
  await down.context().route("https://rpc-gel.inkonchain.com/**", (r) => { const b = r.request().postDataJSON(); return r.fulfill({ json: { jsonrpc: "2.0", id: b.id, result: b.method === "eth_call" ? `0x${CALLS[b.params[0].data]}` : "0x1" } }); });
  await down.getByRole("button", { name: "Read from Ink again" }).click();
  await down.getByText(/read from Ink at block/).waitFor();
  await down.context().close();
});

await check("navigation: every page is reachable by keyboard-operable menu at 390", async () => {
  const page = await open("", { width: 390, height: 844 });
  for (const [label, heading] of [["Nominate a charity", "Nominate a charity"], ["Launch studio", "Campaign launch studio"], ["Impact ledger", "Impact ledger"], ["Home", "Trade on Ink. Fund Real Causes."]]) {
    await page.getByRole("button", { name: "Menu" }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: label }).press("Enter");
    await page.getByRole("heading", { level: 1, name: heading }).waitFor();
  }
  await page.getByRole("button", { name: "Menu" }).focus();
  await page.keyboard.press("Enter");
  const stops = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press("Tab"); stops.push(await page.evaluate(() => document.activeElement.textContent)); }
  assert.deepEqual(stops, ["Home", "Nominate a charity", "Launch studio", "Impact ledger"]);
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => document.activeElement.id), "menu-button");
  assert.equal(await page.getByRole("button", { name: "Menu" }).getAttribute("aria-expanded"), "false");
  await page.context().close();
});

await check("keyboard: skip link is first, and every focus stop on every page shows a ring", async () => {
  for (const path of Object.values(PATHS)) {
    const page = await open(path);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Skip to content");
    for (let i = 0; i < 60; i++) {
      const s = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const c = getComputedStyle(e); return { t: e.outerHTML.slice(0, 80), w: parseFloat(c.outlineWidth), k: c.outlineStyle }; });
      if (!s) break;
      assert.ok(s.w >= 2 && s.k !== "none", `no ring on ${s.t}`);
      await page.keyboard.press("Tab");
    }
    await page.context().close();
  }
});

await check("submit: empty form reports each field and focuses the first", async () => {
  const page = await open("submit/", { width: 390, height: 844 });
  await page.getByRole("button", { name: "Save nomination" }).click();
  assert.equal(await page.locator("form .error").count(), 6);
  assert.equal(await page.evaluate(() => document.activeElement.id), "legalName");
  await page.getByText("6 fields need attention.").waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll("#legalName, #ein, #story")].every((e) => getComputedStyle(e).borderTopColor === "rgb(255, 157, 176)"));
  await shot(page, "submit-errors-390");
  await page.context().close();
});

await check("submit: EIN and .org rules, local save, download, reload, delete and undo", async () => {
  const page = await open("submit/");
  const save = page.getByRole("button", { name: "Save nomination" });
  await page.getByLabel("Organization legal name").fill("Example Owl Rescue Inc.");
  await page.getByLabel("IRS 501(c)(3) EIN").fill("12-34567");
  await page.getByLabel("Official website URL").fill("example.com");
  await page.getByLabel("Direct Ink wallet").check();
  await page.getByLabel("Charity’s Ink wallet address").fill("0x123");
  await page.getByLabel("Campaign story").fill("A new recovery ward for injured owls.");
  await save.click();
  await page.getByText("Enter a nine-digit EIN").waitFor();
  await page.getByText("needs the charity's official .org website").waitFor();
  await page.getByText("0x followed by 40 characters").waitFor();
  await page.getByText("Tick this box").waitFor();
  await page.getByLabel("IRS 501(c)(3) EIN").fill("123456789");
  await page.getByLabel("Official website URL").fill("example.org");
  assert.equal(await page.getByLabel("IRS 501(c)(3) EIN").inputValue(), "12-3456789");
  await page.getByLabel("Endaoment DAF").check();
  await page.getByLabel(/I understand that a nomination/).check();
  await save.click();
  await page.getByRole("heading", { name: "Saved locally for BananaLabs review" }).waitFor();
  await page.getByText("Nothing is published automatically.").waitFor();
  await shot(page, "submit-saved-1440");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download nomination file" }).click()]);
  assert.equal(file.suggestedFilename(), "donink-nomination-12-3456789.json");
  await page.reload();
  await page.getByText("Verified 501(c)(3), awaiting written sign-off and Hookit launch rails").waitFor();
  await page.getByRole("heading", { name: "Example Owl Rescue Inc." }).waitFor();
  await page.getByRole("button", { name: "Delete the nomination for Example Owl Rescue Inc." }).click();
  await page.getByRole("heading", { name: "Example Owl Rescue Inc." }).waitFor({ state: "detached" });
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("heading", { name: "Example Owl Rescue Inc." }).waitFor();
  await page.context().close();
});

const onScreen = (page) => page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
const nominate = async (page, name) => {
  await page.getByLabel("Organization legal name").fill(name);
  await page.getByLabel("IRS 501(c)(3) EIN").fill("12-3456789");
  await page.getByLabel("Official website URL").fill("https://example.org");
  await page.getByLabel("Endaoment DAF").check();
  await page.getByLabel("Campaign story").fill("Provide supplies to rehabilitate wildlife.");
  await page.getByLabel(/I understand that a nomination/).check();
};
const draft = async (page, name, ticker) => {
  await page.getByRole("radio", { name: /The Aark/ }).check();
  await page.getByLabel("Token name").fill(name);
  await page.getByLabel("Ticker").fill(ticker);
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await page.getByText("Draft saved in this browser.").waitFor();
};

await check("submit: the focused error and the focused confirmation are on screen on a phone", async () => {
  const page = await open("submit/", { width: 390, height: 844, mobile: true });
  const save = page.getByRole("button", { name: "Save nomination" });
  await save.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await save.tap();
  await page.waitForTimeout(450);
  assert.equal(await page.evaluate(() => document.activeElement.id), "legalName");
  assert.ok(await onScreen(page), "first invalid field is off screen");
  await nominate(page, "Native Owl Rescue");
  await save.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await save.tap();
  await page.waitForTimeout(450);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Saved locally for BananaLabs review");
  assert.ok(await onScreen(page), "confirmation is off screen");
  await page.context().close();
});

await check("saved names: long unbroken names wrap at 320 on both forms", async () => {
  const width = (page) => page.evaluate(() => document.documentElement.scrollWidth);
  const page = await open("submit/", { width: 320, height: 700 });
  await nominate(page, "W".repeat(90));
  await page.getByRole("button", { name: "Save nomination" }).click();
  await page.locator(".queue").getByRole("heading", { name: "W".repeat(90) }).waitFor();
  assert.equal(await width(page), 320);
  await page.locator(".queue").getByRole("button", { name: /^Delete/ }).click();
  await page.getByRole("button", { name: "Undo" }).waitFor();
  assert.equal(await width(page), 320);
  await shot(page, "submit-long-320");
  const studio = await open("launch/", { context: page.context() });
  await draft(studio, "W".repeat(32), "W".repeat(10));
  assert.equal(await width(studio), 320);
  await studio.getByRole("button", { name: /^Edit draft/ }).click();
  assert.equal(await width(studio), 320);
  await shot(studio, "launch-long-320");
  await page.context().close();
});

await check("saved entries: two open tabs keep each other's saves, deletes and undos", async () => {
  const a = await open("submit/");
  const context = a.context();
  const b = await open("submit/", { context });
  const names = (page) => page.locator(".queue h3").allInnerTexts();
  const until = async (page, read, expected) => { for (let i = 0; i < 40; i++) { if (JSON.stringify(await read(page)) === JSON.stringify(expected)) return; await page.waitForTimeout(50); } assert.deepEqual(await read(page), expected, `expected ${expected} in ${page.url()}`); };
  const AARK = "Campaign #1: The Aark";
  await nominate(a, "Owl Aid");
  await a.getByRole("button", { name: "Save nomination" }).click();
  await nominate(b, "Fox Aid");
  await b.getByRole("button", { name: "Save nomination" }).click();
  for (const page of [a, b]) await until(page, names, [AARK, "Fox Aid", "Owl Aid"]);
  await a.getByRole("button", { name: "Delete the nomination for Owl Aid" }).click();
  await until(b, names, [AARK, "Fox Aid"]);
  await b.getByRole("button", { name: "Delete the nomination for Fox Aid" }).click();
  await until(a, names, [AARK]);
  await a.getByRole("button", { name: "Undo" }).click();
  await until(a, names, [AARK, "Owl Aid"]);
  await b.getByRole("button", { name: "Undo" }).click();
  await until(b, names, [AARK, "Fox Aid", "Owl Aid"]);
  await b.reload();
  await until(b, names, [AARK, "Fox Aid", "Owl Aid"]);

  const [c, d] = [await open("launch/", { context }), await open("launch/", { context })];
  const drafts = (page) => page.locator(".queue li strong").allInnerTexts();
  await draft(c, "Owl Aid", "OWLAID");
  await draft(d, "Fox Aid", "FOXAID");
  for (const page of [c, d]) await until(page, drafts, ["Fox Aid", "Owl Aid"]);
  // Saving again edits the same draft rather than adding one.
  await draft(c, "Owl Aid Two", "OWLAID");
  await d.reload();
  await until(d, drafts, ["Owl Aid Two", "Fox Aid"]);
  await context.close();
});

await check("submit: X profile option requires a handle", async () => {
  const page = await open("submit/");
  await page.getByLabel("Official X profile").check();
  await page.getByRole("button", { name: "Save nomination" }).click();
  await page.getByText("Enter the X handle linked from").waitFor();
  await page.getByLabel("Official X handle").fill("https://x.com/i/lists/123");
  await page.getByRole("button", { name: "Save nomination" }).click();
  await page.getByText("Enter the charity’s @handle or a link to its X profile").waitFor();
  await page.context().close();
});

await check("launch: simulator shows exact shares for ETH and USDG and explains bad input", async () => {
  const page = await open("launch/");
  const out = page.locator("output");
  assert.match(await out.innerText(), /Charity vault 0\.35%\s*0\.35 ETH[\s\S]*BananaLabs 0\.35%\s*0\.35 ETH[\s\S]*Hookit 0\.30%\s*0\.3 ETH[\s\S]*1 ETH/);
  await page.locator('input[name="quote"][value="USDG"]').check();
  await page.getByLabel("Swap volume in USDG").fill("12,345.67");
  assert.match(await out.innerText(), /43\.209845 USDG[\s\S]*43\.209845 USDG[\s\S]*37\.03701 USDG[\s\S]*123\.4567 USDG/);
  await page.getByLabel("Swap volume in USDG").fill("1.1234567");
  await page.getByText("Use at most 6 decimal places for USDG").waitFor();
  assert.ok(!/\d USDG/.test(await out.innerText()));
  await page.getByRole("button", { name: "10,000 USDG", exact: true }).click();
  assert.match(await out.innerText(), /35 USDG/);
  await page.context().close();
});

await check("launch: a comma decimal is read as one in French and explained in English", async () => {
  const french = await open("launch/", { locale: "fr-FR" });
  const out = french.locator("output");
  const volume = french.getByLabel("Swap volume in ETH");
  for (const text of ["2,5", "2.5"]) {
    await volume.fill(text);
    assert.match(await out.innerText(), /0\.00875 ETH[\s\S]*0\.00875 ETH[\s\S]*0\.0075 ETH[\s\S]*0\.025 ETH/, text);
  }
  await volume.fill("1,234");
  await french.getByText("1,234 can mean two amounts.").waitFor();
  assert.ok(!/\d ETH/.test(await out.innerText()));
  await french.locator('input[name="quote"][value="USDG"]').check();
  await french.getByRole("button", { name: "10,000 USDG", exact: true }).click();
  assert.match(await out.innerText(), /35 USDG/);
  await french.context().close();
  const page = await open("launch/");
  for (const text of ["2,5", "12,34,5"]) {
    await page.getByLabel("Swap volume in ETH").fill(text);
    await page.getByText("Use digits and one decimal point, for example 2.5").waitFor();
    assert.ok(!/\d ETH/.test(await page.locator("output").innerText()), text);
  }
  await page.context().close();
});

await check("launch: signed out, the charity and the token name are on the first phone screen", async () => {
  const page = await open("launch/", { width: 390, height: 844 });
  const box = await page.getByLabel("Token name").boundingBox();
  assert.ok(box.y + box.height <= 844, `Token name ends at ${box.y + box.height}`);
  await page.getByText("You can save a draft without a wallet.").waitFor();
  await page.context().close();
});

await check("launch: launch button stays disabled; a draft validates, saves with a logo, reloads and edits", async () => {
  const page = await open("launch/");
  const launch = page.getByRole("button", { name: "Hookit launch rails pending on Ink - Save Draft Proposal" });
  assert.ok(await launch.isDisabled());
  assert.equal(await page.locator('input[name="charity"]').count(), 1);
  await page.getByText("Signed Launches Only (access = 1)").waitFor();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("name")), "charity");
  await page.getByRole("radio", { name: /The Aark/ }).check();
  await page.getByLabel("Token name").fill("Example Rescue");
  await page.getByLabel("Ticker").fill("$exmpl");
  assert.equal(await page.getByLabel("Ticker").inputValue(), "EXMPL");
  await page.getByLabel("Logo").setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
  await page.getByText("Choose a PNG, JPEG or WebP image").waitFor();
  await page.getByLabel("Logo").setInputFiles("dist/apple-touch-icon.png");
  await page.getByAltText("Your token logo").waitFor();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await page.getByText("Draft saved in this browser.").waitFor();
  assert.ok(await launch.isDisabled());
  await shot(page, "launch-saved-1440");
  await page.reload();
  await page.getByRole("button", { name: "Edit draft Example Rescue" }).click();
  assert.equal(await page.getByLabel("Token name").inputValue(), "Example Rescue");
  await page.context().close();
});

await check("wallet: MetaMask and Rabby are listed; connecting switches to Ink and adds it when unknown", async () => {
  const page = await open("launch/", { wallet: { chain: "0x1" } });
  assert.equal(await page.locator(".wallet-panel").count(), 0);
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Connect a wallet" });
  await sheet.getByRole("button", { name: "Rabby Wallet" }).waitFor();
  await sheet.getByRole("button", { name: "Coinbase Wallet" }).waitFor();
  assert.ok(!/injected/i.test(await sheet.innerText()));
  await shot(page, "sheet-1440", false);
  await sheet.getByRole("button", { name: "MetaMask" }).click();
  await page.getByText("Connected to Ink (57073) as").waitFor();
  const calls = await page.evaluate(() => window.__wallet.calls);
  const add = calls.find((c) => c.method === "wallet_addEthereumChain");
  assert.ok(calls.some((c) => c.method === "wallet_switchEthereumChain" && c.params[0].chainId === "0xdef1"));
  assert.equal(add.params[0].chainId, "0xdef1");
  assert.deepEqual([...add.params[0].rpcUrls], ["https://rpc-gel.inkonchain.com"]);
  assert.match(add.params[0].blockExplorerUrls[0], /^https:\/\/explorer\.inkonchain\.com/);
  assert.equal(await page.getByRole("dialog").count(), 0);
  await page.getByRole("button", { name: "Add Ink to wallet" }).click();
  await page.locator(".wallet-panel").getByText("Ink is in your wallet.").waitFor();
  await shot(page, "launch-connected-1440", false);
  await page.setViewportSize({ width: 320, height: 640 });
  const header = (await page.locator(".site-header").boundingBox()).height;
  assert.ok(header <= 72, `connected header wraps to ${header}px at 320`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: /open wallet details/ }).click();
  await page.getByRole("button", { name: "Disconnect" }).click();
  await page.getByRole("button", { name: "Connect", exact: true }).waitFor();
  await page.context().close();
});

await check("wallet: a wallet that leaves Ink gets a switch prompt", async () => {
  const page = await open("launch/", { wallet: { chain: "0xdef1" } });
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.getByRole("button", { name: "MetaMask" }).click();
  await page.getByText("Connected to Ink (57073) as").waitFor();
  await page.evaluate(async () => { window.__wallet.known = true; });
  await page.evaluate(() => new Promise((ok) => { window.addEventListener("eip6963:announceProvider", async (e) => { if (e.detail.info.rdns === "io.metamask") { await e.detail.provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x1" }] }); ok(); } }); window.dispatchEvent(new Event("eip6963:requestProvider")); }));
  await page.locator(".wallet-panel").getByText("On another network.").waitFor();
  await page.setViewportSize({ width: 320, height: 640 });
  assert.ok((await page.locator(".site-header").boundingBox()).height <= 72, "wrong-network header wraps at 320");
  await page.locator(".wallet-panel").getByRole("button", { name: "Switch to Ink" }).click();
  await page.getByText("Connected to Ink (57073) as").waitFor();
  await page.context().close();
});

await check("wallet: a switch started in the header shows as pending, then cancelled, in the sheet", async () => {
  const page = await open("launch/", { width: 390, height: 844, wallet: { chain: "0xdef1", rejectSwitch: true } });
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.getByRole("button", { name: "MetaMask" }).click();
  await page.getByText("Connected to Ink (57073) as").waitFor();
  await page.evaluate(() => { window.__wallet.calls.length = 0; window.__wallet.move("0x1"); });
  await page.locator(".site-header").getByRole("button", { name: "Switch to Ink" }).click();
  const sheet = page.getByRole("dialog", { name: "Your wallet" });
  assert.ok(await sheet.getByRole("button", { name: "Check your wallet…" }).isDisabled());
  await sheet.getByText("Switching to Ink was cancelled in your wallet. You can try again.").waitFor();
  const asked = () => page.evaluate(() => window.__wallet.calls.filter((c) => c.method === "wallet_switchEthereumChain").length);
  assert.equal(await asked(), 1);
  await page.evaluate(() => { window.__wallet.allow = true; });
  await sheet.getByRole("button", { name: "Switch to Ink" }).click();
  await sheet.getByText("Connected to Ink (57073).").waitFor();
  assert.equal(await asked(), 2);
  await page.context().close();
});

await check("wallet: a rejected request explains itself; Escape closes the sheet and returns focus", async () => {
  const page = await open("", { wallet: { chain: "0x1", reject: true } });
  const connect = page.getByRole("button", { name: "Connect", exact: true });
  await connect.press("Enter");
  await page.getByRole("button", { name: "MetaMask" }).click();
  await page.getByText("Connecting was cancelled in your wallet.").waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").count(), 0);
  assert.ok(await connect.evaluate((e) => e === document.activeElement));
  await page.context().close();
});

await check("wallet: a phone without a wallet gets links that open this page in a wallet's browser", async () => {
  const page = await open("launch/", { width: 390, height: 844, mobile: true });
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  assert.match(await page.getByRole("link", { name: "Open in MetaMask" }).getAttribute("href"), /^https:\/\/link\.metamask\.io\/dapp\/127\.0\.0\.1/);
  await page.getByRole("button", { name: "Coinbase Smart Wallet" }).waitFor();
  await shot(page, "sheet-390", false);
  await page.context().close();
});

await check("impact: totals start at zero, demo data is labelled, and switching it off restores zeros", async () => {
  const page = await open("impact/");
  const totals = page.locator(".totals");
  assert.match((await totals.innerText()).replace(/\s+/g, " "), /Total campaigns 0 Vault accrued 0 ETH 0 USDG Disbursed to charities 0 ETH 0 USDG/);
  assert.equal(await page.getByRole("row").count(), 2);
  const demo = page.getByRole("switch", { name: "Show sample data" });
  await demo.press("Space");
  await page.getByText("Demo: this is sample data.").waitFor();
  assert.equal(await page.getByRole("row").count(), 4);
  assert.equal(await page.locator(".ledger a").count(), 0);
  assert.equal(await page.getByText("$FINK").count(), 0);
  await shot(page, "impact-sample-1440");
  await demo.click();
  assert.match(await totals.innerText(), /0 ETH/);
  await page.reload();
  assert.equal(await demo.getAttribute("aria-checked"), "false");
  await page.context().close();
});

await check("no page errors, console errors or missing files", async () => assert.deepEqual(problems, []));
await browser.close();
server.close();
const failed = results.filter(([ok]) => !ok).length;
console.log(`\n${results.length - failed} of ${results.length} browser checks passed in ${ENGINE}`);
process.exit(failed ? 1 : 0);
