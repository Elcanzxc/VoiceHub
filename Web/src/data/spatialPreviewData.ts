import type {
  PreviewChannelItem,
  PreviewChatMessage,
  PreviewParticipant,
  PreviewServerItem,
} from "@/types/contracts";

export const INITIAL_SERVERS: readonly PreviewServerItem[] = [
  {
    id: "squad",
    name: "Своя пати",
    initials: "СП",
    accentFrom: "#38BDF8",
    accentTo: "#818CF8",
    onlineCount: 4,
  },
  {
    id: "cs2",
    name: "CS2 Пятница",
    initials: "CS",
    accentFrom: "#34D399",
    accentTo: "#0EA5E9",
    onlineCount: 3,
  },
  {
    id: "cinema",
    name: "Киноклуб",
    initials: "КН",
    accentFrom: "#F472B6",
    accentTo: "#8B5CF6",
    onlineCount: 2,
  },
];

export const INITIAL_CHANNELS: readonly PreviewChannelItem[] = [
  { id: "squad-voice", serverId: "squad", name: "Вечерний войс", kind: "voice", activeCount: 4 },
  { id: "squad-cinema", serverId: "squad", name: "Стрим и кино", kind: "voice", activeCount: 1 },
  { id: "squad-general", serverId: "squad", name: "общий-чат", kind: "text" },
  { id: "squad-clips", serverId: "squad", name: "клипы-и-файлы", kind: "text" },
  { id: "cs2-voice", serverId: "cs2", name: "Прайм 5х5", kind: "voice", activeCount: 3 },
  { id: "cs2-strats", serverId: "cs2", name: "раскидки", kind: "text" },
  { id: "cinema-voice", serverId: "cinema", name: "Зал 1440p", kind: "voice", activeCount: 2 },
  { id: "cinema-list", serverId: "cinema", name: "список-фильмов", kind: "text" },
];

export const INITIAL_PARTICIPANTS: readonly PreviewParticipant[] = [
  {
    id: "elcan",
    name: "Эльджан",
    initials: "ЭЛ",
    status: "Эфир 1440p 60fps",
    pingMs: 11,
    isSpeaking: true,
    isStreaming: true,
    volume: 100,
    avatarFrom: "#38BDF8",
    avatarTo: "#818CF8",
  },
  {
    id: "timur",
    name: "Тимур",
    initials: "ТМ",
    status: "В игре · CS2",
    pingMs: 18,
    isSpeaking: false,
    isStreaming: false,
    volume: 85,
    avatarFrom: "#34D399",
    avatarTo: "#059669",
  },
  {
    id: "rashad",
    name: "Рашад",
    initials: "РШ",
    status: "Смотрит эфир",
    pingMs: 15,
    isSpeaking: true,
    isStreaming: false,
    volume: 120,
    avatarFrom: "#F472B6",
    avatarTo: "#A855F7",
  },
  {
    id: "kamil",
    name: "Камиль",
    initials: "КМ",
    status: "Слушает комнату",
    pingMs: 22,
    isSpeaking: false,
    isStreaming: false,
    volume: 75,
    avatarFrom: "#FBBF24",
    avatarTo: "#F97316",
  },
];

export const INITIAL_MESSAGES: readonly PreviewChatMessage[] = [
  {
    id: "m1",
    channelId: "squad-voice",
    author: "Тимур",
    authorColor: "#7DD3FC",
    text: "Огонь! Стеклянные капсулы поверх Aurora вообще не похожи на обычный серый мессенджер.",
    timestamp: "02:14",
  },
  {
    id: "m2",
    channelId: "squad-voice",
    author: "Рашад",
    authorColor: "#F9A8D4",
    text: "И круто, что громкость каждого друга можно крутить прямо на карточке без правого клика.",
    timestamp: "02:15",
  },
  {
    id: "m3",
    channelId: "squad-general",
    author: "Эльджан",
    authorColor: "#6EE7B7",
    text: "Сюда будем скидывать ссылки, скрины и настройки комнаты.",
    timestamp: "02:10",
  },
];
