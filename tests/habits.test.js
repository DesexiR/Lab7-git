import { describe, expect, it } from "vitest";
import {
  buildMarkPayload,
  isDoneOn,
  isDoneToday,
  pluralRu,
  todayLocalIso,
  validateHabitInput,
} from "../src/habits.js";

describe("validateHabitInput", () => {
  it("нормализует ввод: обрезает пробелы и приводит цель к числу", () => {
    expect(
      validateHabitInput({ name: "  Чтение  ", description: "  10 минут ", goalPerWeek: "5" }),
    ).toEqual({ name: "Чтение", description: "10 минут", goal_per_week: 5 });
  });

  it("отклоняет пустое название", () => {
    expect(() => validateHabitInput({ name: "   ", goalPerWeek: 7 })).toThrow(/пустым/);
    expect(() => validateHabitInput({ goalPerWeek: 7 })).toThrow(/пустым/);
  });

  it("отклоняет цель вне диапазона 1..7 и дробную", () => {
    expect(() => validateHabitInput({ name: "X", goalPerWeek: 0 })).toThrow(/1 до 7/);
    expect(() => validateHabitInput({ name: "X", goalPerWeek: 8 })).toThrow(/1 до 7/);
    expect(() => validateHabitInput({ name: "X", goalPerWeek: 2.5 })).toThrow(/1 до 7/);
  });
});

describe("todayLocalIso / isDoneToday", () => {
  it("форматирует локальную дату как YYYY-MM-DD", () => {
    expect(todayLocalIso(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(todayLocalIso(new Date(2026, 11, 21))).toBe("2026-12-21");
  });

  it("определяет отметку за сегодня и за конкретный день", () => {
    const habit = { marks: ["2026-12-20", "2026-12-21"] };
    expect(isDoneToday(habit, new Date(2026, 11, 21))).toBe(true);
    expect(isDoneOn(habit, "2026-12-20")).toBe(true);
    expect(isDoneOn(habit, "2026-12-19")).toBe(false);
    expect(isDoneToday({ marks: [] }, new Date(2026, 11, 21))).toBe(false);
    expect(isDoneToday(null, new Date(2026, 11, 21))).toBe(false);
  });
});

describe("buildMarkPayload", () => {
  it("собирает тело запроса отметки на сегодня", () => {
    expect(buildMarkPayload(true, new Date(2026, 11, 21))).toEqual({
      date: "2026-12-21",
      done: true,
    });
    expect(buildMarkPayload(false, new Date(2026, 11, 21)).done).toBe(false);
  });
});

describe("pluralRu", () => {
  it("выбирает правильную форму слова", () => {
    const forms = ["билет", "билета", "билетов"];
    expect(pluralRu(1, forms)).toBe("билет");
    expect(pluralRu(3, forms)).toBe("билета");
    expect(pluralRu(5, forms)).toBe("билетов");
    expect(pluralRu(11, forms)).toBe("билетов");
    expect(pluralRu(21, forms)).toBe("билет");
  });
});
