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
}

export interface PreviewChannelItem {
  id: string;
  name: string;
  kind: ChannelKind;
}
