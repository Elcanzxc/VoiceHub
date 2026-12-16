# VoiceHub — Трекер прогресса (Итерации)

> Проект развивается живыми итерациями без жёсткого заранее заданного финала: после завершения каждого шага мы проверяем результат и вместе выбираем следующий шаг.

## [x] Готово
- Настроены проектные правила в `.agent/rules/01-stack-rules.md` и `.agent/rules/02-memory-protocol.md`.
- Создан и актуализирован Memory Bank проекта (`docs/ARCHITECTURE.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`).
- Инициализирован Git-репозиторий, настроен `.gitignore` и подключён GitHub (`Elcanzxc/VoiceHub`).
- **Итерация 1 — Чистый стартовый скелет монорепозитория:**
  - `VoiceHub.sln`, `Server/` (.NET 10, SignalR, EF Core + SQLite), `Desktop/` (WinUI 3 + WebView2), `Web/` (Next.js 16 static export + Tailwind v4), граф `graphify-out/` и живая проверка запуска всех 3 слоёв.
- **Выбор визуального стиля и дизайн-системы:**
  - Через `ui-ux-pro-max` и `Figma` проработаны 6 визуальных миров; утверждено направление **`02 · Spatial Liquid Glass (VisionOS & Aurora)`** (`ADR-010`) и защита раздачи UI проверкой `DesktopBridge` (`ADR-007`).
- **Итерация 2 — Дизайн-система `Spatial Liquid Glass`, конфиг бренда, защита `DesktopBridge` и ревизия по всем профильным скиллам:**
  - `Server/`: `SqlitePragmaInterceptor.cs` (`WAL`, `foreign_keys = ON`, `busy_timeout = 5000`, `ADR-012`), `CorsSettings.cs`, асинхронные scope в хабах.
  - `Desktop/`: кастомный заголовок Windows 11 (`ExtendsContentIntoTitleBar`), `BrandConstants.cs` и мост `DesktopBridgeService.cs` (`ADR-011`).
  - `Web/`: материалы `.liquid-glass`, шрифты, `DesktopGuard`, `ServerSidebar`, `ChannelList`, `VoiceStage`, `ChatFeed`, `SpatialIcons`.
- **Итерация 3 — Аккаунты (Email с 6-значным кодом + Google OAuth), карточка профиля со своими фото, живые серверы, инвайты и делегирование ролей:**
  - `Server/`: таблицы `Users`, `EmailVerificationCodes`, `Servers`, `ServerMembers`, `ServerInvites`, `Channels`, `Messages` и миграция `InitialSchema` (`DateTimeOffsetToBinaryConverter`, `CHECK`-ограничения ролей и типов комнат); `JwtTokenService`, `EmailVerificationService` (любые почты вкл. temp-mail через SMTP + Dev-консоль), `GoogleOAuthService` (PKCE), `ProfileMediaService` (проверка magic bytes `PNG/JPG/WebP/GIF` до `5 МБ`), `AuthEndpoints`, `ProfileEndpoints`, `WorkspaceEndpoints`, `ChannelEndpoints` (`ADR-013`, `ADR-014`).
  - `Desktop/`: добавлены методы `openExternalUrl` и `activateWindow` в `DesktopBridgeService.cs` и `desktop-bridge.d.ts`.
  - `Web/`: сторы `authStore.ts` и `workspaceStore.ts` на Zustand (`subscribeWithSelector` + `persist`), `apiClient.ts`, `authApi.ts`, стеклянные экраны и модалки `AuthScreen.tsx`, `ProfileModal.tsx`, `ProfileCardPreview.tsx`, `ServerJoinCreateModal.tsx`, `ServerManageModal.tsx`, `ServerMemberList.tsx`, `EmptyWorkspaceCard.tsx` и перевод главного экрана на реальные данные из SQLite.
  - Проверено вживую в десктопном клиенте: реальный вход через Google OAuth, настройка карточки профиля с загрузкой фото в `Server/wwwroot/uploads/` и создание сервера в `voicehub.db`.

## [~] Текущая итерация
- Обсуждение и выбор Итерации 4 (живой текстовый чат реального времени через `ChatHub` или голосовые комнаты через `LiveKit`).

## [ ] Кандидаты на обсуждение следующего шага
- **Текстовый чат реального времени (`ChatHub` + таблица `Messages`):** хук `useSignalR.ts`, мгновенная переписка между друзьями в каналах с историей из SQLite и отображением аватарок авторов.
- **Голосовые комнаты и стрим экрана (`VoiceHub` + LiveKit в Docker):** подключение микрофона, демонстрации экрана 60 FPS и привязка ползунков громкости `0–200%` к реальным потокам друзей.
- **Нативные функции Windows (`DesktopBridge`):** системный трей, уведомления и глобальные горячие клавиши мута микрофона (`RegisterHotKey`).
