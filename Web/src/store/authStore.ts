import { create } from "zustand";
import { persist, subscribeWithSelector } from "zustand/middleware";
import { openExternalAuthUrl } from "@/lib/apiClient";
import { authApi } from "@/lib/authApi";
import type { UpdateProfileRequest, UserProfileDto } from "@/types/contracts";

export interface AuthState {
  readonly accessToken: string | null;
  readonly user: UserProfileDto | null;
  readonly isHydrating: boolean;
  readonly isSubmitting: boolean;
  readonly googleConfigured: boolean;
  readonly googlePollingSessionId: string | null;
  readonly pendingVerifyEmail: string | null;
  readonly devCodeHint: string | null;
  readonly error: string | null;
}

export interface AuthActions {
  initializeAuth: () => Promise<void>;
  clearError: () => void;
  startRegister: (email: string, password: string) => Promise<boolean>;
  verifyEmailCode: (code: string) => Promise<boolean>;
  cancelEmailVerification: () => void;
  login: (loginValue: string, password: string) => Promise<boolean>;
  startGoogleLogin: () => Promise<void>;
  pollGoogleStep: () => Promise<void>;
  cancelGoogleLogin: () => void;
  saveProfile: (payload: UpdateProfileRequest) => Promise<boolean>;
  uploadProfileImage: (kind: "avatar" | "banner", file: File) => Promise<boolean>;
  removeProfileImage: (kind: "avatar" | "banner") => Promise<boolean>;
  logout: () => void;
}

export type AuthStore = AuthState & AuthActions;

const toErrorMsg = (err: unknown, fallback: string): string =>
  err instanceof Error ? err.message : fallback;

export const useAuthStore = create<AuthStore>()(
  subscribeWithSelector(
    persist(
      (set, get) => ({
        accessToken: null,
        user: null,
        isHydrating: true,
        isSubmitting: false,
        googleConfigured: false,
        googlePollingSessionId: null,
        pendingVerifyEmail: null,
        devCodeHint: null,
        error: null,

        initializeAuth: async () => {
          set({ isHydrating: true, error: null });
          try {
            const g = await authApi.getGoogleStatus();
            set({ googleConfigured: g.configured });
          } catch {
            // Игнорируем ошибку статуса, если сервер ещё запускается.
          }

          const token = get().accessToken;
          if (!token) {
            set({ isHydrating: false, user: null });
            return;
          }

          try {
            const me = await authApi.getCurrentUser(token);
            set({ user: me, isHydrating: false });
          } catch {
            set({ accessToken: null, user: null, isHydrating: false });
          }
        },

        clearError: () => set({ error: null }),

        startRegister: async (email, password) => {
          set({ isSubmitting: true, error: null });
          try {
            const res = await authApi.startRegister(email, password);
            set({
              isSubmitting: false,
              pendingVerifyEmail: res.email,
              devCodeHint: res.devCodeHint,
            });
            return true;
          } catch (err) {
            set({ isSubmitting: false, error: toErrorMsg(err, "Ошибка регистрации.") });
            return false;
          }
        },

        verifyEmailCode: async (code) => {
          const email = get().pendingVerifyEmail;
          if (!email) {
            return false;
          }
          set({ isSubmitting: true, error: null });
          try {
            const session = await authApi.verifyEmailCode(email, code);
            set({
              isSubmitting: false,
              accessToken: session.accessToken,
              user: session.user,
              pendingVerifyEmail: null,
              devCodeHint: null,
            });
            return true;
          } catch (err) {
            set({ isSubmitting: false, error: toErrorMsg(err, "Неверный код.") });
            return false;
          }
        },

        cancelEmailVerification: () =>
          set({ pendingVerifyEmail: null, devCodeHint: null, error: null }),

        login: async (loginValue, password) => {
          set({ isSubmitting: true, error: null });
          try {
            const result = await authApi.login(loginValue, password);
            if (result.requiresEmailVerification && result.email) {
              set({
                isSubmitting: false,
                pendingVerifyEmail: result.email,
                devCodeHint: result.devCodeHint,
              });
              return true;
            }
            if (result.session) {
              set({
                isSubmitting: false,
                accessToken: result.session.accessToken,
                user: result.session.user,
              });
              return true;
            }
            set({ isSubmitting: false, error: "Не удалось войти в аккаунт." });
            return false;
          } catch (err) {
            set({ isSubmitting: false, error: toErrorMsg(err, "Ошибка входа.") });
            return false;
          }
        },

        startGoogleLogin: async () => {
          set({ isSubmitting: true, error: null });
          try {
            const started = await authApi.startGoogle();
            set({ isSubmitting: false, googlePollingSessionId: started.sessionId });
            openExternalAuthUrl(started.authorizationUrl);
          } catch (err) {
            set({
              isSubmitting: false,
              error: toErrorMsg(err, "Не удалось открыть вход Google."),
            });
          }
        },

        pollGoogleStep: async () => {
          const sessionId = get().googlePollingSessionId;
          if (!sessionId) {
            return;
          }
          try {
            const poll = await authApi.pollGoogle(sessionId);
            if (poll.status === "completed" && poll.session) {
              set({
                googlePollingSessionId: null,
                accessToken: poll.session.accessToken,
                user: poll.session.user,
                error: null,
              });
              window.desktopBridge?.activateWindow();
            } else if (poll.status === "failed") {
              set({
                googlePollingSessionId: null,
                error: poll.error ?? "Вход через Google отменён.",
              });
            }
          } catch {
            // Повторим на следующем тике поллинга.
          }
        },

        cancelGoogleLogin: () => set({ googlePollingSessionId: null }),

        saveProfile: async (payload) => {
          const token = get().accessToken;
          if (!token) {
            return false;
          }
          set({ isSubmitting: true, error: null });
          try {
            const updated = await authApi.updateProfile(token, payload);
            set({ user: updated, isSubmitting: false });
            return true;
          } catch (err) {
            set({ isSubmitting: false, error: toErrorMsg(err, "Ошибка профиля.") });
            return false;
          }
        },

        uploadProfileImage: async (kind, file) => {
          const token = get().accessToken;
          if (!token) {
            return false;
          }
          set({ isSubmitting: true, error: null });
          try {
            const updated = await authApi.uploadImage(token, kind, file);
            set({ user: updated, isSubmitting: false });
            return true;
          } catch (err) {
            set({ isSubmitting: false, error: toErrorMsg(err, "Ошибка загрузки фото.") });
            return false;
          }
        },

        removeProfileImage: async (kind) => {
          const token = get().accessToken;
          if (!token) {
            return false;
          }
          set({ isSubmitting: true, error: null });
          try {
            const updated = await authApi.removeImage(token, kind);
            set({ user: updated, isSubmitting: false });
            return true;
          } catch (err) {
            set({ isSubmitting: false, error: toErrorMsg(err, "Ошибка удаления фото.") });
            return false;
          }
        },

        logout: () =>
          set({
            accessToken: null,
            user: null,
            pendingVerifyEmail: null,
            devCodeHint: null,
            googlePollingSessionId: null,
            error: null,
          }),
      }),
      {
        name: "voicehub-auth",
        partialize: (state) => ({ accessToken: state.accessToken }),
      }
    )
  )
);
