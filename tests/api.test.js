import { describe, expect, it, vi } from "vitest";
import { ApiError, createApiClient } from "../src/api.js";

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? "" : JSON.stringify(body)),
  };
}

describe("createApiClient", () => {
  it("health запрашивает GET /health по нормализованному адресу", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(200, { status: "ok" }));
    const client = createApiClient({ baseUrl: "http://localhost:8000/", fetchImpl });

    await expect(client.health()).resolves.toEqual({ status: "ok" });
    expect(fetchImpl).toHaveBeenCalledWith("http://localhost:8000/health", {
      method: "GET",
      headers: { Accept: "application/json" },
    });
  });

  it("createHabit отправляет POST с JSON-телом", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(201, { id: 1, name: "Чтение" }));
    const client = createApiClient({ baseUrl: "http://localhost:8000", fetchImpl });

    await client.createHabit({ name: "Чтение", goal_per_week: 5 });
    const [url, options] = fetchImpl.mock.calls[0];
    expect(url).toBe("http://localhost:8000/habits");
    expect(options.method).toBe("POST");
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(options.body)).toEqual({ name: "Чтение", goal_per_week: 5 });
  });

  it("markHabit и getStats ходят по id привычки", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(200, { id: 7 }));
    const client = createApiClient({ baseUrl: "http://localhost:8000", fetchImpl });

    await client.markHabit(7, { date: "2026-12-21", done: true });
    await client.getStats(7);
    expect(fetchImpl.mock.calls[0][0]).toBe("http://localhost:8000/habits/7/marks");
    expect(fetchImpl.mock.calls[1][0]).toBe("http://localhost:8000/habits/7/stats");
  });

  it("deleteHabit завершается успешно на 204 без тела", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(204, undefined));
    const client = createApiClient({ baseUrl: "http://localhost:8000", fetchImpl });

    await expect(client.deleteHabit(3)).resolves.toBeNull();
    expect(fetchImpl.mock.calls[0][1].method).toBe("DELETE");
  });

  it("превращает ошибку сервера в ApiError с detail из ответа", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(404, { detail: "Привычка не найдена" }),
    );
    const client = createApiClient({ baseUrl: "http://localhost:8000", fetchImpl });

    await expect(client.getStats(999)).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      message: "HTTP 404: Привычка не найдена",
    });
    await expect(client.getStats(999)).rejects.toBeInstanceOf(ApiError);
  });

  it("сообщает о недоступном сервере при сетевой ошибке fetch", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const client = createApiClient({ baseUrl: "http://localhost:8000", fetchImpl });

    await expect(client.listHabits()).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
    });
  });
});
