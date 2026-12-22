import "server-only";
import { createSupabaseServerClient } from "./supabase-server";

export interface AuthenticatedUser {
  userId: string;
  email: string | null;
}

export class UnauthenticatedError extends Error {
  readonly code = "UNAUTHENTICATED";

  constructor(message = "Bạn cần đăng nhập để thực hiện thao tác này.") {
    super(message);
    this.name = "UnauthenticatedError";
  }
}

/**
 * Lấy thông tin người dùng đã được Supabase Auth xác thực trên server.
 * Tuyệt đối không nhận userId từ client gửi lên.
 */
export async function getOptionalAuth(): Promise<AuthenticatedUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  return {
    userId: data.user.id,
    email: data.user.email ?? null,
  };
}

export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getOptionalAuth();
  if (!user) {
    throw new UnauthenticatedError();
  }
  return user;
}