/* =========================================================
   Muscle Meals - dashboard page (index.html)
   Needs data.js to be loaded first.
   AI Use: first draft generated with Claude (Anthropic);
   reviewed and edited by the student.
   ========================================================= */

/* ---------- Which day is showing ---------- */
// Opens on today, or on index.html#YYYY-MM-DD when coming from the calendar
let selectedKey = todayKey();
const urlDate = window.location.hash.slice(1);
if (isValidKey(urlDate)) { selectedKey = urlDate; }
let addKey = selectedKey; // the day the Add food form adds to

// Monday-Sunday keys for the week that contains the selected day
function weekKeys() {
  const start = startOfWeek(fromKey(selectedKey));
  const keys = [];
  for (let i = 0; i < 7; i++) { keys.push(toKey(addDays(start, i))); }
  return keys;
}

function percent(total, target) {
  return target > 0 ? Math.min(100, Math.round((total / target) * 100)) : 0;
}

// Blank number input = 0
function readOptional(input) {
  return input.value === "" ? 0 : Math.round(Number(input.value));
}

/* ---------- Grab elements ---------- */
const $ = function (id) { return document.getElementById(id); };

const weightInput = $("weight");
const unitSelect = $("unit");
const carbTargetInput = $("carbTarget");
const fatTargetInput = $("fatTarget");
const goalRadios = document.querySelectorAll('input[name="goal"]');

/* ---------- Goal tile ---------- */
// Fill the goal inputs from saved data (only on page load)
function fillGoalInputs() {
  weightInput.value = state.weight || "";
  unitSelect.value = state.unit;
  carbTargetInput.value = state.carbTarget || "";
  fatTargetInput.value = state.fatTarget || "";
  document.querySelector('input[name="goal"][value="' + state.goal + '"]').checked = true;
}

function renderGoal() {
  const target = proteinTarget();
  $("targetValue").textContent = target > 0 ? target : "--";

  if (!state.weight) {
    $("targetNote").textContent = "Enter your weight to get a goal.";
  } else if (target === 0) {
    const r = WEIGHT_RANGE[state.unit];
    $("targetNote").textContent = "Enter a weight between " + r[0] + " and " + r[1] + " " + state.unit + ".";
  } else {
    $("targetNote").textContent = "That's " + GOALS[state.goal].perLb.toFixed(1) +
      " g for every pound you weigh, or about " + Math.round(target / 4) + " g at each of 4 meals.";
  }

  // Carb + fat goals: estimate unless typed in by hand
  const est = estimateTargets();
  const custom = state.carbTarget || state.fatTarget;
  $("estimateNote").textContent = est
    ? (custom ? "Your goals: " : "Rough estimate: ") + carbGoal() + " g carbs \u00b7 " + fatGoal() + " g fat \u00b7 " +
      calorieGoal().toLocaleString() + " cal"
    : "";
  carbTargetInput.placeholder = est ? est.carbs : "";
  fatTargetInput.placeholder = est ? est.fat : "";
}

// Everything in the goal tile updates live as you type or tap
weightInput.addEventListener("input", function () {
  const w = Number(weightInput.value);
  state.weight = weightInput.value === "" ? null : w;
  weightInput.classList.toggle("is-invalid", weightInput.value !== "" && !weightIsValid(w, state.unit));
  update();
});

// Switching lb/kg converts the number already typed in
unitSelect.addEventListener("change", function () {
  const newUnit = unitSelect.value;
  if (state.weight) {
    state.weight = newUnit === "kg"
      ? Math.round(state.weight / LB_PER_KG)
      : Math.round(state.weight * LB_PER_KG);
    weightInput.value = state.weight;
  }
  state.unit = newUnit;
  weightInput.classList.remove("is-invalid");
  update();
});

goalRadios.forEach(function (radio) {
  radio.addEventListener("change", function () {
    state.goal = radio.value;
    update();
  });
});

