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
  - `Server/`: `SqlitePragmaInterceptor.cs` (`WAL`, `foreign_keys = ON`, `busy_timeout = 5000`, `ADR-012`), `CorsSettings.cs`, асинхронные scope и `CancellationToken` в `ChatHub`/`VoiceHub` (по `sqlite-development`, `dotnet-architect`, `dotnet-backend-patterns`).
  - `Desktop/`: кастомный заголовок Windows 11 (`ExtendsContentIntoTitleBar`), константы бренда `BrandConstants.cs` и рабочий мост `DesktopBridgeService.cs` (`getAppInfo`, `setWindowTitle` через `AddScriptToExecuteOnDocumentCreatedAsync` + `WebMessageReceived`, `ADR-011`).
  - `Web/`: палитра Aurora и материалы `.liquid-glass` в `globals.css`, шрифты `Outfit` + `Plus Jakarta Sans` + `Manrope` + `JetBrains Mono`, `BRAND` в `src/config/brand.ts`, `readonly` discriminated unions в `contracts.ts` и `desktop-bridge.d.ts` (по `typescript-pro`), оптимизация рендера и мемоизации в `page.tsx` и `ChannelList.tsx` (по `react-best-practices`), `DesktopGuard`, `ServerSidebar`, `VoiceStage`, `ChatFeed`, `SpatialIcons`.
  - Проверены `dotnet build VoiceHub.sln` (`0` ошибок/предупреждений), `eslint`, `next build` (`Web/out/index.html`), лимит `< 250` строк на каждый файл, а граф `graphify-out/` обновлён синхронно.

## [~] Текущая итерация
- Живая проверка интерфейса `Spatial Liquid Glass` в окне `VoiceHub.Desktop.exe` и обсуждение следующего шага с пользователем.

## [ ] Кандидаты на обсуждение следующего шага
- **Схема БД и аккаунты (EF Core + SQLite):** таблицы `Users`, `Servers`, `ServerMembers`, `Invites`, `Channels`, `Messages`, первая миграция и простая регистрация/вход (JWT) в стиле Spatial Liquid Glass.
- **Текстовый чат реального времени (`ChatHub`):** подключение `useSignalR.ts` к `Server/` и переписка между окнами с сохранением в SQLite.
- **Быстрый голосовой прототип (`VoiceHub` + LiveKit в Docker):** комнаты, микрофон, демонстрация экрана и привязка ползунков громкости друзей к реальным WebRTC-потокам.
- **Нативные функции Windows (`DesktopBridge`):** сворачивание в системный трей и глобальные горячие клавиши мута (`RegisterHotKey`).
