import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { signOutAction } from "@/core/auth/auth-actions";
import { getOptionalAuth } from "@/core/auth/require-auth";

async function HomeContent() {
  await connection();
  const user = await getOptionalAuth();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-3xl rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900">Nexus — Learning Workspace</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Đang đăng nhập: <span className="font-medium text-zinc-800">{user.email}</span>
          </p>
          <p className="mt-0.5 font-mono text-xs text-zinc-400">ID: {user.userId}</p>
        </div>

        <form action={signOutAction}>
          <button
            type="submit"
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100"
          >
            Đăng xuất
          </button>
        </form>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-8">
      <Suspense fallback={<p role="status">Đang kiểm tra phiên đăng nhập...</p>}>
        <HomeContent />
      </Suspense>
    </main>
  );
}
