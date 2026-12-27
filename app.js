(function () {
  "use strict";

  const STORAGE_KEYS = {
    best: "keysprint_best_v1",
    history: "keysprint_history_v1",
    theme: "keysprint_theme_v1",
  };

  const PASSAGES = {
    general: [
      "Small daily improvements over time create remarkable results. Focus on rhythm and accuracy before pushing for raw speed, because clean habits compound quickly.",
      "Good study habits are built in short focused blocks. Clear your desk, silence notifications, and solve one hard problem at a time without switching tabs.",
      "Learning to write clear notes is just as useful as memorizing facts. When you can explain an idea simply to a friend, you truly understand how it works.",
    ],
    cs: [
      "An algorithm is a finite sequence of well-defined steps that solves a problem. Choosing the right data structure often turns a slow program into an instant one.",
      "Recursion solves a large problem by breaking it into smaller instances of the same problem, while a clear base case ensures the function terminates safely.",
      "Version control lets developers track every change, test new ideas on separate branches, and collaborate without overwriting each other's work.",
    ],
    code: [
      "for (int i = 0; i < n; i++) { sum += arr[i]; } double avg = (double)sum / n;",
      "def binary_search(nums, target): left, right = 0, len(nums) - 1; return -1",
      "const unique = Array.from(new Set(items.map((x) => x.trim().toLowerCase())));",
    ],
  };

  const CATEGORY_LABELS = {
    general: "General",
    cs: "CS Concepts",
    code: "Code",
  };

  let duration = 30;
  let category = "general";
  let passageIndex = 0;
  let currentPrompt = "";
  let timeRemaining = duration;
  let timerId = null;
  let startedAt = null;
  let finished = false;

  let bestScores = loadObject(STORAGE_KEYS.best, {});
  let history = loadArray(STORAGE_KEYS.history);

  const durationButtons = Array.from(document.querySelectorAll("[data-duration]"));
  const categoryButtons = Array.from(document.querySelectorAll("[data-category]"));
  const newPromptBtn = document.getElementById("newPromptBtn");
  const restartBtn = document.getElementById("restartBtn");
  const tryAgainBtn = document.getElementById("tryAgainBtn");
  const themeToggle = document.getElementById("themeToggle");

  const timeLeftEl = document.getElementById("timeLeft");
  const wpmValueEl = document.getElementById("wpmValue");
  const accuracyValueEl = document.getElementById("accuracyValue");
  const errorsValueEl = document.getElementById("errorsValue");
  const bestWpmValueEl = document.getElementById("bestWpmValue");

  const promptBox = document.getElementById("promptBox");
  const typingInput = document.getElementById("typingInput");
  const resultBanner = document.getElementById("resultBanner");
  const resultSummary = document.getElementById("resultSummary");
  const historyBody = document.getElementById("historyBody");
  const historyEmpty = document.getElementById("historyEmpty");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");

  function loadObject(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function loadArray(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function bestKey() {
    return `${category}_${duration}`;
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeToggle.textContent = theme === "dark" ? "Light mode" : "Dark mode";
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }

  function renderPromptSpans(typed) {
    promptBox.textContent = "";
    for (let i = 0; i < currentPrompt.length; i++) {
      const span = document.createElement("span");
      span.textContent = currentPrompt[i];
      if (i < typed.length) {
        span.className = typed[i] === currentPrompt[i] ? "char-correct" : "char-wrong";
      } else if (i === typed.length && !finished) {
        span.className = "char-pending char-current";
      } else {
        span.className = "char-pending";
      }
      promptBox.appendChild(span);
    }
  }

  function computeMetrics(typed, elapsedSeconds) {
    let correct = 0;
    let errors = 0;
    const len = Math.min(typed.length, currentPrompt.length);
    for (let i = 0; i < len; i++) {
      if (typed[i] === currentPrompt[i]) correct++;
      else errors++;
    }
    if (typed.length > currentPrompt.length) {
      errors += typed.length - currentPrompt.length;
    }

    const totalTyped = typed.length;
    const accuracy = totalTyped > 0 ? Math.round((correct / totalTyped) * 100) : 100;
    const minutes = Math.max(elapsedSeconds / 60, 1 / 60);
    const wpm = totalTyped > 0 ? Math.round(correct / 5 / minutes) : 0;

    return { correct, errors, accuracy, wpm };
  }

  function updateMetricsUI() {
    const typed = typingInput.value;
    const elapsed = startedAt ? Math.max((Date.now() - startedAt) / 1000, 1) : 0;
    const stats = computeMetrics(typed, elapsed);

    timeLeftEl.textContent = `${timeRemaining}s`;
    wpmValueEl.textContent = String(stats.wpm);
    accuracyValueEl.textContent = `${stats.accuracy}%`;
    errorsValueEl.textContent = String(stats.errors);

    const best = bestScores[bestKey()];
    bestWpmValueEl.textContent = typeof best === "number" ? String(best) : "—";
    return stats;
  }

  function renderHistory() {
    historyBody.textContent = "";
    if (history.length === 0) {
      historyEmpty.classList.remove("hidden");
      return;
    }
    historyEmpty.classList.add("hidden");

    for (const run of history) {
      const tr = document.createElement("tr");
      const cells = [
        CATEGORY_LABELS[run.category] || run.category,
        `${run.duration}s`,
        `${run.wpm} WPM`,
        `${run.accuracy}%`,
        String(run.errors),
      ];
      for (const value of cells) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.appendChild(td);
      }
      historyBody.appendChild(tr);
    }
  }

  function finishTest() {
    if (finished) return;
    finished = true;
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    typingInput.disabled = true;

    const elapsed = startedAt ? Math.min(duration, Math.max((Date.now() - startedAt) / 1000, 1)) : duration;
    const finalStats = computeMetrics(typingInput.value, elapsed);

    wpmValueEl.textContent = String(finalStats.wpm);
    accuracyValueEl.textContent = `${finalStats.accuracy}%`;
    errorsValueEl.textContent = String(finalStats.errors);
    renderPromptSpans(typingInput.value);

    const key = bestKey();
    const prevBest = bestScores[key];
    const isNewBest = typeof prevBest !== "number" || finalStats.wpm > prevBest;
    if (isNewBest) {
      bestScores[key] = finalStats.wpm;
      localStorage.setItem(STORAGE_KEYS.best, JSON.stringify(bestScores));
    }
    bestWpmValueEl.textContent = String(bestScores[key]);

    history.unshift({
      category,
      duration,
      wpm: finalStats.wpm,
      accuracy: finalStats.accuracy,
      errors: finalStats.errors,
    });
    history = history.slice(0, 8);
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    renderHistory();

    resultSummary.textContent = ` ${finalStats.wpm} WPM with ${finalStats.accuracy}% accuracy${isNewBest ? " (New Best!)" : ""}.`;
    resultBanner.classList.remove("hidden");
  }

  function resetTest(advancePassage) {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    const list = PASSAGES[category];
    if (advancePassage) {
      passageIndex = (passageIndex + 1) % list.length;
    } else {
      passageIndex = passageIndex % list.length;
    }
    currentPrompt = list[passageIndex];
    timeRemaining = duration;
    startedAt = null;
    finished = false;
    typingInput.disabled = false;
    typingInput.value = "";
    resultBanner.classList.add("hidden");

    renderPromptSpans("");
    updateMetricsUI();
    typingInput.focus();
  }

  function startTimerIfNeeded() {
    if (timerId !== null || finished) return;
    startedAt = Date.now();
    timerId = window.setInterval(() => {
      timeRemaining -= 1;
      if (timeRemaining <= 0) {
        timeRemaining = 0;
        timeLeftEl.textContent = "0s";
        finishTest();
        return;
      }
      updateMetricsUI();
    }, 1000);
  }

  typingInput.addEventListener("input", () => {
    if (finished) return;
    const typed = typingInput.value;
    if (typed.length > 0) {
      startTimerIfNeeded();
    }
    renderPromptSpans(typed);
    updateMetricsUI();

    if (typed.length >= currentPrompt.length) {
      finishTest();
    }
  });

  durationButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      durationButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      duration = Number(btn.dataset.duration);
      resetTest(false);
    });
  });

  categoryButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      categoryButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      category = btn.dataset.category;
      passageIndex = 0;
      resetTest(false);
    });
  });

  newPromptBtn.addEventListener("click", () => resetTest(true));
  restartBtn.addEventListener("click", () => resetTest(false));
  tryAgainBtn.addEventListener("click", () => resetTest(true));

  clearHistoryBtn.addEventListener("click", () => {
    history = [];
    localStorage.removeItem(STORAGE_KEYS.history);
    renderHistory();
  });

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      resetTest(false);
    }
  });

  // Init
  applyTheme(localStorage.getItem(STORAGE_KEYS.theme) || "light");
  renderHistory();
  resetTest(false);
})();
