import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  for (const width of [1440, 1024, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 970 } });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base, { waitUntil: "networkidle" });
    await p.screenshot({ path: "/tmp/dashboard" + width + ".png" });
    assert.equal(await p.locator("article").count(), 6);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width < 1000) await p.locator(".mobile").click();
    const count = async (n) =>
      assert.equal(await p.locator("article").count(), n);
    const radio = p.locator("aside input[type=radio]");
    for (const i of [1, 2, 0]) {
      await radio.nth(i).check();
      await count(i ? 3 : 6);
    }
    const check = p.locator("aside input[type=checkbox]");
    await check.first().check();
    await count(1);
    await check.first().uncheck();
    await check.last().check();
    await count(5);
    await check.last().uncheck();
    for (const select of await p.locator("aside select").all()) {
      await select.selectOption("2");
      await count(2);
      await select.selectOption("0");
    }
    await p.locator("aside input[type=range]").press("Home");
    await count(0);
    await p.locator("aside .link").click();
    await count(6);
    for (const [i, title] of ["Audi", "BMW", "Ford", "BMW"].entries()) {
      await p.locator(".sort select").selectOption(String(i));
      assert.ok(
        (await p.locator("article h2").first().innerText()).includes(title),
      );
    }
    for (const button of [".avatar", ".pro", "nav button:last-child"]) {
      await p.locator(button).click();
      await p.locator("dialog").waitFor();
      if (button.startsWith("nav")) {
        const numbers = p.locator("dialog input[type=number]");
        for (const [i, v] of [4000, 6000, 5500, 12.5, 20, 100].entries())
          await numbers.nth(i).fill(String(v));
        await p.locator("dialog input[type=checkbox]").check();
        for (const val of ["£500", "£900", "£5,500", "£4,000"])
          await p.getByText(val, { exact: true }).last().waitFor();
      }
      await p.keyboard.press("Escape");
    }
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
        await p.request.post(new URL("/api/service", base).href, {
          data: { action: "checkout" },
        })
      ).status(),
      401,
    );
    assert.deepEqual(errors, []);
    console.log(width, "OK");
  }
} finally {
  await browser.close();
}
