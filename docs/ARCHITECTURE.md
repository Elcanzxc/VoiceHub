# VoiceHub — Архитектура и карта проекта

## 1. Слои монорепозитория
- `Server/` — C# .NET 10, ASP.NET Core, JWT Bearer, SignalR, EF Core + SQLite (`voicehub.db`), `Livekit.Server.Sdk.Dotnet` (на этапе голоса).
- `Desktop/` — C# .NET 10, WinUI 3 + WebView2 (портативный `.exe` без MSIX).
- `Web/` — Next.js (App Router, `output: 'export'`, `"use client"`), TypeScript (strict, без `any`), Tailwind CSS v4, Zustand, LiveKit React SDK.

## 2. Порты локальных сервисов
| Сервис | Адрес (dev) | Назначение |
| :--- | :--- | :--- |
| `Server` (ASP.NET Core + SignalR) | `http://localhost:5000` | REST API, JWT Auth, раздача `/uploads/*`, SignalR-хабы (в Release также раздаёт статику `Web`) |
| `Web` (Next.js dev) | `http://localhost:3000` | Локальная разработка UI (`Desktop` открывает этот URL в `DEBUG`) |
| `LiveKit` (SFU медиа-сервер) | `ws://localhost:7880` | Голосовые комнаты, WebRTC, демонстрация экрана (подключается на этапе голоса) |

## 3. Схема базы данных (SQLite / EF Core — миграция `InitialSchema`)
- **Инфраструктура SQLite (`Server/Data/`):** `VoiceHubDbContext` + `SqlitePragmaInterceptor` (`WAL`, `foreign_keys = ON`, `synchronous = NORMAL`, `busy_timeout = 5000`, `ADR-012`) + `DateTimeOffsetToBinaryConverter` (`ADR-014`). При старте применяется `db.Database.MigrateAsync()`.
- **Локальные секреты:** `Server/appsettings.Local.json` и `Server/.jwt.secret` исключены из Git для безопасного хранения `Google ClientId/ClientSecret` и `SMTP`-паролей.
- **Таблицы:**
  - **`Users`** — аккаунты (`Email`, `EmailVerified`, `PasswordHash`, `GoogleSubject`, уникальный `@Username`, `DisplayName`, `Bio`, `AccentColor`, `AvatarUrl`, `BannerUrl`, `IsProfileCompleted`).
  - **`EmailVerificationCodes`** — SHA-256 хеши одноразовых 6-значных кодов подтверждения почты со сроком жизни 15 минут и лимитом попыток.
  - **`Servers`** — серверы друзей (`Name`, `AccentFrom`, `AccentTo`, `OwnerId`).
  - **`ServerMembers`** — участники серверов и роли с `CHECK (Role IN ('owner', 'admin', 'member'))`.
  - **`ServerInvites`** — инвайт-коды вида `VH-XXXXXX` (уникальный индекс по `Code`).
  - **`Channels`** — комнаты сервера с `CHECK (Kind IN ('text', 'voice'))` и позицией `Position`.
  - **`Messages`** — история сообщений каналов (составной индекс `(ChannelId, CreatedAtUtc)`).

## 4. Контракты реального времени, REST API и нативного моста

### REST API (`Server/Endpoints/` ↔ `Web/src/types/contracts.ts`)
- **Система:** `GET /api/health` → `HealthResponse`.
- **Авторизация (`/api/auth`):**
  - `POST /api/auth/register/start` — регистрация на любую почту (включая temp-mail) и отправка 6-значного кода (SMTP / Dev-консоль).
  - `POST /api/auth/register/verify` — проверка 6-значного кода и выдача JWT (`AuthSessionResponse`).
  - `POST /api/auth/login` — вход по почте или `@username` + паролю (`LoginResultResponse`).
  - `GET /api/auth/me` — текущий профиль по JWT (`UserProfileDto`).
  - `GET /api/auth/google/status`, `POST /api/auth/google/start`, `GET /api/auth/google/callback`, `GET /api/auth/google/poll/{sessionId}` — Google OAuth 2.0 (PKCE) через системный браузер.
- **Профиль и карточка (`/api/profile`, JWT):**
  - `PUT /api/profile` — сохранение `@username`, никнейма, описания карточки и цвета свечения.
  - `POST /api/profile/avatar`, `DELETE /api/profile/avatar`, `POST /api/profile/banner`, `DELETE /api/profile/banner` — загрузка и сброс собственных фото аватарки и фона карточки профиля (проверка magic bytes `PNG/JPG/WebP/GIF` до `5 МБ` в `ProfileMediaService`).
- **Серверы, инвайты и комнаты (`/api/servers`, JWT):**
  - `GET /api/servers` — список серверов текущего пользователя с каналами, инвайт-кодом и участниками (`ServerDetailsDto[]`).
  - `POST /api/servers` — создание сервера (доступно каждому; создаёт дефолтные комнаты `# общий` и `Гостиная` + код `VH-XXXXXX`).
  - `POST /api/servers/join` — вступление на сервер по инвайт-коду.
  - `PUT /api/servers/{serverId}/members/{memberUserId}/role` — выдача/снятие роли `admin` («Управление сервером»), доступно строго `owner`.
  - `POST /api/servers/{serverId}/channels`, `DELETE /api/servers/{serverId}/channels/{channelId}` — создание и удаление комнат, доступно `owner` и `admin`.

### SignalR-хабы (`Server/Hubs/` ↔ `Web/src/types/contracts.ts`)
- **`ChatHub` (`/hubs/chat`)** и **`VoiceHub` (`/hubs/voice`)** — настроено извлечение JWT из `?access_token=` в `JwtBearerEvents.OnMessageReceived`; базовый `PingAsync()`.

### Нативный мост и WebView2 (`Desktop/` ↔ `Web/src/types/desktop-bridge.d.ts`)
- **`CoreWebView2`** — `PermissionRequested` разрешает `Microphone`, `Camera`, `Autoplay`, `ClipboardRead`, `Notifications`; `ScreenCaptureStarting` разрешает захват экрана (`Cancel = false`).
- **`DesktopBridge` (`Desktop/Bridge/DesktopBridgeService.cs`)** — методы `getAppInfo()`, `setWindowTitle(title)`, `openExternalUrl(url)` (безопасный запуск только `http`/`https` в системном браузере для Google OAuth) и `activateWindow()` (возврат окна WinUI 3 на передний план после входа).
- **`DesktopGuard` (`Web/src/components/DesktopGuard.tsx`)** — блокирует открытие UI в обычных браузерах (`ADR-007`).

### Состояние и UI-компоненты (`Web/src/`)
- **Zustand-сторы (`Web/src/store/`):** `authStore.ts` (JWT в `localStorage`, регистрация/OTP, Google поллинг, профиль) и `workspaceStore.ts` (серверы, инвайты, комнаты, роли).
- **Экраны и модальные окна `Spatial Liquid Glass`:** `AuthScreen`, `ProfileModal` + `ProfileCardPreview`, `ServerJoinCreateModal`, `ServerManageModal` + `ServerMemberList`, `EmptyWorkspaceCard`, `ServerSidebar`, `ChannelList`, `VoiceStage`, `ChatFeed`, `SpatialIcons`.
