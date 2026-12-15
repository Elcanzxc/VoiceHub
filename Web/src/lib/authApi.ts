import { apiJson, apiUploadImage } from "@/lib/apiClient";
import type {
  AuthSessionResponse,
  GoogleAuthPollResponse,
  GoogleAuthStartResponse,
  GoogleAuthStatusResponse,
  LoginResultResponse,
  RegisterStartResponse,
  UpdateProfileRequest,
  UserProfileDto,
} from "@/types/contracts";

export const authApi = {
  getGoogleStatus: () =>
    apiJson<GoogleAuthStatusResponse>("/api/auth/google/status"),

  getCurrentUser: (token: string) =>
    apiJson<UserProfileDto>("/api/auth/me", { token }),

  startRegister: (email: string, password: string) =>
    apiJson<RegisterStartResponse>("/api/auth/register/start", {
      method: "POST",
      body: { email, password },
    }),

  verifyEmailCode: (email: string, code: string) =>
    apiJson<AuthSessionResponse>("/api/auth/register/verify", {
      method: "POST",
      body: { email, code },
    }),

  login: (login: string, password: string) =>
    apiJson<LoginResultResponse>("/api/auth/login", {
      method: "POST",
      body: { login, password },
    }),

  startGoogle: () =>
    apiJson<GoogleAuthStartResponse>("/api/auth/google/start", {
      method: "POST",
    }),

  pollGoogle: (sessionId: string) =>
    apiJson<GoogleAuthPollResponse>(`/api/auth/google/poll/${sessionId}`),

  updateProfile: (token: string, payload: UpdateProfileRequest) =>
    apiJson<UserProfileDto>("/api/profile", {
      method: "PUT",
      body: payload,
      token,
    }),

  uploadImage: (token: string, kind: "avatar" | "banner", file: File) =>
    apiUploadImage<UserProfileDto>(`/api/profile/${kind}`, file, token),

  removeImage: (token: string, kind: "avatar" | "banner") =>
    apiJson<UserProfileDto>(`/api/profile/${kind}`, {
      method: "DELETE",
      token,
    }),
};
