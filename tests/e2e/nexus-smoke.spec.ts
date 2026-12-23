import { expect, test } from "@playwright/test";

test("khách chưa đăng nhập được chuyển về login, không lỗi và không tràn ngang", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  for (const path of ["/", "/learning"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login(?:\?|$)/);
    await expect(page.getByRole("heading", { name: "Chào mừng trở lại" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Bắt đầu hành trình/ })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow, `Trang login tràn ngang sau khi mở ${path}`).toBe(false);
  }

  expect(errors).toEqual([]);
});