carbTargetInput.addEventListener("input", function () {
  state.carbTarget = Math.max(0, readOptional(carbTargetInput));
  update();
});
fatTargetInput.addEventListener("input", function () {
  state.fatTarget = Math.max(0, readOptional(fatTargetInput));
  update();
});

/* ---------- Header + week picker ---------- */
function renderHeader() {
  const d = fromKey(selectedKey);
  $("selectedDateLabel").textContent = formatLong(d) + (selectedKey === todayKey() ? " · Today" : "");
  const dayName = selectedKey === todayKey() ? "today" : DAY_SHORT[(d.getDay() + 6) % 7] + " " + d.getDate();
  $("dayHeading").textContent = dayName;
  $("moreDay").textContent = dayName;
  $("recDay").textContent = dayName;


  const picker = $("dayPicker");
  picker.innerHTML = "";
  weekKeys().forEach(function (key, i) {
    const date = fromKey(key);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "day-btn" + (key === todayKey() ? " is-today" : "");
    btn.setAttribute("aria-pressed", key === selectedKey ? "true" : "false");
    btn.setAttribute("aria-label", formatLong(date));
    btn.innerHTML = '<span class="db-day">' + DAY_SHORT[i] + '</span><span class="db-date">' + date.getDate() + "</span>";
    btn.addEventListener("click", function () { selectDay(key); });
    picker.appendChild(btn);
  });
}

function selectDay(key) {
  selectedKey = key;
  addKey = key; // the Add food date follows the day you're looking at
  // Keep the address bar in sync so a refresh stays on this day
  try { history.replaceState(null, "", "#" + key); } catch (e) { /* not important */ }
  render();
}

$("prevWeekBtn").addEventListener("click", function () { selectDay(toKey(addDays(fromKey(selectedKey), -7))); });
$("nextWeekBtn").addEventListener("click", function () { selectDay(toKey(addDays(fromKey(selectedKey), 7))); });

/* ---------- Selected day tiles ---------- */
// Small carb/fat numbers. The bar only shows if that optional goal is set.
function renderMacroBar(total, target, textId, progressId, barId) {
  $(textId).textContent = target > 0 ? total + " of " + target + " g" : total + " g";
  const pct = percent(total, target);
  $(barId).style.width = pct + "%";
  $(progressId).setAttribute("aria-valuenow", pct);
  $(progressId).hidden = target === 0;
}

// All quick-add foods, read from the buttons in the HTML
function quickFoods() {
  return Array.from(document.querySelectorAll(".quick-btn")).map(function (btn) {
    return {
      label: btn.firstChild.textContent.trim(),
      name: btn.dataset.name,
      protein: Number(btn.dataset.protein),
      carbs: Number(btn.dataset.carbs),
      fat: Number(btn.dataset.fat)
    };
  });
}

// Picks up to 3 foods for the protein still needed.
// Foods that just cover the gap come first; skips low-protein foods like rice.
function recommendFoods(gramsLeft) {
  return quickFoods()
    .filter(function (f) { return f.protein >= 10; })
    .map(function (f) {
      const score = f.protein >= gramsLeft ? f.protein - gramsLeft : (gramsLeft - f.protein) * 1.5;
      return { food: f, score: score };
    })
    .sort(function (a, b) { return a.score - b.score; })
    .slice(0, 3)
    .map(function (x) { return x.food; });
}

