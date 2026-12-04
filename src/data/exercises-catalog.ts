export interface CatalogExerciseSeed {
  code: string;
  name: string;
  bodyPart: string;
  target: string;
  secondaryMuscles: string[];
  equipment: string;
  category: string;
  instructions: string[];
  tips: string;
  mediaUrl?: string;
}

/**
 * Original 48-exercise catalogue structured after openGym's fields:
 * code, name, bodyPart, target, secondaryMuscles, equipment, category, instructions[], tips.
 */
export const INITIAL_EXERCISES: CatalogExerciseSeed[] = [
  // CHEST (7)
  {
    code: "EX-001",
    name: "Barbell Bench Press",
    bodyPart: "chest",
    target: "pectorals",
    secondaryMuscles: ["triceps", "anterior deltoids"],
    equipment: "barbell",
    category: "strength",
    instructions: [
      "Lie flat on the bench with eyes aligned beneath the barbell and feet planted firmly.",
      "Grip the bar slightly wider than shoulder width and retract your shoulder blades.",
      "Unrack the bar and lower it under control to your mid-chest while keeping elbows at ~45 degrees.",
      "Press the bar up powerfully until arms are locked out without lifting your hips."
    ],
    tips: "Drive through your heels and maintain a natural upper-back arch."
  },
  {
    code: "EX-002",
    name: "Incline Dumbbell Press",
    bodyPart: "chest",
    target: "upper pectorals",
    secondaryMuscles: ["anterior deltoids", "triceps"],
    equipment: "dumbbell",
    category: "hypertrophy",
    instructions: [
      "Set an adjustable bench to a 30-degree incline.",
      "Kick dumbbells up to shoulder level with palms facing forward.",
      "Lower the weights slowly toward the upper chest for a deep stretch.",
      "Press back up along a slight arc without clanging the dumbbells together."
    ],
    tips: "Keep wrists stacked directly over elbows throughout the rep."
  },
  {
    code: "EX-003",
    name: "Cable Chest Fly",
    bodyPart: "chest",
    target: "pectorals",
    secondaryMuscles: ["anterior deltoids"],
    equipment: "cable",
    category: "isolation",
    instructions: [
      "Set both cable pulleys to shoulder height and take a staggered stance in the center.",
      "Keep a slight fixed bend in your elbows and bring the handles together in front of your sternum.",
      "Squeeze the chest hard for 1 second at peak contraction.",
      "Return slowly until you feel a controlled stretch across the chest."
    ],
    tips: "Think about hugging a wide barrel rather than pushing straight out."
  },
  {
    code: "EX-004",
    name: "Push-Ups",
    bodyPart: "chest",
    target: "pectorals",
    secondaryMuscles: ["triceps", "core", "anterior deltoids"],
    equipment: "bodyweight",
    category: "calisthenics",
    instructions: [
      "Start in a rigid high plank with hands slightly wider than shoulders.",
      "Brace your core and glutes so your body stays in one straight line.",
      "Lower your chest to an inch above the floor with elbows angled 45 degrees back.",
      "Push the floor away to return to full lockout."
    ],
    tips: "Do not let your lower back sag at the bottom."
  },
  {
    code: "EX-026",
    name: "Incline Barbell Bench Press",
    bodyPart: "chest",
    target: "upper pectorals",
    secondaryMuscles: ["anterior deltoids", "triceps"],
    equipment: "barbell",
    category: "strength",
    instructions: [
      "Set an incline bench at 30 to 45 degrees inside the rack.",
      "Grip the bar just outside shoulder width and unrack over your upper chest.",
      "Lower smoothly until the bar touches near your upper sternum/clavicle.",
      "Press straight up to full arm extension."
    ],
    tips: "Keep elbows tucked slightly rather than flared directly out."
  },
  {
    code: "EX-027",
    name: "Machine Chest Press",
    bodyPart: "chest",
    target: "pectorals",
    secondaryMuscles: ["triceps", "anterior deltoids"],
    equipment: "machine",
    category: "hypertrophy",
    instructions: [
      "Adjust the seat height so the handles align with your mid-chest.",
      "Pin shoulder blades back against the pad and press forward smoothly.",
      "Pause briefly near lockout without slamming the weight stack.",
      "Control the return back to chest level."
    ],
    tips: "Ideal for pushing safely close to failure on the final working set."
  },
  {
    code: "EX-028",
    name: "Flat Dumbbell Flyes",
    bodyPart: "chest",
    target: "pectorals",
    secondaryMuscles: ["anterior deltoids"],
    equipment: "dumbbell",
    category: "isolation",
    instructions: [
      "Lie on a flat bench holding dumbbells overhead with palms facing inward.",
      "Unlock elbows slightly and arc your arms out wide until you feel a deep chest stretch.",
      "Squeeze your pectorals to bring the dumbbells back together above your chest."
    ],
    tips: "Keep the elbow angle fixed; avoid turning it into a dumbbell press."
  },

  // BACK (8)
  {
    code: "EX-005",
    name: "Conventional Barbell Deadlift",
    bodyPart: "back",
    target: "erector spinae",
    secondaryMuscles: ["glutes", "hamstrings", "lats", "traps"],
    equipment: "barbell",
    category: "strength",
    instructions: [
      "Stand with feet hip-width apart and the barbell positioned over mid-foot.",
      "Hinge at the hips and grip the bar just outside your knees.",
      "Pull slack out of the bar, brace your core, and lift your chest.",
      "Drive through the floor to stand tall, locking hips and knees together, then lower with control."
    ],
    tips: "Keep the bar grazing your shins and thighs the entire path."
  },
  {
    code: "EX-006",
    name: "Wide-Grip Lat Pulldown",
    bodyPart: "back",
    target: "latissimus dorsi",
    secondaryMuscles: ["biceps", "rhomboids", "rear deltoids"],
    equipment: "cable",
    category: "hypertrophy",
    instructions: [
      "Adjust the thigh pad snugly and grip the bar slightly wider than shoulder width.",
      "Sit tall with a slight lean back of about 10-15 degrees.",
      "Pull your elbows down toward your hips until the bar reaches upper chest level.",
      "Control the bar back up to full overhead arm extension."
    ],
    tips: "Initiate the pull by depressing your shoulder blades, not bending your wrists."
  },
  {
    code: "EX-007",
    name: "Seated Cable Row",
    bodyPart: "back",
    target: "middle back",
    secondaryMuscles: ["lats", "biceps", "rhomboids"],
    equipment: "cable",
    category: "hypertrophy",
    instructions: [
      "Place feet on the platform with knees slightly bent and torso upright.",
      "Pull the V-grip handle smoothly toward your lower abdomen.",
      "Pinch your shoulder blades together for 1 second at the torso.",
      "Extend arms forward slowly without rounding the lower back."
    ],
    tips: "Avoid rocking violently back and forth with momentum."
  },
  {
    code: "EX-008",
    name: "Single-Arm Dumbbell Row",
    bodyPart: "back",
    target: "latissimus dorsi",
    secondaryMuscles: ["rhomboids", "biceps", "rear deltoids"],
    equipment: "dumbbell",
    category: "hypertrophy",
    instructions: [
      "Support one knee and hand on a flat bench with your back flat and parallel to the floor.",
      "Hold the dumbbell in the free hand with arm fully extended.",
      "Drive your elbow back toward your hip pocket until the dumbbell reaches waist height.",
      "Lower under a 2-second count to a full lat stretch."
    ],
    tips: "Keep shoulders square rather than twisting your torso upward."
  },
  {
    code: "EX-029",
    name: "Barbell Bent-Over Row",
    bodyPart: "back",
    target: "middle back",
    secondaryMuscles: ["latissimus dorsi", "rear deltoids", "biceps", "core"],
    equipment: "barbell",
    category: "strength",
    instructions: [
      "Hold a barbell with an overhand shoulder-width grip and hinge hips to ~45 degrees.",
      "Keep spine neutral and pull the bar firmly into your lower ribs/navel.",
      "Squeeze shoulder blades together at the top, then lower under control."
    ],
    tips: "Brace abs hard so your torso angle stays steady throughout the set."
  },
  {
    code: "EX-030",
    name: "Pull-Ups",
    bodyPart: "back",
    target: "latissimus dorsi",
    secondaryMuscles: ["biceps", "rhomboids", "core"],
    equipment: "bodyweight",
    category: "calisthenics",
    instructions: [
      "Hang from an overhead bar slightly wider than shoulder width.",
      "Depress shoulders and pull your chest toward the bar until chin clears.",
      "Lower slowly to a dead hang with full elbow extension."
    ],
    tips: "Cross ankles behind you if needed and avoid kipping."
  },
  {
    code: "EX-031",
    name: "Chest-Supported T-Bar Machine Row",
    bodyPart: "back",
    target: "rhomboids",
    secondaryMuscles: ["latissimus dorsi", "traps", "biceps"],
    equipment: "machine",
    category: "hypertrophy",
    instructions: [
      "Position your chest firmly against the angled pad and feet on the footrests.",
      "Grip the wide or neutral handles and pull elbows back past your torso.",
      "Hold the upper-back squeeze for 1 second before lowering smoothly."
    ],
    tips: "Chest support eliminates lower-back fatigue so you can overload your upper back."
  },
  {
    code: "EX-032",
    name: "Straight-Arm Cable Lat Pushdown",
    bodyPart: "back",
    target: "latissimus dorsi",
    secondaryMuscles: ["triceps long head", "core"],
    equipment: "cable",
    category: "isolation",
    instructions: [
      "Stand facing a high pulley holding a straight bar or rope with arms nearly straight.",
      "Keep chest tall and sweep the bar down in an arc toward your thighs.",
      "Squeeze lats hard at the bottom and control the stretch back overhead."
    ],
    tips: "Think about pushing your hands down and back rather than bending your elbows."
  },

  // UPPER LEGS (7)
  {
    code: "EX-009",
    name: "Barbell Back Squat",
    bodyPart: "upper legs",
    target: "quadriceps",
    secondaryMuscles: ["glutes", "hamstrings", "core"],
    equipment: "barbell",
    category: "strength",
    instructions: [
      "Rest the barbell securely across your upper traps and unrack with a braced core.",
      "Set feet shoulder-width apart with toes turned slightly outward.",
      "Break at the hips and knees simultaneously, descending until thighs are at least parallel.",
      "Drive evenly through mid-foot to stand back up powerfully."
    ],
    tips: "Keep knees tracking in line with your toes throughout the descent and drive."
  },
  {
    code: "EX-010",
    name: "45-Degree Leg Press",
    bodyPart: "upper legs",
    target: "quadriceps",
    secondaryMuscles: ["glutes", "hamstrings"],
    equipment: "machine",
    category: "hypertrophy",
    instructions: [
      "Place feet shoulder-width apart midway on the sled platform.",
      "Release the safety catches and lower the sled until knees approach 90 degrees.",
      "Press through full feet back up without locking out knees aggressively.",
      "Re-engage safeties firmly when the set is complete."
    ],
    tips: "Never let your lower back peel off the backrest pad at the bottom."
  },
  {
    code: "EX-011",
    name: "Romanian Dumbbell Deadlift",
    bodyPart: "upper legs",
    target: "hamstrings",
    secondaryMuscles: ["glutes", "erector spinae"],
    equipment: "dumbbell",
    category: "hypertrophy",
    instructions: [
      "Stand tall holding dumbbells in front of your thighs with a soft knee bend.",
      "Push your hips straight back while sliding the dumbbells down close to your legs.",
      "Stop just below knee height when you feel maximum hamstring tension.",
      "Drive hips forward to stand upright and squeeze glutes."
    ],
    tips: "Think of closing a car door behind you with your hips."
  },
  {
    code: "EX-012",
    name: "Walking Dumbbell Lunges",
    bodyPart: "upper legs",
    target: "glutes",
    secondaryMuscles: ["quadriceps", "hamstrings", "calves"],
    equipment: "dumbbell",
    category: "functional",
    instructions: [
      "Hold dumbbells at your sides and step forward into a controlled stride.",
      "Lower your back knee until both knees form roughly 90-degree angles.",
      "Push through the front heel to step directly into the next stride.",
      "Keep torso tall and core braced throughout."
    ],
    tips: "Take slightly longer strides to emphasize glutes over quads."
  },
  {
    code: "EX-033",
    name: "Seated Leg Extension",
    bodyPart: "upper legs",
    target: "quadriceps",
    secondaryMuscles: [],
    equipment: "machine",
    category: "isolation",
    instructions: [
      "Align your knee joint with the machine pivot and set the shin pad above your ankles.",
      "Extend your legs smoothly to full quad contraction and hold 1 second.",
      "Lower slowly over a 2-second negative without dropping the stack."
    ],
    tips: "Grip the side handles firmly to keep hips anchored to the seat."
  },
  {
    code: "EX-034",
    name: "Lying Leg Curl",
    bodyPart: "upper legs",
    target: "hamstrings",
    secondaryMuscles: ["calves"],
    equipment: "machine",
    category: "isolation",
    instructions: [
      "Lie face down with the roller pad positioned just above your heels.",
      "Curl your heels smoothly toward your glutes while keeping hips pressed into the bench.",
      "Lower under strict control to full extension."
    ],
    tips: "Do not lift your hips off the pad as the weight gets heavy."
  },
  {
    code: "EX-035",
    name: "Dumbbell Goblet Squat",
    bodyPart: "upper legs",
    target: "quadriceps",
    secondaryMuscles: ["glutes", "core"],
    equipment: "dumbbell",
    category: "functional",
    instructions: [
      "Cup one heavy dumbbell vertically against your upper chest with elbows tucked in.",
      "Squat deep between your knees while keeping torso upright.",
      "Drive up through full feet and repeat."
    ],
    tips: "Excellent warm-up movement or beginner squat pattern."
  },

  // LOWER LEGS (3)
  {
    code: "EX-013",
    name: "Standing Calf Raises",
    bodyPart: "lower legs",
    target: "gastrocnemius",
    secondaryMuscles: ["soleus"],
    equipment: "machine",
    category: "isolation",
    instructions: [
      "Stand with the balls of your feet on the raised edge and heels hanging free.",
      "Lower heels slowly for a full 2-second stretch at the bottom.",
      "Press up as high as possible onto your big toes and pause for 1 second.",
      "Repeat with slow controlled tempo."
    ],
    tips: "Avoid bouncing at the bottom; pause cleanly on every rep."
  },
  {
    code: "EX-036",
    name: "Seated Calf Raise",
    bodyPart: "lower legs",
    target: "soleus",
    secondaryMuscles: ["gastrocnemius"],
    equipment: "machine",
    category: "isolation",
    instructions: [
      "Sit with the pad resting securely above your knees and balls of feet on the block.",
      "Release the support handle and drop heels into a deep stretch.",
      "Drive up onto toes and hold peak contraction for 1 second."
    ],
    tips: "Targets the deeper soleus muscle when knees are bent at 90 degrees."
  },
  {
    code: "EX-037",
    name: "Single-Leg Dumbbell Calf Raise",
    bodyPart: "lower legs",
    target: "gastrocnemius",
    secondaryMuscles: ["soleus"],
    equipment: "dumbbell",
    category: "isolation",
    instructions: [
      "Stand on one foot on a step holding a dumbbell on the same side.",
      "Use your free hand on a rack for light balance and dip heel fully down.",
      "Press up tall onto the ball of your foot and control the descent."
    ],
    tips: "Great for fixing left-to-right calf strength imbalances."
  },

  // SHOULDERS (6)
  {
    code: "EX-014",
    name: "Overhead Barbell Press",
    bodyPart: "shoulders",
    target: "anterior deltoids",
    secondaryMuscles: ["lateral deltoids", "triceps", "upper chest", "core"],
    equipment: "barbell",
    category: "strength",
    instructions: [
      "Unrack the barbell at upper-chest height with hands just outside shoulders.",
      "Squeeze glutes and brace abs before pressing the bar straight overhead.",
      "Move your head slightly back as the bar passes your face, then push head through at the top.",
      "Lower slowly back to collarbone contact."
    ],
    tips: "Keep forearms vertical when viewed from the front."
  },
  {
    code: "EX-015",
    name: "Dumbbell Lateral Raises",
    bodyPart: "shoulders",
    target: "lateral deltoids",
    secondaryMuscles: ["traps"],
    equipment: "dumbbell",
    category: "isolation",
    instructions: [
      "Stand tall holding light-to-moderate dumbbells at your sides.",
      "Raise arms out to the sides in a slight forward plane (scapular plane) to shoulder height.",
      "Pause briefly at parallel while keeping traps relaxed.",
      "Lower over a smooth 2-second eccentric."
    ],
    tips: "Lead with your elbows rather than swinging your torso."
  },
  {
    code: "EX-016",
    name: "Rope Face Pulls",
    bodyPart: "shoulders",
    target: "rear deltoids",
    secondaryMuscles: ["rhomboids", "external rotators", "middle traps"],
    equipment: "cable",
    category: "hypertrophy",
    instructions: [
      "Set a rope attachment at upper-chest or eye height and step back to create tension.",
      "Pull the rope handles apart toward your forehead/ears while driving elbows high.",
      "Hold the external-rotation squeeze for 1 second.",
      "Return smoothly to full extension."
    ],
    tips: "Essential for healthy shoulders and balanced posture."
  },
  {
    code: "EX-038",
    name: "Seated Dumbbell Shoulder Press",
    bodyPart: "shoulders",
    target: "anterior deltoids",
    secondaryMuscles: ["lateral deltoids", "triceps"],
    equipment: "dumbbell",
    category: "hypertrophy",
    instructions: [
      "Sit upright against a slightly angled 80-degree bench with dumbbells at ear level.",
      "Press both dumbbells smoothly overhead without touching at the top.",
      "Lower down under control until dumbbells reach shoulder level."
    ],
    tips: "Keep elbows slightly tucked forward rather than flared straight sideways."
  },
  {
    code: "EX-039",
    name: "Single-Arm Cable Lateral Raise",
    bodyPart: "shoulders",
    target: "lateral deltoids",
    secondaryMuscles: ["supraspinatus"],
    equipment: "cable",
    category: "isolation",
    instructions: [
      "Set a cable pulley to wrist height and stand sideways holding the D-handle.",
      "Sweep your working arm out to shoulder height keeping constant cable tension.",
      "Lower slowly back to the starting line."
    ],
    tips: "Provides smoother resistance at the bottom than free-weight dumbbells."
  },
  {
    code: "EX-040",
    name: "Reverse Pec Deck Rear Delt Fly",
    bodyPart: "shoulders",
    target: "rear deltoids",
    secondaryMuscles: ["rhomboids", "middle traps"],
    equipment: "machine",
    category: "isolation",
    instructions: [
      "Face the pec deck pad with chest pressed lightly against it and arms extended forward.",
      "Sweep arms backward in a wide arc until aligned with your torso.",
      "Return slowly without letting the weight stack touch."
    ],
    tips: "Focus on sweeping outward rather than pinching shoulder blades too early."
  },

  // UPPER ARMS (7)
  {
    code: "EX-017",
    name: "EZ-Bar Bicep Curls",
    bodyPart: "upper arms",
    target: "biceps brachii",
    secondaryMuscles: ["brachialis", "forearms"],
    equipment: "barbell",
    category: "isolation",
    instructions: [
      "Grip the inner angled contours of the EZ-bar or straight barbell with elbows pinned by your ribs.",
      "Curl the bar smoothly up toward chest height without swinging your hips.",
      "Squeeze the biceps firmly at the top.",
      "Lower under control until arms are fully extended."
    ],
    tips: "Keep wrists neutral and avoid flaring elbows forward excessively."
  },
  {
    code: "EX-018",
    name: "Hammer Dumbbell Curls",
    bodyPart: "upper arms",
    target: "brachialis",
    secondaryMuscles: ["biceps brachii", "brachioradialis"],
    equipment: "dumbbell",
    category: "isolation",
    instructions: [
      "Hold dumbbells with neutral palms facing your torso.",
      "Curl both or alternating dumbbells up while maintaining the neutral grip.",
      "Pause briefly at shoulder height.",
      "Lower slowly with zero torso sway."
    ],
    tips: "Great for building thick forearms and upper-arm fullness."
  },
  {
    code: "EX-019",
    name: "Rope Tricep Pushdowns",
    bodyPart: "upper arms",
    target: "triceps brachii",
    secondaryMuscles: ["forearms"],
    equipment: "cable",
    category: "isolation",
    instructions: [
      "Grip the rope ends on a high pulley with elbows locked close to your sides.",
      "Push down and flare the rope apart at the bottom for full lockout.",
      "Keep upper arms completely stationary.",
      "Return smoothly until forearms pass parallel."
    ],
    tips: "Avoid leaning over the rope with body weight."
  },
  {
    code: "EX-020",
    name: "Overhead Dumbbell Tricep Extension",
    bodyPart: "upper arms",
    target: "triceps long head",
    secondaryMuscles: ["anconeus"],
    equipment: "dumbbell",
    category: "isolation",
    instructions: [
      "Sit upright and hold one dumbbell overhead with both hands cupping the top plate.",
      "Lower the dumbbell slowly behind your head while keeping elbows pointed upward.",
      "Feel a deep stretch in the long head of the triceps.",
      "Extend back to full overhead lockout."
    ],
    tips: "Keep ribs tucked down so your lower back does not hyperextend."
  },
  {
    code: "EX-041",
    name: "Incline Dumbbell Curl",
    bodyPart: "upper arms",
    target: "biceps brachii",
    secondaryMuscles: ["brachialis"],
    equipment: "dumbbell",
    category: "isolation",
    instructions: [
      "Sit back on a 45-degree incline bench letting arms hang straight behind your torso.",
      "Curl both dumbbells up with palms turned forward while keeping elbows back.",
      "Lower smoothly to a full stretch at the bottom."
    ],
    tips: "Stretches the bicep long head under tension for superior arm growth."
  },
  {
    code: "EX-042",
    name: "Close-Grip Barbell Bench Press",
    bodyPart: "upper arms",
    target: "triceps brachii",
    secondaryMuscles: ["pectorals", "anterior deltoids"],
    equipment: "barbell",
    category: "strength",
    instructions: [
      "Grip the barbell shoulder-width apart on a flat bench.",
      "Lower the bar toward your lower chest while keeping elbows tucked tightly at your sides.",
      "Press straight up powerfully focusing on triceps lockout."
    ],
    tips: "Do not bring hands closer than shoulder width to protect wrists."
  },
  {
    code: "EX-043",
    name: "Parallel Bar Tricep Dips",
    bodyPart: "upper arms",
    target: "triceps brachii",
    secondaryMuscles: ["lower pectorals", "anterior deltoids"],
    equipment: "bodyweight",
    category: "calisthenics",
    instructions: [
      "Support yourself atop parallel dip bars with torso upright and legs crossed.",
      "Lower until upper arms are parallel to the floor.",
      "Press cleanly back to full arm lockout."
    ],
    tips: "Stay relatively upright to keep tension primarily on triceps."
  },

  // CORE (6)
  {
    code: "EX-021",
    name: "Hanging Leg Raises",
    bodyPart: "core",
    target: "lower rectus abdominis",
    secondaryMuscles: ["hip flexors", "obliques", "forearms"],
    equipment: "bodyweight",
    category: "calisthenics",
    instructions: [
      "Hang from a pull-up bar with a firm shoulder-width grip and engaged lats.",
      "Curl your pelvis upward and raise straight or bent legs toward bar height.",
      "Pause briefly at the top without swinging.",
      "Lower legs slowly back to dead hang."
    ],
    tips: "Tilt your pelvis upward at the top rather than just swinging legs."
  },
  {
    code: "EX-022",
    name: "Weighted Cable Crunches",
    bodyPart: "core",
    target: "rectus abdominis",
    secondaryMuscles: ["obliques"],
    equipment: "cable",
    category: "hypertrophy",
    instructions: [
      "Kneel below a high cable pulley holding the rope ends beside your temples.",
      "Lock your hips stationary and flex your spine downward, curling ribs toward pelvis.",
      "Exhale forcefully at the bottom contraction.",
      "Return upward slowly while keeping tension on the abs."
    ],
    tips: "Do not hinge back and forth at the hips; curl purely through the spine."
  },
  {
    code: "EX-023",
    name: "Forearm Plank Hold",
    bodyPart: "core",
    target: "transverse abdominis",
    secondaryMuscles: ["rectus abdominis", "glutes", "shoulders"],
    equipment: "bodyweight",
    category: "stability",
    instructions: [
      "Rest on forearms and toes with elbows stacked directly beneath shoulders.",
      "Brace your core, squeeze glutes, and keep neck neutral looking at the floor.",
      "Hold steady breathing calmly for the prescribed time."
    ],
    tips: "Pull elbows mentally toward your toes to fire up deep core tension."
  },
  {
    code: "EX-044",
    name: "Cable Woodchoppers",
    bodyPart: "core",
    target: "obliques",
    secondaryMuscles: ["rectus abdominis", "shoulders"],
    equipment: "cable",
    category: "functional",
    instructions: [
      "Set a single cable handle at shoulder height and stand sideways with arms extended.",
      "Rotate torso diagonally across your body while pivoting the back foot slightly.",
      "Control the return back toward the pulley."
    ],
    tips: "Drive rotation from your core rather than bending your arms."
  },
  {
    code: "EX-045",
    name: "Ab Wheel Rollouts",
    bodyPart: "core",
    target: "rectus abdominis",
    secondaryMuscles: ["transverse abdominis", "lats", "shoulders"],
    equipment: "bodyweight",
    category: "strength",
    instructions: [
      "Kneel on a mat gripping an ab wheel beneath your shoulders with glutes squeezed.",
      "Roll forward slowly as far as your lower back stays completely neutral.",
      "Pull back using your abs and lats to the starting position."
    ],
    tips: "Keep hips tucked slightly under before rolling out."
  },
  {
    code: "EX-046",
    name: "Machine Seated Ab Crunch",
    bodyPart: "core",
    target: "rectus abdominis",
    secondaryMuscles: ["obliques"],
    equipment: "machine",
    category: "hypertrophy",
    instructions: [
      "Sit upright, grip the upper handles, and brace feet under the lower pads.",
      "Curl your ribcage toward your pelvis in a smooth controlled crunch.",
      "Hold 1 second and return steadily."
    ],
    tips: "Great for adding progressive resistance directly to abdominal training."
  },

  // CARDIO (4)
  {
    code: "EX-024",
    name: "Battle Rope HIIT Waves",
    bodyPart: "cardio",
    target: "cardiovascular system",
    secondaryMuscles: ["shoulders", "core", "forearms", "quads"],
    equipment: "bodyweight",
    category: "conditioning",
    instructions: [
      "Drop into an athletic quarter-squat holding one rope end in each hand.",
      "Alternate arms rapidly to drive continuous waves all the way to the anchor.",
      "Maintain rhythmic breathing for 20-30 second work intervals."
    ],
    tips: "Stay low in your hips so your core absorbs the force."
  },
  {
    code: "EX-025",
    name: "Incline Treadmill Power Walk",
    bodyPart: "cardio",
    target: "aerobic endurance",
    secondaryMuscles: ["glutes", "calves", "hamstrings"],
    equipment: "machine",
    category: "conditioning",
    instructions: [
      "Set treadmill incline to 8-12% and walking speed to 4.5-5.5 km/h.",
      "Walk upright without holding onto the front console rails.",
      "Maintain steady nasal/controlled breathing for 20-30 minutes."
    ],
    tips: "Hands-free walking maximizes calorie burn and glute engagement."
  },
  {
    code: "EX-047",
    name: "Stationary Spin Bike Sprints",
    bodyPart: "cardio",
    target: "cardiovascular system",
    secondaryMuscles: ["quadriceps", "hamstrings", "calves"],
    equipment: "machine",
    category: "conditioning",
    instructions: [
      "Adjust saddle to hip height and set moderate resistance.",
      "Sprint at maximum cadence for 20 seconds followed by 40 seconds easy spin.",
      "Complete 8-12 rounds keeping posture relaxed."
    ],
    tips: "Drive through both the push and pull phase of the pedal stroke."
  },
  {
    code: "EX-048",
    name: "Burpee Conditioning Intervals",
    bodyPart: "cardio",
    target: "full body conditioning",
    secondaryMuscles: ["chest", "quads", "shoulders", "core"],
    equipment: "bodyweight",
    category: "conditioning",
    instructions: [
      "Drop from standing into a crisp plank/push-up position.",
      "Snap feet back beneath your hips and jump upright with hands overhead.",
      "Keep a steady pace across 30-45 second intervals."
    ],
    tips: "Step back instead of jumping if protecting knees or lower back."
  }
];
