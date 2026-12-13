# VoiceHub — Архитектура и карта проекта

## 1. Слои монорепозитория
- `Server/` — C# .NET 10, ASP.NET Core, SignalR, EF Core + SQLite, `Livekit.Server.Sdk.Dotnet`.
- `Desktop/` — C# .NET 10, WinUI 3 + WebView2 (портативный `.exe` без MSIX).
- `Web/` — Next.js (App Router, `output: 'export'`, `"use client"`), TypeScript (strict, без `any`), Tailwind CSS, Zustand, LiveKit React SDK.

## 2. Порты локальных сервисов
| Сервис | Адрес (dev) | Назначение |
| :--- | :--- | :--- |
| `Server` (ASP.NET Core + SignalR) | `http://localhost:5000` | REST API, SignalR-хабы, выдача LiveKit JWT (в Release также раздаёт статику `Web`) |
| `Web` (Next.js dev) | `http://localhost:3000` | Локальная разработка UI (`Desktop` открывает этот URL в `DEBUG`) |
| `LiveKit` (SFU медиа-сервер) | `ws://localhost:7880` | Голосовые комнаты, WebRTC, демонстрация экрана (подключается на этапе голоса) |

*(Обновлять таблицу при изменении портов или добавлении сервисов.)*

## 3. Схема базы данных (SQLite / EF Core)
Планируемые базовые сущности (с учётом мульти-серверности):
- **`Users`** — учётные записи пользователей.
- **`Servers` / `ServerMembers` / `Invites`** — пользовательские серверы, членство и приглашения.
- **`Channels`** — текстовые и голосовые каналы внутри сервера.
- **`Messages`** — история сообщений текстовых каналов.

*(Обновлять по мере создания и миграции реальных EF Core моделей в `Server/`.)*

## 4. Контракты реального времени и моста

### REST API (`Server/` ↔ `Web/src/types/contracts.ts`)
- **`GET /api/health`** → `HealthResponse` (`status`, `service`, `timestampUtc`).

### SignalR-хабы (`Server/` ↔ `Web/src/types/contracts.ts`)
- **`ChatHub` (`/hubs/chat`)** — `PingAsync(): Task<string>` (проверка соединения и доступа к SQLite через `IServiceScopeFactory`).
- **`VoiceHub` (`/hubs/voice`)** — `PingAsync(): Task<string>` (проверка соединения и доступа к SQLite через `IServiceScopeFactory`).

### Нативный мост и WebView2 (`Desktop/` ↔ `Web/src/types/desktop-bridge.d.ts`)
- **`CoreWebView2`** — `PermissionRequested` программно разрешает `Microphone`, `Camera`, `Autoplay`, `ClipboardRead`, `Notifications`; `ScreenCaptureStarting` разрешает захват экрана (`Cancel = false`).
- **`DesktopBridge`** — базовая типизация `window.chrome.webview.hostObjects.desktopBridge` (трей, глобальные хоткеи `RegisterHotKey` и управление окном будут добавлены в следующих итерациях).
