import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, copyFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const root = path.resolve("test-results/native-content");
const run = path.join(root, `run-${Date.now()}`);
await mkdir(run, { recursive: true });
const fixture = path.join(run, "content-sample.pdf");
await copyFile("tests/fixtures/content-sample.pdf", fixture);
const app = spawn(path.join(root, "Lightning.exe"), [fixture], {
  cwd: root, windowsHide: true,
  env: { ...process.env, WEBVIEW2_USER_DATA_FOLDER: path.join(run, "webview") },
  stdio: ["ignore", "pipe", "pipe"],
});
let log = "", browser, page;
app.stderr.on("data", chunk => { log += chunk; });
app.stdout.on("data", chunk => { log += chunk; });
const checks = [], errors = [];
const pass = name => { checks.push(name); console.log(`PASS: ${name}`); };
try {
  for (let attempt = 0; attempt < 30 && !browser; attempt++) {
    try { browser = await chromium.connectOverCDP("http://127.0.0.1:19226", { timeout: 700 }); }
    catch { await delay(250); }
  }
  assert.ok(browser, `Native WebView2 did not start. ${log}`);
  for (let attempt = 0; attempt < 30 && !page; attempt++) {
    page = browser.contexts()[0].pages().find(candidate => candidate.url().includes("tauri.localhost"));
    if (!page) await delay(200);
  }
  assert.ok(page);
  page.on("pageerror", error => errors.push(error.message));
  const settle = index => page.waitForFunction(index => {
    const image = document.querySelector("#pdf-host .pdf-page");
    return image?.dataset.page === String(index) && image.naturalWidth > 100 && document.querySelector("#pdf-viewport").getAttribute("aria-busy") === "false";
  }, index, { timeout: 20000 });
  const pixel = (x, y) => page.locator("#pdf-host .pdf-page").evaluate((image, { x, y }) => {
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d"); context.drawImage(image, 0, 0);
    return Array.from(context.getImageData(Math.floor(x * canvas.width), Math.floor(y * canvas.height), 1, 1).data);
  }, { x, y });
  await settle(0);
  await page.waitForSelector("#pdf-host .pdf-text-char");
  assert.ok(await page.locator("#pdf-host .pdf-text-layer").textContent().then(text => text.includes("Selectable text")));
  const letters = page.locator("#pdf-host .pdf-text-char");
  const first = await letters.first().boundingBox(), last = await letters.nth(9).boundingBox();
  await page.mouse.move(first.x + 1, first.y + first.height / 2);
  await page.mouse.down(); await page.mouse.move(last.x + last.width, last.y + last.height / 2, { steps: 8 }); await page.mouse.up();
  const draggedText = await page.evaluate(() => getSelection().toString());
  assert.ok(draggedText.replace(/\s/g, "").includes("electable"), `Selected PDF text: ${JSON.stringify(draggedText)}`);
  await page.keyboard.press("Control+a");
  const copied = await page.evaluate(() => {
    const data = new DataTransfer();
    document.dispatchEvent(new ClipboardEvent("copy", { clipboardData: data, bubbles: true, cancelable: true }));
    return data.getData("text/plain");
  });
  assert.ok(copied.includes("Selectable text") && copied.includes("Over image"));
  pass("real PDFium text can be dragged and copied in WebView2");
  await page.keyboard.press("Escape");
  await page.locator("#paper-settings-btn").click();
  await page.locator('[data-tone="green"]').click();
  await settle(0);
  assert.deepEqual(await pixel(.01, .01), [229, 242, 228, 255]);
  assert.deepEqual(await pixel(.2, .5), [220, 50, 20, 255]);
  pass("real paper tint replaces white while preserving colored PDF content");
  await page.locator('[data-tone="dark"]').click();
  await settle(0);
  assert.deepEqual(await pixel(.01, .01), [0, 0, 0, 255]);
  assert.deepEqual(await pixel(.2, .5), [220, 50, 20, 255]);
  await page.locator('[name="invertImages"]').check();
  await settle(0);
  assert.deepEqual(await pixel(.2, .5), [35, 205, 235, 255]);
  pass("native night mode follows the embedded-image inversion checkbox");
  await page.locator(".paper-settings-done").click();
  await page.locator("#next-btn").click();
  await settle(1);
  await delay(200);
  assert.equal(await page.locator("#pdf-host .pdf-text-layer").count(), 0);
  await page.keyboard.press("Control+a");
  assert.equal(await page.evaluate(() => getSelection().isCollapsed), true);
  pass("the actual image-only PDF never acquires a page-sized selection mask");
  await page.locator("#prev-btn").click();
  await settle(0);
  await page.waitForSelector("#pdf-host .pdf-text-char");
  await page.locator("#zoom-in").click();
  await settle(0);
  const bounds = await page.locator("#pdf-host .pdf-text-layer").boundingBox();
  const imageBounds = await page.locator("#pdf-host .pdf-page").boundingBox();
  assert.ok(Math.abs(bounds.width - imageBounds.width) < 1 && Math.abs(bounds.height - imageBounds.height) < 1);
  await page.screenshot({ path: path.join(root, "native-paper-content.png") });
  pass("the text selection layer remains aligned after real PDF zoom and paging");
  await page.locator("#window-close").click().catch(() => {});
  for (let attempt = 0; attempt < 100 && app.exitCode === null; attempt++) await delay(100);
  assert.equal(app.exitCode, 0);
  assert.deepEqual(errors, []);
  await writeFile(path.join(root, "results.json"), JSON.stringify({ checks, errors }, null, 2));
} catch (error) {
  await page?.screenshot({ path: path.join(root, "failure.png") }).catch(() => {});
  throw error;
} finally {
  if (app.exitCode === null) app.kill();
  await browser?.close().catch(() => {});
}
