/* =========================================================
   Muscle Meals - calendar page (calendar.html)
   Needs data.js to be loaded first.
   AI Use: first draft generated with Claude (Anthropic);
   reviewed and edited by the student.

   Left: a month or week view, colored by how each day went.
   Right: the day editor. Tap any day to open it there, then add
   what you'll eat (a plan) or what you ate, check meals off, or
   remove them. Opens on today, or on calendar.html#YYYY-MM-DD.
   ========================================================= */

const $ = function (id) { return document.getElementById(id); };

let view = "month";             // "month" or "week"
let selectedKey = todayKey();    // the day open in the editor
let editorOpen = false;          // the editor only shows after you tap a day
if (isValidKey(window.location.hash.slice(1))) {
  selectedKey = window.location.hash.slice(1);
  editorOpen = true;
}
let anchor = fromKey(selectedKey); // any date inside the month/week on screen

// Tap-to-add foods (grams per serving)
const PLAN_FOODS = [
  { label: "Chicken breast", name: "Chicken breast (4 oz)", protein: 35, carbs: 0, fat: 4 },
  { label: "Protein shake", name: "Protein shake (1 scoop)", protein: 24, carbs: 3, fat: 2 },
  { label: "Greek yogurt", name: "Greek yogurt (1 cup, nonfat)", protein: 23, carbs: 9, fat: 1 },
  { label: "Cottage cheese", name: "Cottage cheese (1 cup)", protein: 25, carbs: 10, fat: 5 },
  { label: "Salmon", name: "Salmon (4 oz)", protein: 25, carbs: 0, fat: 12 },
  { label: "Ground turkey", name: "Ground turkey (4 oz)", protein: 22, carbs: 0, fat: 10 },
  { label: "2 eggs", name: "Eggs (2 large)", protein: 12, carbs: 1, fat: 10 },
  { label: "Can of tuna", name: "Tuna (1 can)", protein: 20, carbs: 0, fat: 1 },
  { label: "Tofu", name: "Firm tofu (1 cup)", protein: 22, carbs: 4, fat: 11 },
  { label: "Protein bar", name: "Protein bar", protein: 20, carbs: 22, fat: 8 },
  { label: "Chicken rice bowl", name: "Chicken rice bowl", protein: 45, carbs: 60, fat: 12 },
  { label: "Turkey chili", name: "Turkey chili", protein: 38, carbs: 35, fat: 10 }
];

function weekKeysOf(key) {
  const start = startOfWeek(fromKey(key));
  const keys = [];
  for (let i = 0; i < 7; i++) { keys.push(toKey(addDays(start, i))); }
  return keys;
}

// Protein to show on the calendar: what was eaten, or the plan if nothing eaten yet
function shownProtein(key) {
  const t = totalsFor(key);
  return dayStatus(key) === "planned" ? t.plan.protein : t.protein;
}

function closeEditor() {
  editorOpen = false;
  try { history.replaceState(null, "", window.location.pathname); } catch (e) { /* not important */ }
  render();
}

