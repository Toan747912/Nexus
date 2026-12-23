import { expect, test, type Page } from "@playwright/test";

const userA = {
  email: process.env.E2E_USER_A_EMAIL ?? "",
  password: process.env.E2E_USER_A_PASSWORD ?? "",
};
const userB = {
  email: process.env.E2E_USER_B_EMAIL ?? "",
  password: process.env.E2E_USER_B_PASSWORD ?? "",
};
const hasCredentials = Boolean(userA.email && userA.password && userB.email && userB.password);

async function loginAs(page: Page, email: string, password: string) {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Chào mừng trở lại" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: /Bắt đầu hành trình/ }).click();
  await expect(page).not.toHaveURL(/\/login(?:\?|$)/);
  await expect(page.getByRole("button", { name: "Đăng xuất" })).toBeVisible();
}

async function maybeReviewFlashcards(page: Page) {
  const flip = page.getByRole("button", { name: "Lật thẻ" });
  if (!await flip.isVisible()) return;
  await flip.click();
  await expect(page.getByRole("button", { name: "Xem từ khóa" })).toBeVisible();
  await page.getByRole("button", { name: "Tiếp →" }).click();
  await expect(flip).toBeVisible();
}

async function createLesson(page: Page, title: string, course: string) {
  const openForm = page.getByRole("button", { name: "+ Tạo bài mới", exact: true });
  if (await openForm.isVisible()) await openForm.click();
  await page.getByLabel(/Tên khóa học/i).fill(course);
  await page.getByLabel(/Tên bài học/i).fill(title);
  await expect(page.getByLabel(/Link nguồn/i)).toBeEmpty();
  await page.getByLabel(/Nội dung tiếng Anh hoặc phụ đề/i)
    .fill("First sentence for E2E.\nSecond sentence for testing persistence.");
  await page.getByRole("button", { name: "Lưu bài học vào DB" }).click();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
}

async function openLibrary(page: Page) {
  await page.getByRole("button", { name: "Thư viện", exact: true }).click();
  await expect(page.getByText(/Danh sách bài học & phiên bản/)).toBeVisible();
  await expect(page.getByText("Đang tải thư viện...")).toHaveCount(0);
}

test.describe("Luồng học tập và cô lập A/B", () => {
  test.skip(!hasCredentials, "Cần E2E_USER_A_* và E2E_USER_B_* trong .env.local");

  test("A tạo bài không URL, F5 và Thư viện giữ bài; B không thấy bài của A", async ({ page }, testInfo) => {
    test.slow();
    const title = `E2E Lesson ${testInfo.project.name} ${Date.now()}`;
    const course = `Khóa học E2E ${testInfo.project.name}`;

    await loginAs(page, userA.email, userA.password);
    await page.goto("/learning");
    await maybeReviewFlashcards(page);
    await createLesson(page, title, course);

    await page.reload();
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await openLibrary(page);
    await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(1);

    await page.goto("/");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(/\/login(?:\?|$)/);
    await loginAs(page, userB.email, userB.password);
    await page.goto("/learning");
    await expect(page.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
    await openLibrary(page);
    await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(0);
  });
});
