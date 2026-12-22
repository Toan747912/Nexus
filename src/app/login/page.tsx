import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthForm } from "@/core/auth/auth-form";
import { getOptionalAuth } from "@/core/auth/require-auth";
import { LoginStory } from "./login-story";
import "./login.css";

async function LoginContent() {
  await connection();
  const user = await getOptionalAuth();
  if (user) {
    redirect("/");
  }

  return <AuthForm />;
}

export default function LoginPage() {
  return (
    <main id="main-content" className="grid min-h-dvh min-w-0 grid-cols-[minmax(0,1fr)] bg-[#f5f6fb] lg:grid-cols-[1.04fr_0.96fr]">
      <LoginStory />
      <section className="flex min-w-0 items-center justify-center px-5 py-4 sm:px-8 sm:py-8 lg:py-12">
        <Suspense fallback={<p role="status" className="text-sm text-indigo-700">Đang kiểm tra phiên đăng nhập...</p>}>
          <LoginContent />
        </Suspense>
      </section>
    </main>
  );
}
