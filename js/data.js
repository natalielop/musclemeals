/* =========================================================
   Muscle Meals - shared data + helpers
   Used by BOTH pages (index.html and calendar.html).
   AI Use: first draft generated with Claude (Anthropic);
   reviewed and edited by the student.

   Meals are saved by calendar date, like:
   state.meals["2026-12-14"] = [ { name, protein, carbs, fat, eaten }, ... ]
   "eaten: false" means the meal is only PLANNED. Meals on future days
   always count as planned. Only eaten meals count toward the goal.
   ========================================================= */

const STORAGE_KEY = "musclemeals-v3";
const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Grams of protein per lb of body weight for each goal
const GOALS = {
  maintain: { label: "Stay fit", perLb: 0.7 },
  build: { label: "Build muscle", perLb: 0.8 },
  cut: { label: "Lean out", perLb: 1.0 }
};
const LB_PER_KG = 2.20462;
const WEIGHT_RANGE = { lb: [50, 700], kg: [23, 318] };

// Calories per gram of each macro
const CAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 };

/* ---------- Date helpers ---------- */
function pad(n) { return String(n).padStart(2, "0"); }

// Date -> "2026-12-14" (uses local time, not UTC)
function toKey(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

// "2026-12-14" -> Date
function fromKey(key) {
  const p = key.split("-").map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}

function isValidKey(key) {
  return typeof key === "string" && /^\d{4}-\d{2}-\d{2}$/.test(key) && toKey(fromKey(key)) === key;
}

function addDays(d, n) {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + n);
  return r;
}

// Monday of the week that contains d
function startOfWeek(d) {
  return addDays(d, -((d.getDay() + 6) % 7));
}

function todayKey() { return toKey(new Date()); }

function formatLong(d) {
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function formatShort(d) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/* ---------- State + saving ---------- */
function emptyState() {
  return { weight: null, unit: "lb", goal: "build", carbTarget: 0, fatTarget: 0, meals: {}, recipes: [] };
}

let state = emptyState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      // First visit: start with a filled-in sample plan
      state = sampleState();
      saveState();
      return;
    }
    const saved = JSON.parse(raw);
    if (saved && typeof saved.meals === "object") {
      state = Object.assign(emptyState(), saved);
    }
  } catch (e) {
    // localStorage blocked or broken: show the sample plan without saving
    state = sampleState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // Saving is a nice-to-have; the app still works without it
  }
}

/* ---------- Meal + goal helpers ---------- */
function mealsFor(key) {
  return state.meals[key] || [];
}

function setMeals(key, meals) {
  if (meals.length === 0) {
    delete state.meals[key]; // keep saved data tidy
  } else {
    state.meals[key] = meals;
  }
}

function isFutureKey(key) { return key > todayKey(); }

// A meal counts as eaten if it's not marked "planned" and its day isn't in the future
function isEaten(meal, key) {
  return !isFutureKey(key) && meal.eaten !== false;
}

function sumMeals(meals) {
  const t = { protein: 0, carbs: 0, fat: 0, calories: 0 };
  meals.forEach(function (m) {
    t.protein += m.protein;
    t.carbs += m.carbs;
    t.fat += m.fat;
  });
  t.calories = t.protein * CAL_PER_GRAM.protein + t.carbs * CAL_PER_GRAM.carbs + t.fat * CAL_PER_GRAM.fat;
  return t;
}

// Totals for what was actually EATEN, plus t.plan = totals for every meal (eaten + planned)
function totalsFor(key) {
  const meals = mealsFor(key);
  const t = sumMeals(meals.filter(function (m) { return isEaten(m, key); }));
  t.plan = sumMeals(meals);
  return t;
}

function weightIsValid(weight, unit) {
  const r = WEIGHT_RANGE[unit];
  return weight >= r[0] && weight <= r[1];
}

// Daily protein target in grams (0 if no weight yet)
function proteinTarget() {
  if (!state.weight || !weightIsValid(state.weight, state.unit)) { return 0; }
  const lbs = state.unit === "kg" ? state.weight * LB_PER_KG : state.weight;
  return Math.round(lbs * GOALS[state.goal].perLb);
}

/* ---------- Simple carb / fat / calorie estimate ---------- */
// A rough starting point for an active person, from body weight and goal:
//   calories = weight in lb x 15 (stay fit), 16.5 (build muscle) or 12.5 (lose fat)
//   fat      = 0.4 g per lb
//   carbs    = whatever calories are left after protein and fat (4 cal per g)
const CAL_PER_LB = { maintain: 15, build: 16.5, cut: 12.5 };
const FAT_PER_LB = 0.4;

