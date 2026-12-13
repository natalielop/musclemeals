/* =========================================================
   Muscle Meals - recipes page (recipes.html)
   Needs data.js to be loaded first.
   AI Use: recipe list and first draft of this file generated with
   Claude (Anthropic); reviewed and edited by the student.

   Featured recipes live in the RECIPES list below. Recipes people
   save themselves are kept in state.recipes (saved in the browser).
   The cards and the details pop-up (a Bootstrap modal) are built
   from both lists. Nutrition numbers are rough estimates PER SERVING.
   ========================================================= */

const $ = function (id) { return document.getElementById(id); };

const RECIPES = [
  {
    id: "overnight-oats",
    title: "Protein overnight oats",
    type: "Breakfast",
    color: "pink",
    minutes: 5,
    note: "plus overnight in the fridge",
    servings: 1,
    protein: 42, carbs: 52, fat: 7, calories: 450,
    blurb: "Mix it the night before, grab it on the way out.",
    ingredients: ["1/2 cup rolled oats", "1 scoop vanilla protein powder", "1/2 cup plain Greek yogurt",
      "1/2 cup milk", "1/2 cup berries", "1 tsp honey (optional)"],
    steps: ["Stir the oats, protein powder, yogurt and milk together in a jar until there are no clumps.",
      "Top with the berries and honey.", "Cover and refrigerate overnight (at least 4 hours).",
      "Eat cold, or microwave for 1 minute."]
  },
  {
    id: "breakfast-burrito",
    title: "Egg & turkey breakfast burritos",
    type: "Breakfast",
    color: "sage",
    minutes: 15,
    servings: 2,
    protein: 32, carbs: 30, fat: 24, calories: 480,
    blurb: "Make a few and reheat them all week.",
    ingredients: ["4 eggs", "4 oz lean ground turkey", "2 large flour tortillas", "1/4 cup shredded cheese",
      "Salsa", "Salt and pepper"],
    steps: ["Brown the turkey in a pan over medium heat, breaking it up, about 6 minutes.",
      "Push it to the side, add the eggs and scramble until just set.",
      "Season, then split between the tortillas with the cheese and salsa.",
      "Roll up. Wrap in foil to save for later."]
  },
  {
    id: "chicken-bowl",
    title: "Chicken burrito bowls",
    type: "Main",
    color: "charcoal",
    minutes: 25,
    servings: 4,
    protein: 48, carbs: 45, fat: 6, calories: 440,
    blurb: "The classic meal-prep bowl. Makes 4 lunches.",
    ingredients: ["1 1/2 lb chicken breast", "2 tsp taco seasoning", "2 cups cooked rice",
      "1 can black beans, rinsed", "1 cup corn", "Salsa and lime"],
    steps: ["Season the chicken with the taco seasoning.",
      "Cook in a pan over medium-high heat, 6 to 7 minutes per side, until cooked through (165°F inside).",
      "Rest 5 minutes, then slice.",
      "Split the rice, beans, corn and chicken into 4 containers. Top with salsa and lime."]
  },
  {
    id: "turkey-chili",
    title: "One-pot turkey chili",
    type: "Main",
    color: "pink",
    minutes: 40,
    servings: 6,
    protein: 38, carbs: 30, fat: 12, calories: 380,
    blurb: "One pot, six servings, freezes well.",
    ingredients: ["2 lb lean ground turkey", "1 onion, chopped", "2 cans kidney or black beans, rinsed",
      "1 can (28 oz) crushed tomatoes", "2 tbsp chili powder", "1 tsp cumin"],
    steps: ["Cook the onion in a big pot for 3 minutes, then add the turkey and brown it.",
      "Stir in the spices, tomatoes and beans.",
      "Simmer 25 minutes, stirring now and then.",
      "Taste, add salt, and portion into 6 containers."]
  },
  {
    id: "salmon-sheet-pan",
    title: "Sheet-pan salmon & veggies",
    type: "Main",
    color: "sage",
    minutes: 25,
    servings: 2,
    protein: 40, carbs: 33, fat: 28, calories: 560,
    blurb: "Everything on one pan, almost no cleanup.",
    ingredients: ["2 salmon fillets (6 oz each)", "2 cups baby potatoes, halved", "2 cups broccoli",
      "1 tbsp olive oil", "Garlic powder, salt, pepper", "Lemon"],
    steps: ["Heat the oven to 425°F.",
      "Toss the potatoes with half the oil and roast 10 minutes.",
      "Add the broccoli and salmon, drizzle with the rest of the oil and season.",
      "Roast 12 to 15 more minutes until the salmon flakes. Finish with lemon."]
  },
  {
    id: "tofu-stir-fry",
    title: "Tofu & edamame stir-fry",
    type: "Main",
    color: "charcoal",
    minutes: 20,
    servings: 2,
    protein: 35, carbs: 44, fat: 18, calories: 460,
    blurb: "A meat-free option that still packs protein.",
    ingredients: ["1 block (14 oz) extra-firm tofu, pressed and cubed", "1 cup shelled edamame",
      "2 cups stir-fry vegetables", "3 tbsp soy sauce", "1 tsp sesame oil", "1 cup cooked rice"],
    steps: ["Pan-fry the tofu in the sesame oil over medium-high heat until golden, about 8 minutes.",
      "Add the vegetables and edamame and cook 4 minutes.",
      "Stir in the soy sauce.", "Serve over the rice."]
  },
  {
    id: "yogurt-parfait",
    title: "Greek yogurt parfait",
    type: "Snack",
    color: "sage",
    minutes: 5,
    servings: 1,
    protein: 27, carbs: 43, fat: 5, calories: 310,
    blurb: "Sweet, quick, and way more protein than it looks.",
    ingredients: ["1 cup plain nonfat Greek yogurt", "1/4 cup granola", "1/2 cup berries", "1 tsp honey"],
    steps: ["Spoon half the yogurt into a cup or bowl.", "Add half the berries and granola.",
      "Repeat the layers and drizzle with honey."]
  },
  {
    id: "pb-smoothie",
    title: "Peanut butter banana shake",
    type: "Snack",
    color: "pink",
    minutes: 5,
    servings: 1,
    protein: 37, carbs: 45, fat: 15, calories: 450,
    blurb: "Good right after a workout.",
    ingredients: ["1 scoop chocolate or vanilla protein powder", "1 cup milk", "1 banana",
      "1 tbsp peanut butter", "A handful of ice"],
    steps: ["Add everything to a blender.", "Blend until smooth, about 30 seconds."]
  }
];

