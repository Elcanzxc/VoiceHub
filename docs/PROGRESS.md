# VoiceHub — Трекер прогресса (Итерации)

> Проект развивается живыми итерациями без жёсткого заранее заданного финала: после завершения каждого шага мы проверяем результат и вместе выбираем следующий шаг.

## [x] Готово
- Настроены проектные правила в `.agent/rules/01-stack-rules.md` и `.agent/rules/02-memory-protocol.md`, Memory Bank (`docs/`) и GitHub (`Elcanzxc/VoiceHub`).
- **Итерация 1 — Чистый стартовый скелет монорепозитория:** `VoiceHub.sln`, `Server/` (.NET 10, SignalR, EF Core + SQLite), `Desktop/` (WinUI 3 + WebView2), `Web/` (Next.js 16 static export + Tailwind v4), граф `graphify-out/`.
- **Выбор визуального стиля:** утверждено направление **`02 · Spatial Liquid Glass (VisionOS & Aurora)`** (`ADR-010`) и защита UI через `DesktopBridge` (`ADR-007`).
- **Итерация 2 — Дизайн-система `Spatial Liquid Glass`, конфиг бренда, защита `DesktopBridge` и ревизия по скиллам:** `SqlitePragmaInterceptor` (`WAL`, `ADR-012`), кастомный заголовок WinUI 3 (`ADR-011`), `DesktopGuard` и парящий стеклянный каркас.
- **Итерация 3 — Аккаунты (Email с 6-значным кодом + Google OAuth), карточка профиля со своими фото, живые серверы, инвайты и делегирование ролей:** миграция `InitialSchema`, `JwtTokenService`, `EmailVerificationService`, `GoogleOAuthService`, `ProfileMediaService`, роли `owner`/`admin`/`member` (`ADR-013`, `ADR-014`); проверено вживую через Google OAuth.
- **Итерация 4 — Полноценный живой чат реального времени (`ChatHub` + `useSignalR.ts`) и онлайн-статусы:** миграция `RichRealtimeChat`, `PresenceTracker`, `ChatMediaService`, `ChatMessageService`, `ChatHub`, вставка фото/видео `Ctrl+V` и Drag-and-Drop, ответы, редактирование, удаление у всех, пины, 6 SVG-реакций и строка «печатает...» (`ADR-015`).
- **Итерация 5 — Живые голосовые комнаты, лобби предпросмотра, веб-камеры, стрим экрана 60 FPS со звуком и аудио-пульт `0–200%` (`LiveKit` + `VoiceHub`):**
  - Инфраструктура: `docker-compose.yml` + `livekit.yaml` (`livekit/livekit-server:latest`, `ws://localhost:7880`, `node_ip: 127.0.0.1`, UDP `50100–50140`).
  - `Server/`: `Livekit.Server.Sdk.Dotnet`, `LiveKitSettings.cs`, `VoiceContracts.cs`, `LiveKitTokenService.cs`, `VoicePresenceTracker.cs`, `IVoiceClient.cs`, `VoiceHub.cs` (`/hubs/voice` через `IServiceScopeFactory`), `VoiceEndpoints.cs` (`POST /api/channels/{id}/voice-token` с проверкой прав в SQLite, `GET /api/servers/{id}/voice-presence`) (`ADR-016`).
  - `Web/`: `livekit-client`, `voiceStore.ts` (сохранение громкости каждого друга `0–200%`, громкости стрима `0–200%`, выбранных устройств и DSP-флагов в `localStorage`), `useVoicePresenceHub.ts`, `useVoiceRoom.ts` (`webAudioMix: true`), `spatialSoundSynth.ts` (стеклянные звуковые сигналы Web Audio API), `VoiceStage.tsx`, `VoicePreviewLobby.tsx` (Вариант Б — предпросмотр комнаты без автоподключения микрофона), `VoiceCinemaPlayer.tsx` (мульти-стрим вкладки, отдельный звук стрима, Fullscreen), `VoiceParticipantPod.tsx` (веб-камера, кольцо голоса, ползунок `0–200%`), `VoiceControlDock.tsx`, `VoiceDeviceModal.tsx`, `ActiveCallMiniBar.tsx` и мини-аватарки + `LIVE` в `ChannelList.tsx`.
  - Проверены `dotnet build VoiceHub.sln`, `tsc`, `eslint`, `next build`, лимит `< 295` строк на все файлы и живой сквозной E2E-тест двух клиентов `SignalR VoiceHub` + валидации JWT на запущенном контейнере `LiveKit SFU` (`/rtc/validate` HTTP 200).

## [~] Текущая итерация
- Живая проверка пользователем голосовых комнат, веб-камеры и демонстрации экрана 60 FPS, затем совместный выбор Итерации 6.

## [ ] Кандидаты на обсуждение следующего шага
- **Нативные функции Windows (`DesktopBridge` + WinUI 3):** сворачивание в системный трей без разрыва звонка, глобальные горячие клавиши мута микрофона/звука поверх любых игр (`RegisterHotKey`), всплывающие уведомления о сообщениях и автозапуск.
- **Личные сообщения (DM), список друзей и приватные звонки 1-на-1:** отдельные переписки и звонки вне общих серверов.
- **Полнотекстовый поиск по истории чата (`SQLite FTS5`) и упоминания `@username`:** мгновенный поиск по сообщениям, фильтр по автору/медиа и подсветка пингов.
- **Деплой `Server` + `LiveKit` в облако (Oracle Cloud + HTTPS/WSS + TURN):** вынос бэкенда и медиа-сервера с домашнего ПК для круглосуточного доступа друзей `24/7`.
