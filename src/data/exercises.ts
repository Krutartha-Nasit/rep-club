export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Legs'
  | 'Core'
  | 'Cardio';

export type EquipmentType =
  | 'Barbell'
  | 'Dumbbell'
  | 'Cable'
  | 'Machine'
  | 'Bodyweight'
  | 'Kettlebell';

export interface ExerciseItem {
  id: string;
  name: string;
  muscle: MuscleGroup;
  secondaryMuscles: string[];
  equipment: EquipmentType;
  category: 'Compound' | 'Isolation' | 'Conditioning';
  defaultRestSec: number;
  cues: string[];
  mistakes: string[];
  swaps: string[];
}

export const EXERCISE_LIBRARY: ExerciseItem[] = [
  // ================= CHEST =================
  {
    id: 'barbell-bench-press',
    name: 'Barbell Bench Press',
    muscle: 'Chest',
    secondaryMuscles: ['Front Delts', 'Triceps'],
    equipment: 'Barbell',
    category: 'Compound',
    defaultRestSec: 180,
    cues: [
      'Retract shoulder blades into the bench and keep a slight natural lower-back arch.',
      'Lower the bar under control to mid-chest/nipple line with elbows tucked ~45°.',
      'Drive feet into the floor and press up and slightly back toward eye level.'
    ],
    mistakes: [
      'Flaring elbows out at 90° (puts stress on shoulder joint).',
      'Bouncing the bar off the sternum or lifting hips off the bench.'
    ],
    swaps: ['Incline Dumbbell Press', 'Machine Chest Press', 'Weighted Dips']
  },
  {
    id: 'incline-dumbbell-press',
    name: 'Incline Dumbbell Press',
    muscle: 'Chest',
    secondaryMuscles: ['Upper Chest', 'Front Delts', 'Triceps'],
    equipment: 'Dumbbell',
    category: 'Compound',
    defaultRestSec: 150,
    cues: [
      'Set bench angle to 30°–45° (avoid overly steep angles that turn it into a shoulder press).',
      'Lower dumbbells deep until elbows drop slightly below torso level for a full upper-pec stretch.',
      'Press dumbbells up in a slight arc without clanking them together at the top.'
    ],
    mistakes: [
      'Setting the bench at 60°+, shifting tension onto front delts.',
      'Cutting the bottom range of motion short.'
    ],
    swaps: ['Barbell Bench Press', 'Incline Smith Machine Press', 'Low-to-High Cable Fly']
  },
  {
    id: 'cable-chest-fly',
    name: 'Seated or Standing Cable Fly',
    muscle: 'Chest',
    secondaryMuscles: ['Front Delts'],
    equipment: 'Cable',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Take one step forward with a staggered stance and keep a soft, locked bend in the elbows.',
      'Let handles pull arms wide until you feel a deep stretch across the pecs.',
      'Bring wrists together in front of your sternum and squeeze hard for 1 full second.'
    ],
    mistakes: [
      'Turning the fly into a press by bending and straightening the elbows.',
      'Using momentum by swinging the torso forward.'
    ],
    swaps: ['Pec Deck Machine', 'Dumbbell Flat Fly']
  },
  {
    id: 'weighted-dips',
    name: 'Chest-Focused Parallel Bar Dips',
    muscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Front Delts'],
    equipment: 'Bodyweight',
    category: 'Compound',
    defaultRestSec: 150,
    cues: [
      'Lean torso forward ~20°–30° and allow elbows to flare slightly outward.',
      'Descend smoothly until upper arms are parallel to the floor or slightly below.',
      'Press back up without locking out aggressively at the top.'
    ],
    mistakes: [
      'Staying completely upright (shifts load mostly to triceps).',
      'Dropping too fast into the bottom stretch.'
    ],
    swaps: ['Decline Dumbbell Press', 'Machine Chest Press']
  },

  // ================= BACK =================
  {
    id: 'conventional-deadlift',
    name: 'Conventional Barbell Deadlift',
    muscle: 'Back',
    secondaryMuscles: ['Hamstrings', 'Glutes', 'Forearms', 'Core'],
    equipment: 'Barbell',
    category: 'Compound',
    defaultRestSec: 210,
    cues: [
      'Stand with mid-foot directly under the bar; grip just outside shins.',
      'Brace core hard, pull slack out of the bar ("protect your armpits"), and flatten your back.',
      'Push the floor away with legs first, then drive hips through once bar passes knees.'
    ],
    mistakes: [
      'Jerking the bar off the floor with rounded lumbar spine.',
      'Squatting the hips too low or hyperextending backward at lockout.'
    ],
    swaps: ['Romanian Deadlift (RDL)', 'Trap Bar Deadlift', 'Barbell Bent-Over Row']
  },
  {
    id: 'lat-pulldown',
    name: 'Wide-Grip Lat Pulldown',
    muscle: 'Back',
    secondaryMuscles: ['Biceps', 'Rear Delts', 'Teres Major'],
    equipment: 'Cable',
    category: 'Compound',
    defaultRestSec: 120,
    cues: [
      'Grip slightly wider than shoulder width and lock thighs firmly under the pad.',
      'Depress shoulders first, then drive elbows down toward your hip pockets to upper chest.',
      'Control the eccentric all the way up until lats are fully stretched overhead.'
    ],
    mistakes: [
      'Leaning back 45° and turning it into a horizontal row.',
      'Pulling the bar behind the neck.'
    ],
    swaps: ['Weighted Pull-Ups', 'Single-Arm Cable Pulldown', 'Chest-Supported Row']
  },
  {
    id: 'chest-supported-row',
    name: 'Chest-Supported Dumbbell / Machine Row',
    muscle: 'Back',
    secondaryMuscles: ['Rhomboids', 'Rear Delts', 'Biceps'],
    equipment: 'Dumbbell',
    category: 'Compound',
    defaultRestSec: 120,
    cues: [
      'Plant chest firmly against an incline bench (30°–45°) to eliminate lower-back momentum.',
      'Pull dumbbells back toward your hip line, driving elbows past your torso.',
      'Pause briefly at peak contraction and let shoulder blades protract fully at the bottom.'
    ],
    mistakes: [
      'Shrugging shoulders up toward your ears.',
      'Lifting chest off the pad to heave heavy weights.'
    ],
    swaps: ['Seated Cable Row', 'Barbell Bent-Over Row', 'Single-Arm Dumbbell Row']
  },
  {
    id: 'seated-cable-row',
    name: 'Seated Neutral-Grip Cable Row',
    muscle: 'Back',
    secondaryMuscles: ['Lats', 'Rhomboids', 'Biceps'],
    equipment: 'Cable',
    category: 'Compound',
    defaultRestSec: 120,
    cues: [
      'Keep torso tall with a slight knee bend and brace your abs.',
      'Pull the V-bar handle into your lower abdomen/navel while squeezing shoulder blades together.',
      'Extend arms fully forward on the return without rounding your lower back.'
    ],
    mistakes: [
      'Rocking back and forth like a rowing boat.',
      'Pulling high into the chest with flared elbows.'
    ],
    swaps: ['Chest-Supported Row', 'T-Bar Row']
  },

  // ================= SHOULDERS =================
  {
    id: 'overhead-barbell-press',
    name: 'Standing Overhead Barbell Press (OHP)',
    muscle: 'Shoulders',
    secondaryMuscles: ['Triceps', 'Upper Chest', 'Core'],
    equipment: 'Barbell',
    category: 'Compound',
    defaultRestSec: 150,
    cues: [
      'Grip just outside shoulders, squeeze glutes and abs hard so ribs stay stacked over pelvis.',
      'Move chin slightly back as you press the bar vertically in a straight line.',
      'Push head "through the window" at lockout so biceps align with ears.'
    ],
    mistakes: [
      'Overarching the lower back to turn it into an incline bench press.',
      'Pressing the bar out in front of your face instead of straight up.'
    ],
    swaps: ['Seated Dumbbell Shoulder Press', 'Machine Shoulder Press']
  },
  {
    id: 'dumbbell-lateral-raise',
    name: 'Dumbbell Lateral Raise',
    muscle: 'Shoulders',
    secondaryMuscles: ['Upper Traps'],
    equipment: 'Dumbbell',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Hinge slightly forward (~10°) and raise dumbbells out in the scapular plane (30° forward of torso).',
      'Lead with your elbows and wrists—imagine pouring water out of two pitchers softly.',
      'Stop at shoulder height and lower over a controlled 2-second count.'
    ],
    mistakes: [
      'Swinging hips to launch heavy dumbbells up.',
      'Shrugging traps before the arm even starts moving.'
    ],
    swaps: ['Cable Lateral Raise', 'Machine Lateral Raise']
  },
  {
    id: 'rear-delt-cable-fly',
    name: 'Reverse Cable / Pec Deck Rear Delt Fly',
    muscle: 'Shoulders',
    secondaryMuscles: ['Rhomboids', 'Mid Traps'],
    equipment: 'Cable',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Set cables at shoulder height and grab opposite handles without attachments.',
      'Sweep arms wide and back in an arc while keeping shoulder blades neutral (do not pinch them hard).',
      'Hold peak rear-delt contraction for 1 second before returning slowly.'
    ],
    mistakes: [
      'Pinching shoulder blades together aggressively (takes tension off rear delts onto traps).',
      'Bending elbows excessively.'
    ],
    swaps: ['Incline Bench Rear Delt Dumbbell Raise', 'Face Pulls']
  },

  // ================= BICEPS =================
  {
    id: 'incline-dumbbell-curl',
    name: 'Incline Dumbbell Curl',
    muscle: 'Biceps',
    secondaryMuscles: ['Brachialis', 'Forearms'],
    equipment: 'Dumbbell',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Set bench to 45°–60° and let arms hang straight down behind your torso for a loaded long-head stretch.',
      'Keep upper arms pinned perpendicular to the floor as you curl and supinate pinky-up.',
      'Lower all the way down until triceps flex slightly at the bottom of every rep.'
    ],
    mistakes: [
      'Swinging elbows forward as the weight gets heavy.',
      'Rushing through the stretched bottom half of the rep.'
    ],
    swaps: ['Bayesian Cable Curl', 'EZ-Bar Preacher Curl']
  },
  {
    id: 'hammer-curl',
    name: 'Dumbbell / Rope Hammer Curl',
    muscle: 'Biceps',
    secondaryMuscles: ['Brachialis', 'Brachioradialis'],
    equipment: 'Dumbbell',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Hold dumbbells with a neutral palms-facing-each-other grip throughout the entire rep.',
      'Keep elbows locked at your ribs and curl thumbs toward your front delts.',
      'Control the descent for 2 seconds without letting wrists curl inward.'
    ],
    mistakes: [
      'Using body sway to heave weights up.',
      'Cutting the bottom extension short.'
    ],
    swaps: ['Cable Rope Hammer Curl', 'Reverse EZ-Bar Curl']
  },
  {
    id: 'ez-bar-preacher-curl',
    name: 'EZ-Bar Preacher Curl',
    muscle: 'Biceps',
    secondaryMuscles: ['Brachialis'],
    equipment: 'Barbell',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Tuck armpits snugly over the top edge of the preacher pad so upper arms cannot move.',
      'Curl smoothly up until forearms are just shy of vertical (keeps tension constant).',
      'Lower slowly to 95% extension—avoid slamming elbows into hyperextension.'
    ],
    mistakes: [
      'Lifting hips or shoulders off the pad to cheat the bar up.',
      'Dropping the weight rapidly into the bottom.'
    ],
    swaps: ['Incline Dumbbell Curl', 'Machine Preacher Curl']
  },

  // ================= TRICEPS =================
  {
    id: 'overhead-cable-tricep-extension',
    name: 'Overhead Cable Rope Tricep Extension',
    muscle: 'Triceps',
    secondaryMuscles: ['Anconeus'],
    equipment: 'Cable',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Face away from a low/mid pulley in a split stance with elbows pointed forward and up.',
      'Let the rope pull forearms behind your head for a deep tricep long-head stretch.',
      'Extend elbows fully and spread the rope ends apart at lockout.'
    ],
    mistakes: [
      'Flaring elbows wide out to the sides.',
      'Arching the lower back instead of bracing the core.'
    ],
    swaps: ['EZ-Bar Skullcrushers', 'Single-Arm Dumbbell Overhead Extension']
  },
  {
    id: 'cable-tricep-pushdown',
    name: 'Cable Tricep Pushdown (Rope or Straight Bar)',
    muscle: 'Triceps',
    secondaryMuscles: ['Anconeus'],
    equipment: 'Cable',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Hinge slightly forward at the hips and pin upper arms tightly against your sides.',
      'Drive hands down until elbows lock out completely and flex triceps hard.',
      'Stop forearms at 90° on the way up so upper arms never drift forward.'
    ],
    mistakes: [
      'Letting elbows travel forward and backward like a lat pulldown.',
      'Leaning over the bar and pushing with chest/bodyweight.'
    ],
    swaps: ['Close-Grip Bench Press', 'Machine Tricep Dip']
  },

  // ================= LEGS =================
  {
    id: 'barbell-back-squat',
    name: 'Barbell Back Squat',
    muscle: 'Legs',
    secondaryMuscles: ['Quads', 'Glutes', 'Adductors', 'Core'],
    equipment: 'Barbell',
    category: 'Compound',
    defaultRestSec: 180,
    cues: [
      'Rest bar across upper traps/rear delts, take a 360° belly breath, and brace hard.',
      'Break at hips and knees simultaneously, tracking knees directly over your 2nd/3rd toes.',
      'Descend until hip crease drops below top of knee, then drive straight up.'
    ],
    mistakes: [
      'Knees caving inward (valgus) out of the bottom.',
      'Heels lifting off the floor or chest collapsing forward.'
    ],
    swaps: ['Hack Squat Machine', 'Leg Press', 'Bulgarian Split Squat']
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian Deadlift (RDL)',
    muscle: 'Legs',
    secondaryMuscles: ['Hamstrings', 'Glutes', 'Lower Back'],
    equipment: 'Barbell',
    category: 'Compound',
    defaultRestSec: 150,
    cues: [
      'Keep a soft, fixed 15° knee bend and shave the barbell/dumbbells right down your thighs.',
      'Push your hips straight back toward the wall behind you until hamstrings reach max tension.',
      'Drive hips forward to stand tall without hyperextending your lower back.'
    ],
    mistakes: [
      'Bending knees more as the bar passes them (turning it into a squat).',
      'Rounding the lower back just to touch the plates to the floor.'
    ],
    swaps: ['Dumbbell RDL', 'Seated Leg Curl', 'Lying Leg Curl']
  },
  {
    id: 'bulgarian-split-squat',
    name: 'Bulgarian Split Squat',
    muscle: 'Legs',
    secondaryMuscles: ['Quads', 'Glutes', 'Core'],
    equipment: 'Dumbbell',
    category: 'Compound',
    defaultRestSec: 120,
    cues: [
      'Place back laces lightly on a bench behind you; keep 85%+ of weight on the front foot.',
      'Lean torso slightly forward for glute emphasis or stay upright for quad focus.',
      'Drop back knee straight down toward the floor and drive up through mid-foot.'
    ],
    mistakes: [
      'Pushing off the back foot instead of driving with the front leg.',
      'Standing too narrow like a tightrope (widen stance slightly for balance).'
    ],
    swaps: ['Walking Dumbbell Lunges', 'Leg Press', 'Barbell Back Squat']
  },
  {
    id: 'leg-extension-curl-superset',
    name: 'Seated Leg Extension',
    muscle: 'Legs',
    secondaryMuscles: ['Rectus Femoris'],
    equipment: 'Machine',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Align your knee joint directly with the machine pivot axis and pull yourself down via side handles.',
      'Kick weight up smoothly, hold full knee lockout for 1 full second, and lower over 2–3 seconds.'
    ],
    mistakes: [
      'Kicking explosively with momentum and letting the stack slam down.',
      'Hips lifting off the seat at the top.'
    ],
    swaps: ['Sissy Squat', 'Goblet Squat']
  },
  {
    id: 'standing-calf-raise',
    name: 'Standing / Leg-Press Calf Raise',
    muscle: 'Legs',
    secondaryMuscles: ['Gastrocnemius', 'Soleus'],
    equipment: 'Machine',
    category: 'Isolation',
    defaultRestSec: 60,
    cues: [
      'Pause for 2 full seconds in the deep bottom stretch on every single rep to eliminate Achilles bounce.',
      'Drive straight up onto the ball of your big toe and hold peak contraction for 1 second.'
    ],
    mistakes: [
      'Bouncing rapidly up and down using tendon elasticity.',
      'Rolling ankles outward onto pinky toes.'
    ],
    swaps: ['Seated Calf Raise', 'Single-Leg Dumbbell Calf Raise']
  },

  // ================= CORE =================
  {
    id: 'hanging-leg-raise',
    name: 'Hanging Leg / Knee Raise',
    muscle: 'Core',
    secondaryMuscles: ['Hip Flexors', 'Forearms'],
    equipment: 'Bodyweight',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Engage lats slightly so you do not swing like a pendulum.',
      'Curl your pelvis upward toward your ribcage (posterior pelvic tilt) rather than just swinging legs.',
      'Lower legs slowly back to dead hang with zero swing.'
    ],
    mistakes: [
      'Using momentum to kick legs up while keeping lower back arched.',
      'Stopping at 90° without curling the pelvis.'
    ],
    swaps: ['Captain’s Chair Leg Raise', 'Decline Bench Reverse Crunch']
  },
  {
    id: 'cable-rope-crunch',
    name: 'Kneeling Cable Rope Crunch',
    muscle: 'Core',
    secondaryMuscles: ['Obliques'],
    equipment: 'Cable',
    category: 'Isolation',
    defaultRestSec: 75,
    cues: [
      'Lock rope handles beside your temples/ears and keep hips stationary over your knees.',
      'Round your thoracic spine downward—think "bring elbows toward your thighs/groin".',
      'Exhale hard at the bottom and uncurl slowly under tension.'
    ],
    mistakes: [
      'Sitting hips back onto heels (turns it into a hip hinge instead of spinal flexion).',
      'Pulling the rope down with your arms.'
    ],
    swaps: ['Ab Wheel Rollout', 'Weighted Decline Sit-Up']
  },
  {
    id: 'ab-wheel-rollout',
    name: 'Ab Wheel Rollout',
    muscle: 'Core',
    secondaryMuscles: ['Lats', 'Serratus', 'Shoulders'],
    equipment: 'Bodyweight',
    category: 'Compound',
    defaultRestSec: 90,
    cues: [
      'Tuck pelvis under ("hollow body" position) and squeeze glutes before rolling out.',
      'Extend arms overhead only as far as you can without your lower back sagging.',
      'Pull back up by contracting abs and lats together.'
    ],
    mistakes: [
      'Letting lower back hyperextend and sag toward the floor.',
      'Sitting hips back first before pulling arms in.'
    ],
    swaps: ['Plank Saw', 'Kneeling Cable Rope Crunch']
  },

  // ================= CARDIO / CONDITIONING =================
  {
    id: 'zone2-tempo-run',
    name: 'Outdoor / Treadmill Tempo or Zone 2 Run',
    muscle: 'Cardio',
    secondaryMuscles: ['Calves', 'Quads', 'Hamstrings', 'Heart'],
    equipment: 'Bodyweight',
    category: 'Conditioning',
    defaultRestSec: 60,
    cues: [
      'Maintain quick, light cadence (~170–180 spm) with mid-foot landing directly underneath your hips.',
      'Keep shoulders relaxed and arms swinging forward-back (not crossing midline).',
      'Zone 2: conversational nasal-breath pace; Tempo: comfortably hard 7.5/10 effort.'
    ],
    mistakes: [
      'Overstriding with heavy heel strikes out in front of your center of mass.',
      'Starting too fast in the first kilometer.'
    ],
    swaps: ['Incline Treadmill Walk (12% / 5 km/h)', 'Rowing Ergometer Intervals']
  },
  {
    id: 'kettlebell-swing',
    name: 'Russian Kettlebell Swing',
    muscle: 'Cardio',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Core', 'Back'],
    equipment: 'Kettlebell',
    category: 'Conditioning',
    defaultRestSec: 75,
    cues: [
      'Hike the kettlebell high between your inner thighs like a football snap.',
      'Snap hips forward explosively to float the bell to chest height—arms act purely as ropes.',
      'Wait until the bell nearly hits your groin before hinging back for the next rep.'
    ],
    mistakes: [
      'Squatting down instead of hinging hips back.',
      'Lifting the bell with your front delts.'
    ],
    swaps: ['Battle Ropes', 'Assault Bike Sprints']
  }
];