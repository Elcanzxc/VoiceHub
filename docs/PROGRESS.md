# VoiceHub — Трекер прогресса (Итерации)

> Проект развивается живыми итерациями без жёсткого заранее заданного финала: после завершения каждого шага мы проверяем результат и вместе выбираем следующий шаг.

## [x] Готово
- Настроены проектные правила в `.agent/rules/01-stack-rules.md` и `.agent/rules/02-memory-protocol.md`, Memory Bank (`docs/`) и GitHub (`Elcanzxc/VoiceHub`).
- **Итерация 1 — Чистый стартовый скелет монорепозитория:** `VoiceHub.sln`, `Server/` (.NET 10, SignalR, EF Core + SQLite), `Desktop/` (WinUI 3 + WebView2), `Web/` (Next.js 16 static export + Tailwind v4), граф `graphify-out/`.
- **Выбор визуального стиля:** утверждено направление **`02 · Spatial Liquid Glass (VisionOS & Aurora)`** (`ADR-010`) и защита UI через `DesktopBridge` (`ADR-007`).
- **Итерация 2 — Дизайн-система `Spatial Liquid Glass`, конфиг бренда, защита `DesktopBridge` и ревизия по скиллам:** `SqlitePragmaInterceptor` (`WAL`, `ADR-012`), кастомный заголовок WinUI 3 (`ADR-011`), `DesktopGuard` и парящий стеклянный каркас.
- **Итерация 3 — Аккаунты (Email с 6-значным кодом + Google OAuth), карточка профиля со своими фото, живые серверы, инвайты и делегирование ролей:** миграция `InitialSchema`, `JwtTokenService`, `EmailVerificationService`, `GoogleOAuthService`, `ProfileMediaService`, роли `owner`/`admin`/`member` (`ADR-013`, `ADR-014`); проверено вживую через Google OAuth.
- **Итерация 4 — Полноценный живой чат реального времени (`ChatHub` + `useSignalR.ts`) и онлайн-статусы:**
  - `Server/`: миграция `RichRealtimeChat` (`MessageAttachments`, `MessageReactions`, `ReplyToMessageId`, `IsPinned`, `EditedAtUtc`), `PresenceTracker.cs` (реальный онлайн по сокетам), `ChatMediaService.cs` (проверка magic bytes `PNG/JPG/WebP/GIF` до `15 МБ` и `MP4/WebM/MOV` до `50 МБ` с автоудалением с диска), `ChatMessageService.cs`, `ChatMessageMapper.cs`, `ChatHub.cs` (`Hub<IChatClient>` через `IServiceScopeFactory`), `ChatEndpoints.cs` и live-рассылка `WorkspaceChanged` при изменении комнат/ролей/профиля (`ADR-015`).
  - `Web/`: `@microsoft/signalr`, изолированный хук `hooks/useSignalR.ts` с бесконечным `withAutomaticReconnect`, стор `store/chatStore.ts`, `ChatFeed.tsx` и модули `components/chat/` — вставка скриншотов и видео через `Ctrl+V` и Drag-and-Drop, лайтбокс и HTML5-видеоплеер, ответы с переходом к цитате, редактирование (в т.ч. клавишей `↑`), удаление у всех сразу, закреплённые сообщения, 6 векторных реакций, индикатор «печатает...», карточка профиля по клику на автора, счётчики непрочитанных комнат и реальные индикаторы «в сети».
  - Проверены `dotnet build VoiceHub.sln`, `eslint`, `tsc`, `next build`, лимит `< 295` строк на все файлы и живой сквозной тест двух WebSocket-клиентов SignalR.

## [~] Текущая итерация
- Живая проверка чата, вложений (`Ctrl+V` / фото / видео), реакций и онлайн-статусов пользователем, затем обсуждение следующего шага.

## [ ] Кандидаты на обсуждение следующего шага
- **Живые голосовые комнаты и демонстрация экрана (`VoiceHub` + `LiveKit` в Docker):** `docker-compose.yml` с локальным LiveKit SFU, выдача защищённых LiveKit JWT на `Server/`, хук `useVoiceRoom.ts`, реальный микрофон, стрим экрана 60 FPS со звуком и привязка ползунков громкости `0–200%` к аудиопотокам друзей.
- **Личные сообщения (DM) и друзья, либо поиск по сообщениям чата (SQLite FTS5):** полнотекстовый поиск по истории комнаты или приватные переписки один-на-один.
- **Нативные функции Windows (`DesktopBridge`):** системный трей, звуковые/всплывающие уведомления о новых сообщениях и глобальные горячие клавиши мута микрофона (`RegisterHotKey`).
