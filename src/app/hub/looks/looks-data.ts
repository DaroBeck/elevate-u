export const looks = [
  { id: "desk", name: "The Study Desk", place: "My desk", action: "Add to desk", planner: "This week", icon: "desk", swatches: ["#211e3b","#f8efe2","#a896ce"], description: "ElevateU’s navy and lilac, with a warmer workspace. Subject folders sit on your desk." },
  { id: "original", name: "Original ElevateU", place: "My subjects", action: "Add subject", planner: "Study plan", icon: "spark", swatches: ["#080b32","#222655","#79a3fb"], description: "Familiar navy, blue and soft gradients. Keep the site focused on studying without a theme." },
  { id: "notebook", name: "The Revision Notebook", place: "My subjects", action: "Add a tab", planner: "This week", icon: "notebook", swatches: ["#fbf5e6","#d9e6f4","#8f739d"], description: "Ruled paper, illustrated tabs and raised cards. Closest to the notebook preview." },
  { id: "academia", name: "The Reading Room", place: "My shelf", action: "Add to shelf", planner: "Weekly appointments", icon: "lamp", swatches: ["#241d1c","#4f3934","#cbad7d"], description: "Dark academia: burgundy, warm brass and serif type. A study room after hours." },
  { id: "library", name: "The Open Library", place: "My library", action: "Add to library", planner: "This week", icon: "library", swatches: ["#f4ebda","#396760","#b55443"], description: "Sunlit library cards, book covers and catalogue labels. Subjects feel collected, not gamified." },
  { id: "greenhouse", name: "The Greenhouse", place: "My subjects", action: "Add subject", planner: "This week", icon: "leaf", swatches: ["#e8f0e6","#2d6551","#deb788"], description: "Sage, terracotta and soft curves. Canopy and the Garden feel at home without taking over the Hub." },
  { id: "blueprint", name: "Blueprint Studio", place: "My projects", action: "Add a subject", planner: "Weekly schedule", icon: "ruler", swatches: ["#e8f3fc","#155778","#236e94"], description: "Graph paper, numbered course files and crisp edges. More design studio than school notebook." },
  { id: "common", name: "The Common Room", place: "My pinboard", action: "Pin a subject", planner: "This week", icon: "pin", swatches: ["#f7e8db","#315b67","#eaab9f"], description: "A soft retro pinboard with colourful cards. A playful option without points or rewards." },
  { id: "elevate-desk", name: "The ElevateU Desk", place: "My desk", action: "Add to desk", planner: "This week", icon: "desk", swatches: ["#000030","#4b46d6","#ea8ca8","#dccdb2"], description: "The Study Desk’s folders, the Notebook’s ruled paper and the Library’s book spines, in ElevateU’s own colours." },
  { id: "ring-binder", name: "The Ring Binder", place: "My binder", action: "Add a divider", planner: "Weekly planner", icon: "notebook", swatches: ["#eee9f6","#534171","#f1c5b9"], description: "A ring-bound planner with a lavender cover and coloured subject dividers. The most tactile of the new looks." },
  { id: "study-shelf", name: "The Study Shelf", place: "My shelf", action: "Add to shelf", planner: "This week", icon: "library", swatches: ["#f5ede2","#4b505c","#857668"], description: "A quieter library: cream paper, slate labels and subjects lined up like slim books." },
] as const;
export type Look = (typeof looks)[number];

export const initialSubjects = [
  { id: "bio", name: "Biology", meta: "A Level · OCR A", next: "Cell structure", type: "science" },
  { id: "chem", name: "Chemistry", meta: "A Level · Edexcel", next: "Mass spectrometry", type: "chemistry" },
  { id: "math", name: "Additional Maths", meta: "FSMQ · OCR", next: "Algebraic fractions", type: "maths" },
] as const;

export const extraSubjects = [
  { id: "eng", name: "English Literature", meta: "GCSE · AQA", next: "Macbeth", type: "writing" },
  { id: "hist", name: "History", meta: "GCSE · Edexcel", next: "Medicine through time", type: "writing" },
  { id: "cs", name: "Computer Science", meta: "GCSE · OCR", next: "Systems architecture", type: "maths" },
] as const;

export const demoWeek = [
  ["Mon", "14", "Algebraic fractions", "maths"], ["Tue", "15", "", ""],
  ["Wed", "16", "Cell structure", "science"], ["Thu", "17", "Mass spectrometry", "chemistry"],
  ["Fri", "18", "", ""], ["Sat", "19", "Biology paper", "science"], ["Sun", "20", "", ""],
] as const;
