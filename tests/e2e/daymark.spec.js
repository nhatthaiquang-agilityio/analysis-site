const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("adds, completes, and deletes a task", async ({ page }) => {
  await page.getByLabel("New task").fill("E2E task");
  await page.getByRole("button", { name: "Add task" }).click();

  const row = page.locator("[data-task-id]").filter({ hasText: "E2E task" });
  await expect(row).toBeVisible();

  await row.getByRole("button", { name: "Mark complete" }).click();
  await expect(row).toHaveCount(0);

  await page.getByRole("button", { name: /Show completed/i }).click();
  const completed = page.locator("#completed-list").filter({ hasText: "E2E task" });
  await expect(completed).toBeVisible();

  await completed.getByRole("button", { name: "Delete task" }).click();
  await expect(page.locator("#completed-list").filter({ hasText: "E2E task" })).toHaveCount(0);
});

test("adds and deletes a note", async ({ page }) => {
  await page.getByRole("button", { name: "Add a note" }).click();
  await page.getByLabel("Note title").fill("E2E note");
  await page.getByLabel("Note content").fill("Created by Playwright");
  await page.getByRole("button", { name: "Save note" }).click();

  await expect(page.getByText("E2E note")).toBeVisible();
  await expect(page.getByText("Created by Playwright")).toBeVisible();

  await page.locator(".note-card").filter({ hasText: "E2E note" })
    .getByRole("button", { name: "Delete note" }).click();
  await expect(page.locator(".note-card").filter({ hasText: "E2E note" })).toHaveCount(0);
});

test("search filters tasks and notes", async ({ page }) => {
  await page.getByLabel("Search tasks and notes").fill("proposal");
  await expect(page.locator("#task-list")).toContainText("Review the project proposal");
  await expect(page.locator("#task-list")).not.toContainText("Pick up a few things");

  await page.getByLabel("Search tasks and notes").fill("bookstore");
  await expect(page.locator("#notes-list")).toContainText("Weekend ideas");
});

test("task changes persist across reload", async ({ page }) => {
  await page.getByLabel("New task").fill("Persistent task");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.reload();
  await expect(page.locator("#task-list")).toContainText("Persistent task");
});
