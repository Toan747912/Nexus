import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import postgres from "postgres";

dotenv.config({ path: ".env.local" });

const url = process.env.DATABASE_URL;
assert.ok(url, "Thiếu DATABASE_URL trong .env.local");
assert.equal(new URL(url).username.split(".")[0], "nexus_runtime", "DATABASE_URL phải dùng nexus_runtime");

const sql = postgres(url, { prepare: false });
const rollback = new Error("rollback test data");

async function asUser(tx, userId) {
  const claims = JSON.stringify({ sub: userId, role: "authenticated" });
  await tx`select set_config('request.jwt.claims', ${claims}, true)`;
}

async function main() {
  const userA = randomUUID();
  const userB = randomUUID();
  const courseId = randomUUID();

  try {
    await sql.begin(async (tx) => {
      await asUser(tx, userA);
      await tx`insert into nexus.users (id, display_name) values (${userA}, 'User A')`;
      await tx`insert into nexus.learning_courses (id, user_id, title)
        values (${courseId}, ${userA}, 'RLS verification')`;
      assert.equal((await tx`select id from nexus.learning_courses where id = ${courseId}`).length, 1);
      process.stdout.write("✅ A tạo và đọc khóa học của mình\n");

      await asUser(tx, userB);
      assert.equal((await tx`select id from nexus.learning_courses where id = ${courseId}`).length, 0);
      assert.equal((await tx`update nexus.learning_courses set title = 'Bị sửa'
        where id = ${courseId} returning id`).length, 0);
      process.stdout.write("✅ B không đọc hoặc sửa được khóa học của A\n");

      await asUser(tx, userA);
      assert.equal((await tx`update nexus.learning_courses set deleted_at = now()
        where id = ${courseId} returning id`).length, 1);
      assert.equal((await tx`select id from nexus.learning_courses
        where id = ${courseId} and deleted_at is null`).length, 0);
      assert.equal((await tx`select id from nexus.learning_courses
        where id = ${courseId} and deleted_at is not null`).length, 1);
      process.stdout.write("✅ A xóa mềm; truy vấn dữ liệu còn hiệu lực không thấy bản ghi\n");

      assert.equal((await tx`update nexus.learning_courses set deleted_at = null
        where id = ${courseId} returning id`).length, 1);
      assert.equal((await tx`select id from nexus.learning_courses
        where id = ${courseId} and deleted_at is null`).length, 1);
      process.stdout.write("✅ A khôi phục khóa học đã xóa mềm\n");

      await asUser(tx, userB);
      assert.equal((await tx`select id from nexus.learning_courses where id = ${courseId}`).length, 0);
      throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
    process.stdout.write("✅ Dữ liệu kiểm thử đã rollback\n");
  } finally {
    await sql.end();
  }
}

main().catch((error) => {
  console.error("❌ KIỂM THỬ RLS THẤT BẠI:", error);
  process.exitCode = 1;
});
