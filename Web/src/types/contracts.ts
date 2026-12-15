/**
 * Единый файл контрактов между Server/ (C# DTO & SignalR) и Web/ (TypeScript).
 * Синхронизируется при любом изменении серверных моделей и хабов.
 */

export interface HealthResponse {
  readonly status: string;
  readonly service: string;
  readonly timestampUtc: string;
}

export interface ChatHubServerMethods {
  PingAsync(): Promise<string>;
}

export interface VoiceHubServerMethods {
  PingAsync(): Promise<string>;
}

export interface ApiErrorResponse {
  readonly error: string;
}

export type ServerRole = "owner" | "admin" | "member";
export type ChannelKind = "text" | "voice";

export interface RegisterStartRequest {
  readonly email: string;
  readonly password: string;
}

export interface RegisterStartResponse {
  readonly email: string;
  readonly expiresInSeconds: number;
  readonly smtpConfigured: boolean;
  readonly devCodeHint: string | null;
}

export interface VerifyEmailCodeRequest {
  readonly email: string;
  readonly code: string;
}

export interface LoginRequest {
  readonly login: string;
  readonly password: string;
}

export interface UserProfileDto {
  readonly id: string;
  readonly email: string;
  readonly username: string | null;
  readonly displayName: string;
  readonly bio: string;
  readonly accentColor: string;
  readonly avatarUrl: string | null;
  readonly bannerUrl: string | null;
  readonly isProfileCompleted: boolean;
}

export interface AuthSessionResponse {
  readonly accessToken: string;
  readonly user: UserProfileDto;
}

export interface LoginResultResponse {
  readonly requiresEmailVerification: boolean;
  readonly email: string | null;
  readonly devCodeHint: string | null;
  readonly session: AuthSessionResponse | null;
}

export interface GoogleAuthStatusResponse {
  readonly configured: boolean;
}

export interface GoogleAuthStartResponse {
  readonly sessionId: string;
  readonly authorizationUrl: string;
}

export type GooglePollStatus = "pending" | "completed" | "failed";

export interface GoogleAuthPollResponse {
  readonly status: GooglePollStatus;
  readonly session: AuthSessionResponse | null;
  readonly error: string | null;
}

export interface UpdateProfileRequest {
  readonly username: string;
  readonly displayName: string;
  readonly bio: string;
  readonly accentColor: string;
}

export interface ChannelDto {
  readonly id: string;
  readonly serverId: string;
  readonly name: string;
  readonly kind: ChannelKind;
  readonly position: number;
}

export interface ServerMemberDto {
  readonly userId: string;
  readonly username: string | null;
  readonly displayName: string;
  readonly bio: string;
  readonly accentColor: string;
  readonly avatarUrl: string | null;
  readonly bannerUrl: string | null;
  readonly role: ServerRole;
  readonly joinedAtUtc: string;
}

export interface ServerDetailsDto {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly accentFrom: string;
  readonly accentTo: string;
  readonly ownerId: string;
  readonly myRole: ServerRole;
  readonly inviteCode: string;
  readonly memberCount: number;
  readonly channels: readonly ChannelDto[];
  readonly members: readonly ServerMemberDto[];
}

export interface CreateServerRequest {
  readonly name: string;
  readonly accentFrom: string;
  readonly accentTo: string;
}

export interface JoinServerRequest {
  readonly inviteCode: string;
}

export interface CreateChannelRequest {
  readonly name: string;
  readonly kind: ChannelKind;
}

export interface UpdateMemberRoleRequest {
  readonly role: "admin" | "member";
}

export interface PreviewParticipant {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly avatarUrl?: string | null;
  readonly status: string;
  readonly pingMs: number;
  readonly isSpeaking: boolean;
  readonly isStreaming: boolean;
  readonly volume: number;
  readonly avatarFrom: string;
  readonly avatarTo: string;
}

export interface PreviewChatMessage {
  readonly id: string;
  readonly channelId: string;
  readonly author: string;
  readonly authorColor: string;
  readonly text: string;
  readonly timestamp: string;
}