// The whole section hides when there's nothing to recommend
function renderRecs(gramsLeft, target) {
  const list = $("recList");
  list.innerHTML = "";
  $("recSection").hidden = target === 0 || gramsLeft <= 0;

  if (target === 0) {
    $("recIntro").textContent = "Set your goal below to get food ideas.";
    return;
  }
  if (gramsLeft <= 0) {
    $("recIntro").textContent = "Your meals for this day reach your protein goal. Nice work!";
    return;
  }
  $("recIntro").textContent = "Your meals are " + gramsLeft + " g short of your goal. Any of these will help.";

  recommendFoods(gramsLeft).forEach(function (food) {
    const li = document.createElement("li");
    li.className = "rec-card";

    const name = document.createElement("p");
    name.className = "rec-name";
    name.textContent = food.label;

    const grams = document.createElement("p");
    grams.className = "rec-grams";
    grams.textContent = food.protein + " g protein";

    const tag = document.createElement("p");
    tag.className = "rec-tag";
    tag.textContent = food.protein >= gramsLeft ? "Finishes your goal" : "";

    const add = document.createElement("button");
    add.type = "button";
    add.className = "btn btn-pill btn-dark-solid btn-sm";
    add.textContent = "+ Add";
    add.setAttribute("aria-label", "Add " + food.label.toLowerCase());
    add.addEventListener("click", function () {
      // Recommendations are for the day on screen
      addMeal(food.name, food.protein, food.carbs, food.fat, selectedKey);
    });

    li.append(name, grams, tag, add);
    list.appendChild(li);
  });
}

function renderDay() {
  const key = selectedKey;
  const meals = mealsFor(key);
  const t = totalsFor(key);          // eaten
  const planLeft = t.plan.protein - t.protein; // planned but not eaten yet
  const target = proteinTarget();
  const future = isFutureKey(key);

  // Protein: big number is what was eaten (or what's planned, for a future day)
  $("proteinTotal").textContent = future ? t.plan.protein : t.protein;
  $("proteinOf").textContent = (target > 0 ? "of " + target + " g protein" : "g protein") +
    (future ? " planned" : " eaten");

  // Stacked bar: solid = eaten, light = planned (Bootstrap .progress-stacked)
  const eatenPct = percent(t.protein, target);
  const plannedPct = Math.min(100 - eatenPct, percent(planLeft, target));
  $("eatenProgress").style.width = eatenPct + "%";
  $("eatenProgress").setAttribute("aria-valuenow", eatenPct);
  $("plannedProgress").style.width = plannedPct + "%";
  $("plannedProgress").setAttribute("aria-valuenow", plannedPct);
  $("dayProgress").classList.toggle("is-complete", target > 0 && t.protein >= target);

  if (target === 0) {
    $("dayStatus").textContent = "Set your goal below";
  } else if (t.protein >= target) {
    $("dayStatus").textContent = "Goal hit!";
  } else if (future) {
    $("dayStatus").textContent = t.plan.protein >= target ? "Plan hits your goal" : (target - t.plan.protein) + " g short in plan";
  } else {
    $("dayStatus").textContent = (target - t.protein) + " g to go";
  }

  // Note about planned food
  if (future) {
    $("planNote").textContent = meals.length ? "This day is still ahead. Everything here is a plan." : "";
  } else if (planLeft > 0) {
    $("planNote").textContent = planLeft + " g more is planned. Tap the circle on a meal once you eat it.";
  } else {
    $("planNote").textContent = "";
  }

  renderRecs(target - t.plan.protein, target);

  // Carbs, fat, calories (eaten; for future days, planned)
  const shown = future ? t.plan : t;
  renderMacroBar(shown.carbs, carbGoal(), "carbText", "carbProgress", "carbBar");
  renderMacroBar(shown.fat, fatGoal(), "fatText", "fatProgress", "fatBar");
  const calGoal = calorieGoal();
  $("calText").textContent = shown.calories.toLocaleString() + (calGoal ? " of " + calGoal.toLocaleString() : "");
  $("calBar").style.width = percent(shown.calories, calGoal) + "%";
  $("calProgress").setAttribute("aria-valuenow", percent(shown.calories, calGoal));
  $("calProgress").hidden = calGoal === 0;

  // Meal list (built with textContent so typed text can't inject HTML)
  const list = $("mealList");
  list.innerHTML = "";
  meals.forEach(function (meal, index) {
    const eaten = isEaten(meal, key);
    const li = document.createElement("li");
    li.className = "meal-item" + (eaten ? "" : " is-planned");

    // Check circle: tap to mark eaten / back to planned (not on future days)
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

    const info = document.createElement("span");
    info.className = "meal-name";
    info.textContent = meal.name;

    const sub = document.createElement("span");
    sub.className = "meal-macros";
    const parts = [];
    if (!eaten) { parts.push("Planned"); }
    if (meal.carbs > 0 || meal.fat > 0) { parts.push(meal.carbs + " g carbs \u00b7 " + meal.fat + " g fat"); }
    if (parts.length) {
      sub.textContent = parts.join(" \u00b7 ");
      info.appendChild(sub);
    }

    const grams = document.createElement("span");
    grams.className = "meal-protein";
    grams.textContent = meal.protein + " g";
    const word = document.createElement("span");
    word.className = "pill-word"; // hidden on small phones to save space
    word.textContent = " protein";
    grams.appendChild(word);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-btn";
    remove.setAttribute("aria-label", "Remove " + meal.name);
    remove.textContent = "\u00d7";
    remove.addEventListener("click", function () {
      changeWithUndo([key], "Removed " + meal.name + ".", function () {
        const updated = mealsFor(key).map(copyMeal);
        updated.splice(index, 1);
        setMeals(key, updated);
      });
    });

    li.append(check, info, grams, remove);
    list.appendChild(li);
  });
  $("emptyMsg").hidden = meals.length > 0;

  // Toggle label, e.g. "5 meals · 3 eaten, 2 planned"
  const eatenCount = meals.filter(function (m) { return isEaten(m, key); }).length;
  const plannedCount = meals.length - eatenCount;
  const detail = [];
  if (eatenCount) { detail.push(eatenCount + " eaten"); }
  if (plannedCount) { detail.push(plannedCount + " planned"); }
  $("mealsCount").textContent = meals.length + (meals.length === 1 ? " meal" : " meals") +
    (detail.length ? " \u00b7 " + detail.join(", ") : "");
  $("mealsToggle").hidden = meals.length === 0;
}

