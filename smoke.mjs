import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  for (const width of [1440, 1024, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 970 } });
    p.setDefaultTimeout(4000);
    p.on("pageerror", console.error);
    await p.goto("http://localhost:3000", { waitUntil: "networkidle" });
    await p.screenshot({ path: "/tmp/dashboard" + width + ".png" });
    assert.equal(await p.locator("article").count(), 6);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.locator(".search input").fill("Leeds");
    await p.locator("article").waitFor();
    await p.locator(".heart").click();
    await p.reload({ waitUntil: "networkidle" });
    await p.locator("nav button").nth(1).click();
    await p.getByText("BMW 320d").waitFor();
    await p.locator("article .primary").click();
    await p.getByText("Maximum bid").waitFor();
    await p.keyboard.press("Escape");
    await p.getByText("EN", { exact: true }).click();
    await p.getByText("Panou", { exact: true }).waitFor();
    await p.locator("nav button").nth(2).click();
    await p.locator("dialog .primary").first().click();
    await p.locator("dialog .link").waitFor();
    await p.keyboard.press("Escape");
    assert.equal(
      (
        await p.request.post("http://localhost:3000/api/service", {
          data: { action: "checkout" },
        })
      ).status(),
      401,
    );
    console.log(width, "OK");
  }
} finally {
  await browser.close();
}
