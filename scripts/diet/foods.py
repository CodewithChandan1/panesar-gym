"""
Food database used to build the Panesar Gym diet charts.

Nutrition values per serving are approximations based on IFCT-2017 (ICMR-NIN
Indian Food Composition Tables) / USDA values commonly quoted for Indian foods:
  - Soya chunks (dry): ~345 kcal, ~52 g protein per 100 g
  - Paneer (full fat): ~260 kcal, ~18-19 g protein, ~20 g fat per 100 g
  - Peanuts: ~567 kcal, ~25-26 g protein per 100 g
  - Chana (raw): ~19-21 g protein per 100 g
  - Chicken breast (raw): ~120 kcal, 22.5 g protein, 2.6 g fat per 100 g
Prices are approximate Indian retail (2025-26) and only used for a rough
monthly budget range. Local market rates vary.

Each entry: label -> (kcal, protein_g, carbs_g, fat_g, cost_inr)
"""

FOODS = {
    # --- Grains & staples ---
    "phulka":          ("Phulka / roti (30 g atta)",          100, 3.6, 21.0, 0.5, 1.5),
    "rice":            ("Cooked rice (1 katori, 150 g)",       195, 4.0, 42.0, 0.4, 3.0),
    "rice_small":      ("Cooked rice (½ katori, 75 g)",         98, 2.0, 21.0, 0.2, 1.5),
    "oats":            ("Oats (40 g dry)",                    156, 6.8, 26.5, 2.8, 8.0),
    "oats_60":         ("Oats (60 g dry)",                    234, 10.2, 40.0, 4.2, 12.0),
    "poha":            ("Veg poha (50 g poha, 1 tsp oil)",     220, 4.0, 38.0, 5.5, 6.0),
    "besan_chilla":    ("Besan chilla ×2 (50 g besan, 1 tsp oil)", 239, 11.0, 29.0, 8.2, 7.0),
    "brown_bread":     ("Brown bread ×2 slices",               125, 5.0, 22.0, 1.5, 7.0),
    "sweet_potato":    ("Boiled sweet potato (150 g)",         130, 2.4, 30.0, 0.2, 7.5),
    "potato":          ("Boiled potato (150 g)",               130, 3.0, 30.0, 0.2, 4.5),
    "quinoa":          ("Quinoa (50 g dry)",                   184, 7.0, 32.0, 3.0, 30.0),
    "daliya":          ("Veg daliya (40 g dry, 1 tsp oil)",    185, 5.0, 30.0, 5.5, 4.0),

    # --- Pulses & soya ---
    "dal":             ("Dal (1 katori, 40 g dry moong/masoor)", 140, 9.6, 24.0, 0.6, 5.0),
    "chana_rajma":     ("Chana / rajma (1 katori, 40 g dry)",  146, 7.6, 24.0, 2.4, 4.5),
    "soya_30":         ("Soya chunks (30 g dry)",              104, 15.6, 10.0, 0.2, 4.0),
    "soya_50":         ("Soya chunks (50 g dry)",              173, 26.0, 16.5, 0.3, 6.5),
    "sprouts":         ("Moong sprouts chaat (1 bowl, 150 g)",  45, 4.5, 9.0, 0.3, 4.0),
    "roasted_chana":   ("Roasted chana (40 g)",                148, 8.0, 23.0, 2.4, 5.0),
    "sattu":           ("Sattu drink (30 g sattu)",            110, 6.0, 18.0, 1.8, 4.5),

    # --- Dairy ---
    "milk_toned":      ("Toned milk (250 ml)",                 145, 7.5, 11.8, 7.5, 14.5),
    "milk_dt":         ("Double-toned milk (250 ml)",          112, 7.5, 12.0, 3.8, 13.0),
    "curd":            ("Curd / dahi (200 g)",                 120, 7.0, 9.0, 6.0, 12.0),
    "hung_curd":       ("Hung curd (150 g)",                   150, 13.0, 7.0, 7.5, 24.0),
    "buttermilk":      ("Chaas / buttermilk (250 ml)",          40, 2.0, 4.0, 1.5, 5.0),
    "paneer_100":      ("Paneer (100 g)",                      260, 18.5, 1.2, 20.0, 40.0),
    "paneer_low_100":  ("Low-fat paneer (100 g)",              180, 20.0, 4.0, 9.0, 45.0),
    "paneer_50":       ("Paneer (50 g)",                       130, 9.3, 0.6, 10.0, 20.0),

    # --- Eggs, meat, fish ---
    "egg":             ("Whole egg ×1",                         72, 6.3, 0.4, 4.8, 7.0),
    "egg_white":       ("Egg white ×1",                         17, 3.6, 0.2, 0.1, 7.0),
    "chicken_150":     ("Chicken breast (150 g raw)",          180, 33.8, 0.0, 3.9, 52.0),
    "chicken_100":     ("Chicken breast (100 g raw)",          120, 22.5, 0.0, 2.6, 35.0),
    "fish_150":        ("Fish – rohu/basa (150 g raw)",        150, 26.0, 0.0, 4.5, 45.0),

    # --- Fruits & veg ---
    "banana":          ("Banana ×1",                           105, 1.3, 27.0, 0.4, 5.0),
    "apple":           ("Apple ×1",                             78, 0.4, 21.0, 0.3, 25.0),
    "fruit_bowl":      ("Seasonal fruit (1 bowl, 150 g)",       75, 1.0, 18.0, 0.3, 15.0),
    "sabzi":           ("Mixed veg sabzi (1 katori, 1 tsp oil)", 90, 2.5, 10.0, 5.0, 9.0),
    "salad":           ("Salad – cucumber, carrot, onion",      35, 1.5, 7.0, 0.2, 6.0),
    "dates_3":         ("Dates ×3",                             67, 0.6, 18.0, 0.0, 7.0),

    # --- Fats, nuts, extras ---
    "peanuts_30":      ("Roasted peanuts (30 g)",              170, 7.7, 4.8, 14.5, 4.5),
    "peanut_butter":   ("Peanut butter (1 tbsp, 16 g)",         94, 4.0, 3.0, 8.0, 6.0),
    "almonds_10":      ("Almonds ×10",                          70, 2.5, 2.6, 6.0, 11.0),
    "mixed_nuts_30":   ("Mixed nuts (30 g)",                   180, 5.0, 6.0, 16.0, 30.0),
    "ghee_tsp":        ("Desi ghee (1 tsp)",                    45, 0.0, 0.0, 5.0, 3.5),
    "honey_tsp":       ("Honey (1 tsp)",                        21, 0.0, 5.7, 0.0, 3.0),
    "jaggery_10":      ("Gur / jaggery (10 g)",                 38, 0.0, 9.8, 0.0, 0.6),
    "whey":            ("Whey protein (1 scoop, 30 g)",        120, 24.0, 3.0, 1.5, 55.0),
    "black_coffee":    ("Black coffee / green tea",              2, 0.0, 0.0, 0.0, 3.0),
    "chai_less_sugar": ("Chai (toned milk, ½ tsp sugar)",       60, 2.0, 7.0, 2.0, 4.0),
}