/* ---------- This week ---------- */
function renderWeek() {
  const grid = $("weekGrid");
  const target = proteinTarget();
  grid.innerHTML = "";

  weekKeys().forEach(function (key, i) {
    const t = totalsFor(key);
    const status = dayStatus(key);

    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "week-tile is-" + status +
      (key === todayKey() ? " is-today" : "") +
      (key === selectedKey ? " is-selected" : "");
    // Planned-only days show the planned amount; other days show what was eaten
    const shownProtein = status === "planned" ? t.plan.protein : t.protein;
    btn.setAttribute("aria-label", formatLong(fromKey(key)) + ": " + shownProtein + " grams protein " +
      (status === "planned" ? "planned" : "eaten") + (status === "hit" ? ", goal hit" : "") + ". Show this day.");

    // Only numbers go into this HTML, never typed text
    btn.innerHTML =
      '<span class="wt-name">' + DAY_SHORT[i].charAt(0) + "</span>" +
      '<span class="wt-total">' + shownProtein + "</span>" +
      // Goal-hit days also get a check mark, so color is never the only signal
      (status === "hit" ? '<span class="hit-check" aria-hidden="true"><svg viewBox="0 0 12 12" focusable="false"><path d="M2.6 6.3 5 8.6l4.4-5"/></svg></span>' : "");

    btn.addEventListener("click", function () {
      selectDay(key);
      $("top").scrollIntoView();
    });

    li.appendChild(btn);
    grid.appendChild(li);
  });

  // Streak badge next to the page title: days in a row hitting the goal
  if (target === 0) {
    $("streakBadge").hidden = true;
    $("streakNote").textContent = "";
    return;
  }
  const streak = currentStreak();
  const best = bestStreak();
  const todayHit = dayStatus(todayKey()) === "hit";
  $("streakBadge").hidden = false;
  $("streakBadge").classList.toggle("is-zero", streak === 0);
  $("streakCount").textContent = streak;
  if (streak === 0) {
    $("streakNote").textContent = "Hit your protein goal today to start a streak.";
  } else if (todayHit) {
    $("streakNote").textContent = streak + "-day streak! Keep it going tomorrow.";
  } else {
    $("streakNote").textContent = streak + "-day streak. Hit your goal today to make it " + (streak + 1) + ".";
  }
  $("streakBadge").title = $("streakNote").textContent + " Best: " + best + " days.";
}

