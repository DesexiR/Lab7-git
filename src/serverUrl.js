export const SERVER_URL_KEY = "habit-tracker-server-url";

/**
 * Нормализует адрес сервера, который ввёл пользователь.
 *
 * Примеры:
 *   "localhost:8000"        -> "http://localhost:8000"
 *   "http://localhost:8000/" -> "http://localhost:8000"
 *   "https://example.com/api/" -> "https://example.com/api"
 *
 * Бросает Error с понятным текстом, если адрес пустой, битый,
 * не http/https или содержит логин/пароль.
 */
export function normalizeServerUrl(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("Укажите адрес сервера");
  }
  const trimmed = input.trim();
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  const withScheme = hasScheme ? trimmed : `http://${trimmed}`;

  let url;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error("Некорректный адрес сервера");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Адрес сервера должен начинаться с http:// или https://");
  }
  if (url.username || url.password) {
    throw new Error("Адрес сервера не должен содержать логин и пароль");
  }
  if (!url.hostname) {
    throw new Error("Некорректный адрес сервера");
  }

  url.hash = "";
  url.search = "";
  const path = url.pathname.replace(/\/+$/, "");
  return `${url.origin}${path}`;
}

export function loadServerUrl(storage) {
  try {
    return storage?.getItem(SERVER_URL_KEY) ?? null;
  } catch {
    return null;
  }
}

export function saveServerUrl(storage, normalizedUrl) {
  storage.setItem(SERVER_URL_KEY, normalizedUrl);
  return normalizedUrl;
}

export function clearServerUrl(storage) {
  storage.removeItem(SERVER_URL_KEY);
}
