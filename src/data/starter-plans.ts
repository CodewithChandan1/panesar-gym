import type { CatalogExerciseSeed } from "./exercises-catalog";

export interface StarterExerciseTemplate {
  exerciseCode: string;
  sets: number;
  warmupSets?: number;
  reps: string;
  restSeconds: number;
  supersetGroup?: string;
  notes?: string;
}

export interface StarterDayTemplate {
  weekday: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
  dayName: string;
  focus: string;
  isRestDay: boolean;
  exercises: StarterExerciseTemplate[];
}

export interface StarterPlanDefinition {
  id: "ppl" | "upper_lower" | "full_body" | "five_by_five";
  title: string;
  badge: string;
  goal: string;
  daysPerWeek: number;
  description: string;
  days: StarterDayTemplate[];
}

export const STARTER_PLANS: StarterPlanDefinition[] = [
  {
    id: "ppl",
    title: "Push / Pull / Legs (6-Day Split)",
    badge: "Hypertrophy",
    goal: "Muscle Gain & Aesthetic Symmetry",
    daysPerWeek: 6,
    description:
      "Classic Push, Pull, Legs twice a week with warm-up ramp sets and cable/arm supersets.",
    days: [
      {
        weekday: "Mon",
        dayName: "Mon — Push (Chest, Shoulders, Triceps)",
        focus: "chest • shoulders • upper arms",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0025", warmupSets: 2, sets: 4, reps: "6-8", restSeconds: 120, notes: "Barbell Bench Press — ramp up cleanly" },
          { exerciseCode: "0314", sets: 3, reps: "8-10", restSeconds: 90 },
          { exerciseCode: "1226", sets: 3, reps: "8-10", restSeconds: 90 },
          { exerciseCode: "0334", sets: 4, reps: "12-15", restSeconds: 60, supersetGroup: "A" },
          { exerciseCode: "0200", sets: 4, reps: "12-15", restSeconds: 60, supersetGroup: "A" },
        ],
      },
      {
        weekday: "Tue",
        dayName: "Tue — Pull (Back & Biceps)",
        focus: "back • upper legs • upper arms",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0032", warmupSets: 2, sets: 3, reps: "5", restSeconds: 150, notes: "Reset cleanly on every rep" },
          { exerciseCode: "2330", sets: 4, reps: "10-12", restSeconds: 75 },
          { exerciseCode: "0861", sets: 3, reps: "10-12", restSeconds: 75 },
          { exerciseCode: "11060", sets: 3, reps: "15", restSeconds: 60, supersetGroup: "A" },
          { exerciseCode: "0031", sets: 3, reps: "10-12", restSeconds: 60, supersetGroup: "A" },
        ],
      },
      {
        weekday: "Wed",
        dayName: "Wed — Legs & Core",
        focus: "upper legs • lower legs • waist",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0043", warmupSets: 2, sets: 4, reps: "6-8", restSeconds: 120 },
          { exerciseCode: "1459", sets: 3, reps: "8-10", restSeconds: 90 },
          { exerciseCode: "0739", sets: 3, reps: "12", restSeconds: 90 },
          { exerciseCode: "0108", sets: 4, reps: "15-20", restSeconds: 45 },
          { exerciseCode: "0472", sets: 3, reps: "12-15", restSeconds: 60 },
        ],
      },
      {
        weekday: "Thu",
        dayName: "Thu — Push Volume",
        focus: "chest • shoulders • upper arms",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0047", warmupSets: 1, sets: 4, reps: "8-10", restSeconds: 90 },
          { exerciseCode: "0227", sets: 3, reps: "12-15", restSeconds: 60 },
          { exerciseCode: "0405", sets: 3, reps: "10", restSeconds: 90 },
          { exerciseCode: "0308", sets: 3, reps: "12", restSeconds: 60, supersetGroup: "B" },
          { exerciseCode: "0591", sets: 3, reps: "12", restSeconds: 60, supersetGroup: "B" },
        ],
      },
      {
        weekday: "Fri",
        dayName: "Fri — Pull & Rear Delts",
        focus: "back • shoulders • upper arms",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0027", warmupSets: 1, sets: 4, reps: "8-10", restSeconds: 90 },
          { exerciseCode: "0292", sets: 3, reps: "10/arm", restSeconds: 60 },
          { exerciseCode: "0199", sets: 3, reps: "12-15", restSeconds: 60 },
          { exerciseCode: "2487", sets: 3, reps: "15", restSeconds: 45, supersetGroup: "C" },
          { exerciseCode: "0313", sets: 3, reps: "12", restSeconds: 60, supersetGroup: "C" },
        ],
      },
      {
        weekday: "Sat",
        dayName: "Sat — Legs, Calves & Conditioning",
        focus: "upper legs • lower legs • cardio",
        isRestDay: false,
        exercises: [
          { exerciseCode: "1760", warmupSets: 1, sets: 3, reps: "10-12", restSeconds: 75 },
          { exerciseCode: "0585", sets: 3, reps: "12-15", restSeconds: 60, supersetGroup: "A" },
          { exerciseCode: "0496", sets: 3, reps: "10-12", restSeconds: 60, supersetGroup: "A" },
          { exerciseCode: "0088", sets: 4, reps: "15", restSeconds: 45 },
          { exerciseCode: "2138", sets: 4, reps: "30s sprint", restSeconds: 45 },
        ],
      },
      {
        weekday: "Sun",
        dayName: "Sun — Active Recovery & Rest",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
    ],
  },
  {
    id: "upper_lower",
    title: "Upper / Lower (4-Day Athletic)",
    badge: "Balanced",
    goal: "Strength + Lean Muscle",
    daysPerWeek: 4,
    description:
      "Four focused sessions per week with Wednesday, Saturday, and Sunday recovery days.",
    days: [
      {
        weekday: "Mon",
        dayName: "Mon — Upper Power",
        focus: "chest • back • shoulders",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0025", warmupSets: 2, sets: 4, reps: "6-8", restSeconds: 120 },
          { exerciseCode: "0027", warmupSets: 1, sets: 4, reps: "6-8", restSeconds: 120 },
          { exerciseCode: "1226", sets: 3, reps: "8-10", restSeconds: 90 },
          { exerciseCode: "0031", sets: 3, reps: "10-12", restSeconds: 60, supersetGroup: "A" },
          { exerciseCode: "0200", sets: 3, reps: "12", restSeconds: 60, supersetGroup: "A" },
        ],
      },
      {
        weekday: "Tue",
        dayName: "Tue — Lower Power",
        focus: "upper legs • lower legs • waist",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0043", warmupSets: 2, sets: 4, reps: "6-8", restSeconds: 120 },
          { exerciseCode: "1459", sets: 3, reps: "8-10", restSeconds: 90 },
          { exerciseCode: "0739", sets: 3, reps: "12", restSeconds: 90 },
          { exerciseCode: "0108", sets: 4, reps: "15", restSeconds: 45 },
          { exerciseCode: "0472", sets: 3, reps: "15", restSeconds: 60 },
        ],
      },
      {
        weekday: "Wed",
        dayName: "Wed — Rest & Mobility",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
      {
        weekday: "Thu",
        dayName: "Thu — Upper Hypertrophy",
        focus: "chest • back • upper arms",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0314", warmupSets: 1, sets: 4, reps: "10", restSeconds: 90 },
          { exerciseCode: "2330", sets: 4, reps: "10-12", restSeconds: 75 },
          { exerciseCode: "0861", sets: 3, reps: "12", restSeconds: 75 },
          { exerciseCode: "0334", sets: 4, reps: "15", restSeconds: 60, supersetGroup: "A" },
          { exerciseCode: "0313", sets: 3, reps: "12", restSeconds: 60, supersetGroup: "A" },
        ],
      },
      {
        weekday: "Fri",
        dayName: "Fri — Lower Hypertrophy & Core",
        focus: "upper legs • waist • cardio",
        isRestDay: false,
        exercises: [
          { exerciseCode: "1760", warmupSets: 1, sets: 3, reps: "12", restSeconds: 90 },
          { exerciseCode: "0585", sets: 3, reps: "12-15", restSeconds: 60, supersetGroup: "B" },
          { exerciseCode: "0496", sets: 3, reps: "10-12", restSeconds: 60, supersetGroup: "B" },
          { exerciseCode: "0463", sets: 3, reps: "45s", restSeconds: 45 },
          { exerciseCode: "0798", sets: 1, reps: "20 min", restSeconds: 60 },
        ],
      },
      {
        weekday: "Sat",
        dayName: "Sat — Rest / Optional Light Cardio",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
      {
        weekday: "Sun",
        dayName: "Sun — Rest Day",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
    ],
  },
  {
    id: "full_body",
    title: "Full Body (3-Day Foundation)",
    badge: "Beginner Friendly",
    goal: "Fat Loss & General Fitness",
    daysPerWeek: 3,
    description:
      "Efficient Monday/Wednesday/Friday full-body sessions hitting every major muscle group.",
    days: [
      {
        weekday: "Mon",
        dayName: "Mon — Full Body A",
        focus: "upper legs • chest • back • waist",
        isRestDay: false,
        exercises: [
          { exerciseCode: "1760", warmupSets: 1, sets: 3, reps: "10-12", restSeconds: 75 },
          { exerciseCode: "0025", warmupSets: 1, sets: 3, reps: "8-10", restSeconds: 90 },
          { exerciseCode: "2330", sets: 3, reps: "10-12", restSeconds: 75 },
          { exerciseCode: "0334", sets: 3, reps: "12-15", restSeconds: 60 },
          { exerciseCode: "0463", sets: 3, reps: "45s", restSeconds: 45 },
        ],
      },
      {
        weekday: "Tue",
        dayName: "Tue — Rest Day",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
      {
        weekday: "Wed",
        dayName: "Wed — Full Body B",
        focus: "upper legs • shoulders • back • upper arms",
        isRestDay: false,
        exercises: [
          { exerciseCode: "1459", warmupSets: 1, sets: 3, reps: "10", restSeconds: 90 },
          { exerciseCode: "0405", sets: 3, reps: "10", restSeconds: 75 },
          { exerciseCode: "0861", sets: 3, reps: "12", restSeconds: 75 },
          { exerciseCode: "0031", sets: 3, reps: "12", restSeconds: 60, supersetGroup: "A" },
          { exerciseCode: "0200", sets: 3, reps: "12", restSeconds: 60, supersetGroup: "A" },
        ],
      },
      {
        weekday: "Thu",
        dayName: "Thu — Rest Day",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
      {
        weekday: "Fri",
        dayName: "Fri — Full Body C + Conditioning",
        focus: "upper legs • chest • back • full body",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0739", warmupSets: 1, sets: 3, reps: "12", restSeconds: 90 },
          { exerciseCode: "0314", sets: 3, reps: "10", restSeconds: 75 },
          { exerciseCode: "0292", sets: 3, reps: "10/arm", restSeconds: 60 },
          { exerciseCode: "0472", sets: 3, reps: "12", restSeconds: 60 },
          { exerciseCode: "0501", sets: 4, reps: "30s", restSeconds: 45 },
        ],
      },
      {
        weekday: "Sat",
        dayName: "Sat — Rest Day",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
      {
        weekday: "Sun",
        dayName: "Sun — Rest Day",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
    ],
  },
  {
    id: "five_by_five",
    title: "5×5 Barbell Strength",
    badge: "Pure Strength",
    goal: "Max Barbell Strength & 1RM",
    daysPerWeek: 3,
    description:
      "Classic 5×5 heavy barbell progression built around Squat, Bench, Row, Overhead Press, and Deadlift.",
    days: [
      {
        weekday: "Mon",
        dayName: "Mon — 5×5 Session A",
        focus: "upper legs • chest • back",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0043", warmupSets: 2, sets: 5, reps: "5", restSeconds: 150, notes: "Add 2.5 kg when all 5×5 succeed" },
          { exerciseCode: "0025", warmupSets: 2, sets: 5, reps: "5", restSeconds: 150 },
          { exerciseCode: "0027", warmupSets: 1, sets: 5, reps: "5", restSeconds: 120 },
        ],
      },
      {
        weekday: "Tue",
        dayName: "Tue — Rest & Recovery",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
      {
        weekday: "Wed",
        dayName: "Wed — 5×5 Session B",
        focus: "upper legs • shoulders",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0043", warmupSets: 2, sets: 5, reps: "5", restSeconds: 150 },
          { exerciseCode: "1226", warmupSets: 2, sets: 5, reps: "5", restSeconds: 150 },
          { exerciseCode: "0032", warmupSets: 2, sets: 1, reps: "5", restSeconds: 180, notes: "Heavy top set of 5" },
        ],
      },
      {
        weekday: "Thu",
        dayName: "Thu — Rest & Recovery",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
      {
        weekday: "Fri",
        dayName: "Fri — 5×5 Session A + Accessories",
        focus: "upper legs • chest • back • upper arms",
        isRestDay: false,
        exercises: [
          { exerciseCode: "0043", warmupSets: 2, sets: 5, reps: "5", restSeconds: 150 },
          { exerciseCode: "0025", warmupSets: 2, sets: 5, reps: "5", restSeconds: 150 },
          { exerciseCode: "0027", warmupSets: 1, sets: 5, reps: "5", restSeconds: 120 },
          { exerciseCode: "0591", sets: 3, reps: "8-10", restSeconds: 75, supersetGroup: "A" },
          { exerciseCode: "0031", sets: 3, reps: "10", restSeconds: 75, supersetGroup: "A" },
        ],
      },
      {
        weekday: "Sat",
        dayName: "Sat — Rest Day",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
      {
        weekday: "Sun",
        dayName: "Sun — Rest Day",
        focus: "recovery",
        isRestDay: true,
        exercises: [],
      },
    ],
  },
];

export function hydrateStarterPlan(
  starter: StarterPlanDefinition,
  catalog: CatalogExerciseSeed[]
) {
  const byCode = new Map(catalog.map((e) => [e.code, e]));
  const fallback = catalog[0];
  return {
    title: starter.title,
    goal: starter.goal,
    starterTemplate: starter.id,
    days: starter.days.map((d) => ({
      weekday: d.weekday,
      dayName: d.dayName,
      focus: d.focus,
      isRestDay: d.isRestDay,
      exercises: d.exercises.map((item) => {
        const ex = byCode.get(item.exerciseCode) || fallback;
        return {
          exerciseCode: ex.code,
          name: ex.name,
          bodyPart: ex.bodyPart,
          target: ex.target,
          secondaryMuscles: ex.secondaryMuscles,
          equipment: ex.equipment,
          category: ex.category,
          instructions: ex.instructions,
          mediaUrl: ex.mediaUrl || "",
          sets: item.sets,
          warmupSets: item.warmupSets || 0,
          reps: item.reps,
          restSeconds: item.restSeconds,
          supersetGroup: item.supersetGroup || "",
          notes: item.notes || "",
        };
      }),
    })),
  };
}