function estimateTargets() {
  const protein = proteinTarget();
  if (protein === 0) { return null; }
  const lbs = state.unit === "kg" ? state.weight * LB_PER_KG : state.weight;
  const calories = Math.round(lbs * CAL_PER_LB[state.goal] / 50) * 50;
  const fat = Math.round(lbs * FAT_PER_LB);
  const carbs = Math.max(0, Math.round((calories - protein * CAL_PER_GRAM.protein - fat * CAL_PER_GRAM.fat) / CAL_PER_GRAM.carbs));
  return { calories: calories, carbs: carbs, fat: fat };
}

// The goal actually used: what the person typed, or else the estimate (0 = none)
function carbGoal() {
  const est = estimateTargets();
  return state.carbTarget || (est ? est.carbs : 0);
}
function fatGoal() {
  const est = estimateTargets();
  return state.fatTarget || (est ? est.fat : 0);
}
function calorieGoal() {
  const est = estimateTargets();
  if (!est) { return 0; }
  // If carbs or fat were changed by hand, calories follow from all three goals
  return state.carbTarget || state.fatTarget
    ? proteinTarget() * CAL_PER_GRAM.protein + carbGoal() * CAL_PER_GRAM.carbs + fatGoal() * CAL_PER_GRAM.fat
    : est.calories;
}

// "hit" (ate enough protein), "partial" (ate something, not enough),
// "planned" (only planned meals so far), or "empty" (nothing at all)
function dayStatus(key) {
  const target = proteinTarget();
  const t = totalsFor(key);
  const meals = mealsFor(key);
  if (target > 0 && t.protein >= target) { return "hit"; }
  if (meals.some(function (m) { return isEaten(m, key); })) { return "partial"; }
  return meals.length > 0 ? "planned" : "empty";
}

