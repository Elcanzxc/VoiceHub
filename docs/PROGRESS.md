# VoiceHub — Трекер прогресса (Итерации)

> Проект развивается живыми итерациями без жёсткого заранее заданного финала: после завершения каждого шага мы проверяем результат и вместе выбираем следующий шаг.

## [x] Готово
- Настроены проектные правила в `.agent/rules/01-stack-rules.md` и `.agent/rules/02-memory-protocol.md`.
- Создан и актуализирован Memory Bank проекта (`docs/ARCHITECTURE.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`).
- Инициализирован Git-репозиторий, настроен `.gitignore` и подключён GitHub (`Elcanzxc/VoiceHub`).
- **Итерация 1 — Чистый стартовый скелет монорепозитория:**
  - `VoiceHub.sln` и `Server/` (`VoiceHub.Server`, .NET 10, ASP.NET Core, SignalR `ChatHub`/`VoiceHub` через `IServiceScopeFactory`, EF Core + SQLite `voicehub.db`, `GET /api/health`).
  - `Desktop/` (`VoiceHub.Desktop`, .NET 10, WinUI 3 + `WebView2`, `<WindowsPackageType>None</WindowsPackageType>`, программное разрешение микрофона и захвата экрана).
  - `Web/` (`voicehub-web`, Next.js 16 App Router, TypeScript strict, Tailwind CSS v4, `output: 'export'`, тёмный главный экран из компонентов `ServerSidebar`, `ChannelList`, `ChatFeed`, контракты `contracts.ts` и `desktop-bridge.d.ts`).
  - Проверена компиляция всех трёх модулей (`0` ошибок и предупреждений) и сгенерирован граф `graphify-out/` с автообновлением через Git-хуки (`graphify hook install`).

## [~] Текущая итерация
- Обсуждение и выбор следующего шага вместе с пользователем.

## [ ] Кандидаты на обсуждение следующего шага
- Схема БД EF Core + миграции (пользователи, серверы, участники, инвайты, каналы, сообщения) и базовая регистрация/логин (JWT).
- Проработка визуального стиля, темы и UX-деталей интерфейса до активной вёрстки экранов.
- Текстовый чат реального времени (`ChatHub`) или быстрый прототип голосовых комнат (`VoiceHub` + LiveKit в Docker).
