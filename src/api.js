export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * Клиент API сервера «Дневник привычек» (ЛР6).
 * baseUrl — уже нормализованный адрес сервера, без хвостового слэша.
 * fetchImpl можно подменить в тестах.
 */
export function createApiClient({
  baseUrl,
  fetchImpl = (url, options) => globalThis.fetch(url, options),
} = {}) {
  if (!baseUrl) {
    throw new Error("Не указан адрес сервера");
  }
  const base = baseUrl.replace(/\/+$/, "");

  async function request(path, { method = "GET", body } = {}) {
    const headers = { Accept: "application/json" };
    const options = { method, headers };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }

    let response;
    try {
      response = await fetchImpl(`${base}${path}`, options);
    } catch {
      throw new ApiError(
        `Сервер недоступен по адресу ${base}. Проверьте, что сервер запущен.`,
        0,
      );
    }

    const text = await response.text().catch(() => "");
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      const detail = data?.detail;
      const detailText = Array.isArray(detail) ? detail[0]?.msg : detail;
      throw new ApiError(
        detailText ? `HTTP ${response.status}: ${detailText}` : `HTTP ${response.status}`,
        response.status,
      );
    }
    return data;
  }

  return {
    health: () => request("/health"),
    listHabits: () => request("/habits"),
    createHabit: (payload) => request("/habits", { method: "POST", body: payload }),
    deleteHabit: async (id) => {
      await request(`/habits/${id}`, { method: "DELETE" });
      return null;
    },
    markHabit: (id, payload) =>
      request(`/habits/${id}/marks`, { method: "POST", body: payload }),
    getStats: (id) => request(`/habits/${id}/stats`),
    overview: () => request("/stats/overview"),
  };
}
