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

## [~] Текущая итерация
- Выбор следующего шага разработки вместе с пользователем.

## [ ] Кандидаты на обсуждение следующего шага
- **Вариант А (Сразу оживить выбранный стиль в приложении):** перевести стартовый экран `Web/` и окно `Desktop/` с временной дискорд-заглушки на дизайн-систему **`Spatial Liquid Glass`** (токены цветов/стекла, шрифты `Outfit` + `Plus Jakarta Sans`, конфиг названия бренда `APP_NAME`, проверка `DesktopBridge`), чтобы увидеть новый стиль вживую в `VoiceHub.Desktop.exe`.
- **Вариант Б (Сначала база данных и аккаунты):** спроектировать схему SQLite + первую миграцию EF Core (`Users`, `Servers`, `ServerMembers`, `Invites`, `Channels`, `Messages`) и регистрацию/вход (JWT).
