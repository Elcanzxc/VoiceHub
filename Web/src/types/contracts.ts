/**
 * Единый файл контрактов между Server/ (C# DTO & SignalR) и Web/ (TypeScript).
 * Синхронизируется при любом изменении серверных моделей и хабов.
 */

export interface HealthResponse {
  readonly status: string;
  readonly service: string;
  readonly timestampUtc: string;
}

export interface ApiErrorResponse {
  readonly error: string;
}

export type ServerRole = "owner" | "admin" | "member";
export type ChannelKind = "text" | "voice";
export type ChatMediaKind = "image" | "video";
export type ChatReactionKey =
  | "heart"
  | "fire"
  | "like"
  | "laugh"
  | "wow"
  | "check";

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

export interface UploadedAttachmentDto {
  readonly fileUrl: string;
  readonly fileName: string;
  readonly mediaKind: ChatMediaKind;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface MessageAttachmentDto {
  readonly id: string;
  readonly fileUrl: string;
  readonly fileName: string;
  readonly mediaKind: ChatMediaKind;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface MessageReactionDto {
  readonly key: ChatReactionKey;
  readonly count: number;
  readonly userIds: readonly string[];
}

export interface MessageReplyPreviewDto {
  readonly messageId: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly authorColor: string;
  readonly contentSnippet: string;
  readonly hasAttachments: boolean;
}

export interface ChatMessageDto {
  readonly id: string;
  readonly serverId: string;
  readonly channelId: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly authorUsername: string | null;
  readonly authorColor: string;
  readonly authorAvatarUrl: string | null;
  readonly content: string;
  readonly isPinned: boolean;
  readonly createdAtUtc: string;
  readonly editedAtUtc: string | null;
  readonly replyTo: MessageReplyPreviewDto | null;
  readonly attachments: readonly MessageAttachmentDto[];
  readonly reactions: readonly MessageReactionDto[];
}

export interface ChatHistoryResponse {
  readonly messages: readonly ChatMessageDto[];
  readonly hasMore: boolean;
}

export interface SendMessageRequest {
  readonly channelId: string;
  readonly content: string;
  readonly replyToMessageId?: string | null;
  readonly attachments?: readonly UploadedAttachmentDto[];
}

export interface EditMessageRequest {
  readonly messageId: string;
  readonly content: string;
}

export interface MessageDeletedEventDto {
  readonly serverId: string;
  readonly channelId: string;
  readonly messageId: string;
}

export interface TypingEventDto {
  readonly serverId: string;
  readonly channelId: string;
  readonly userId: string;
  readonly displayName: string;
}

export interface PresenceSnapshotDto {
  readonly serverId: string;
  readonly onlineUserIds: readonly string[];
}

export interface WorkspaceChangedEventDto {
  readonly serverId: string;
  readonly reason: string;
}

export interface ChatHubServerMethods {
  PingAsync(): Promise<string>;
  JoinServerGroupAsync(serverId: string): Promise<void>;
  SendMessageAsync(request: SendMessageRequest): Promise<ChatMessageDto>;
  EditMessageAsync(request: EditMessageRequest): Promise<ChatMessageDto>;
  DeleteMessageAsync(messageId: string): Promise<void>;
  ToggleReactionAsync(messageId: string, reactionKey: ChatReactionKey): Promise<void>;
  TogglePinMessageAsync(messageId: string): Promise<void>;
  SendTypingAsync(channelId: string): Promise<void>;
}

export type ScreenSharePresetId = "720p30" | "1080p60" | "1440p60_detail";

export interface VoiceTokenResponse {
  readonly token: string;
  readonly wsUrl: string;
  readonly roomName: string;
  readonly serverId: string;
  readonly channelId: string;
}

export interface VoiceParticipantStateDto {
  readonly userId: string;
  readonly serverId: string;
  readonly channelId: string;
  readonly displayName: string;
  readonly username: string | null;
  readonly avatarUrl: string | null;
  readonly accentColor: string;
  readonly isMuted: boolean;
  readonly isDeafened: boolean;
  readonly isCameraOn: boolean;
  readonly isScreenSharing: boolean;
  readonly joinedAtUtc: string;
}

export interface UpdateVoiceStateRequest {
  readonly channelId: string;
  readonly isMuted: boolean;
  readonly isDeafened: boolean;
  readonly isCameraOn: boolean;
  readonly isScreenSharing: boolean;
}

export interface ServerVoicePresenceDto {
  readonly serverId: string;
  readonly participants: readonly VoiceParticipantStateDto[];
}

export interface VoiceHubServerMethods {
  PingAsync(): Promise<string>;
  JoinServerVoiceWatchAsync(serverId: string): Promise<void>;
  JoinOrUpdateVoiceChannelAsync(request: UpdateVoiceStateRequest): Promise<void>;
  LeaveVoiceChannelAsync(): Promise<void>;
}