/* ---------- Cards ---------- */
let filter = "all";

// Saved recipes first, then the featured ones
function allRecipes() {
  return (state.recipes || []).concat(RECIPES);
}

function renderCards() {
  const grid = $("recipeGrid");
  grid.innerHTML = "";
  const shown = allRecipes().filter(function (r) {
    if (filter === "all") { return true; }
    if (filter === "mine") { return r.mine; }
    return r.type === filter;
  });
  if (shown.length === 0) {
    const li = document.createElement("li");
    li.className = "recipe-empty";
    li.textContent = filter === "mine" ? "You haven't saved any recipes yet. Tap \"+ Add your own recipe\" to make one." : "No recipes here yet.";
    grid.appendChild(li);
  }
  shown.forEach(function (r) {
    const li = document.createElement("li");
    li.className = "recipe-card";

    // Colored top with the protein number
    const top = document.createElement("div");
    top.className = "rc-top tone-" + r.color;
    const type = document.createElement("p");
    type.className = "rc-type";
    type.textContent = (r.type === "Main" ? "Lunch & dinner" : r.type) + (r.mine ? " \u00b7 Your recipe" : "");
    const protein = document.createElement("p");
    protein.className = "rc-protein";
    protein.textContent = r.protein;
    const unit = document.createElement("span");
    unit.textContent = " g protein";
    protein.appendChild(unit);
    top.append(type, protein);

    const body = document.createElement("div");
    body.className = "rc-body";
    const h2 = document.createElement("h2");
    h2.className = "rc-title";
    h2.textContent = r.title;
    const meta = document.createElement("p");
    meta.className = "rc-meta";
    const metaParts = [];
    if (r.minutes) { metaParts.push(r.minutes + " min"); }
    metaParts.push(r.servings + (r.servings === 1 ? " serving" : " servings"));
    if (r.calories) { metaParts.push(r.calories + " cal each"); }
    meta.textContent = metaParts.join(" \u00b7 ");
    const blurb = document.createElement("p");
    blurb.className = "rc-blurb";
    blurb.textContent = r.blurb;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-pill btn-dark-solid btn-sm";
    btn.textContent = "View recipe";
    btn.setAttribute("aria-label", "View recipe: " + r.title);
    btn.addEventListener("click", function () { openRecipe(r); });
    body.append(h2, meta, blurb, btn);

    li.append(top, body);
    grid.appendChild(li);
  });
}

