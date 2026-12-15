"use client";

import { useEffect, useState } from "react";
import { GoogleLogoIcon, LockShieldIcon } from "@/components/icons/SpatialIcons";
import { BRAND } from "@/config/brand";
import { useAuthStore } from "@/store/authStore";

type AuthTab = "login" | "register";

export function AuthScreen() {
  const [tab, setTab] = useState<AuthTab>("login");
  const [loginInput, setLoginInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [verifyCode, setVerifyCode] = useState("");

  const isSubmitting = useAuthStore((s) => s.isSubmitting);
  const error = useAuthStore((s) => s.error);
  const pendingVerifyEmail = useAuthStore((s) => s.pendingVerifyEmail);
  const devCodeHint = useAuthStore((s) => s.devCodeHint);
  const googlePollingSessionId = useAuthStore((s) => s.googlePollingSessionId);

  const clearError = useAuthStore((s) => s.clearError);
  const login = useAuthStore((s) => s.login);
  const startRegister = useAuthStore((s) => s.startRegister);
  const verifyEmailCode = useAuthStore((s) => s.verifyEmailCode);
  const cancelEmailVerification = useAuthStore((s) => s.cancelEmailVerification);
  const startGoogleLogin = useAuthStore((s) => s.startGoogleLogin);
  const pollGoogleStep = useAuthStore((s) => s.pollGoogleStep);
  const cancelGoogleLogin = useAuthStore((s) => s.cancelGoogleLogin);

  useEffect(() => {
    if (!googlePollingSessionId) {
      return;
    }
    const timer = window.setInterval(() => {
      void pollGoogleStep();
    }, 1500);
    return () => window.clearInterval(timer);
  }, [googlePollingSessionId, pollGoogleStep]);

  const handleSwitchTab = (next: AuthTab) => {
    clearError();
    setTab(next);
  };

  const handleCredentialsSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (tab === "login") {
      await login(loginInput, passwordInput);
    } else {
      await startRegister(emailInput, passwordInput);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await verifyEmailCode(verifyCode);
  };

  return (
    <div className="aurora-canvas flex h-screen w-screen items-center justify-center overflow-y-auto p-4 text-sky-50">
      <section
        aria-label="Авторизация в приложении"
        className="liquid-glass w-full max-w-md space-y-5 rounded-3xl p-7"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sky-300/35 bg-gradient-to-br from-sky-400/25 to-indigo-500/25 text-sky-200 shadow-[0_0_24px_rgba(56,189,248,0.28)]">
            <LockShieldIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight text-white">
              {BRAND.name} · {BRAND.edition}
            </h1>
            <p className="text-xs text-sky-100/75">
              Приватное голосовое пространство для своей компании
            </p>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-400/45 bg-rose-500/18 px-4 py-3 text-xs leading-relaxed text-rose-100 select-text"
          >
            {error}
          </div>
        ) : null}

        {pendingVerifyEmail ? (
          <form onSubmit={handleVerifySubmit} className="space-y-4">
            <div className="liquid-glass-subtle space-y-1.5 rounded-2xl p-4">
              <p className="font-display text-sm font-semibold text-white">
                Подтвердите почту
              </p>
              <p className="text-xs leading-relaxed text-sky-100/80 select-text">
                Мы отправили 6-значный код на{" "}
                <span className="font-semibold text-sky-300">
                  {pendingVerifyEmail}
                </span>
                . Можно вставить код целиком через Ctrl+V.
              </p>
              {devCodeHint ? (
                <button
                  type="button"
                  onClick={() => setVerifyCode(devCodeHint)}
                  className="mt-2 inline-flex items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 font-mono text-xs text-amber-200 transition-colors hover:bg-amber-400/25"
                >
                  Dev-код (SMTP не задан): {devCodeHint} — нажми для подстановки
                </button>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="otp-code" className="block text-xs font-medium text-sky-100/90">
                6-значный код из письма
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
                placeholder="123456"
                required
                className="h-11 w-full rounded-2xl border border-white/20 bg-white/10 px-4 text-center font-mono text-lg tracking-[0.35em] text-white placeholder:tracking-normal placeholder:text-sky-200/40 focus:border-sky-300 focus:outline-none select-text"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || verifyCode.length !== 6}
              className="h-11 w-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 font-display text-xs font-bold text-slate-950 shadow-[0_8px_24px_rgba(56,189,248,0.35)] transition-transform hover:scale-[1.01] disabled:opacity-50"
            >
              {isSubmitting ? "Проверяем код..." : "Подтвердить и продолжить"}
            </button>

            <div className="flex items-center justify-between text-xs text-sky-200/80">
              <button
                type="button"
                onClick={cancelEmailVerification}
                className="hover:text-white focus-visible:underline"
              >
                Изменить почту
              </button>
              {passwordInput ? (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void startRegister(pendingVerifyEmail, passwordInput)}
                  className="text-sky-300 hover:text-sky-200 focus-visible:underline"
                >
                  Отправить код повторно
                </button>
              ) : null}
            </div>
          </form>
        ) : googlePollingSessionId ? (
          <div className="liquid-glass-subtle space-y-4 rounded-2xl p-5 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-sky-300 border-t-transparent" />
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold text-white">
                Ожидаем вход через Google в браузере
              </p>
              <p className="text-xs leading-relaxed text-sky-100/75">
                Выберите Google-аккаунт в открывшейся вкладке — после подтверждения окно {BRAND.name} активируется автоматически.
              </p>
            </div>
            <button
              type="button"
              onClick={cancelGoogleLogin}
              className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-sky-100 hover:bg-white/18"
            >
              Отменить ожидание
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1.5 rounded-full border border-white/15 bg-white/6 p-1">
              <button
                type="button"
                onClick={() => handleSwitchTab("login")}
                className={`rounded-full py-2 font-display text-xs font-semibold transition-all ${
                  tab === "login"
                    ? "bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 shadow-sm"
                    : "text-sky-100/80 hover:text-white"
                }`}
              >
                Вход
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab("register")}
                className={`rounded-full py-2 font-display text-xs font-semibold transition-all ${
                  tab === "register"
                    ? "bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 shadow-sm"
                    : "text-sky-100/80 hover:text-white"
                }`}
              >
                Регистрация
              </button>
            </div>

            <form onSubmit={handleCredentialsSubmit} className="space-y-3.5">
              {tab === "login" ? (
                <div className="space-y-1.5">
                  <label htmlFor="auth-login" className="block text-xs font-medium text-sky-100/90">
                    Почта или @логин
                  </label>
                  <input
                    id="auth-login"
                    type="text"
                    autoComplete="username"
                    value={loginInput}
                    onChange={(e) => setLoginInput(e.target.value)}
                    placeholder="you@gmail.com или @nickname"
                    required
                    className="h-11 w-full rounded-2xl border border-white/20 bg-white/10 px-4 text-xs text-white placeholder:text-sky-200/45 focus:border-sky-300 focus:outline-none select-text"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-xs font-medium text-sky-100/90">
                    Электронная почта (Gmail или любая действующая почта)
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="name@example.com"
                    required
                    className="h-11 w-full rounded-2xl border border-white/20 bg-white/10 px-4 text-xs text-white placeholder:text-sky-200/45 focus:border-sky-300 focus:outline-none select-text"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-xs font-medium text-sky-100/90">
                  Пароль
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={tab === "login" ? "current-password" : "new-password"}
                  minLength={6}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Минимум 6 символов"
                  required
                  className="h-11 w-full rounded-2xl border border-white/20 bg-white/10 px-4 text-xs text-white placeholder:text-sky-200/45 focus:border-sky-300 focus:outline-none select-text"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 font-display text-xs font-bold text-slate-950 shadow-[0_8px_24px_rgba(56,189,248,0.35)] transition-transform hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:opacity-50"
              >
                {isSubmitting
                  ? "Подождите..."
                  : tab === "login"
                    ? "Войти в пространство"
                    : "Получить код подтверждения"}
              </button>
            </form>

            <div className="flex items-center gap-3 text-[11px] text-sky-200/50">
              <span className="h-px flex-1 bg-white/12" />
              <span>или быстрый вход</span>
              <span className="h-px flex-1 bg-white/12" />
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void startGoogleLogin()}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-white/20 bg-white/10 font-display text-xs font-semibold text-white transition-all hover:border-white/35 hover:bg-white/16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:opacity-50"
            >
              <GoogleLogoIcon className="h-4 w-4" />
              <span>Войти через Google</span>
            </button>
          </>
        )}
      </section>
    </div>
  );
}
