import { chromium } from "playwright";
import { mkdir, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.DEMO_URL ?? "http://127.0.0.1:8080";
const outputDir = path.resolve("../docs");
const videoDir = path.join(outputDir, "raw-video");

await mkdir(outputDir, { recursive: true });
await rm(videoDir, { recursive: true, force: true });
await mkdir(videoDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  recordVideo: {
    dir: videoDir,
    size: { width: 1440, height: 900 },
  },
});
const page = await context.newPage();

await page.goto(baseUrl, { waitUntil: "networkidle" });
await page.request.delete(`${baseUrl}/api/knowledge`);
await page.reload({ waitUntil: "networkidle" });
await page.screenshot({ path: path.join(outputDir, "screenshot-empty.png"), fullPage: true });
await page.waitForTimeout(1200);

await page.getByRole("button", { name: "Load demo company" }).click();
await page.getByText("3 demo documents indexed").waitFor();
await page
  .locator(".metric")
  .filter({ hasText: "Documents indexed" })
  .locator("strong")
  .waitFor();
await page.waitForTimeout(1200);

await page
  .getByRole("button", { name: "What is the return and refund policy?" })
  .click();
await page.getByText("Verified sources").waitFor({ timeout: 120_000 });
await page.waitForTimeout(2500);
await page.screenshot({ path: path.join(outputDir, "screenshot.png"), fullPage: true });

await context.close();

const mobileContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
});
const mobilePage = await mobileContext.newPage();
await mobilePage.goto(baseUrl, { waitUntil: "networkidle" });
const hasHorizontalOverflow = await mobilePage.evaluate(
  () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
);
if (hasHorizontalOverflow) throw new Error("Mobile layout has horizontal overflow");
await mobilePage.screenshot({
  path: path.join(outputDir, "screenshot-mobile.png"),
  fullPage: true,
});
await mobileContext.close();
await browser.close();

const files = await readdir(videoDir);
const recording = files.find((file) => file.endsWith(".webm"));
if (!recording) throw new Error("Playwright did not create a video");
await rename(path.join(videoDir, recording), path.join(outputDir, "demo.webm"));
await rm(videoDir, { recursive: true, force: true });
