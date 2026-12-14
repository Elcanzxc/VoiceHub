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

export type ChannelKind = "text" | "voice";

export interface PreviewServerItem {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly accentFrom: string;
  readonly accentTo: string;
  readonly onlineCount: number;
}

export interface PreviewTextChannelItem {
  readonly id: string;
  readonly serverId: string;
  readonly name: string;
  readonly kind: "text";
}

export interface PreviewVoiceChannelItem {
  readonly id: string;
  readonly serverId: string;
  readonly name: string;
  readonly kind: "voice";
  readonly activeCount: number;
}

export type PreviewChannelItem =
  | PreviewTextChannelItem
  | PreviewVoiceChannelItem;

export interface PreviewParticipant {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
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
