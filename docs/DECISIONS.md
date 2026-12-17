# VoiceHub — Журнал архитектурных решений (ADR)

## ADR-001: WinUI 3 + WebView2 вместо чистого XAML для десктопного клиента
- **Причина:** Нужна стабильная работа с LiveKit React SDK, WebRTC и захватом экрана (ScreenCapture) из коробки на движке Chromium без написания нативного WebRTC-стека под Windows.
- **Решение:** Использовать WinUI 3 + WebView2 с программным разрешением `Microphone` и `ScreenCapture` в `PermissionRequested` и типизированным C#-мостом `AddHostObjectToScript` (`DesktopBridge`).

## ADR-002: Портативный `.exe` без MSIX-упаковки
- **Причина:** Избежать проблем с платными/самоподписными MSIX-сертификатами и упростить распространение клиента на Windows 10/11.
- **Решение:** В `.csproj` проекта `Desktop/` обязательно указывать `<WindowsPackageType>None</WindowsPackageType>`.

## ADR-003: Next.js со статическим экспортом (`output: 'export'`) и только `"use client"`
- **Причина:** На ПК конечного пользователя нет Node.js; фронтенд отдаётся и работает внутри WebView2 как статический бандл.
- **Решение:** Отказаться от SSR, Server Actions, API Routes, `next/headers` и `cookies()`. Вся бизнес-логика и БД живут строго на `Server/`.

## ADR-004: Единый источник истины для контрактов (C# → TypeScript)
- **Причина:** Предотвратить рассинхронизацию между бэкендом, десктоп-мостом и фронтендом.
- **Решение:** Все изменения C# DTO / SignalR-хабов синхронно отражаются в `Web/src/types/contracts.ts`, а методы `DesktopBridge` — в `Web/src/types/desktop-bridge.d.ts`.

## ADR-005: `IServiceScopeFactory` в SignalR-хабах вместо прямого `DbContext`
- **Причина:** `DbContext` не потокобезопасен и не должен жить на протяжении длительных SignalR-соединений, особенно с SQLite.
- **Решение:** Создавать короткоживущий scope через `IServiceScopeFactory` на каждую операцию с БД внутри хаба.

## ADR-006: Мульти-серверная модель с первого дня
- **Причина:** Даже для компании из 4–10 друзей удобнее сразу поддерживать создание разных серверов и инвайтов, чем позже переделывать схему БД и маршруты с «одного общего сервера».
- **Решение:** Закладывать сущности серверов, участников и инвайтов изначально, привязывая текстовые и голосовые каналы к конкретному серверу.

## ADR-007: Раздача фронтенда `Web` с `Server` только внутрь `.exe` (закрыто от браузеров)
- **Причина:** Публичного веб-сайта не планируется (продукт строго десктопный), но хочется обновлять UI у друзей автоматически с сервера без ручной рассылки нового `.exe` и без проблем с CORS.
- **Решение:** В Dev-режиме `Desktop` (`WebView2`) открывает `http://localhost:3000`, а в Release — загружает UI с `Server/` (`Web/out/`), при этом доступ из обычных браузеров блокируется проверкой нативного моста `DesktopBridge`.

## ADR-008: Поэтапный хостинг (локальный ПК → Oracle Cloud) и отложенный Docker для LiveKit
- **Причина:** На старте сервер запускается на локальном ПК разработчика, с перспективой переезда на бесплатный тариф Oracle Cloud; лишние контейнеры на этапе скелета не нужны.
- **Решение:** Конфигурировать адреса сервисов без жёсткого хардкода в логике, учитывать требование `HTTPS`/`WSS` для микрофона и захвата экрана в `WebView2` вне `localhost`, а `docker-compose.yml` под LiveKit добавить в итерации с голосом.

## ADR-009: Разделение разрешений `Microphone` и `ScreenCapture` в `CoreWebView2`
- **Причина:** В актуальном SDK `WebView2` микрофон входит в `CoreWebView2PermissionKind.Microphone` (событие `PermissionRequested`), а захват экрана (`getDisplayMedia`) управляется отдельным событием `CoreWebView2.ScreenCaptureStarting`.
- **Решение:** В `Desktop/MainWindow.xaml.cs` подписываться одновременно на `PermissionRequested` (`State = Allow`) и `ScreenCaptureStarting` (`Cancel = false`).

## ADR-010: Визуальное направление `Spatial Liquid Glass (VisionOS & Aurora)` и конфиг бренда
- **Причина:** Отказ от шаблонного серого интерфейса Discord в пользу современной пространственной эстетики; также название `VoiceHub` является временным и в будущем изменится.
- **Решение:** Строить UI на дизайн-системе `Spatial Liquid Glass` (глубокий фон Aurora, парящие полупрозрачные стеклянные капсулы с `backdrop-blur` и тонкими бликами `1px`, шрифты `Outfit` + `Plus Jakarta Sans`, SVG-иконки без эмодзи), а имя приложения хранить в единой константе бренда для мгновенного переименования.

