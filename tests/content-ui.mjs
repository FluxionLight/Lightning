import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import { chromium } from "playwright";
import { installTauriMock } from "./helpers/mock-tauri.mjs";
import { clickApp, activateTab, chooseReadingMode } from "./helpers/reader-actions.mjs";

await mkdir("test-results", { recursive: true });
const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, clearScreen: false });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.LIGHTNING_TEST_BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true });
const checks = [], errors = [];
const pass = name => { checks.push(name); console.log(`PASS: ${name}`); };
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
page.on("pageerror", error => errors.push(error.message));
await page.addInitScript(installTauriMock);
const settle = () => page.waitForFunction(() => document.querySelector("#pdf-viewport")?.getAttribute("aria-busy") === "false" && !!document.querySelector("#pdf-host .pdf-page"));
const settings = async () => { await clickApp(page, "#paper-settings-btn"); await page.waitForSelector("dialog.paper-settings[open]"); };
try {
  await page.goto(server.resolvedUrls.local[0]);
  await page.evaluate(() => {
    window.testMock.textLayouts = { 1: { 0: Array.from("Select this text\nSecond line", (text, index) => ({
      text, x: .08 + (index < 17 ? index : index - 17) * .023, y: index < 17 ? .15 : .22,
      width: text === "\n" ? 0 : .023, height: text === "\n" ? 0 : .025,
    })) } };
  });
  await clickApp(page, "#open-btn");
  await settle();
  await page.waitForSelector(".pdf-text-char");
  const geometry = await page.locator(".document-active").boundingBox();
  await settings();
  assert.equal(await page.locator('[name="invertImages"]').isEnabled(), false);
  await page.locator('[data-tone="green"]').click();
  await settle();
  await page.locator(".paper-settings-done").click();
  assert.equal((await page.locator("#pdf-host .pdf-page").getAttribute("data-appearance")).split(":")[0], "green");
  assert.deepEqual(await page.locator(".document-active").boundingBox(), geometry);
  pass("per-file paper tone changes without moving or resizing the document");

  await settings();
  await page.locator('[data-tone="dark"]').click();
  await settle();
  await page.locator('[name="invertImages"]').check();
  await page.locator('[name="deepen"]').check();
  await settle();
  await page.locator(".paper-settings-done").click();
  await page.waitForTimeout(450);
  const state = await page.evaluate(() => window.testMock.saves.at(-1).paperAppearance);
  assert.deepEqual(state, { tone: "dark", invertImages: true, deepen: true });
  assert.ok(await page.evaluate(() => window.testMock.renders.some(request => request.appearance?.tone === "dark" && request.appearance?.invertImages && request.appearance?.deepen)));
  pass("night image inversion and deeper colors reach native rendering and persistent per-file state");

  await page.evaluate(() => { window.testMock.nextPath = "C:/fixture/b.pdf"; });
  await clickApp(page, "#open-btn");
  await settle();
  assert.equal(await page.locator(".document-active .pdf-text-layer").count(), 0);
  assert.equal(await page.locator("#pdf-host .pdf-page").getAttribute("data-appearance"), "normal:false:false");
  pass("an image-only PDF has no selectable layer and starts with its own normal paper tone");

  await activateTab(page, 0);
  await settle();
  assert.equal(await page.locator("#pdf-host .pdf-page").getAttribute("data-appearance"), "dark:true:true");
  const characters = page.locator("#pdf-host .pdf-text-char");
  await characters.first().waitFor();
  const first = await characters.first().boundingBox();
  const fifth = await characters.nth(5).boundingBox();
  const originalPosition = await page.locator(".document-active").boundingBox();
  await page.mouse.move(first.x + 1, first.y + first.height / 2);
  await page.mouse.down();
  await page.mouse.move(fifth.x + fifth.width, fifth.y + fifth.height / 2, { steps: 8 });
  await page.mouse.up();
  assert.ok((await page.evaluate(() => getSelection().toString())).replace(/\s/g, "").includes("elect"));
  assert.deepEqual(await page.locator(".document-active").boundingBox(), originalPosition);
  pass("dragging real text selects characters without dragging the paper");

  await page.keyboard.press("Control+a");
  const copied = await page.evaluate(() => {
    const data = new DataTransfer();
    document.dispatchEvent(new ClipboardEvent("copy", { clipboardData: data, bubbles: true, cancelable: true }));
    return data.getData("text/plain");
  });
  assert.equal(copied, "Select this text\nSecond line");
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => getSelection().isCollapsed), true);
  pass("Ctrl+A and copying are limited to PDF text, retain line breaks, and Escape clears selection");

  await chooseReadingMode(page, "paper");
  await settle();
  await page.waitForFunction(() => window.testMock.renders.some(request => request.zoom < .3 && request.appearance?.tone === "dark"));
  pass("paper stack previews request the same document color settings");

  await settings();
  await page.locator('[data-tone="yellow"]').click();
  await page.locator('[data-tone="normal"]').click();
  await page.locator('[data-tone="green"]').click();
  await settle();
  await page.locator(".paper-settings-done").click();
  assert.equal((await page.locator("#pdf-host .pdf-page").getAttribute("data-appearance")).split(":")[0], "green");
  await page.screenshot({ path: "test-results/paper-settings.png" });
  pass("rapid paper changes discard superseded rasters");
  await page.reload();
  await clickApp(page, "#open-btn");
  await settle();
  assert.equal((await page.locator("#pdf-host .pdf-page").getAttribute("data-appearance")).split(":")[0], "green");
  pass("paper settings survive reopening the application and file");
  assert.deepEqual(errors, []);
  await writeFile("test-results/content-results.json", JSON.stringify({ checks, errors }, null, 2));
} catch (error) {
  await page.screenshot({ path: "test-results/content-failure.png" });
  throw error;
} finally {
  await browser.close();
  await server.close();
}
