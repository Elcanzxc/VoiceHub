import type {
  ChatMessageDto,
  MessageDeletedEventDto,
  PresenceSnapshotDto,
  TypingEventDto,
} from "@/types/contracts";

export type HubConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting";

export interface TypingUserEntry {
  readonly userId: string;
  readonly displayName: string;
  readonly expiresAt: number;
}

export interface ChatState {
  readonly connectionStatus: HubConnectionStatus;
  readonly messagesByChannel: Readonly<Record<string, readonly ChatMessageDto[]>>;
  readonly hasMoreByChannel: Readonly<Record<string, boolean>>;
  readonly pinnedByChannel: Readonly<Record<string, readonly ChatMessageDto[]>>;
  readonly unreadByChannel: Readonly<Record<string, number>>;
  readonly onlineUsersByServer: Readonly<Record<string, readonly string[]>>;
  readonly typingByChannel: Readonly<Record<string, readonly TypingUserEntry[]>>;
  readonly loadingChannelId: string | null;
  readonly loadingOlderChannelId: string | null;
  readonly replyingTo: ChatMessageDto | null;
  readonly editingMessage: ChatMessageDto | null;
  readonly error: string | null;
}

export interface ChatActions {
  setConnectionStatus: (status: HubConnectionStatus) => void;
  setChatError: (error: string | null) => void;
  loadChannelData: (token: string, channelId: string) => Promise<void>;
  loadOlderMessages: (token: string, channelId: string) => Promise<void>;
  markChannelRead: (channelId: string) => void;
  receiveMessage: (
    message: ChatMessageDto,
    activeChannelId: string | null,
    currentUserId: string | null
  ) => void;
  applyMessageUpdated: (message: ChatMessageDto) => void;
  applyMessageDeleted: (payload: MessageDeletedEventDto) => void;
  applyPresence: (payload: PresenceSnapshotDto) => void;
  recordTyping: (payload: TypingEventDto, currentUserId: string | null) => void;
  pruneTyping: () => void;
  setReplyingTo: (message: ChatMessageDto | null) => void;
  setEditingMessage: (message: ChatMessageDto | null) => void;
  resetChat: () => void;
}

export type ChatStore = ChatState & ChatActions;
