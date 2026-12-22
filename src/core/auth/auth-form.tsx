"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "./supabase-browser";

const inputClass =
  "mt-2 block min-h-12 w-full rounded-xl border border-indigo-100 bg-[#fafbff] px-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

function validateForm(email: string, password: string): string | null {
  if (!email || !email.includes("@")) {
    return "Vui lòng nhập địa chỉ email hợp lệ.";
  }
  if (password.length < 6) {
    return "Mật khẩu phải có ít nhất 6 ký tự.";
  }
  return null;
}

function mapAuthError(message: string, isSignIn: boolean): string {
  const lower = message.toLowerCase();
  if (lower.includes("timeout") || lower.includes("aborted")) {
    return "Kết nối tới máy chủ xác thực quá lâu. Vui lòng thử lại.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Bạn thao tác quá nhanh. Vui lòng đợi khoảng 1 phút rồi thử lại.";
  }
  if (isSignIn) {
    return "Email hoặc mật khẩu không chính xác.";
  }
  if (lower.includes("already registered")) {
    return "Email này đã được đăng ký. Vui lòng chuyển sang Đăng nhập.";
  }
  return `Không thể đăng ký: ${message}`;
}

function EmailField() {
  return (
    <div>
      <label htmlFor="email" className="block text-sm font-semibold text-slate-700">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="ban@example.com"
        className={inputClass}
      />
    </div>
  );
}

function PasswordField({ isSignIn }: { isSignIn: boolean }) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
        Mật khẩu
      </label>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={isVisible ? "text" : "password"}
          required
          minLength={6}
          autoComplete={isSignIn ? "current-password" : "new-password"}
          placeholder="Tối thiểu 6 ký tự"
          className={inputClass + " pr-14"}
        />
        <button
          type="button"
          onClick={() => setIsVisible((value) => !value)}
          aria-label={isVisible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={isVisible}
          className="absolute inset-y-0 right-1 flex size-11 items-center justify-center self-center rounded-lg text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <span aria-hidden="true" className="text-xs font-semibold">
            {isVisible ? "Ẩn" : "Hiện"}
          </span>
        </button>
      </div>
    </div>
  );
}

function SubmitButton({ isPending, isSignIn }: { isPending: boolean; isSignIn: boolean }) {
  return (
    <button
      type="submit"
      disabled={isPending}
      className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 text-base font-semibold text-white shadow-lg shadow-indigo-700/20 transition hover:bg-indigo-800 hover:shadow-xl hover:shadow-indigo-700/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:cursor-wait disabled:opacity-60"
    >
      <span>
        {isPending ? "Đang xử lý..." : isSignIn ? "Bắt đầu hành trình" : "Tạo tài khoản"}
      </span>
      {!isPending && (
        <span
          aria-hidden="true"
          className="text-xl leading-none transition-transform group-hover:translate-x-1"
        >
          →
        </span>
      )}
    </button>
  );
}

function useAuthSubmit(isSignIn: boolean) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setError(null);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const validationError = validateForm(email, password);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsPending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const result = isSignIn
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

      if (result.error) {
        setError(mapAuthError(result.error.message, isSignIn));
        return;
      }
      router.replace("/");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setError(mapAuthError(msg, isSignIn));
    } finally {
      setIsPending(false);
    }
  }

  return { error, isPending, handleSubmit, clearError: () => setError(null) };
}

function AuthIntro({ isSignIn }: { isSignIn: boolean }) {
  return (
    <>
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-indigo-600">
        {isSignIn ? "Rất vui khi bạn trở lại" : "Một khởi đầu mới"}
      </p>
      <div className="mb-8 mt-3">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          {isSignIn ? "Chào mừng trở lại" : "Bắt đầu cùng Nexus"}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {isSignIn
            ? "Đăng nhập để tiếp tục những điều bạn đang xây dựng."
            : "Tạo tài khoản để dành một nơi cho hành trình học tập của bạn."}
        </p>
      </div>
    </>
  );
}

export function AuthForm() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const isSignIn = mode === "signin";
  const { error, isPending, handleSubmit, clearError } = useAuthSubmit(isSignIn);

  return (
    <div className="auth-enter-delayed w-full max-w-md rounded-[2rem] border border-white/90 bg-white/95 px-6 py-8 shadow-[0_28px_80px_-35px_rgba(30,41,90,0.35)] sm:px-10 sm:py-10">
      <AuthIntro isSignIn={isSignIn} />
      <form onSubmit={handleSubmit} className="space-y-5">
        <EmailField />
        <PasswordField isSignIn={isSignIn} />
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </p>
        )}
        <SubmitButton isPending={isPending} isSignIn={isSignIn} />
      </form>
      <div className="mt-7 border-t border-slate-100 pt-6 text-center text-sm text-slate-600">
        {isSignIn ? "Chưa có tài khoản? " : "Đã có tài khoản? "}
        <button
          type="button"
          onClick={() => {
            clearError();
            setMode(isSignIn ? "signup" : "signin");
          }}
          className="min-h-11 font-semibold text-indigo-700 underline-offset-4 transition hover:text-indigo-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >
          {isSignIn ? "Đăng ký ngay" : "Đăng nhập"}
        </button>
      </div>
    </div>
  );
}
