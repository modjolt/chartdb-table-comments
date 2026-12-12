// Drives the built ChartDB app in headless Chrome. It creates a diagram the documented way
// (New diagram > PostgreSQL > paste a DBML script into the import box > Import), then reads the
// table nodes drawn on the canvas and the app's own "Actions > Export as > SVG" output.
//
//   node comments.mjs shown      a table note and column notes (DBML `note:`, which ChartDB
//                                imports as the table comment and column comments) are written
//                                on the table node itself, readable without hovering, and are in
//                                the SVG export; kept after a reload                     (proof)
//   node comments.mjs unchanged  a diagram whose tables have no comments draws exactly as stock
//                                v1.21.0: node sizes, row sizes and texts, and the SVG export's
//                                text, compared with checks/stock-nocomments.json        (guard)
//   node comments.mjs record     prints that stock baseline (run it on untouched v1.21.0)
//
// Needs the app built into $MODJOLT_BUILD/app (the build command does that) and Google Chrome
// or Chromium (set CHROME to its path if it is somewhere unusual).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["shown", "unchanged", "record"].includes(mode)) {
  console.error("usage: node comments.mjs shown|unchanged|record");
  process.exit(2);
}
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "app");
if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error(`no built app at ${ROOT} (run the build first)`);
  process.exit(2);
}
const CHECKS = process.env.MODJOLT_CHECKS || process.env.APEX_CHECKS || path.dirname(new URL(import.meta.url).pathname);

const findChrome = () => {
  const candidates = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((c) => fs.existsSync(c));
  if (!found) {
    console.error("no Chrome/Chromium found; set CHROME");
    process.exit(2);
  }
  return found;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  cleanup();
  process.exit(1);
};

