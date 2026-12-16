---
description: Протокол сохранения контекста, активации скиллов, синхронного graphify и эволюции Blueprint
trigger: always_on
---

# Протокол памяти проекта (Memory Bank)

1. **Перед началом любой новой задачи или в новом чате:**
   - Сначала прочитай `docs/ARCHITECTURE.md`, `docs/PROGRESS.md` и `docs/DECISIONS.md` (а также `graphify-out/GRAPH_REPORT.md`, если он уже сгенерирован).
   - Не предлагай решения, противоречащие зафиксированным записям в `docs/DECISIONS.md`, без явного обсуждения с пользователем.
   - **Обязательно прочитай `SKILL.md` всех установленных скиллов под затрагиваемые слои до написания кода:**
     - UI / Дизайн / Стили: `ui-ux-pro-max` (`scripts/search.py`), `design-system`, `ui-styling`, `frontend-design`, `tailwind-patterns`, `figma-*` (при работе с Figma).
     - Frontend (`Web/`): `react-best-practices`, `typescript-pro`, `nextjs-best-practices`, `zustand-store-ts` (при работе со стором).
     - Backend & Desktop (`Server/`, `Desktop/`): `csharp-pro`, `dotnet-architect`, `dotnet-backend-patterns`.
     - База данных SQLite: `sqlite-development`.
     - Тестирование, отладка и аудит: `systematic-debugging`, `webapp-testing`, `security-audit`.
     - Свежие API библиотек и SDK: `Context7` MCP (`resolve-library-id` → `query-docs`).

2. **Итеративный ритм (без навязанного «финала»):**
   - Проект развивается пошагово: **Обсудили шаг → Сделали → Проверили вживую → Зафиксировали → Обсудили, что дальше.**
   - Не начинай следующую крупную фичу без согласования с пользователем.

3. **После завершения каждой задачи (локальная память `VoiceHub` и `graphify`):**
   - Обнови `docs/PROGRESS.md`: отметь выполненные пункты, кратко перечисли затронутые модули и обнови кандидатов на следующий шаг.
   - Если добавились новые таблицы БД, порты, REST-эндпоинты, SignalR-методы или методы `DesktopBridge` — обнови `docs/ARCHITECTURE.md`.
   - Если принято новое техническое или продуктовое решение — добавь 2–3 строки (новый `ADR`) в `docs/DECISIONS.md`.
   - **Синхронно обнови граф `graphify-out/` (без Git-хуков на Windows):** на Windows MSYS2 `sh.exe` внутри Git-хука `post-commit` падает с ошибкой `dofork 0xC0000005` (`Resource temporarily unavailable`), вызывая всплывающую ошибку коммита в IDE, а временные сессии терминала убивают фоновый процесс. Поэтому не используй `graphify hook install` на Windows — всегда выполняй инкрементальное обновление `graphify` (`--update` + `graphify export html`) **синхронно** в конце итерации.

4. **Синхронизация процесса с эталоном (`C:\Users\ELCAN\Documents\Antigravity-Project-Blueprint`):**
   - Если в ходе работы мы меняем или улучшаем **сам способ ведения проекта** (стиль правил и кода, формат промптов, подключаемые плагины/MCP/скиллы, конфигурации качества, порядок этапов и обсуждений) — синхронно обновляй соответствующие универсальные файлы в `C:\Users\ELCAN\Documents\Antigravity-Project-Blueprint`.
   - Не переноси в Blueprint специфику предметной области `VoiceHub` (названия таблиц чата, LiveKit и т.п.) — в Blueprint хранятся только переиспользуемые правила, шаблоны и процесс.
