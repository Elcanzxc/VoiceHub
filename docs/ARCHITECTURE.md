# VoiceHub — Архитектура и карта проекта

## 1. Слои монорепозитория
- `Server/` — C# .NET 10, ASP.NET Core, JWT Bearer, SignalR (`ChatHub`, `VoiceHub`), EF Core + SQLite (`voicehub.db`), `Livekit.Server.Sdk.Dotnet` (`1.2.8`).
- `Desktop/` — C# .NET 10, WinUI 3 + WebView2 (портативный `.exe` без MSIX).
- `Web/` — Next.js (App Router, `output: 'export'`, `"use client"`), TypeScript (strict, без `any`), Tailwind CSS v4, Zustand, `@microsoft/signalr`, `livekit-client`.
- `docker-compose.yml` + `livekit.yaml` — локальный медиа-сервер `LiveKit SFU` (`livekit/livekit-server:latest`, `node_ip: 127.0.0.1`, TCP `7880`/`7881`, UDP `50100-50140`).

## 2. Порты локальных сервисов
| Сервис | Адрес (dev) | Назначение |
| :--- | :--- | :--- |
| `Server` (ASP.NET Core + SignalR) | `http://localhost:5000` | REST API, JWT Auth, раздача `/uploads/*`, SignalR-хабы `/hubs/chat` и `/hubs/voice` (в Release также раздаёт статику `Web`) |
| `Web` (Next.js dev) | `http://localhost:3000` | Локальная разработка UI (`Desktop` открывает этот URL в `DEBUG`) |
| `LiveKit` (SFU медиа-сервер) | `ws://localhost:7880` | Голосовые комнаты Opus 48 кГц, веб-камеры, демонстрация экрана 60 FPS со звуком (TCP `7881`, UDP `50100–50140`) |

## 3. Схема базы данных (SQLite / EF Core — миграции `InitialSchema`, `RichRealtimeChat`)
- **Инфраструктура SQLite (`Server/Data/`):** `VoiceHubDbContext` + `SqlitePragmaInterceptor` (`WAL`, `foreign_keys = ON`, `synchronous = NORMAL`, `busy_timeout = 5000`, `ADR-012`) + `DateTimeOffsetToBinaryConverter` (`ADR-014`). При старте применяется `db.Database.MigrateAsync()`.
- **Локальные секреты и файлы:** `Server/appsettings.Local.json` (с приоритетом переменных окружения поверх него), `Server/.jwt.secret` и `Server/wwwroot/uploads/{avatars|banners|chat}/` исключены из Git.
- **Таблицы:**
  - **`Users`** — аккаунты (`Email`, `EmailVerified`, `PasswordHash`, `GoogleSubject`, уникальный `@Username`, `DisplayName`, `Bio`, `AccentColor`, `AvatarUrl`, `BannerUrl`, `IsProfileCompleted`).
  - **`EmailVerificationCodes`** — SHA-256 хеши одноразовых 6-значных кодов подтверждения почты.
  - **`Servers`** — серверы друзей (`Name`, `AccentFrom`, `AccentTo`, `OwnerId`).
  - **`ServerMembers`** — участники серверов и роли с `CHECK (Role IN ('owner', 'admin', 'member'))`.
  - **`ServerInvites`** — инвайт-коды вида `VH-XXXXXX` (уникальный индекс по `Code`).
  - **`Channels`** — комнаты сервера с `CHECK (Kind IN ('text', 'voice'))` и позицией `Position`.
  - **`Messages`** — сообщения живого чата (`Content`, `ReplyToMessageId` с `ON DELETE SET NULL`, `IsPinned`, `EditedAtUtc`, индексы `(ChannelId, CreatedAtUtc)` и `(ChannelId, IsPinned)`).
  - **`MessageAttachments`** — фото/скриншоты/видео сообщений (`FileUrl`, `FileName`, `MediaKind` с `CHECK (MediaKind IN ('image', 'video'))`, `MimeType`, `SizeBytes`).
  - **`MessageReactions`** — реакции на сообщения (составной ключ `(MessageId, UserId, ReactionKey)`, `CHECK` на 6 векторных ключей реакций).

## 4. Контракты реального времени, REST API и нативного моста