// Tap a day to open it; tap the same day again to close it
function selectDay(key) {
  if (editorOpen && key === selectedKey) {
    closeEditor();
    return;
  }
  selectedKey = key;
  editorOpen = true;
  try { history.replaceState(null, "", "#" + key); } catch (e) { /* not important */ }
  render();
  // On phones the editor is below the calendar, so bring it into view
  if (window.matchMedia("(max-width: 991.98px)").matches) {
    $("editor").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

/* ---------- Month view ---------- */
function renderMonth() {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const today = todayKey();

  $("periodLabel").textContent = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const body = $("monthBody");
  body.innerHTML = "";
  for (let weekStart = startOfWeek(first); weekStart <= last; weekStart = addDays(weekStart, 7)) {
    const tr = document.createElement("tr");
    for (let i = 0; i < 7; i++) {
      const date = addDays(weekStart, i);
      const key = toKey(date);
      const status = dayStatus(key);
      const td = document.createElement("td");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-cell is-" + status + (date.getMonth() === month ? "" : " is-outside") + (key === today ? " is-today" : "");
      btn.setAttribute("aria-pressed", editorOpen && key === selectedKey ? "true" : "false");
      btn.setAttribute("aria-label", formatLong(date) + ": " +
        (status === "empty" ? "nothing yet" : shownProtein(key) + " grams protein" + (status === "planned" ? " planned" : "")) +
        (status === "hit" ? ", goal hit" : "") + ". Open in editor.");
      // Only numbers go into this HTML, never typed text
      // Goal-hit days also get a check mark, so color is never the only signal
      btn.innerHTML = '<span class="cal-top"><span class="cal-date">' + date.getDate() + "</span>" +
        (status === "hit" ? '<span class="hit-check" aria-hidden="true"><svg viewBox="0 0 12 12" focusable="false"><path d="M2.6 6.3 5 8.6l4.4-5"/></svg></span>' : "") + "</span>" +
        (status === "empty" ? "" : '<span class="cal-protein">' + shownProtein(key) + "<small>g</small></span>");
      btn.addEventListener("click", function () { selectDay(key); });
      td.appendChild(btn);
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }

  const days = [];
  for (let d = first; d <= last; d = addDays(d, 1)) { days.push(toKey(d)); }
  writeSummary(days, "this month");
}

/* ---------- Week view: one row per day with its foods ---------- */
function renderWeek() {
  const keys = weekKeysOf(toKey(anchor));
  const today = todayKey();
  const target = proteinTarget();
  $("periodLabel").textContent = formatShort(fromKey(keys[0])) + " – " + formatShort(fromKey(keys[6]));

  const list = $("weekRows");
  list.innerHTML = "";
  keys.forEach(function (key, i) {
    const date = fromKey(key);
    const status = dayStatus(key);
    const meals = mealsFor(key);

    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "week-row is-" + status + (key === today ? " is-today" : "");
    btn.setAttribute("aria-pressed", editorOpen && key === selectedKey ? "true" : "false");

    const day = document.createElement("span");
    day.className = "wr-day";
    day.textContent = DAY_SHORT[i] + " " + date.getDate() + (key === today ? " · Today" : "");
    if (status === "hit") {
      const check = document.createElement("span");
      check.className = "hit-check";
      check.setAttribute("aria-hidden", "true");
      check.innerHTML = '<svg viewBox="0 0 12 12" focusable="false"><path d="M2.6 6.3 5 8.6l4.4-5"/></svg>'; // fixed icon, no user text
      day.appendChild(check);
    }

    const p = document.createElement("span");
    p.className = "wr-p";
    p.textContent = status === "empty" ? "" :
      shownProtein(key) + (target ? " / " + target : "") + " g" + (status === "planned" ? " planned" : "");

    // The day's foods, so you can see what's on each day
    const foods = document.createElement("span");
    foods.className = "wr-meals";
    foods.textContent = meals.length ? meals.map(function (m) { return m.name; }).join(" · ") : "Nothing yet";

    btn.append(day, p, foods);
    btn.addEventListener("click", function () { selectDay(key); });
    li.appendChild(btn);
    list.appendChild(li);
  });
  writeSummary(keys, "this week");
}

// One plain sentence about the period on screen
function writeSummary(days, period) {
  const target = proteinTarget();
  let tracked = 0;
  let hits = 0;
  days.forEach(function (key) {
    const s = dayStatus(key);
    if (s === "hit" || s === "partial") { tracked++; }
    if (s === "hit") { hits++; }
  });
  if (target === 0) {
    $("calSummary").textContent = "Set your protein goal on the dashboard to see how each day went.";
  } else if (tracked === 0) {
    $("calSummary").textContent = "Nothing eaten " + period + " yet.";
  } else {
    $("calSummary").textContent = "You hit your protein goal on " + hits + " of " + tracked + " days " + period + ".";
  }
}

/* ---------- Day editor ---------- */
function renderEditor() {
  const key = selectedKey;
  const t = totalsFor(key);
  const meals = mealsFor(key);
  const target = proteinTarget();
  const future = isFutureKey(key);

  $("dayTitle").textContent = formatLong(fromKey(key)) + (key === todayKey() ? " (today)" : "");

  // Protein for everything on the day (planned + eaten)
  $("dayProtein").textContent = t.plan.protein;
  $("dayOf").textContent = target > 0 ? "of " + target + " g protein" : "g protein";
  $("dayBar").style.width = (target > 0 ? Math.min(100, Math.round(t.plan.protein / target * 100)) : 0) + "%";
  $("dayBar").parentElement.classList.toggle("is-full", target > 0 && t.plan.protein >= target);
  const planLeft = t.plan.protein - t.protein;
  if (target === 0) {
    $("dayNote").textContent = "Set your goal on the dashboard to see how close each day gets.";
  } else if (future) {
    $("dayNote").textContent = t.plan.protein >= target ? "Your plan reaches your goal." : "Your plan is " + (target - t.plan.protein) + " g short.";
  } else {
    $("dayNote").textContent = t.protein + " g eaten" + (planLeft > 0 ? ", " + planLeft + " g still planned." : ".");
  }

  // Meals: circle to mark eaten (not on future days), x to remove
  const list = $("dayMeals");
  list.innerHTML = "";
  meals.forEach(function (meal, index) {
    const eaten = isEaten(meal, key);
    const li = document.createElement("li");
    li.className = "plan-meal" + (eaten ? "" : " is-planned");

    const check = document.createElement("button");
    check.type = "button";
    check.className = "eat-check";
    check.setAttribute("aria-pressed", eaten ? "true" : "false");
    check.setAttribute("aria-label", (eaten ? "Eaten: " : "Planned: ") + meal.name +
      (future ? "" : ". Tap to mark as " + (eaten ? "planned" : "eaten")));
    check.innerHTML = eaten ? '<svg viewBox="0 0 12 12" focusable="false" aria-hidden="true"><path d="M2.6 6.3 5 8.6l4.4-5"/></svg>' : ""; // fixed icon, no user text
    check.disabled = future;
    check.addEventListener("click", function () {
      const updated = mealsFor(key).map(copyMeal);
      updated[index].eaten = !eaten;
      setMeals(key, updated);
      update();
    });

    const name = document.createElement("span");
    name.className = "pm-name";
    name.textContent = meal.name;
    const tag = document.createElement("span");
    tag.className = "pm-tag";
    tag.textContent = eaten ? "Eaten" : "Planned";
    name.appendChild(tag);

    const g = document.createElement("span");
    g.className = "pm-g";
    g.textContent = meal.protein + " g";

    const x = document.createElement("button");
    x.type = "button";
    x.className = "remove-btn light";
    x.textContent = "×";
    x.setAttribute("aria-label", "Remove " + meal.name);
    x.addEventListener("click", function () {
      changeWithUndo([key], "Removed " + meal.name + ".", function () {
        const updated = mealsFor(key).map(copyMeal);
        updated.splice(index, 1);
        setMeals(key, updated);
      });
    });

    li.append(check, name, g, x);
    list.appendChild(li);
  });
  $("dayEmpty").hidden = meals.length > 0;

  // Future days can only hold plans, so hide the "already ate this" switch
  $("eatenSwitch").closest(".eaten-switch").hidden = future;
  $("futureNote").hidden = !future;
}

// Adds food to the open day: eaten if the switch is on (never on future days)
function addFood(name, protein, carbs, fat) {
  const eaten = !isFutureKey(selectedKey) && $("eatenSwitch").checked;
  const updated = mealsFor(selectedKey).map(copyMeal);
  updated.push({ name: name, protein: protein, carbs: carbs, fat: fat, eaten: eaten });
  setMeals(selectedKey, updated);
  update();
}

PLAN_FOODS.forEach(function (f) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "quick-btn";
  btn.textContent = f.label + " ";
  const g = document.createElement("span");
  g.textContent = f.protein + " g";
  btn.appendChild(g);
  btn.addEventListener("click", function () { addFood(f.name, f.protein, f.carbs, f.fat); });
  $("planQuick").appendChild(btn);
});

$("planCustom").addEventListener("submit", function (e) {
  e.preventDefault();
  const name = $("customName").value.trim();
  const raw = $("customProtein").value;
  const grams = Number(raw);
  if (!name || raw === "" || grams < 0 || grams > 300) {
    $("customError").classList.remove("d-none");
    return;
  }
  $("customError").classList.add("d-none");
  addFood(name, Math.round(grams), 0, 0);
  e.target.reset();
  $("customName").focus();
});

$("copyDayBtn").addEventListener("click", function () {
  const source = mealsFor(selectedKey);
  if (source.length === 0) { return; }
  const keys = weekKeysOf(selectedKey);
  changeWithUndo(keys, "Copied to the rest of the week.", function () {
    keys.forEach(function (key) {
      if (key === selectedKey) { return; }
      setMeals(key, source.map(function (m) {
        const c = copyMeal(m);
        c.eaten = false; // copies start as plans
        return c;
      }));
    });
  });
});

$("clearDayBtn").addEventListener("click", function () {
  if (mealsFor(selectedKey).length === 0) { return; }
  changeWithUndo([selectedKey], "Cleared this day.", function () { setMeals(selectedKey, []); });
});

// Week view: copy each day of last week onto this week (as plans)
$("repeatBtn").addEventListener("click", function () {
  const keys = weekKeysOf(toKey(anchor));
  changeWithUndo(keys, "Copied last week's meals.", function () {
    keys.forEach(function (key) {
      const lastWeek = mealsFor(toKey(addDays(fromKey(key), -7)));
      if (lastWeek.length === 0) { return; }
      setMeals(key, lastWeek.map(function (m) {
        const c = copyMeal(m);
        c.eaten = false;
        return c;
      }));
    });
  });
});

/* ---------- Switching views + moving around ---------- */
function render() {
  $("monthView").hidden = view !== "month";
  $("weekView").hidden = view !== "week";
  document.querySelectorAll(".view-btn").forEach(function (btn) {
    btn.setAttribute("aria-pressed", btn.dataset.view === view ? "true" : "false");
  });
  $("prevBtn").setAttribute("aria-label", view === "month" ? "Previous month" : "Previous week");
  $("nextBtn").setAttribute("aria-label", view === "month" ? "Next month" : "Next week");
  if (view === "month") { renderMonth(); } else { renderWeek(); }

  // Editor: only after a day is tapped. The calendar is full width until then.
  $("editor").hidden = !editorOpen;
  $("calLayout").classList.toggle("has-editor", editorOpen);
  if (editorOpen) { renderEditor(); }
}

$("closeEditorBtn").addEventListener("click", closeEditor);

function update() {
  saveState();
  render();
}

document.querySelectorAll(".view-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    view = btn.dataset.view;
    anchor = fromKey(selectedKey);
    render();
  });
});

function move(direction) {
  anchor = view === "month"
    ? new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1)
    : addDays(anchor, 7 * direction);
  render();
}
$("prevBtn").addEventListener("click", function () { move(-1); });
$("nextBtn").addEventListener("click", function () { move(1); });
$("todayBtn").addEventListener("click", function () {
  anchor = new Date();
  render();
});

/* ---------- Data tools ---------- */
confirmButton($("sampleBtn"), "Tap again to replace everything", function () {
  const myRecipes = state.recipes || []; // keep saved recipes
  state = sampleState();
  state.recipes = myRecipes;
  saveState();
  render();
});

confirmButton($("clearAllBtn"), "Tap again to delete all meals", function () {
  state.meals = {};
  saveState();
  render();
});

/* ---------- Start ---------- */
loadState();
render();
