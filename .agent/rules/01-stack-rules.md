---
description: Архитектурные ограничения, контракты и лимиты кода для VoiceHub (C# .NET 10 + WinUI 3 + Next.js + LiveKit)
trigger: always_on
---

# Правила проекта VoiceHub

## 1. Структура монорепозитория
Проект строго разделён на 3 изолированных слоя:
- `Server/` — бэкенд на C# (.NET 10, ASP.NET Core, SignalR, EF Core + SQLite, Livekit.Server.Sdk.Dotnet).
- `Desktop/` — нативная оболочка клиента под Windows 10/11 на C# (.NET 10, WinUI 3 + WebView2).
- `Web/` — фронтенд-интерфейс на Next.js (App Router, TypeScript, Tailwind CSS, Zustand, LiveKit React SDK).

## 2. Синхронизация контрактов (C# ↔ TypeScript)
- Единым источником истины для моделей данных и событий реального времени являются DTO и SignalR-хабы в `Server/`.
- Любое добавление, переименование или изменение поля в C# DTO, REST-эндпоинтах или методах SignalR (`ChatHub`, `VoiceHub`) **обязано** сопровождаться синхронным обновлением TypeScript-интерфейсов в `Web/src/types/contracts.ts` в рамках той же задачи.
- Методы нативного моста `DesktopBridge` в `Desktop/` также должны иметь строгую типизацию в `Web/src/types/desktop-bridge.d.ts`.

## 3. Лимит размера файлов и декомпозиция
- Целевой лимит любого файла (`.cs`, `.tsx`, `.ts`) — **до 250–300 строк**.
- Запрещено смешивать UI-вёрстку, состояние (Zustand), сетевые запросы SignalR и логику медиапотоков LiveKit внутри одного компонента.
- Сетевую и WebRTC-логику выносить в изолированные хуки (`Web/src/hooks/useSignalR.ts`, `useVoiceRoom.ts`), а интерфейс — в атомарные компоненты (`ServerSidebar`, `ChannelList`, `ChatFeed`, `VoiceStage`).

## 4. Правила для Web (Next.js внутри WebView2)
- Приложение собирается в статику (`output: 'export'` в `next.config.ts`), так как на ПК пользователей не будет Node.js.
- **Запрещено:** использовать `Server Actions`, `next/headers`, `cookies()`, API Routes (`/app/api/*`) и динамический SSR. Рендеринг только на клиенте (`"use client"`).
- Вся бизнес-логика, авторизация и работа с БД выполняются через `Server/` (REST + SignalR).
- Строгая типизация TypeScript: использование `any` запрещено.

## 5. Правила для Desktop (WinUI 3 + WebView2)
- В `.csproj` обязательно прописать `<WindowsPackageType>None</WindowsPackageType>` для портативной сборки без MSIX-сертификатов.
- При инициализации `CoreWebView2` обязательно подписываться на `PermissionRequested` и программно разрешать `Microphone` и `ScreenCapture`.
- Общение между окном WinUI 3 (трей, глобальные хоткеи `RegisterHotKey`) и фронтендом Next.js строить через типизированный C#-мост `AddHostObjectToScript`.

## 6. Правила для Server (C# .NET 10 + SignalR + SQLite)
- Внутри SignalR-хабов запрещено напрямую инжектить `DbContext` с длинным временем жизни — для работы с SQLite использовать `IServiceScopeFactory`.
- JWT-токены для входа в голосовую комнату LiveKit выдаются только после проверки прав пользователя на сервере.
