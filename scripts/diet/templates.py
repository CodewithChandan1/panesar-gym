"""
Panesar Gym diet templates.

Built on:
  - ICMR-NIN Dietary Guidelines for Indians (2024): whole foods first, limit
    added sugar/salt/ultra-processed food, protein supplements not required.
  - ISSN Position Stand (2017): 1.4–2.0 g protein / kg / day for people who
    train; spread across meals (~20–40 g per meal).
  - Fat loss at ~0.5–1 % body weight per week (moderate deficit) to keep muscle.
  - Weight gain with a moderate surplus (~300–500 kcal) + progressive training.

Reference bodies (coach scales portions per member):
  - Fat loss plans: ~70–80 kg adult (women's plan: ~60–65 kg)
  - Weight gain plans: ~55–65 kg adult

Meal item format: "food_key" or ("food_key", count)
"""

TEMPLATES = [
    # ------------------------------------------------------------------ FAT LOSS
    {
        "id": "fat-loss-low-budget",
        "kind": "pdf",
        "goal": "fat_loss",
        "budget": "low",
        "diet": "egg_veg",
        "title": "Fat Loss — Low Budget",
        "subtitle": "Ghar ka khana: eggs, dal, soya & chana",
        "reference": "Built for ~70–80 kg adult • ~0.5–0.75 kg loss/week",
        "waterLiters": 3.5,
        "meals": [
            ("6:30 AM", "Wake up", ["black_coffee"], "1 glass warm water first. Coffee/tea without sugar."),
            ("8:00 AM", "Breakfast", [("egg", 3), ("egg_white", 2), ("phulka", 1), "salad"], "Egg bhurji with onion-tomato, very little oil."),
            ("11:00 AM", "Mid-morning", ["roasted_chana", "fruit_bowl"], None),
            ("1:30 PM", "Lunch", [("phulka", 2), "dal", "sabzi", "curd", "salad"], "Salad first, then roti."),
            ("5:00 PM", "Pre-workout", ["banana", "chai_less_sugar"], "45–60 min before training."),
            ("7:30 PM", "Post-workout", ["sprouts"], "Sprouts chaat with lemon & onion."),
            ("8:30 PM", "Dinner", ["soya_50", ("phulka", 2), "salad"], "Soya chunks curry/bhurji. Dinner 2 hrs before sleep."),
        ],
        "swaps": [
            "No eggs? Breakfast: besan chilla ×2 + 100 g curd.",
            "Soya chunks → 1 katori rajma/chana + 100 g curd on alternate days.",
            "Roasted chana → 30 g roasted peanuts (same protein, more calories — keep portion small).",
        ],
    },
    {
        "id": "fat-loss-medium-budget",
        "kind": "pdf",
        "goal": "fat_loss",
        "budget": "medium",
        "diet": "nonveg",
        "title": "Fat Loss — Medium Budget",
        "subtitle": "Oats, chicken/paneer, curd & fruit",
        "reference": "Built for ~70–80 kg adult • ~0.5–0.75 kg loss/week",
        "waterLiters": 3.5,
        "meals": [
            ("7:30 AM", "Breakfast", ["oats", "milk_dt", ("egg_white", 3), ("egg", 1)], "Oats cooked in milk, eggs boiled/omelette."),
            ("11:00 AM", "Mid-morning", ["apple", "almonds_10"], None),
            ("1:30 PM", "Lunch", ["chicken_150", ("phulka", 2), "sabzi", "curd", "salad"], "Grilled/tandoori or home-style curry (1 tsp oil)."),
            ("5:00 PM", "Pre-workout", ["banana", "black_coffee"], None),
            ("7:30 PM", "Post-workout", ["sprouts", "buttermilk"], None),
            ("9:00 PM", "Dinner", ["paneer_low_100", "sabzi", ("phulka", 1), "salad"], "Paneer tikka / bhurji with veggies."),
        ],
        "swaps": [
            "Veg: chicken → 100 g low-fat paneer or 50 g soya chunks.",
            "Paneer at dinner → 150 g fish or 4 egg whites + 1 egg.",
            "Apple → any seasonal fruit (guava, papaya, orange).",
        ],
    },
    {
        "id": "fat-loss-high-budget",
        "kind": "pdf",
        "goal": "fat_loss",
        "budget": "high",
        "diet": "nonveg",
        "title": "Fat Loss — High Budget",
        "subtitle": "Lean chicken & fish, hung curd, quinoa",
        "reference": "Built for ~70–80 kg adult • ~0.5–0.75 kg loss/week",
        "waterLiters": 4.0,
        "meals": [
            ("7:30 AM", "Breakfast", [("egg", 2), ("egg_white", 3), "brown_bread", "fruit_bowl"], None),
            ("11:00 AM", "Mid-morning", ["hung_curd", "almonds_10"], "Hung curd with cucumber/mint or a few berries."),
            ("1:30 PM", "Lunch", ["chicken_150", "quinoa", "sabzi", "salad"], "Grilled chicken bowl."),
            ("5:00 PM", "Pre-workout", ["banana", "black_coffee"], None),
            ("7:30 PM", "Post-workout", ["whey"], "Optional — food first (ICMR-NIN). Skip if protein target is met."),
            ("9:00 PM", "Dinner", ["fish_150", "sweet_potato", ("phulka", 1), "salad"], "Grilled/air-fried fish with lemon."),
        ],
        "swaps": [
            "Veg: chicken → 150 g low-fat paneer / tofu; fish → 50 g soya chunks + 100 g curd.",
            "No whey: 150 g hung curd or 1 extra egg + 2 egg whites.",
            "Quinoa → ½ katori brown rice or 2 phulka.",
        ],
    },
    # ---------------------------------------------------------------- WEIGHT GAIN
    {
        "id": "weight-gain-low-budget",
        "kind": "pdf",
        "goal": "weight_gain",
        "budget": "low",
        "diet": "egg_veg",
        "title": "Weight Gain — Low Budget",
        "subtitle": "Milk, banana, peanuts, eggs, soya & rice",
        "reference": "Built for ~55–65 kg adult • ~0.25–0.5 kg gain/week",
        "waterLiters": 3.5,
        "meals": [
            ("7:30 AM", "Breakfast", [("egg", 3), ("phulka", 2), "milk_toned"], "Egg bhurji / boiled eggs with roti."),
            ("10:30 AM", "Mid-morning", [("banana", 2), "peanuts_30"], None),
            ("1:30 PM", "Lunch", [("phulka", 3), "rice", "dal", "sabzi", "curd"], None),
            ("5:00 PM", "Pre-workout", ["banana", "jaggery_10", "roasted_chana"], None),
            ("7:30 PM", "Post-workout", ["milk_toned", "banana", "peanut_butter"], "Banana–peanut milkshake (no sugar)."),
            ("9:30 PM", "Dinner", ["soya_50", ("phulka", 3), "chana_rajma", "ghee_tsp"], "Soya + chana/rajma, 1 tsp ghee on roti."),
        ],
        "swaps": [
            "No eggs: breakfast besan chilla ×2 + 1 glass milk.",
            "Peanut butter → 30 g roasted peanuts blended in shake.",
            "Can't finish 3 roti? Replace 1 roti with ½ katori rice.",
        ],
    },
    {
        "id": "weight-gain-medium-budget",
        "kind": "pdf",
        "goal": "weight_gain",
        "budget": "medium",
        "diet": "nonveg",
        "title": "Weight Gain — Medium Budget",
        "subtitle": "Oats shake, paneer, chicken, curd & nuts",
        "reference": "Built for ~55–65 kg adult • ~0.25–0.5 kg gain/week",
        "waterLiters": 3.5,
        "meals": [
            ("7:30 AM", "Breakfast", ["oats_60", "milk_toned", "banana", ("egg", 2), "honey_tsp"], "Oats + banana in milk, eggs on the side."),
            ("11:00 AM", "Mid-morning", ["paneer_50", ("phulka", 1), "almonds_10"], "Paneer roll / paratha with less oil."),
            ("1:30 PM", "Lunch", ["chicken_100", "rice", ("phulka", 2), "dal", "curd"], None),
            ("5:00 PM", "Pre-workout", ["banana", "peanut_butter", "brown_bread"], "PB-banana toast."),
            ("7:30 PM", "Post-workout", ["milk_toned", "dates_3", "roasted_chana"], None),
            ("9:30 PM", "Dinner", ["paneer_100", ("phulka", 3), "sabzi", "ghee_tsp"], None),
        ],
        "swaps": [
            "Veg: chicken → 100 g paneer or 50 g soya chunks.",
            "Oats → 2 aloo/paneer paratha (less oil) + curd.",
            "Dates → 1 banana or 10 g gur.",
        ],
    },
    {
        "id": "weight-gain-high-budget",
        "kind": "pdf",
        "goal": "weight_gain",
        "budget": "high",
        "diet": "nonveg",
        "title": "Weight Gain — High Budget",
        "subtitle": "Chicken, fish, whey, nuts, paneer & quinoa",
        "reference": "Built for ~55–65 kg adult • ~0.25–0.5 kg gain/week",
        "waterLiters": 4.0,
        "meals": [
            ("7:30 AM", "Breakfast", [("egg", 3), "brown_bread", "milk_toned", "banana", "peanut_butter"], None),
            ("11:00 AM", "Mid-morning", ["mixed_nuts_30", "curd", "honey_tsp"], None),
            ("1:30 PM", "Lunch", ["chicken_100", "rice", ("phulka", 2), "sabzi", "curd"], None),
            ("5:00 PM", "Pre-workout", ["oats", "banana", "dates_3"], None),
            ("7:30 PM", "Post-workout", ["whey", "milk_toned", "banana"], "Whey optional — food first (ICMR-NIN)."),
            ("9:30 PM", "Dinner", ["fish_150", "quinoa", "rice_small", "sweet_potato", "ghee_tsp"], None),
        ],
        "swaps": [
            "Veg: chicken/fish → 100 g paneer or 50 g soya chunks each.",
            "No whey: 1 glass milk + 2 boiled eggs, or 150 g hung curd.",
            "Quinoa → 1 katori rice.",
        ],
    },
    # ------------------------------------------------- MANUAL (in-app) TEMPLATES
    {
        "id": "veg-fat-loss-no-egg",
        "kind": "manual",
        "goal": "fat_loss",
        "budget": "medium",
        "diet": "veg",
        "title": "Pure Veg Fat Loss (No Egg)",
        "subtitle": "Paneer, soya, dal, curd — fully vegetarian",
        "reference": "Built for ~70–80 kg adult",
        "waterLiters": 3.5,
        "meals": [
            ("7:30 AM", "Breakfast", ["besan_chilla", "curd"], None),
            ("11:00 AM", "Mid-morning", ["fruit_bowl", "roasted_chana"], None),
            ("1:30 PM", "Lunch", [("phulka", 2), "dal", "sabzi", "salad", "curd"], None),
            ("5:00 PM", "Pre-workout", ["banana", "black_coffee"], None),
            ("7:30 PM", "Post-workout", ["sattu"], None),
            ("9:00 PM", "Dinner", ["paneer_low_100", "soya_30", "sabzi", ("phulka", 1)], None),
        ],
        "swaps": ["Low-fat paneer → tofu 150 g.", "Sattu → 1 glass double-toned milk."],
    },
    {
        "id": "women-fat-loss-1500",
        "kind": "manual",
        "goal": "fat_loss",
        "budget": "low",
        "diet": "egg_veg",
        "title": "Women's Fat Loss (~1500 kcal)",
        "subtitle": "Light, high-protein ghar ka khana",
        "reference": "Built for ~60–65 kg woman",
        "waterLiters": 3.0,
        "meals": [
            ("7:30 AM", "Breakfast", [("egg", 2), ("egg_white", 2), ("phulka", 1), "chai_less_sugar"], "Veg: besan chilla ×1 + curd."),
            ("11:00 AM", "Mid-morning", ["fruit_bowl"], None),
            ("1:30 PM", "Lunch", [("phulka", 2), "dal", "sabzi", "salad"], None),
            ("5:00 PM", "Snack", ["roasted_chana", "buttermilk"], None),
            ("8:30 PM", "Dinner", ["soya_30", "sabzi", ("phulka", 1), "curd"], None),
        ],
        "swaps": ["Soya → 100 g paneer (low-fat) or 3 egg whites.", "Chai → green tea."],
    },
    {
        "id": "veg-weight-gain-no-egg",
        "kind": "manual",
        "goal": "weight_gain",
        "budget": "low",
        "diet": "veg",
        "title": "Pure Veg Weight Gain (No Egg)",
        "subtitle": "Milk, paneer, soya, peanuts & roti-rice",
        "reference": "Built for ~55–65 kg adult",
        "waterLiters": 3.5,
        "meals": [
            ("7:30 AM", "Breakfast", ["poha", "milk_toned", "peanuts_30"], None),
            ("11:00 AM", "Mid-morning", [("banana", 2), "curd"], None),
            ("1:30 PM", "Lunch", [("phulka", 3), "rice", "chana_rajma", "sabzi"], None),
            ("5:00 PM", "Pre-workout", ["roasted_chana", "banana", "jaggery_10"], None),
            ("7:30 PM", "Post-workout", ["milk_toned", "peanut_butter", "dates_3"], None),
            ("9:30 PM", "Dinner", ["paneer_100", "soya_30", ("phulka", 3), "ghee_tsp"], None),
        ],
        "swaps": ["Paneer → 50 g soya chunks extra.", "Poha → daliya with milk."],
    },
    {
        "id": "general-fitness-maintenance",
        "kind": "manual",
        "goal": "maintenance",
        "budget": "medium",
        "diet": "egg_veg",
        "title": "General Fitness / Maintenance",
        "subtitle": "Balanced daily plate for staying fit",
        "reference": "Built for ~65–75 kg adult",
        "waterLiters": 3.5,
        "meals": [
            ("7:30 AM", "Breakfast", ["oats", "milk_toned", ("egg", 2), "banana"], None),
            ("11:00 AM", "Mid-morning", ["fruit_bowl", "almonds_10"], None),
            ("1:30 PM", "Lunch", [("phulka", 2), "rice_small", "dal", "sabzi", "curd"], None),
            ("5:00 PM", "Pre-workout", ["roasted_chana", "chai_less_sugar"], None),
            ("9:00 PM", "Dinner", ["paneer_100", "sabzi", ("phulka", 2), "salad"], None),
        ],
        "swaps": ["Paneer → chicken 150 g or soya 50 g.", "Eggs → besan chilla ×2."],
    },
]