document.querySelectorAll("[data-filter]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    filter = btn.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(function (b) {
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    });
    renderCards();
  });
});

/* ---------- Details pop-up ---------- */
let openRecipeData = null;

function fillList(el, items) {
  el.innerHTML = "";
  items.forEach(function (text) {
    const li = document.createElement("li");
    li.textContent = text;
    el.appendChild(li);
  });
}

function openRecipe(r) {
  openRecipeData = r;
  $("recipeKicker").textContent = r.type === "Main" ? "Lunch & dinner" : r.type;
  $("recipeTitle").textContent = r.title;

  const stats = [r.protein + " g protein"];
  if (r.calories) { stats.push(r.calories + " cal"); }
  if (r.minutes) { stats.push(r.minutes + " min" + (r.note ? " (" + r.note + ")" : "")); }
  stats.push("Makes " + r.servings);
  fillList($("recipeStats"), stats);
  fillList($("recipeIngredients"), r.ingredients.length ? r.ingredients : ["No ingredients added"]);
  fillList($("recipeSteps"), r.steps.length ? r.steps : ["No steps added"]);
  $("deleteRecipeBtn").hidden = !r.mine;

  $("recipeDate").value = todayKey();
  $("addedMsg").textContent = "";
  bootstrap.Modal.getOrCreateInstance($("recipeModal")).show();
}

// Adds one serving to the picked day: past days count as eaten, today and later as a plan
$("addRecipeForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const key = $("recipeDate").value;
  if (!isValidKey(key) || !openRecipeData) { return; }
  const r = openRecipeData;
  const updated = mealsFor(key).map(copyMeal);
  updated.push({ name: r.title, protein: r.protein, carbs: r.carbs, fat: r.fat, eaten: key < todayKey() });
  setMeals(key, updated);
  saveState();
  const dayName = key === todayKey() ? "today" : fromKey(key).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  $("addedMsg").textContent = "Added to " + dayName + (key < todayKey() ? "." : " as a plan.");
});

/* ---------- Your own recipes ---------- */
// Splits a text box into a list, one item per non-empty line
function lines(text) {
  return text.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
}

function numberOr(input, fallback) {
  return input.value === "" ? fallback : Math.round(Number(input.value));
}

$("newRecipeForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const title = $("nrName").value.trim();
  const protein = Number($("nrProtein").value);
  if (!title || $("nrProtein").value === "" || protein < 0 || protein > 300) {
    $("nrError").classList.remove("d-none");
    return;
  }
  $("nrError").classList.add("d-none");

  const type = $("nrType").value;
  const recipe = {
    id: "mine-" + Date.now(),
    mine: true,
    title: title,
    type: type,
    color: type === "Breakfast" ? "pink" : type === "Snack" ? "sage" : "charcoal",
    minutes: numberOr($("nrMinutes"), 0),
    servings: Math.max(1, numberOr($("nrServings"), 1)),
    protein: Math.round(protein),
    carbs: 0,
    fat: 0,
    calories: numberOr($("nrCalories"), 0),
    blurb: $("nrBlurb").value.trim() || "Your own recipe.",
    ingredients: lines($("nrIngredients").value),
    steps: lines($("nrSteps").value)
  };
  state.recipes = [recipe].concat(state.recipes || []);
  saveState();

  e.target.reset();
  bootstrap.Modal.getOrCreateInstance($("newRecipeModal")).hide();
  // Show it under "Mine" so it's easy to find
  filter = "mine";
  document.querySelectorAll("[data-filter]").forEach(function (b) {
    b.setAttribute("aria-pressed", b.dataset.filter === "mine" ? "true" : "false");
  });
  renderCards();
});

// Delete a saved recipe (with Undo)
$("deleteRecipeBtn").addEventListener("click", function () {
  const r = openRecipeData;
  if (!r || !r.mine) { return; }
  const before = state.recipes.slice();
  state.recipes = state.recipes.filter(function (x) { return x.id !== r.id; });
  saveState();
  bootstrap.Modal.getOrCreateInstance($("recipeModal")).hide();
  renderCards();
  showUndo("Deleted " + r.title + ".", function () { state.recipes = before; });
});

// update() is used by the shared Undo bar in data.js
function update() {
  saveState();
  renderCards();
}

/* ---------- Start ---------- */
loadState();
renderCards();