## ADR-011: Мост `DesktopBridge` через `AddScriptToExecuteOnDocumentCreatedAsync` + `WebMessageReceived` и кастомный заголовок WinUI 3
- **Причина:** В WinUI 3 (.NET 10 CsWinRT) передача обычного C#-объекта в `AddHostObjectToScript` требует отдельного C++/WinRT `WinRTAdapter`-проекта, а `WebView2` перекрывает системный заголовок окна при наложении.
- **Решение:** Инжектировать `window.__VOICEHUB_DESKTOP__` и `window.desktopBridge` через `AddScriptToExecuteOnDocumentCreatedAsync` до выполнения скриптов страницы с обменом командами через `WebMessageReceived` (`Desktop/Bridge/DesktopBridgeService.cs`), а заголовок окна выносить в отдельную строку `AppTitleBar` (`ExtendsContentIntoTitleBar = true`) над `WebView2`.

## ADR-012: SQLite `WAL`, `foreign_keys = ON` и `busy_timeout` на каждое соединение через `DbConnectionInterceptor`
- **Причина:** По умолчанию SQLite может сбрасывать `foreign_keys` на новых соединениях и выдавать `SQLITE_BUSY` при параллельных обращениях из REST и SignalR-хабов.
- **Решение:** Подключить `SqlitePragmaInterceptor` (`PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;`) ко всем соединениям `VoiceHubDbContext`.

## ADR-013: Двухканальная авторизация (любая почта с 6-значным кодом + Google OAuth PKCE через системный браузер)
- **Причина:** Нужна регистрация по любой действующей почте (включая временные почты для тестов) с последующим выбором `@username` и никнейма, а также вход через Google без блокировки встроенных WebView (`disallowed_useragent`) и без вшивания `ClientSecret` в `.exe`.
- **Решение:** Реализовать отправку 6-значных кодов через SMTP (с показом кода в консоли `Server` в Dev-режиме, пока SMTP не заполнен) и серверный Google OAuth 2.0 (PKCE) с открытием системного браузера через `DesktopBridge.openExternalUrl` и возвратом фокуса через `DesktopBridge.activateWindow`. Секреты хранить в игнорируемом Git файле `Server/appsettings.Local.json`. Сбой SMTP (неверный пароль приложения, недоступный сервер) не роняет регистрацию: в Dev код показывается в UI/консоли, в Prod фильтр группы `/api/auth` отдаёт `503` с понятным текстом (`EmailDeliveryException`).

## ADR-014: Роли серверов (`owner` / `admin` / `member`), загрузка фото профиля с проверкой magic bytes и `DateTimeOffsetToBinaryConverter`
- **Причина:** Создавать серверы и звать друзей по коду может каждый, но создавать и удалять комнаты внутри сервера должны только создатель и назначенные им управляющие; также EF Core SQLite не поддерживает `ORDER BY` по строковому `DateTimeOffset`, а при загрузке картинок нельзя доверять `Content-Type`.
- **Решение:** Закрепить роли `owner`, `admin`, `member` (`CHECK`-ограничение в `ServerMembers`) с делегированием через `PUT /api/servers/{id}/members/{userId}/role`, проверять бинарные сигнатуры `PNG/JPG/WebP/GIF` до `5 МБ` в `ProfileMediaService` и конвертировать `DateTimeOffset` через `DateTimeOffsetToBinaryConverter` в `VoiceHubDbContext`.

## ADR-015: Полнофункциональный живой чат на `SignalR` (`Hub<IChatClient>`), `PresenceTracker` и медиавложения (фото/видео)
- **Причина:** Нужен современный живой чат со скриншотами/фото/видео (включая вставку `Ctrl+V` и Drag-and-Drop), ответами, редактированием, удалением у всех, закреплёнными сообщениями, векторными реакциями, строкой «печатает...» и реальным онлайн-статусом без нарушения лимита размера файлов и правила `IServiceScopeFactory`.
- **Решение:** Вынести учёт активных сокетов в `PresenceTracker`, проверку сигнатур фото (`PNG/JPG/WebP/GIF` до `15 МБ`) и видео (`MP4/WebM/MOV` до `50 МБ` с очисткой файлов при удалении сообщения) в `ChatMediaService`, а бизнес-логику — в `ChatMessageService`, вызываемый из `ChatHub` через `CreateAsyncScope()`. На фронтенде изолировать транспорт в `useSignalR.ts` (бесконечный `withAutomaticReconnect`) и состояние в `chatStore.ts`.

## ADR-016: Голосовые комнаты, веб-камеры и стрим экрана 60 FPS через `LiveKit SFU` (Docker), `SignalR VoiceHub` (режим предпросмотра) и WebAudio Gain (`0–200%`)
- **Причина:** Нужны живые голосовые комнаты с предпросмотром до подключения микрофона (Вариант Б), веб-камеры, демонстрация экрана `720p30 / 1080p60 / 1440p60` с захватом системного звука, независимая регулировка громкости каждого друга и звука его стрима от `0%` до `200%`, а также мгновенный старт WebRTC UDP в Docker Desktop на Windows.
- **Решение:** В `livekit.yaml` явно задать `node_ip: 127.0.0.1` и компактный пул `50100-50140/udp` (`NAT1To1Ips` исключает недоступные внутренние адреса Docker `172.18.0.x`); выдавать LiveKit JWT через `Livekit.Server.Sdk.Dotnet` только после проверки членства в SQLite; синхронизировать присутствие/флаги камер и `LIVE`-стрима через `VoiceHub` (`VoicePresenceTracker` + `IServiceScopeFactory`) для лобби предпросмотра и мини-аватарок в `ChannelList`; на клиенте инициализировать `Room({ webAudioMix: true })` для реального усиления `RemoteAudioTrack.setVolume(0..2)` отдельно по микрофону и `Track.Source.ScreenShareAudio`.