// ---- a tiny static server for the build (single-page app: unknown paths get index.html) ----
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".gif": "image/gif", ".woff2": "font/woff2",
  ".woff": "font/woff", ".ttf": "font/ttf", ".ico": "image/x-icon", ".txt": "text/plain",
  ".xml": "application/xml", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm",
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  let file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT)) {
    res.writeHead(404);
    return res.end();
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    if (path.extname(p)) {
      res.writeHead(404);
      return res.end();
    }
    file = path.join(ROOT, "index.html");
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- headless Chrome over the DevTools protocol ----------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "chartdb-chrome-"));
const downloads = fs.mkdtempSync(path.join(os.tmpdir(), "chartdb-dl-"));
const chrome = spawn(
  findChrome(),
  [
    // --no-sandbox: the check already runs inside the operating-system sandbox, and Chrome
    // cannot start its own sandbox nested inside that one
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter",
    "--disable-breakpad", "--no-first-run", "--no-default-browser-check",
    "--disable-extensions", "--disable-background-networking", "--disable-sync",
    "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1400,900",
    "--lang=en-US", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(downloads, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
process.on("uncaughtException", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 280_000);
chrome.on("exit", (code, sig) => {
  if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`);
});

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");

const connect = async (url) => {
  const ws = new WebSocket(url);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let nextId = 1;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    }
  };
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`no answer from Chrome to ${method}`));
      }, 30_000);
      pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
};
const browser = await connect(version.webSocketDebuggerUrl);
const send = await connect(page.webSocketDebuggerUrl);

const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(expr)) return; } catch {}
    await sleep(250);
  }
  fail(`waited ${ms / 1000}s for ${what}`);
};
const move = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await sleep(100);
};
const click = async (x, y) => {
  await move(x, y);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(300);
};
const clickEl = async (elExpr, what) => {
  const box = await evaluate(`(() => { const el = (${elExpr}); if (!el) return null;
    el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) fail(`could not find ${what}`);
  await click(box.x, box.y);
};
const key = async (k, code, keyCode, extra = {}) => {
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: keyCode, ...extra });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode, modifiers: extra.modifiers || 0 });
  await sleep(200);
};
// a visible button (or menu item) whose own text is exactly `text`
const byText = (text, sel = "button") =>
  `[...document.querySelectorAll(${JSON.stringify(sel)})].find((el) => el.textContent.trim() === ${JSON.stringify(text)} && el.getClientRects().length)`;

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setBypassServiceWorker", { bypass: true });
await send("Emulation.setDeviceMetricsOverride", { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setFocusEmulationEnabled", { enabled: true });
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
await browser("Browser.grantPermissions", { origin, permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"] });
await browser("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });

const screenshot = async (file) => {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(file, Buffer.from(data, "base64"));
};

// New diagram > PostgreSQL > Continue > paste the DBML script > Import
const importDbml = async (dbml) => {
  await send("Page.navigate", { url: `${origin}/` });
  await waitFor(`!!document.querySelector('[role="dialog"] img[alt="PostgreSQL"]')`, "the new-diagram dialog");
  await sleep(500);
  // choosing a database goes straight on to the import step
  await clickEl(`document.querySelector('[role="dialog"] img[alt="PostgreSQL"]')`, "the PostgreSQL option");
  await waitFor(`!!document.querySelector('[role="dialog"] .monaco-editor textarea')`, "the script box", 30_000);
  await sleep(800);
  await clickEl(`document.querySelector('[role="dialog"] .monaco-editor .view-lines')`, "the script box");
  const ok = await evaluate(`(async () => {
    await navigator.clipboard.writeText(${JSON.stringify(dbml)});
    return (await navigator.clipboard.readText()) === ${JSON.stringify(dbml)};
  })()`);
  if (!ok) fail("could not put the DBML script on the clipboard");
  await key("v", "KeyV", 86, { modifiers: process.platform === "darwin" ? 4 : 2, commands: ["paste"] });
  await waitFor(`[...document.querySelectorAll('[role="dialog"] div')].some((el) => el.textContent.trim() === "DBML Script")`, "the import box to switch to DBML", 15_000);
  await sleep(1500);
  await waitFor(`!!(${byText("Import")}) && !(${byText("Import")}).disabled`, "an enabled Import button", 15_000);
  await clickEl(byText("Import"), "the Import button");
  await waitFor(`location.pathname.startsWith("/diagrams/") && document.querySelectorAll(".react-flow__node-table").length > 0 && !document.querySelector('[role="dialog"]')`, "the imported diagram");
  await sleep(2500);
};


// ---- the test diagrams -------------------------------------------------------------------
const TABLE_NOTE = "Registered customers of the shop";
const COLUMN_NOTES = {
  id: "用户编号",
  email: "Login e-mail, stored in lower case",
  created_at: "When the account was created",
};
// (ChartDB imports a table's `Note:` line as its comment; it drops `[note: ...]` on the table line)
const dbml = (withNotes) => `Table users {
  id integer [pk${withNotes ? `, note: '${COLUMN_NOTES.id}'` : ""}]
  email varchar(255) [not null, unique${withNotes ? `, note: '${COLUMN_NOTES.email}'` : ""}]
  display_name varchar(100)
  created_at timestamp${withNotes ? ` [note: '${COLUMN_NOTES.created_at}']` : ""}${withNotes ? `\n  Note: '${TABLE_NOTE}'` : ""}
}

Table orders {
  id integer [pk]
  user_id integer [not null]
  total numeric(10,2)
}

Ref: orders.user_id > users.id
`;

// ---- what the canvas shows --------------------------------------------------------------
// every table node: its size, its visible text lines, and its markup with the random ids taken out
const snapshot = () => evaluate(`(() => {
  const norm = (s) => s.replace(/[0-9a-z]{25}/g, "ID");
  return [...document.querySelectorAll(".react-flow__node-table")].map((n) => {
    const r = n.getBoundingClientRect();
    return { name: n.innerText.split("\\n")[0], w: Math.round(r.width), h: Math.round(r.height),
      text: n.innerText.split("\\n").map((l) => l.trim()).filter(Boolean), html: norm(n.innerHTML) };
  }).sort((a, b) => a.name.localeCompare(b.name));
})()`);

// Actions > Export as > SVG through the app's own menu; returns the downloaded file
const exportSvg = async () => {
  await key("Escape", "Escape", 27);
  for (const f of fs.readdirSync(downloads)) fs.rmSync(path.join(downloads, f), { force: true });
  await clickEl(byText("Actions", '[role="menubar"] button'), "the Actions menu");
  await waitFor(`!!(${byText("Export as", '[role="menuitem"]')})`, "the Actions menu items", 10_000);
  await clickEl(byText("Export as", '[role="menuitem"]'), "Export as");
  await waitFor(`!!(${byText("SVG", '[role="menuitem"]')})`, "the Export as submenu", 10_000);
  await clickEl(byText("SVG", '[role="menuitem"]'), "SVG");
  const end = Date.now() + 60_000;
  let svg;
  while (Date.now() < end && !svg) {
    const f = fs.readdirSync(downloads).find((x) => x.endsWith(".svg"));
    if (f) {
      const s = fs.readFileSync(path.join(downloads, f), "utf8");
      if (s.includes("</svg>")) svg = s;
    }
    if (!svg) await sleep(250);
  }
  if (!svg) fail("Export as > SVG did not produce a file");
  await sleep(500);
  return svg;
};
const unescapeXml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&");
const svgTexts = (svg) => unescapeXml(svg.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, "\n"))
  .split("\n").map((l) => l.trim()).filter(Boolean);
const svgSize = (svg) => {
  const m = svg.match(/<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/);
  return m ? { width: Math.round(+m[1]), height: Math.round(+m[2]) } : null;
};

// Where `text` is written on the canvas, as a whole text of one element inside a table node:
// the element's box, whether it is shown (not hidden, not transparent, not cut off) and the
// table and the column row it sits in.
const findOnCanvas = (text) => evaluate(`(() => {
  const want = ${JSON.stringify(text)};
  const out = [];
  for (const node of document.querySelectorAll(".react-flow__node-table")) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement;
      if (el.textContent.trim() !== want) continue;
      const r = el.getBoundingClientRect(), n = node.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + Math.min(r.width / 2, 10), r.y + r.height / 2);
      out.push({
        table: node.innerText.split("\\n")[0],
        x: r.x, y: r.y, w: r.width, h: r.height, cy: r.y + r.height / 2,
        inside: r.x >= n.x - 0.5 && r.right <= n.right + 0.5 && r.y >= n.y - 0.5 && r.bottom <= n.bottom + 0.5,
        shown: el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && r.width > 0 && r.height > 0,
        onTop: !!top && (top === el || el.contains(top) || top.contains(el)),
        // the text's own width against its box (both on screen, so sub-pixel cut-offs count)
        whole: (() => { const t = document.createRange(); t.selectNodeContents(el);
          return t.getBoundingClientRect().width <= r.width + 0.1; })(),
      });
    }
  }
  return out;
})()`);
// the vertical centre of the row of column `name` in table `table`
const columnRow = (table, name) => evaluate(`(() => {
  const node = [...document.querySelectorAll(".react-flow__node-table")].find((n) => n.innerText.split("\\n")[0] === ${JSON.stringify(table)});
  if (!node) return null;
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (el.textContent.trim() === ${JSON.stringify(name)} && el.getClientRects().length) {
      const r = el.getBoundingClientRect();
      return { cy: r.y + r.height / 2, y: r.y };
    }
  }
  return null;
})()`);

const baselineFile = path.join(CHECKS, "stock-nocomments.json");
const loadBaseline = () => {
  if (!fs.existsSync(baselineFile)) fail(`no stock baseline at ${baselineFile}`);
  return JSON.parse(fs.readFileSync(baselineFile, "utf8"));
};
const firstDifference = (a, b, where = "") => {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return `${where || "value"}: ${JSON.stringify(a)?.slice(0, 300)} instead of ${JSON.stringify(b)?.slice(0, 300)}`;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = firstDifference(a[k], b[k], `${where}${where ? "." : ""}${k}`);
    if (d) return d;
  }
  return null;
};

if (mode === "shown") {
  await importDbml(dbml(true));
  await move(5, 895); // the pointer away from the diagram: nothing is hovered
  await sleep(500);

  const checkCanvas = async (label) => {
    const note = (await findOnCanvas(TABLE_NOTE)).filter((f) => f.table === "users");
    if (!note.length) fail(`${label}: the table comment ${JSON.stringify(TABLE_NOTE)} is not written on the users table (it is only in the side panel or a tooltip)`);
    const tn = note[0];
    if (!tn.shown || !tn.inside || !tn.onTop) fail(`${label}: the table comment is on the node but not visible: ${JSON.stringify(tn)}`);
    if (!tn.whole) fail(`${label}: the table comment is cut off`);
    const firstRow = await columnRow("users", "id");
    if (!firstRow || tn.y + tn.h > firstRow.y + 1) fail(`${label}: the table comment is not above the columns`);
    console.log(`${label}: table comment shown at the top of the users table`);

    for (const [column, comment] of Object.entries(COLUMN_NOTES)) {
      const found = (await findOnCanvas(comment)).filter((f) => f.table === "users");
      if (!found.length) fail(`${label}: the comment of column ${column} (${JSON.stringify(comment)}) is not written on the table (stock shows only an icon with a tooltip)`);
      const f = found[0];
      if (!f.shown || !f.inside || !f.onTop || f.w < 24) fail(`${label}: the comment of column ${column} is on the node but not visible: ${JSON.stringify(f)}`);
      const row = await columnRow("users", column);
      if (!row || Math.abs(row.cy - f.cy) > 8) fail(`${label}: the comment of column ${column} is not on the row of that column`);
      const name = (await findOnCanvas(column)).filter((n) => n.table === "users")[0];
      if (!name?.whole || !name.shown) fail(`${label}: the comment of column ${column} cuts off or hides the column name`);
      console.log(`${label}: column ${column} shows its comment${f.whole ? "" : " (shortened to the table width)"}`);
    }
    // the short comments are shown whole at the table's default width
    for (const c of [COLUMN_NOTES.id]) {
      const f = (await findOnCanvas(c))[0];
      if (!f.whole) fail(`${label}: the short comment ${JSON.stringify(c)} is cut off`);
    }
    // a table without comments in the same diagram draws as stock
    const base = loadBaseline();
    const orders = (await snapshot()).find((n) => n.name === "orders");
    const stockOrders = base.nodes.find((n) => n.name === "orders");
    const d = firstDifference({ text: orders.text, html: orders.html }, { text: stockOrders.text, html: stockOrders.html });
    if (d) fail(`${label}: the orders table (no comments) is drawn differently from stock: ${d}`);
  };
  await checkCanvas("canvas");

  const svg = await exportSvg();
  const texts = svgTexts(svg);
  for (const want of [TABLE_NOTE, ...Object.values(COLUMN_NOTES)]) {
    if (!texts.includes(want)) fail(`the SVG export does not contain the comment ${JSON.stringify(want)}`);
  }
  console.log("export: the SVG export contains the table comment and the column comments");

  // kept after a reload
  const url = await evaluate(`location.href`);
  await send("Page.navigate", { url });
  await waitFor(`document.querySelectorAll(".react-flow__node-table").length === 2`, "the diagram after a reload");
  await sleep(2500);
  await move(5, 895);
  await sleep(500);
  await checkCanvas("after reload");
  console.log("OK: the table comment and the column comments are written on the table in the diagram and in its SVG export");
  cleanup();
  process.exit(0);
}

if (mode === "unchanged" || mode === "record") {
  await importDbml(dbml(false));
  await move(5, 895);
  await sleep(500);
  const nodes = await snapshot();
  const svg = await exportSvg();
  const now = { nodes, svg: { size: svgSize(svg), texts: svgTexts(svg).sort() } };
  if (mode === "record") {
    console.log(JSON.stringify(now, null, 1));
    cleanup();
    process.exit(0);
  }
  const base = loadBaseline();
  const d = firstDifference(now, base);
  if (d) fail(`a diagram without comments is drawn differently from stock v1.21.0: ${d}`);
  console.log(`OK: a diagram without comments draws exactly as stock (${nodes.length} tables: sizes, text and markup; SVG export size and text)`);
  cleanup();
  process.exit(0);
}

fail(`unknown mode ${mode}`);
