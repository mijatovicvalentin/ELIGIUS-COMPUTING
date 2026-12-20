import { test, expect } from "@playwright/test";
test("solve, change units, animate, annotate, find, reopen and delete", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".final")).toContainText("62.74");
  await page.getByLabel("Result unit").selectOption("ft");
  await expect(page.locator(".final")).toContainText("ft");
  await page.getByRole("button", { name: "Play animation" }).click();
  await expect.poll(() => page.getByLabel("Time", { exact: true }).inputValue()).not.toBe("0.36");
  await page.getByRole("button", { name: "Pause animation" }).click();
  await page.getByRole("button", { name: "3D" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "New problem" }).click();
  await page.locator("#question").fill("x^2-5x+6=0");
  await page.getByRole("button", { name: "Solve problem" }).click();
  await expect(page.locator(".final")).toContainText("3");
  await expect(page.locator(".recharts-line-curve")).toBeVisible();
  await page.getByRole("button", { name: "Save to archive" }).click();
  await page.getByLabel("Title", { exact: true }).fill("My equation");
  await page.getByLabel("Tags").fill("math, roots");
  await page.getByLabel("Notes").fill("Quadratic from class");
  await page.getByRole("button", { name: "Save solution" }).click();
  await page.getByRole("link", { name: "Archive" }).click();
  await expect(page.locator(".archive-row")).toHaveCount(1);
  await page.getByLabel("Search solutions").fill("from class");
  await page.getByLabel("Tag", { exact: true }).selectOption("roots");
  await page.getByRole("button", { name: "Favorite", exact: true }).click();
  await page.getByLabel("Saved status").selectOption("Favorites");
  await page.locator(".archive-name").click();
  await expect(page.getByRole("dialog")).toContainText("quadratic formula");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Markdown" }).click();
  expect((await download).suggestedFilename()).toBe("solution.md");
  await page.getByRole("dialog").getByRole("link", { name: "Open in solver" }).click();
  await expect(page.locator("#question")).toHaveValue("x^2-5x+6=0");
  await page.getByRole("link", { name: "Archive" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Delete solution").click();
  await expect(page.locator(".archive-row")).toHaveCount(0);
});
test("custom formulas and library handoff", async ({ page }) => {
  await page.goto("/database");
  await page.getByRole("button", { name: "New formula" }).click();
  const inputs = page.getByRole("dialog").locator("input");
  for (const [i, text] of [
    "Test force",
    "Dynamics",
    "F=ma",
    "F=m*a",
    "m, a",
    "Fixed mass",
    "m=F/a",
  ].entries())
    await inputs.nth(i).fill(text);
  await page.getByRole("button", { name: "Save formula" }).click();
  await page.getByLabel("Domain filter").selectOption("My formulas");
  await expect(page.locator(".formula")).toHaveCount(1);
  await page.getByLabel("Edit formula").click();
  await inputs.first().fill("Revised force");
  await page.getByRole("button", { name: "Save formula" }).click();
  await expect(page.locator(".formula")).toContainText("Revised force");
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Delete formula").click();
  await expect(page.locator(".formula")).toHaveCount(0);
  await page.getByLabel("Domain filter").selectOption("All domains");
  await page.getByLabel("Search formulas").fill("Quadratic formula");
  await page.getByText("View details").click();
  await page.getByRole("dialog").getByRole("link", { name: "Send to solver" }).click();
  await expect(page.locator("#question")).toHaveValue("solve(a*x^2+b*x+c=0,x)");
  await page.getByRole("button", { name: "Solve problem" }).click();
  await expect(page.locator(".final")).toBeVisible();
});
test("time-dependent model, curves, phase portrait and matrix operations", async ({ page }) => {
  test.setTimeout(80000);
  await page.goto("/lab");
  await page.getByLabel("Physical model").selectOption("Free quantum packet");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  const initial = await canvas.screenshot();
  await page.getByLabel("Time", { exact: true }).press("End");
  await expect.poll(async () => !(await canvas.screenshot()).equals(initial)).toBeTruthy();
  await page.getByRole("button", { name: "Record", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause animation" })).toBeVisible();
  await expect.poll(() => page.getByLabel("Time", { exact: true }).inputValue()).not.toBe("1");
  await expect(page.getByRole("button", { name: "Stop & save" })).toBeEnabled();
  await page.getByRole("button", { name: "Pause animation" }).click();
  const video = page.waitForEvent("download", { timeout: 15000 });
  await page.getByRole("button", { name: "Stop & save" }).click();
  const file = await video;
  expect(file.suggestedFilename()).toMatch(/\.(webm|mp4)$/);
  expect(await file.failure()).toBeNull();
  const upload = await page.evaluateHandle(() =>
    document.body.appendChild(document.createElement("input")),
  );
  await upload.evaluate((el) => {
    el.type = "file";
    el.hidden = true;
  });
  await upload
    .asElement()!
    .setInputFiles({
      name: file.suggestedFilename(),
      mimeType: file.suggestedFilename().endsWith("webm") ? "video/webm" : "video/mp4",
      buffer: await (await import("node:fs/promises")).readFile(await file.path()),
    });
  const size = await upload.evaluate(async (el) => {
    const clip = document.createElement("video");
    const blob = el.files![0];
    clip.src = URL.createObjectURL(blob);
    await new Promise<void>((done, fail) => {
      clip.onloadeddata = () => done();
      clip.onerror = () => fail(Error("Unable to decode video"));
    });
    URL.revokeObjectURL(clip.src);
    el.remove();
    return [clip.videoWidth, clip.videoHeight, blob.size];
  });
  expect(size[0]).toBeGreaterThan(100);
  expect(size[1]).toBeGreaterThan(100);
  expect(size[2]).toBeGreaterThan(1024);
  await page.getByRole("button", { name: "Add function" }).click();
  await expect(page.locator(".controls textarea")).toHaveCount(2);
  await page.getByText("2D curves").click();
  await expect(page.locator(".recharts-line-curve")).toHaveCount(2);
  await page.getByRole("button", { name: "Phase portrait" }).click();
  await expect(canvas).toBeVisible();
  await page.getByText("Matrix & vector").click();
  await page.getByLabel("Operation", { exact: true }).selectOption("Cross product");
  await page.getByText("Calculate", { exact: true }).click();
  await expect(page.locator(".card-math")).toContainText("6");
});
test("optional local SymPy worker solves an improper integral", async ({ page }) => {
  test.setTimeout(155000);
  await page.goto("/");
  await page.getByRole("button", { name: "Examples" }).click();
  await page.getByRole("button", { name: "Gaussian integral" }).click();
  await expect(page.locator(".final")).toContainText("π", { timeout: 125000 });
  await expect(page.locator(".step-panel")).toContainText("endpoint limits");
  await page.getByRole("button", { name: "Examples" }).click();
  await page.getByRole("button", { name: "Hessian matrix" }).click();
  await expect(page.locator(".step-panel")).toContainText("first partial derivatives");
});
test("mobile layout, dark mode and missing parameter", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings");
  await page.getByRole("button", { name: "dark", exact: true }).click();
  await page.getByLabel("Precision", { exact: true }).selectOption("4");
  await page.getByRole("link", { name: "Solver", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator(".final")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.locator("#question").fill("An object is launched at 20 m/s. Find its range.");
  await page.getByRole("button", { name: "Solve problem" }).click();
  await expect(page.locator(".issue")).toContainText("angle");
  await expect(page.locator(".issue")).toContainText("20 m/s");
});
