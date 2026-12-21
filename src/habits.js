/** Проверка и нормализация данных формы создания привычки перед отправкой на сервер. */
export function validateHabitInput({ name, description = "", goalPerWeek } = {}) {
  const cleanName = String(name ?? "").trim();
  if (!cleanName) {
    throw new Error("Название привычки не должно быть пустым");
  }
  const goal = Number(goalPerWeek);
  if (!Number.isInteger(goal) || goal < 1 || goal > 7) {
    throw new Error("Цель должна быть числом от 1 до 7");
  }
  return {
    name: cleanName,
    description: String(description ?? "").trim(),
    goal_per_week: goal,
  };
}

/** Сегодняшняя дата в локальной зоне пользователя, формат YYYY-MM-DD. */
export function todayLocalIso(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isDoneOn(habit, dayIso) {
  return Array.isArray(habit?.marks) && habit.marks.includes(dayIso);
}

export function isDoneToday(habit, date = new Date()) {
  return isDoneOn(habit, todayLocalIso(date));
}

/** Тело POST /habits/{id}/marks для отметки «сделано сегодня» или её снятия. */
export function buildMarkPayload(done, date = new Date()) {
  return { date: todayLocalIso(date), done: Boolean(done) };
}

/** Склонение: pluralRu(5, ["билет", "билета", "билетов"]) === "билетов". */
export function pluralRu(n, forms) {
  const n100 = n % 100;
  const n10 = n % 10;
  if (n100 > 10 && n100 < 20) return forms[2];
  if (n10 > 1 && n10 < 5) return forms[1];
  if (n10 === 1) return forms[0];
  return forms[2];
}