/* ---------- Draw + save ---------- */
function render() {
  renderAddDay();
  renderGoal();
  renderHeader();
  renderDay();
  renderWeek();
}

function update() {
  saveState();
  render();
}

/* ---------- Adding / copying / clearing meals ---------- */
// "today", or a short date like "Tue, Dec 15"
function dayLabel(key) {
  if (key === todayKey()) { return "today"; }
  return fromKey(key).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

// The Add food date picker and the things that depend on it
function renderAddDay() {
  $("addDate").value = addKey;
  $("addDayName").textContent = dayLabel(addKey);
  // Future days can only hold plans, so hide the "already ate this" switch
  const future = isFutureKey(addKey);
  $("eatenSwitch").closest(".eaten-switch").hidden = future;
  $("futureNote").hidden = !future;
}

$("addDate").addEventListener("change", function () {
  if (isValidKey($("addDate").value)) {
    addKey = $("addDate").value;
  }
  renderAddDay();
});

// Adds food to a day. New food is "eaten" if the switch is on,
// and always "planned" on future days.
function addMeal(name, protein, carbs, fat, key) {
  key = key || addKey;
  const eaten = !isFutureKey(key) && $("eatenSwitch").checked;
  const add = function () {
    const updated = mealsFor(key).slice();
    updated.push({ name: name, protein: protein, carbs: carbs, fat: fat, eaten: eaten });
    setMeals(key, updated);
  };
  if (key === selectedKey) {
    add();
    update();
  } else {
    // Added to a different day than the one on screen: say so, with Undo
    changeWithUndo([key], "Added to " + dayLabel(key) + ".", add);
  }
}

$("mealForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const name = $("mealName").value.trim();
  const proteinRaw = $("mealProtein").value;
  const protein = Number(proteinRaw);
  const carbs = readOptional($("mealCarbs"));
  const fat = readOptional($("mealFat"));

  if (!name || proteinRaw === "" || protein < 0 || protein > 300 ||
      carbs < 0 || carbs > 500 || fat < 0 || fat > 300) {
    $("mealError").classList.remove("d-none");
    return;
  }
  $("mealError").classList.add("d-none");
  addMeal(name, Math.round(protein), carbs, fat);
  const keepSwitch = $("eatenSwitch").checked;
  e.target.reset();
  $("eatenSwitch").checked = keepSwitch;
  $("mealName").focus();
});

document.querySelectorAll(".quick-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    addMeal(btn.dataset.name, Number(btn.dataset.protein),
      Number(btn.dataset.carbs), Number(btn.dataset.fat));
  });
});

// Meal-prep shortcut: same meals on every day of this week
$("copyDayBtn").addEventListener("click", function () {
  const source = mealsFor(selectedKey);
  if (source.length === 0) { return; }
  changeWithUndo(weekKeys(), "Copied to every day this week.", function () {
    // Copies on the other days start out as plans (not eaten yet)
    weekKeys().forEach(function (key) {
      if (key === selectedKey) { return; }
      setMeals(key, source.map(function (m) {
        const c = copyMeal(m);
        c.eaten = false;
        return c;
      }));
    });
  });
});

$("clearDayBtn").addEventListener("click", function () {
  if (mealsFor(selectedKey).length === 0) { return; }
  changeWithUndo([selectedKey], "Cleared this day.", function () {
    setMeals(selectedKey, []);
  });
});

/* ---------- Start ---------- */
loadState();
fillGoalInputs();
render();

// Back/forward buttons (or a calendar link) change the #date: follow it
window.addEventListener("hashchange", function () {
  const key = window.location.hash.slice(1);
  if (isValidKey(key) && key !== selectedKey) {
    selectedKey = key;
    addKey = key;
    render();
  }
});
