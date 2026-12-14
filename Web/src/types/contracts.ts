/**
 * Единый файл контрактов между Server/ (C# DTO & SignalR) и Web/ (TypeScript).
 * Синхронизируется при любом изменении серверных моделей и хабов.
 */

export interface HealthResponse {
  status: string;
  service: string;
  timestampUtc: string;
}

export interface ChatHubServerMethods {
  PingAsync(): Promise<string>;
}

export interface VoiceHubServerMethods {
  PingAsync(): Promise<string>;
}

export type ChannelKind = "text" | "voice";

export interface PreviewServerItem {
  id: string;
  name: string;
  initials: string;
  accentFrom: string;
  accentTo: string;
  onlineCount: number;
}

export interface PreviewChannelItem {
  id: string;
  serverId: string;
  name: string;
  kind: ChannelKind;
  activeCount?: number;
}

export interface PreviewParticipant {
  id: string;
  name: string;
  initials: string;
  status: string;
  pingMs: number;
  isSpeaking: boolean;
  isStreaming: boolean;
  volume: number;
  avatarFrom: string;
  avatarTo: string;
}

export interface PreviewChatMessage {
  id: string;
  channelId: string;
  author: string;
  authorColor: string;
  text: string;
  timestamp: string;
}
