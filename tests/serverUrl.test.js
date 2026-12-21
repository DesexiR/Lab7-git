import { describe, expect, it } from "vitest";
import {
  SERVER_URL_KEY,
  clearServerUrl,
  loadServerUrl,
  normalizeServerUrl,
  saveServerUrl,
} from "../src/serverUrl.js";

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

describe("normalizeServerUrl", () => {
  it("добавляет http:// к адресу без схемы", () => {
    expect(normalizeServerUrl("localhost:8000")).toBe("http://localhost:8000");
  });

  it("обрезает пробелы и хвостовой слэш", () => {
    expect(normalizeServerUrl("  http://localhost:8000/  ")).toBe("http://localhost:8000");
    expect(normalizeServerUrl("https://example.com/api/")).toBe("https://example.com/api");
  });

  it("сохраняет нестандартный порт и https", () => {
    expect(normalizeServerUrl("https://example.com:8443")).toBe("https://example.com:8443");
  });

  it("отбрасывает query и hash", () => {
    expect(normalizeServerUrl("http://localhost:8000/?x=1#top")).toBe("http://localhost:8000");
  });

  it("отклоняет пустой адрес", () => {
    expect(() => normalizeServerUrl("")).toThrow("Укажите адрес сервера");
    expect(() => normalizeServerUrl("   ")).toThrow("Укажите адрес сервера");
    expect(() => normalizeServerUrl(null)).toThrow("Укажите адрес сервера");
  });

  it("отклоняет неподдерживаемую схему и битый адрес", () => {
    expect(() => normalizeServerUrl("ftp://localhost:8000")).toThrow(/http/);
    expect(() => normalizeServerUrl("http://")).toThrow();
  });

  it("отклоняет адрес с логином и паролем", () => {
    expect(() => normalizeServerUrl("http://user:pass@localhost:8000")).toThrow(/логин/);
  });
});

describe("хранение адреса в localStorage (через интерфейс Storage)", () => {
  it("сохраняет и загружает адрес по фиксированному ключу", () => {
    const storage = fakeStorage();
    saveServerUrl(storage, "http://localhost:8000");
    expect(storage.getItem(SERVER_URL_KEY)).toBe("http://localhost:8000");
    expect(loadServerUrl(storage)).toBe("http://localhost:8000");
  });

  it("возвращает null, если адреса нет или хранилище упало", () => {
    expect(loadServerUrl(fakeStorage())).toBeNull();
    const broken = {
      getItem() {
        throw new Error("blocked");
      },
    };
    expect(loadServerUrl(broken)).toBeNull();
  });

  it("очищает сохранённый адрес", () => {
    const storage = fakeStorage({ [SERVER_URL_KEY]: "http://localhost:8000" });
    clearServerUrl(storage);
    expect(loadServerUrl(storage)).toBeNull();
  });
});
