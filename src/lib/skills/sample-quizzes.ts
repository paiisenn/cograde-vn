import type { QuizQuestion, SkillType } from "@/lib/skills/ielts-scoring";

export interface SampleSkillQuiz {
  id: string;
  skill: SkillType;
  title: string;
  timeLimitMinutes: number;
  passageText: string;
  audioUrl: string | null;
  questions: QuizQuestion[];
}

/**
 * 4 Curated Original IELTS Reading & Listening Practice Sets (0 copyright risk).
 * Teachers can pick any set in 1 click to assign immediately or customize.
 */
export const SAMPLE_SKILL_QUIZZES: SampleSkillQuiz[] = [
  {
    id: "read-urban-forests",
    skill: "READING",
    title: "Reading Mini-Test: Urban Micro-Forests",
    timeLimitMinutes: 15,
    audioUrl: null,
    passageText: `Urban Micro-Forests and City Cooling

In densely populated cities, concrete roads and glass towers absorb solar radiation throughout the day and release it slowly at night, creating what climatologists call the urban heat island effect. Summer nighttime temperatures in major Asian and European metropolises can remain up to four degrees Celsius warmer than surrounding rural areas.

Over the past decade, urban planners have increasingly turned to "micro-forests"—compact plots of native trees planted densely on areas as small as a tennis court. Originally pioneered by Japanese botanist Akira Miyawaki, this method involves enriching the soil with organic compost and planting three to four local saplings per square meter. Because the young trees compete for sunlight, they grow up to ten times faster than conventional city parks and become self-sustaining within three years.

Recent field studies conducted across twelve European municipalities revealed that mature micro-forests can lower local air temperatures by 2.5 degrees Celsius during heatwaves while absorbing up to 30 times more carbon dioxide than an equivalent lawn. Beyond climate resilience, residents living within 300 meters of these green pockets report lower stress levels and greater neighborhood cohesion. Critics, however, caution that micro-forests require careful native species selection; planting invasive or thirsty species can strain municipal water supplies during dry seasons.`,
    questions: [
      {
        id: "q1",
        type: "TFNG",
        prompt:
          "Urban areas can stay as much as 4°C warmer at night than nearby rural regions.",
        options: ["TRUE", "FALSE", "NOT GIVEN"],
        correctAnswer: "TRUE",
        explanation:
          "Paragraph 1 states nighttime temperatures can remain up to four degrees Celsius warmer than surrounding rural areas.",
      },
      {
        id: "q2",
        type: "TFNG",
        prompt:
          "Micro-forests require at least the area of a football stadium to be effective.",
        options: ["TRUE", "FALSE", "NOT GIVEN"],
        correctAnswer: "FALSE",
        explanation:
          "Paragraph 2 specifies they can be planted on areas as small as a tennis court.",
      },
      {
        id: "q3",
        type: "TFNG",
        prompt:
          "Akira Miyawaki personally designed all twelve European municipal micro-forests.",
        options: ["TRUE", "FALSE", "NOT GIVEN"],
        correctAnswer: "NOT GIVEN",
        explanation:
          "The passage notes Miyawaki pioneered the method, not that he personally designed the European sites.",
      },
      {
        id: "q4",
        type: "FILL_BLANK",
        prompt:
          "Because young trees compete for sunlight, micro-forests become self-sustaining within ______ years. (ONE WORD OR NUMBER)",
        correctAnswer: "three|3",
        explanation:
          "Paragraph 2: 'become self-sustaining within three years.'",
      },
      {
        id: "q5",
        type: "MCQ",
        prompt: "What concern do critics raise about urban micro-forests?",
        options: [
          "A. They take too long to grow compared to lawns",
          "B. Choosing the wrong tree species can strain local water supplies",
          "C. Residents rarely visit compact green spaces",
          "D. They increase nighttime heat absorption",
        ],
        correctAnswer:
          "B. Choosing the wrong tree species can strain local water supplies",
        explanation:
          "Paragraph 3 warns that planting invasive or thirsty species can strain municipal water supplies.",
      },
    ],
  },
  {
    id: "read-sleep-memory",
    skill: "READING",
    title: "Reading Mini-Test: Sleep & Memory Consolidation",
    timeLimitMinutes: 15,
    audioUrl: null,
    passageText: `How Sleep Strengthens Human Memory

For centuries, sleep was dismissed as a passive state in which the brain simply powered down to conserve energy. Modern neuroimaging has completely overturned that view. While the body rests, the sleeping brain performs intensive maintenance, transferring fragile short-term memories stored in the hippocampus into durable long-term networks across the neocortex.

Neuroscientists distinguish between two primary phases of nightly rest: slow-wave sleep (SWS) and rapid eye movement (REM) sleep. During slow-wave sleep, which dominates the first half of the night, the brain replays newly learned facts and vocabulary—a process crucial for students preparing for language exams. Later in the night, REM sleep becomes longer and helps integrate emotional experiences and creative problem-solving.

Experiments at a Boston sleep laboratory demonstrated that volunteers who slept for eight hours after memorizing a list of unfamiliar words recalled 35 percent more items than participants who stayed awake for the same period. Notably, cramming through the night before a test severely disrupts slow-wave consolidation, meaning students often retain less information than those who study moderately and sleep well.`,
    questions: [
      {
        id: "q1",
        type: "TFNG",
        prompt:
          "Modern brain scans confirm that the brain shuts down completely during sleep.",
        options: ["TRUE", "FALSE", "NOT GIVEN"],
        correctAnswer: "FALSE",
        explanation:
          "Paragraph 1 states neuroimaging overturned that view and the sleeping brain performs intensive maintenance.",
      },
      {
        id: "q2",
        type: "FILL_BLANK",
        prompt:
          "Short-term memories are initially stored in the ______ before moving to the neocortex. (ONE WORD)",
        correctAnswer: "hippocampus",
        explanation:
          "Paragraph 1: 'transferring fragile short-term memories stored in the hippocampus...'",
      },
      {
        id: "q3",
        type: "MCQ",
        prompt: "Which sleep phase is especially important for learning new vocabulary?",
        options: [
          "A. Rapid Eye Movement (REM) sleep",
          "B. Slow-wave sleep (SWS)",
          "C. Daytime micro-naps only",
          "D. Wakeful rest",
        ],
        correctAnswer: "B. Slow-wave sleep (SWS)",
        explanation:
          "Paragraph 2 notes that during slow-wave sleep, the brain replays newly learned facts and vocabulary.",
      },
      {
        id: "q4",
        type: "FILL_BLANK",
        prompt:
          "Volunteers who slept eight hours remembered ______ percent more unfamiliar words. (NUMBER ONLY)",
        correctAnswer: "35|35%",
        explanation:
          "Paragraph 3: 'recalled 35 percent more items than participants who stayed awake.'",
      },
    ],
  },
  {
    id: "list-library-orientation",
    skill: "LISTENING",
    title: "Listening Section 1: University Library Registration",
    timeLimitMinutes: 10,
    audioUrl: null,
    passageText: `[Transcript mẫu — Giáo viên có thể dán link Audio MP3/M4A thật vào ô Audio URL]
Librarian: Good morning! Welcome to Riverside University Library. Are you here to activate your student borrowing card?
Student: Yes, my name is Linh Pham. I just started the Foundation Engineering program.
Librarian: Great! Undergraduate and Foundation students can borrow up to 12 books at a time for three weeks. Quiet study rooms on the fourth floor can be booked online up to 48 hours in advance. Please note that late returns incur a fine of 50 cents per day, and food is only permitted in the ground-floor cafe.`,
    questions: [
      {
        id: "q1",
        type: "FILL_BLANK",
        prompt:
          "Foundation students are allowed to borrow up to ______ books at one time. (NUMBER)",
        correctAnswer: "12|twelve",
        explanation: "The librarian states students can borrow up to 12 books.",
      },
      {
        id: "q2",
        type: "FILL_BLANK",
        prompt:
          "Quiet study rooms are located on the ______ floor. (ONE WORD)",
        correctAnswer: "fourth|4th",
        explanation: "Quiet study rooms are on the fourth floor.",
      },
      {
        id: "q3",
        type: "MCQ",
        prompt: "Where are students allowed to eat food?",
        options: [
          "A. In the fourth-floor study rooms",
          "B. In the ground-floor cafe",
          "C. Anywhere in the main reading hall",
          "D. Food is strictly banned in the entire building",
        ],
        correctAnswer: "B. In the ground-floor cafe",
        explanation: "Food is only permitted in the ground-floor cafe.",
      },
    ],
  },
  {
    id: "list-field-trip",
    skill: "LISTENING",
    title: "Listening Section 2: Coastal Ecology Field Trip",
    timeLimitMinutes: 10,
    audioUrl: null,
    passageText: `[Transcript mẫu — Giáo viên có thể dán link Audio MP3/M4A thật vào ô Audio URL]
Guide: Welcome everyone to Saturday's Coastal Ecology Field Trip. Our coach departs promptly at 7:30 AM from the North Gate. Remember to bring waterproof boots because we will survey mangrove roots at low tide. Lunch boxes will be provided at the Marine Research Station, so you only need to carry a refillable water bottle and a notebook.`,
    questions: [
      {
        id: "q1",
        type: "FILL_BLANK",
        prompt: "The coach departs from the ______ Gate at 7:30 AM. (ONE WORD)",
        correctAnswer: "North",
        explanation: "The guide specifies departure from the North Gate.",
      },
      {
        id: "q2",
        type: "FILL_BLANK",
        prompt:
          "Students must bring waterproof ______ for the mangrove survey. (ONE WORD)",
        correctAnswer: "boots",
        explanation: "Waterproof boots are required at low tide.",
      },
      {
        id: "q3",
        type: "MCQ",
        prompt: "What will be provided at the Marine Research Station?",
        options: [
          "A. Waterproof boots",
          "B. Notebooks and pens",
          "C. Lunch boxes",
          "D. Binoculars",
        ],
        correctAnswer: "C. Lunch boxes",
        explanation: "Lunch boxes will be provided at the Marine Research Station.",
      },
    ],
  },
];