### REST API (`Server/Endpoints/` ↔ `Web/src/types/contracts.ts`)
- **Система:** `GET /api/health` → `HealthResponse`.
- **Авторизация (`/api/auth`):** `/register/start`, `/register/verify`, `/login`, `/me`, `/google/status`, `/google/start`, `/google/callback`, `/google/poll/{sessionId}`.
- **Профиль и карточка (`/api/profile`, JWT):** `PUT /api/profile`, `POST|DELETE /api/profile/avatar`, `POST|DELETE /api/profile/banner` (рассылает `WorkspaceChanged` участникам серверов пользователя).
- **Серверы и комнаты (`/api/servers`, JWT):** `GET|POST /api/servers`, `POST /api/servers/join`, `PUT /api/servers/{serverId}/members/{memberUserId}/role`, `POST|DELETE /api/servers/{serverId}/channels` (рассылает `WorkspaceChanged` + очищает медиафайлы и присутствие удалённой комнаты).
- **Живой чат и медиавложения (`/api/channels/{channelId}`, JWT):**
  - `GET /api/channels/{channelId}/messages?limit=50&beforeId=...` — курсорная история сообщений (`ChatHistoryResponse`).
  - `GET /api/channels/{channelId}/pins` — закреплённые сообщения комнаты (`ChatMessageDto[]`).
  - `POST /api/channels/{channelId}/attachments` — загрузка скриншотов/фото (`PNG/JPG/WebP/GIF` до `15 МБ`) и видео (`MP4/WebM/MOV` до `50 МБ`, лимит запроса `55 МБ`) с проверкой magic bytes в `ChatMediaService`.
- **Голосовые комнаты и LiveKit (`/api`, JWT, `VoiceEndpoints.cs`):**
  - `POST /api/channels/{channelId}/voice-token` — проверяет членство пользователя в сервере и `Kind == "voice"`, выдаёт подписанный HS256 JWT-токен `LiveKit` (`VoiceTokenResponse`, комната `vh_{serverId:N}_{channelId:N}`).
  - `GET /api/servers/{serverId}/voice-presence` — снимок участников во всех голосовых комнатах сервера (`ServerVoicePresenceDto`).

### SignalR-хабы (`Server/Hubs/` ↔ `Web/src/hooks/` & `Web/src/types/contracts.ts`)
- **`ChatHub` (`/hubs/chat`, `[Authorize]`, `Hub<IChatClient>`)** — работает строго через `IServiceScopeFactory` (`ChatMessageService`) и `PresenceTracker` (`ADR-005`, `ADR-015`):
  - Методы сервера: `PingAsync`, `JoinServerGroupAsync`, `SendMessageAsync`, `EditMessageAsync`, `DeleteMessageAsync` (с удалением медиафайлов с диска), `ToggleReactionAsync`, `TogglePinMessageAsync`, `SendTypingAsync`.
  - События клиенту (`IChatClient`): `MessageReceived`, `MessageUpdated`, `MessageDeleted`, `UserTyping`, `PresenceUpdated`, `WorkspaceChanged`.
- **`VoiceHub` (`/hubs/voice`, `[Authorize]`, `Hub<IVoiceClient>`)** — работает через `IServiceScopeFactory` и потокобезопасный `VoicePresenceTracker` (`ADR-016`):
  - Методы сервера: `PingAsync`, `JoinServerVoiceWatchAsync(serverId)`, `JoinOrUpdateVoiceChannelAsync(UpdateVoiceStateRequest)`, `LeaveVoiceChannelAsync()` + автоочистка при `OnDisconnectedAsync`.
  - События клиенту (`IVoiceClient`): `VoicePresenceUpdated(ServerVoicePresenceDto)` — показывает, кто сидит в голосовых комнатах, у кого включена камера или идёт `LIVE`-стрим экрана ещё до входа в звонок.

### Нативный мост и WebView2 (`Desktop/` ↔ `Web/src/types/desktop-bridge.d.ts`)
- **`CoreWebView2`** — `PermissionRequested` (`Microphone`, `Camera`, `Autoplay`, `ClipboardRead`, `Notifications`) и `ScreenCaptureStarting` (`Cancel = false`).
- **`DesktopBridge` (`Desktop/Bridge/DesktopBridgeService.cs`)** — `getAppInfo()`, `setWindowTitle(title)`, `openExternalUrl(url)`, `activateWindow()`.
- **`DesktopGuard` (`Web/src/components/DesktopGuard.tsx`)** — блокирует доступ из обычных браузеров (`ADR-007`).

### Состояние и UI-компоненты (`Web/src/`)
- **Хуки, медиа и сторы:** `hooks/useSignalR.ts`, `hooks/useVoicePresenceHub.ts`, `hooks/useVoiceRoom.ts`, `lib/voiceTrackHelpers.ts`, `lib/spatialSoundSynth.ts`, `store/authStore.ts`, `store/workspaceStore.ts`, `store/chatStore.ts`, `store/voiceStore.ts` + `voiceStoreTypes.ts`.
- **Компоненты `Spatial Liquid Glass`:** `AuthScreen`, `ProfileModal`, `ProfileCardPreview`, `ServerJoinCreateModal`, `ServerManageModal`, `ServerMemberList`, `EmptyWorkspaceCard`, `ServerSidebar`, `ChannelList` (с мини-аватарками и бейджем `LIVE`), `VoiceStage`, `ChatFeed`, модули `components/chat/*` и модули `components/voice/*` (`VoicePreviewLobby`, `VoiceCinemaPlayer`, `VoiceParticipantPod`, `VoiceControlDock`, `VoiceDeviceModal`, `ActiveCallMiniBar`, `LiveVideoView`, `VoiceIcons`).
