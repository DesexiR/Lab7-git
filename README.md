# Лабораторная работа 7

Интерфейс для сервера «Дневник привычек», разработанного в ЛР6
(репозиторий: https://github.com/DesexiR/PSUTI-Code-Lab6).

Приложение запрашивает у пользователя адрес сервера, сохраняет его в
`localStorage` и работает с API привычек: список, создание, удаление,
отметки по дням, статистика и сводка.

## Сервер (образ из ЛР6)

Имя Docker-образа сервера: **`ghcr.io/desexir/psuti-code-lab6:latest`**

Запуск сервера локально:

```bash
docker pull ghcr.io/desexir/psuti-code-lab6:latest
docker run --rm -p 8000:8000 ghcr.io/desexir/psuti-code-lab6:latest
```

Сервер будет доступен на http://localhost:8000 (Swagger UI — там же, `/docs`).
В интерфейсе укажите адрес `http://localhost:8000` и нажмите «Подключиться» —
адрес сохранится в localStorage браузера и подставится при следующем открытии.

> Сервер из ЛР6 разрешает запросы с любого источника (CORS `*`), поэтому
> страница на GitHub Pages (HTTPS) может обращаться к локальному серверу.

## Локальная разработка (Node.js)

Нужен Node.js 20+.

```bash
npm install     # установить зависимости
npm run dev     # dev-сервер Vite (http://localhost:5173)
npm run build   # production-сборка в dist/
npm test        # тесты (Vitest)
npm run lint    # проверка кода (ESLint)
```

## Структура

```
index.html          — страница приложения
src/
  main.js           — интерфейс: подключение, список привычек, формы
  serverUrl.js      — нормализация адреса сервера и хранение в localStorage
  api.js            — клиент API (health, habits, marks, stats, overview)
  habits.js         — валидация ввода и локальная дата «сегодня»
  style.css
tests/              — тесты Vitest: адрес/хранилище, API-клиент, логика привычек
vite.config.js      — сборщик Vite (base "./" для GitHub Pages в подпапке)
eslint.config.js    — проверка оформления кода
.github/workflows/
  ci.yml            — при Pull Request: тесты и lint двумя отдельными проверками
  deploy.yml        — при push в main: тесты, lint, сборка и публикация в GitHub Pages
```

## Пайплайны

- **CI** (при создании Pull Request): две независимые проверки — `npm test` и `npm run lint`.
- **Deploy** (при push в main): тесты и lint, затем `npm run build` и публикация
  папки `dist/` на GitHub Pages (Source в Settings → Pages — GitHub Actions).