/* ---------- Streaks ---------- */
// Days in a row (up to today) that hit the protein goal.
// If today isn't hit YET, the streak still counts from yesterday,
// since there's still time to eat today.
function currentStreak() {
  if (proteinTarget() === 0) { return 0; }
  let day = new Date();
  if (dayStatus(toKey(day)) !== "hit") { day = addDays(day, -1); }
  let streak = 0;
  while (dayStatus(toKey(day)) === "hit" && streak < 3650) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

// Longest run of goal-hit days ever (only counts days up to today)
function bestStreak() {
  if (proteinTarget() === 0) { return 0; }
  const today = todayKey();
  const keys = Object.keys(state.meals).filter(function (k) { return k <= today; }).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  keys.forEach(function (key) {
    if (dayStatus(key) !== "hit") { run = 0; prev = key; return; }
    run = (prev && toKey(addDays(fromKey(prev), 1)) === key && run > 0) ? run + 1 : 1;
    best = Math.max(best, run);
    prev = key;
  });
  return best;
}

/* ---------- Sample plan (so the app isn't empty on first visit) ---------- */
const SAMPLE_MEALS = {
  breakfast: [
    { name: "Greek yogurt, berries & granola", protein: 25, carbs: 45, fat: 6 },
    { name: "3-egg scramble & toast", protein: 24, carbs: 28, fat: 17 },
    { name: "Protein overnight oats", protein: 32, carbs: 55, fat: 9 },
    { name: "Protein shake & banana", protein: 26, carbs: 30, fat: 3 }
  ],
  lunch: [
    { name: "Chicken rice bowl", protein: 45, carbs: 60, fat: 12 },
    { name: "Turkey & cheese wrap", protein: 34, carbs: 38, fat: 14 },
    { name: "Tuna salad sandwich", protein: 30, carbs: 35, fat: 12 },
    { name: "Chicken Caesar salad", protein: 38, carbs: 15, fat: 20 }
  ],
  dinner: [
    { name: "Salmon, rice & broccoli", protein: 35, carbs: 50, fat: 14 },
    { name: "Lean beef tacos (3)", protein: 36, carbs: 42, fat: 18 },
    { name: "Chicken stir-fry with noodles", protein: 40, carbs: 65, fat: 12 },
    { name: "Turkey chili", protein: 38, carbs: 35, fat: 10 },
    { name: "Tofu veggie curry & rice", protein: 24, carbs: 70, fat: 16 }
  ],
  snack: [
    { name: "Cottage cheese & pineapple", protein: 24, carbs: 20, fat: 5 },
    { name: "Protein bar", protein: 20, carbs: 22, fat: 8 },
    { name: "Beef jerky (2 oz)", protein: 18, carbs: 6, fat: 2 },
    { name: "Apple & peanut butter", protein: 8, carbs: 28, fat: 16 }
  ]
};

function copyMeal(m) {
  return { name: m.name, protein: m.protein, carbs: m.carbs, fat: m.fat, eaten: m.eaten !== false };
}

// Builds meals from about 5 weeks ago through the end of next week.
// Uses a fixed pattern (no randomness) so it looks the same every time.
function sampleState() {
  const s = emptyState();
  s.weight = 165;
  s.unit = "lb";
  s.goal = "build";
  s.carbTarget = 0; // 0 = use the estimate
  s.fatTarget = 0;

  const first = addDays(startOfWeek(new Date()), -35);
  const last = addDays(startOfWeek(new Date()), 13);
  let i = 0;
  for (let d = first; d <= last; d = addDays(d, 1), i++) {
    const recent = d >= addDays(new Date(), -5) && d <= new Date();
    if (i % 9 === 4 && !recent) { continue; } // a few days off, like real life
    const day = [
      copyMeal(SAMPLE_MEALS.breakfast[i % 4]),
      copyMeal(SAMPLE_MEALS.lunch[(i * 3 + 1) % 4]),
      copyMeal(SAMPLE_MEALS.dinner[(i * 2) % 5])
    ];
    day.push(copyMeal(SAMPLE_MEALS.snack[i % 4]));
    if (i % 3 !== 1) {
      day.push(copyMeal(SAMPLE_MEALS.snack[(i + 1) % 4]));
    }
    // Make the last few days hit the goal so the sample shows a streak
    const protein = day.reduce(function (sum, m) { return sum + m.protein; }, 0);
    if (recent && protein < 140) {
      day.push({ name: "Protein shake", protein: 24, carbs: 3, fat: 2 });
    }
    // Past days: all eaten. Today: first 3 eaten, the rest still planned. Future: all planned.
    const key = toKey(d);
    day.forEach(function (m, n) {
      m.eaten = key < todayKey() || (key === todayKey() && n < 3);
    });
    s.meals[key] = day;
  }
  return s;
}

/* ---------- Two-tap confirm ---------- */
// For buttons that delete things: the first tap asks, the second tap does it.
// (Used instead of confirm() pop-ups, which some browsers and embeds block.)
function confirmButton(btn, question, action) {
  const original = btn.textContent;
  let timer = null;
  btn.addEventListener("click", function () {
    if (btn.dataset.armed === "true") {
      clearTimeout(timer);
      btn.dataset.armed = "false";
      btn.textContent = original;
      btn.classList.remove("is-armed");
      action();
      return;
    }
    btn.dataset.armed = "true";
    btn.textContent = question;
    btn.classList.add("is-armed");
    // Go back to normal if they don't tap again within 4 seconds
    timer = setTimeout(function () {
      btn.dataset.armed = "false";
      btn.textContent = original;
      btn.classList.remove("is-armed");
    }, 4000);
  });
}

/* ---------- Undo bar (used on both pages) ---------- */
// Big changes happen right away, then a bar at the bottom offers "Undo".
// Each page has its own update() function that saves and redraws.
let undoSnapshot = null; // the meals for the changed days, before the change
let undoTimer = null;
let undoAction = null;   // or, for other kinds of changes, a function that undoes it

// Show the Undo bar for any change; undoFn puts things back
function showUndo(message, undoFn) {
  undoSnapshot = null;
  undoAction = undoFn;
  document.getElementById("undoText").textContent = message;
  document.getElementById("undoBar").hidden = false;
  clearTimeout(undoTimer);
  undoTimer = setTimeout(hideUndo, 7000);
}

function changeWithUndo(keys, message, change) {
  undoAction = null;
  undoSnapshot = {};
  keys.forEach(function (key) { undoSnapshot[key] = mealsFor(key).map(copyMeal); });
  change();
  update();

  document.getElementById("undoText").textContent = message;
  document.getElementById("undoBar").hidden = false;
  clearTimeout(undoTimer);
  undoTimer = setTimeout(hideUndo, 7000);
}

function hideUndo() {
  document.getElementById("undoBar").hidden = true;
  undoSnapshot = null;
  undoAction = null;
}

document.getElementById("undoBtn").addEventListener("click", function () {
  if (undoAction) {
    undoAction();
    update();
    hideUndo();
    return;
  }
  if (!undoSnapshot) { return; }
  Object.keys(undoSnapshot).forEach(function (key) { setMeals(key, undoSnapshot[key]); });
  update();
  hideUndo();
});