GENERAL_RULES = [
    "Protein in every meal — about 20–40 g per meal, 4–6 meals a day.",
    "Drink water through the day; more on training days and in summer.",
    "Cook with max 3–4 tsp oil/ghee per person per day. Fried snacks only once a week.",
    "Avoid sugary drinks, packaged juices, namkeen & bakery items (ICMR-NIN 2024).",
    "Keep salt moderate; use lemon, jeera, ajwain, mint for taste.",
    "Sleep 7–8 hours — recovery is where fat loss and muscle gain actually happen.",
    "Weigh yourself once a week (same day, empty stomach) and tell Coach Avtar Singh.",
]

GOAL_RULES = {
    "fat_loss": [
        "Target: lose ~0.5–1 % body weight per week. Faster loss = more muscle loss.",
        "Not losing for 2 weeks? Remove 1 roti or ½ katori rice per day.",
        "Fill half the plate with salad/sabzi — keeps hunger low.",
    ],
    "weight_gain": [
        "Target: gain ~0.25–0.5 kg per week. Faster gain is mostly fat.",
        "Not gaining for 2 weeks? Add 1 glass milk or 1 banana + 15 g peanuts per day.",
        "Train with progressive overload — food alone builds fat, not muscle.",
    ],
    "maintenance": [
        "Weight stable ±1 kg month to month = plan is right.",
        "Keep protein high even on rest days.",
    ],
}
