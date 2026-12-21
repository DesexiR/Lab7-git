import "./style.css";
import { createApiClient } from "./api.js";
import {
  buildMarkPayload,
  isDoneToday,
  pluralRu,
  todayLocalIso,
  validateHabitInput,
} from "./habits.js";
import {
  clearServerUrl,
  loadServerUrl,
  normalizeServerUrl,
  saveServerUrl,
} from "./serverUrl.js";

const els = {
  serverForm: document.getElementById("server-form"),
  serverInput: document.getElementById("server-url"),
  serverStatus: document.getElementById("server-status"),
  clearServer: document.getElementById("clear-server"),
  habitsForm: document.getElementById("habits-form"),
  habitName: document.getElementById("habit-name"),
  habitDescription: document.getElementById("habit-description"),
  habitGoal: document.getElementById("habit-goal"),
  refreshHabits: document.getElementById("refresh-habits"),
  habitList: document.getElementById("habit-list"),
  overviewTotal: document.getElementById("overview-total"),
  overviewDoneToday: document.getElementById("overview-done-today"),
  overviewMarks: document.getElementById("overview-marks"),
  errorBox: document.getElementById("error-box"),
};

let client = null;
let habits = [];

function setError(message) {
  els.errorBox.hidden = !message;
  els.errorBox.textContent = message ?? "";
}

function setStatus(message) {
  els.serverStatus.textContent = message;
}

function renderOverview(overview) {
  els.overviewTotal.textContent = overview ? String(overview.total_habits) : "—";
  els.overviewDoneToday.textContent = overview ? String(overview.habits_done_today) : "—";
  els.overviewMarks.textContent = overview ? String(overview.total_marks) : "—";
}

function habitElement(habit) {
  const item = document.createElement("li");
  item.className = "habit";

  const title = document.createElement("div");
  title.className = "habit-title";
  const marksCount = habit.marks?.length ?? 0;
  title.textContent =
    `${habit.name} — ${marksCount} ${pluralRu(marksCount, ["отметка", "отметки", "отметок"])}` +
    (habit.description ? ` · ${habit.description}` : "");

  const stats = document.createElement("div");
  stats.className = "habit-stats";

  const doneToday = isDoneToday(habit);
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.textContent = doneToday ? "Снять отметку" : "Сделано сегодня";
  toggle.addEventListener("click", async () => {
    try {
      setError(null);
      await client.markHabit(habit.id, buildMarkPayload(!doneToday));
      await loadAll();
    } catch (error) {
      setError(error.message);
    }
  });

  const showStats = document.createElement("button");
  showStats.type = "button";
  showStats.textContent = "Статистика";
  showStats.addEventListener("click", async () => {
    try {
      const data = await client.getStats(habit.id);
      stats.textContent =
        `текущая серия: ${data.current_streak}, рекорд: ${data.longest_streak}, ` +
        `за 7 дней: ${data.marks_last_7_days}, за 30 дней: ${data.marks_last_30_days}`;
    } catch (error) {
      setError(error.message);
    }
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Удалить";
  remove.addEventListener("click", async () => {
    try {
      setError(null);
      await client.deleteHabit(habit.id);
      await loadAll();
    } catch (error) {
      setError(error.message);
    }
  });

  const actions = document.createElement("div");
  actions.className = "habit-actions";
  actions.append(toggle, showStats, remove);

  item.append(title, stats, actions);
  return item;
}

function renderHabits() {
  els.habitList.replaceChildren();
  if (habits.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = client ? "Привычек пока нет — создайте первую ниже." : "Сначала укажите адрес сервера.";
    els.habitList.appendChild(empty);
    return;
  }
  for (const habit of habits) {
    els.habitList.appendChild(habitElement(habit));
  }
}

async function loadAll() {
  if (!client) return;
  const [nextHabits, overview] = await Promise.all([
    client.listHabits(),
    client.overview(),
  ]);
  habits = Array.isArray(nextHabits) ? nextHabits : [];
  renderHabits();
  renderOverview(overview);
}

/** Подключение к серверу: нормализация адреса, сохранение в localStorage, проверка /health. */
async function connect(rawUrl, { save = true } = {}) {
  const normalized = normalizeServerUrl(rawUrl);
  const nextClient = createApiClient({ baseUrl: normalized });
  await nextClient.health();

  client = nextClient;
  if (save) {
    saveServerUrl(localStorage, normalized);
  }
  els.serverInput.value = normalized;
  setStatus(`Подключено к ${normalized}. Сегодня: ${todayLocalIso()}.`);
  setError(null);
  await loadAll();
}

els.serverForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await connect(els.serverInput.value);
  } catch (error) {
    client = null;
    setStatus("Не удалось подключиться к серверу.");
    setError(error.message);
    renderHabits();
  }
});

els.clearServer.addEventListener("click", () => {
  clearServerUrl(localStorage);
  client = null;
  habits = [];
  els.serverInput.value = "";
  setStatus("Адрес сервера очищен. Укажите адрес и нажмите «Подключиться».");
  setError(null);
  renderOverview(null);
  renderHabits();
});

els.habitsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!client) {
    setError("Сначала укажите адрес сервера и подключитесь к нему.");
    return;
  }
  try {
    const payload = validateHabitInput({
      name: els.habitName.value,
      description: els.habitDescription.value,
      goalPerWeek: els.habitGoal.value,
    });
    setError(null);
    await client.createHabit(payload);
    els.habitName.value = "";
    els.habitDescription.value = "";
    await loadAll();
  } catch (error) {
    setError(error.message);
  }
});

els.refreshHabits.addEventListener("click", async () => {
  try {
    setError(null);
    await loadAll();
  } catch (error) {
    setError(error.message);
  }
});

// При старте подставляем сохранённый адрес и подключаемся только если
// пользователь сам нажимал «Подключиться» раньше (адрес есть в localStorage).
const savedUrl = loadServerUrl(localStorage);
if (savedUrl) {
  els.serverInput.value = savedUrl;
  connect(savedUrl, { save: false }).catch((error) => {
    setStatus("Сохранённый сервер сейчас недоступен.");
    setError(error.message);
  });
} else {
  setStatus("Укажите адрес сервера и нажмите «Подключиться».");
}

renderOverview(null);
renderHabits();
