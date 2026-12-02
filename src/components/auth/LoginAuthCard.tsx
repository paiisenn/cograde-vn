"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, GraduationCap, Loader2, UserCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  normalizeStudentLoginEmail,
  sanitizeRedirectPath,
  validateConfirmPassword,
  validateEmailRealtime,
  validatePasswordRealtime,
} from "@/lib/auth/validation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AuthRoleTab = "teacher" | "student";
type TeacherMode = "login" | "register";

export function LoginAuthCard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab: AuthRoleTab =
    searchParams.get("tab") === "student" ? "student" : "teacher";
  const initialMode: TeacherMode =
    searchParams.get("mode") === "register" ? "register" : "login";
  const redirectParam = searchParams.get("redirect");
  const oauthError = searchParams.get("error");

  const [roleTab, setRoleTab] = useState<AuthRoleTab>(initialTab);
  const [teacherMode, setTeacherMode] = useState<TeacherMode>(initialMode);

  // Teacher fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);

  // Student fields
  const [studentIdentifier, setStudentIdentifier] = useState("");
  const [studentPassword, setStudentPassword] = useState("");

  // Visibility & submit state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(
    oauthError === "oauth_failed"
      ? "Đăng nhập Google chưa hoàn tất. Vui lòng thử lại."
      : oauthError === "db_not_configured"
        ? "Hệ thống chưa cấu hình kết nối cơ sở dữ liệu."
        : null
  );
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const emailValidation = validateEmailRealtime(email);
  const passwordValidation = validatePasswordRealtime(password);
  const confirmValidation = validateConfirmPassword(password, confirmPassword);

  const showEmailError = emailTouched && !emailValidation.valid;
  const showPasswordError = passwordTouched && !passwordValidation.valid;
  const showConfirmError =
    teacherMode === "register" && confirmTouched && !confirmValidation.valid;
  const showConfirmMatch =
    teacherMode === "register" &&
    confirmPassword.length > 0 &&
    confirmValidation.valid;

  async function handleTeacherSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setEmailTouched(true);
    setPasswordTouched(true);

    if (!emailValidation.valid) {
      setFormError(emailValidation.messageVi || "Email chưa hợp lệ.");
      return;
    }

    if (!passwordValidation.valid) {
      setFormError(passwordValidation.messageVi || "Mật khẩu chưa hợp lệ.");
      return;
    }

    if (teacherMode === "register") {
      setConfirmTouched(true);
      if (fullName.trim().length < 2) {
        setFormError("Vui lòng nhập họ tên giáo viên (tối thiểu 2 ký tự).");
        return;
      }
      if (!confirmValidation.valid) {
        setFormError(confirmValidation.messageVi || "Mật khẩu nhập lại chưa khớp.");
        return;
      }
    }

    const supabase = createClient();
    if (!supabase) {
      setFormError(
        "Chưa cấu hình kết nối Supabase. Vui lòng kiểm tra biến môi trường."
      );
      return;
    }

    setSubmitting(true);
    try {
      if (teacherMode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
            password,
          }),
        });

        const payload = (await res.json()) as {
          ok: boolean;
          error?: { code?: string; messageVi?: string };
        };

        if (!res.ok) {
          // Graceful fallback to standard Supabase signUp if admin registration is unavailable
          if (
            payload.error?.code === "ADMIN_NOT_CONFIGURED" ||
            payload.error?.code === "SERVICE_UNAVAILABLE"
          ) {
            const { error: signUpError } = await supabase.auth.signUp({
              email: email.trim().toLowerCase(),
              password,
              options: {
                data: { full_name: fullName.trim() },
              },
            });
            if (signUpError) {
              setFormError(
                "Không thể đăng ký lúc này. Vui lòng kiểm tra lại email hoặc thử lại sau ít phút."
              );
              return;
            }
            setFormSuccess(
              "Đã gửi yêu cầu đăng ký. Nếu Supabase bật xác nhận email, hãy kiểm tra hộp thư của bạn."
            );
            return;
          }

          setFormError(
            payload.error?.messageVi || "Không thể tạo tài khoản. Vui lòng thử lại."
          );
          return;
        }
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        setFormError("Email hoặc mật khẩu chưa chính xác.");
        return;
      }

      const target = sanitizeRedirectPath(redirectParam, "/dashboard");
      router.push(target);
      router.refresh();
    } catch {
      setFormError("Kết nối gián đoạn. Vui lòng thử lại sau giây lát.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setFormError(null);
    const supabase = createClient();
    if (!supabase) {
      setFormError("Chưa cấu hình kết nối Supabase.");
      return;
    }

    setGoogleLoading(true);
    try {
      const nextPath = sanitizeRedirectPath(redirectParam, "/dashboard");
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
        },
      });
      if (error) {
        setFormError("Không thể kết nối Google OAuth lúc này.");
        setGoogleLoading(false);
      }
    } catch {
      setFormError("Không thể kết nối Google OAuth lúc này.");
      setGoogleLoading(false);
    }
  }

  async function handleStudentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const normalizedEmail = normalizeStudentLoginEmail(studentIdentifier);
    if (!normalizedEmail) {
      setFormError("Vui lòng nhập mã học sinh hoặc tên đăng nhập do giáo viên cấp.");
      return;
    }
    if (!studentPassword) {
      setFormError("Vui lòng nhập mật khẩu.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setFormError("Chưa cấu hình kết nối Supabase.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: studentPassword,
      });

      if (error) {
        setFormError(
          "Tên đăng nhập hoặc mật khẩu chưa đúng. Nếu quên mật khẩu, hãy nhắn thầy/cô cấp lại."
        );
        return;
      }

      const target = sanitizeRedirectPath(redirectParam, "/student/dashboard");
      router.push(target);
      router.refresh();
    } catch {
      setFormError("Kết nối gián đoạn. Vui lòng thử lại sau giây lát.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
      {/* Role Tab Switcher */}
      <div
        role="tablist"
        aria-label="Chọn vai trò đăng nhập"
        className="grid grid-cols-2 gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={roleTab === "teacher"}
          onClick={() => {
            setRoleTab("teacher");
            setFormError(null);
            setFormSuccess(null);
          }}
          className={cn(
            "cg-pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm px-3 text-sm font-semibold",
            roleTab === "teacher"
              ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          )}
        >
          <UserCheck className="h-4 w-4" aria-hidden="true" />
          Giáo viên
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={roleTab === "student"}
          onClick={() => {
            setRoleTab("student");
            setFormError(null);
            setFormSuccess(null);
          }}
          className={cn(
            "cg-pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm px-3 text-sm font-semibold",
            roleTab === "student"
              ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          )}
        >
          <GraduationCap className="h-4 w-4" aria-hidden="true" />
          Học sinh
        </button>
      </div>

      {roleTab === "teacher" ? (
        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-2">
            <h1 className="text-xl font-bold text-[var(--ink-primary)]">
              {teacherMode === "login"
                ? "Đăng nhập tài khoản giáo viên"
                : "Tạo tài khoản giáo viên"}
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            {teacherMode === "login"
              ? "Quản lý lớp học, duyệt bài Writing 30 giây và xuất Thẻ Zalo."
              : "Miễn phí tối đa 10 lớp học và tặng sẵn 15 lượt chấm đầu tiên."}
          </p>

          <form onSubmit={handleTeacherSubmit} className="mt-6 space-y-4" noValidate>
            {teacherMode === "register" && (
              <div>
                <label
                  htmlFor="teacher-fullname"
                  className="block text-sm font-medium text-[var(--ink-primary)]"
                >
                  Họ tên hoặc tên lớp
                </label>
                <input
                  id="teacher-fullname"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Cô Mai Anh — IELTS"
                  className="mt-1.5 block min-h-[44px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-primary)]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="teacher-email"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                Email
              </label>
              <input
                id="teacher-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (!emailTouched) setEmailTouched(true);
                }}
                onBlur={() => setEmailTouched(true)}
                aria-invalid={showEmailError}
                aria-describedby={showEmailError ? "teacher-email-error" : undefined}
                placeholder="co.mai@gmail.com"
                className={cn(
                  "mt-1.5 block min-h-[44px] w-full rounded-md border bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]",
                  showEmailError
                    ? "border-[var(--danger-bg)]"
                    : "border-[var(--border-hairline)] focus:border-[var(--brand-primary)]"
                )}
              />
              {showEmailError && (
                <p
                  id="teacher-email-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[var(--danger-bg)]"
                >
                  {emailValidation.messageVi}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="teacher-password"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                Mật khẩu
              </label>
              <div className="relative mt-1.5">
                <input
                  id="teacher-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    teacherMode === "login" ? "current-password" : "new-password"
                  }
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (!passwordTouched) setPasswordTouched(true);
                  }}
                  onBlur={() => setPasswordTouched(true)}
                  aria-invalid={showPasswordError}
                  aria-describedby={
                    showPasswordError ? "teacher-password-error" : undefined
                  }
                  placeholder="Tối thiểu 8 ký tự"
                  className={cn(
                    "block min-h-[44px] w-full rounded-md border bg-[var(--bg-surface)] pl-3.5 pr-12 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]",
                    showPasswordError
                      ? "border-[var(--danger-bg)]"
                      : "border-[var(--border-hairline)] focus:border-[var(--brand-primary)]"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-0 top-0 inline-flex h-[44px] w-[44px] items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {showPasswordError && (
                <p
                  id="teacher-password-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[var(--danger-bg)]"
                >
                  {passwordValidation.messageVi}
                </p>
              )}
            </div>

            {teacherMode === "register" && (
              <div>
                <label
                  htmlFor="teacher-confirm-password"
                  className="block text-sm font-medium text-[var(--ink-primary)]"
                >
                  Nhập lại mật khẩu
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="teacher-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (!confirmTouched) setConfirmTouched(true);
                    }}
                    onBlur={() => setConfirmTouched(true)}
                    aria-invalid={showConfirmError}
                    aria-describedby={
                      showConfirmError ? "teacher-confirm-error" : undefined
                    }
                    placeholder="Nhập lại mật khẩu phía trên"
                    className={cn(
                      "block min-h-[44px] w-full rounded-md border bg-[var(--bg-surface)] pl-3.5 pr-12 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]",
                      showConfirmError
                        ? "border-[var(--danger-bg)]"
                        : showConfirmMatch
                          ? "border-[var(--brand-accent)]"
                          : "border-[var(--border-hairline)] focus:border-[var(--brand-primary)]"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? "Ẩn mật khẩu nhập lại"
                        : "Hiện mật khẩu nhập lại"
                    }
                    className="absolute right-0 top-0 inline-flex h-[44px] w-[44px] items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {showConfirmError && (
                  <p
                    id="teacher-confirm-error"
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-[var(--danger-bg)]"
                  >
                    {confirmValidation.messageVi}
                  </p>
                )}
                {showConfirmMatch && (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-accent-ink)]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Mật khẩu nhập lại đã khớp.
                  </p>
                )}
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="rounded-md border border-[var(--hl-grammar-border)] bg-[var(--hl-grammar-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--hl-grammar-ink)]"
              >
                {formError}
              </div>
            )}

            {formSuccess && (
              <div
                role="status"
                className="rounded-md border border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--brand-accent-ink)]"
              >
                {formSuccess}
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {teacherMode === "login"
                ? "Đăng nhập giáo viên"
                : "Tạo tài khoản và nhận 15 lượt"}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border-hairline)]" />
            <span className="text-xs text-[var(--ink-muted)]">hoặc</span>
            <div className="h-px flex-1 bg-[var(--border-hairline)]" />
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={googleLoading}
            onClick={handleGoogleLogin}
            className="w-full"
          >
            {googleLoading && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            Tiếp tục với Google
          </Button>

          <p className="mt-6 text-center text-sm text-[var(--ink-secondary)]">
            {teacherMode === "login" ? (
              <>
                Chưa có tài khoản?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setTeacherMode("register");
                    setFormError(null);
                    setFormSuccess(null);
                  }}
                  className="font-semibold text-[var(--ink-primary)] underline underline-offset-4"
                >
                  Đăng ký miễn phí
                </button>
              </>
            ) : (
              <>
                Đã có tài khoản?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setTeacherMode("login");
                    setFormError(null);
                    setFormSuccess(null);
                  }}
                  className="font-semibold text-[var(--ink-primary)] underline underline-offset-4"
                >
                  Đăng nhập
                </button>
              </>
            )}
          </p>
        </div>
      ) : (
        /* Student Login Tab (Teacher-Provisioned Accounts) */
        <div className="mt-6">
          <h1 className="text-xl font-bold text-[var(--ink-primary)]">
            Đăng nhập Cổng Học sinh
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Dùng tên đăng nhập và mật khẩu thầy/cô đã gửi qua Zalo lớp để xem
            bài tập và nộp bài Writing.
          </p>

          <form onSubmit={handleStudentSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="student-identifier"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                Tên đăng nhập hoặc mã học sinh
              </label>
              <input
                id="student-identifier"
                type="text"
                autoComplete="username"
                required
                value={studentIdentifier}
                onChange={(e) => setStudentIdentifier(e.target.value)}
                placeholder="Ví dụ: hs_minhquan"
                className="mt-1.5 block min-h-[44px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="student-password"
                className="block text-sm font-medium text-[var(--ink-primary)]"
              >
                Mật khẩu
              </label>
              <div className="relative mt-1.5">
                <input
                  id="student-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  placeholder="Nhập mật khẩu được cấp"
                  className="block min-h-[44px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-3.5 pr-12 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-0 top-0 inline-flex h-[44px] w-[44px] items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-md border border-[var(--hl-grammar-border)] bg-[var(--hl-grammar-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--hl-grammar-ink)]"
              >
                {formError}
              </div>
            )}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              Vào Cổng Học sinh
            </Button>
          </form>

          <p className="mt-5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Học sinh không cần tự đăng ký tài khoản. Nếu chưa có mã đăng nhập
            hoặc quên mật khẩu, hãy nhắn trực tiếp cho giáo viên phụ trách lớp.
          </p>
        </div>
      )}
    </div>
  );
}
