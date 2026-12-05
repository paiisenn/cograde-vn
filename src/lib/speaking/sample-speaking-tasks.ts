import type { SpeakingPart } from "@/lib/speaking/speaking-schema";

export interface SampleSpeakingTask {
  id: string;
  part: SpeakingPart;
  title: string;
  promptText: string;
  cueCardBullets: string[];
  prepSeconds: number;
  maxRecordSeconds: number;
}

/**
 * 6 Original Curated IELTS Speaking Prompts (2 Part 1, 2 Part 2 Cue Cards, 2 Part 3).
 */
export const SAMPLE_SPEAKING_TASKS: SampleSpeakingTask[] = [
  {
    id: "sp-p1-hometown",
    part: "PART_1",
    title: "Part 1: Hometown & Daily Routine",
    promptText:
      "Answer all three short questions naturally (about 20–30 seconds each):\n1. Where is your hometown, and what do you like most about it?\n2. Has your neighborhood changed much in recent years?\n3. What part of your daily routine do you enjoy the most?",
    cueCardBullets: [],
    prepSeconds: 15,
    maxRecordSeconds: 90,
  },
  {
    id: "sp-p1-tech",
    part: "PART_1",
    title: "Part 1: Technology & Smartphones",
    promptText:
      "Answer all three short questions naturally (about 20–30 seconds each):\n1. How often do you use your smartphone during a typical day?\n2. What apps do you find most useful for studying or working?\n3. Could you live without your phone for a whole weekend?",
    cueCardBullets: [],
    prepSeconds: 15,
    maxRecordSeconds: 90,
  },
  {
    id: "sp-p2-skill",
    part: "PART_2",
    title: "Part 2: A Useful Skill You Learned",
    promptText:
      "Describe a practical skill that you learned recently and found very helpful.",
    cueCardBullets: [
      "What the skill is and why you decided to learn it",
      "How and where you learned it",
      "What challenges you faced while practicing",
      "And explain how this skill has benefited your study or daily life",
    ],
    prepSeconds: 60,
    maxRecordSeconds: 120,
  },
  {
    id: "sp-p2-place",
    part: "PART_2",
    title: "Part 2: A Quiet Place You Like to Visit",
    promptText:
      "Describe a peaceful place in your city or town where you enjoy spending time.",
    cueCardBullets: [
      "Where this place is located",
      "How often you go there and who you usually go with",
      "What you typically do when you visit",
      "And explain why this place helps you relax or focus",
    ],
    prepSeconds: 60,
    maxRecordSeconds: 120,
  },
  {
    id: "sp-p3-education",
    part: "PART_3",
    title: "Part 3: Online Learning & Future Schools",
    promptText:
      "Discuss these two follow-up questions in depth (give reasons and examples):\n1. Do you think online courses will eventually replace traditional classrooms?\n2. What qualities make a teacher truly effective in the digital age?",
    cueCardBullets: [],
    prepSeconds: 20,
    maxRecordSeconds: 150,
  },
  {
    id: "sp-p3-environment",
    part: "PART_3",
    title: "Part 3: Sustainable Cities & Youth Action",
    promptText:
      "Discuss these two follow-up questions in depth (give reasons and examples):\n1. Why is it sometimes difficult for city residents to adopt eco-friendly habits?\n2. Should governments rely more on strict laws or public education to protect the environment?",
    cueCardBullets: [],
    prepSeconds: 20,
    maxRecordSeconds: 150,
  },
];
