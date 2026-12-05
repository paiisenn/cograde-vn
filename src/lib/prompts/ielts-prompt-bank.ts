/**
 * CoGrade.vn V3.1 — Curated Original IELTS Writing Prompt Bank (24 prompts)
 * 100% original prompts modeled on official IELTS Academic Writing formats.
 * Zero copyright risk, 0ms instant load.
 */

export interface CuratedPrompt {
  id: string;
  taskType: "TASK_1" | "TASK_2";
  topic: string;
  format: string;
  title: string;
  promptText: string;
  recommendedMinutes: number;
}

export const IELTS_PROMPT_BANK: CuratedPrompt[] = [
  // ===================== TASK 2 (16 Prompts) =====================
  {
    id: "t2-edu-01",
    taskType: "TASK_2",
    topic: "Education",
    format: "Opinion (Agree/Disagree)",
    title: "University Education vs Vocational Training",
    promptText:
      "Some people believe that governments should invest more public funds in vocational training programs rather than expanding traditional university education. To what extent do you agree or disagree?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-edu-02",
    taskType: "TASK_2",
    topic: "Education",
    format: "Discussion",
    title: "AI Tools in High School Classrooms",
    promptText:
      "Some educators argue that allowing students to use artificial intelligence tools in school prepares them for future careers, while others fear it weakens independent thinking. Discuss both views and give your own opinion.",
    recommendedMinutes: 40,
  },
  {
    id: "t2-edu-03",
    taskType: "TASK_2",
    topic: "Education",
    format: "Advantages/Disadvantages",
    title: "Mandatory Gap Year Before University",
    promptText:
      "In some countries, young people are encouraged to work or travel for a year between finishing high school and starting university studies. Do the advantages of this trend outweigh the disadvantages?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-env-01",
    taskType: "TASK_2",
    topic: "Environment",
    format: "Problem & Solution",
    title: "Urban Air Pollution & Private Vehicles",
    promptText:
      "Air quality in many major cities has deteriorated rapidly due to the rising number of private vehicles. What are the main causes of this problem, and what practical measures can governments and citizens take to address it?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-env-02",
    taskType: "TASK_2",
    topic: "Environment",
    format: "Discussion",
    title: "Individual Action vs Government Regulation",
    promptText:
      "Some people think that environmental protection is primarily the responsibility of national governments and large corporations, whereas others believe ordinary individuals play the decisive role. Discuss both views and give your opinion.",
    recommendedMinutes: 40,
  },
  {
    id: "t2-env-03",
    taskType: "TASK_2",
    topic: "Environment",
    format: "Opinion (Agree/Disagree)",
    title: "Higher Taxes on Single-Use Plastics",
    promptText:
      "Imposing heavy taxes on single-use plastic packaging is the most effective way to reduce household waste. To what extent do you agree or disagree?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-tech-01",
    taskType: "TASK_2",
    topic: "Technology",
    format: "Advantages/Disadvantages",
    title: "Remote Work as the Permanent Norm",
    promptText:
      "An increasing number of companies now allow employees to work remotely full-time instead of commuting to an office. Do the advantages of this development outweigh the disadvantages?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-tech-02",
    taskType: "TASK_2",
    topic: "Technology",
    format: "Two-Part Question",
    title: "Short-Form Video & Youth Attention Span",
    promptText:
      "Young people today spend a large portion of their free time watching short-form videos on social media platforms. Why has this habit become so widespread, and is this a positive or negative development?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-tech-03",
    taskType: "TASK_2",
    topic: "Technology",
    format: "Opinion (Agree/Disagree)",
    title: "Cashless Society & Digital Payments",
    promptText:
      "Many countries are rapidly moving toward a completely cashless society where all transactions are conducted electronically. To what extent do you agree that this shift brings more benefits than risks?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-soc-01",
    taskType: "TASK_2",
    topic: "Society",
    format: "Problem & Solution",
    title: "Aging Population & Healthcare Pressure",
    promptText:
      "In many developed and developing nations, the proportion of elderly citizens is growing faster than the working-age population. What challenges does this demographic shift create, and how can societies prepare for it?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-soc-02",
    taskType: "TASK_2",
    topic: "Society",
    format: "Discussion",
    title: "Preserving Historic Buildings vs Modern Housing",
    promptText:
      "Some people argue that cities should preserve historic buildings regardless of cost, while others believe older structures should be replaced with modern, affordable housing. Discuss both views and give your own opinion.",
    recommendedMinutes: 40,
  },
  {
    id: "t2-soc-03",
    taskType: "TASK_2",
    topic: "Society",
    format: "Two-Part Question",
    title: "Declining Reading Habits Among Adults",
    promptText:
      "Fewer adults today read printed books for pleasure compared to previous generations. What are the reasons behind this decline, and what effects might it have on society?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-health-01",
    taskType: "TASK_2",
    topic: "Health",
    format: "Opinion (Agree/Disagree)",
    title: "Sugar Tax on Processed Drinks",
    promptText:
      "Governments should introduce higher taxes on sugary beverages and fast food to tackle rising obesity rates. To what extent do you agree or disagree?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-health-02",
    taskType: "TASK_2",
    topic: "Health",
    format: "Discussion",
    title: "Preventive Healthcare vs Hospital Treatment",
    promptText:
      "Some people believe public healthcare budgets should focus mainly on preventing illness through education and fitness programs, while others argue that funding modern hospitals and medical treatments is more urgent. Discuss both views and give your opinion.",
    recommendedMinutes: 40,
  },
  {
    id: "t2-work-01",
    taskType: "TASK_2",
    topic: "Work",
    format: "Two-Part Question",
    title: "Job Hopping Among Young Professionals",
    promptText:
      "Nowadays, many young graduates change jobs every two or three years rather than staying with one employer long-term. Why is this happening, and does it benefit workers and companies?",
    recommendedMinutes: 40,
  },
  {
    id: "t2-work-02",
    taskType: "TASK_2",
    topic: "Work",
    format: "Opinion (Agree/Disagree)",
    title: "Four-Day Working Week",
    promptText:
      "Reducing the standard working week from five days to four days without cutting salaries would improve both employee wellbeing and national productivity. To what extent do you agree or disagree?",
    recommendedMinutes: 40,
  },

  // ===================== TASK 1 (8 Prompts) =====================
  {
    id: "t1-line-01",
    taskType: "TASK_1",
    topic: "Line Graph",
    format: "Trend Over Time",
    title: "Renewable Energy Share (2000–2025)",
    promptText:
      "The line graph compares the percentage of electricity generated from solar, wind, and hydroelectric sources in a European country between 2000 and 2025 (Solar: 2% to 28%; Wind: 5% to 34%; Hydro: stable at 20%–22%). Summarize the information by selecting and reporting the main features, and make comparisons where relevant.",
    recommendedMinutes: 20,
  },
  {
    id: "t1-bar-01",
    taskType: "TASK_1",
    topic: "Bar Chart",
    format: "Comparison",
    title: "Household Spending in Three Cities",
    promptText:
      "The bar chart shows the proportion of monthly household income spent on housing, food, transport, and education in Hanoi, Singapore, and Tokyo in 2024 (Housing highest in Singapore at 38% and Tokyo at 35%; Food highest in Hanoi at 32%; Education highest in Hanoi at 18%). Summarize the information by selecting and reporting the main features, and make comparisons where relevant.",
    recommendedMinutes: 20,
  },
  {
    id: "t1-pie-01",
    taskType: "TASK_1",
    topic: "Pie Chart",
    format: "Distribution Change",
    title: "University Library Resource Usage (2010 vs 2024)",
    promptText:
      "The two pie charts illustrate how university students accessed academic materials in 2010 and 2024 (2010: Printed books 58%, Print journals 22%, E-books 12%, Online databases 8%; 2024: Printed books 18%, Print journals 5%, E-books 39%, Online databases 38%). Summarize the information by selecting and reporting the main features, and make comparisons where relevant.",
    recommendedMinutes: 20,
  },
  {
    id: "t1-table-01",
    taskType: "TASK_1",
    topic: "Table",
    format: "Data Table",
    title: "Public Transport Commuters Across Four Cities",
    promptText:
      "The table presents data on daily commuter numbers (in millions), average ticket price (USD), and punctuality rate (%) for metro systems in four Asian cities in 2024 (City A: 4.2M, $1.20, 96%; City B: 2.8M, $0.80, 91%; City C: 6.5M, $1.50, 98%; City D: 1.4M, $0.50, 88%). Summarize the information by selecting and reporting the main features, and make comparisons where relevant.",
    recommendedMinutes: 20,
  },
  {
    id: "t1-proc-01",
    taskType: "TASK_1",
    topic: "Process",
    format: "Manufacturing Process",
    title: "Recycling Plastic Bottles Into Textile Fiber",
    promptText:
      "The diagram illustrates the seven-stage process of recycling used plastic bottles into polyester fabric: (1) Collection & sorting by color, (2) Washing & removing labels, (3) Shredding into plastic flakes, (4) Melting at high temperature, (5) Extruding into thin fibers, (6) Spinning into yarn spools, and (7) Weaving into recycled cloth. Summarize the information by selecting and reporting the main features.",
    recommendedMinutes: 20,
  },
  {
    id: "t1-proc-02",
    taskType: "TASK_1",
    topic: "Process",
    format: "Natural / Food Process",
    title: "Production of Roasted Coffee Beans",
    promptText:
      "The diagram shows how coffee beans are harvested and processed for retail sale: picking ripe red cherries, sun-drying for 2–3 weeks, hulling to remove outer shells, sorting by size and quality, roasting at 200°C, rapid cooling, grinding or packing whole beans into vacuum-sealed bags. Summarize the information by selecting and reporting the main features.",
    recommendedMinutes: 20,
  },
  {
    id: "t1-map-01",
    taskType: "TASK_1",
    topic: "Map",
    format: "Urban Redevelopment",
    title: "Coastal Town Center Redevelopment (2005 vs Present)",
    promptText:
      "The two maps show changes to the coastal town of Harborview between 2005 and the present day: the old industrial warehouse in the west was replaced by a public waterfront park; the single-lane coastal road became a pedestrian promenade; a ferry terminal and hotel complex were constructed on the eastern pier; and residential apartments expanded northward into former farmland. Summarize the information by selecting and reporting the main features.",
    recommendedMinutes: 20,
  },
  {
    id: "t1-mix-01",
    taskType: "TASK_1",
    topic: "Mixed Chart",
    format: "Line + Bar",
    title: "International Tourist Arrivals & Spending (2015–2024)",
    promptText:
      "The line graph tracks annual international tourist arrivals to Vietnam from 2015 to 2024 (rising from 7.9M in 2015 to 18.0M in 2019, dropping sharply in 2020–2021, and recovering to 17.5M in 2024), while the bar chart breaks down average spending per visitor by category (Accommodation 35%, Food 28%, Transport 17%, Shopping & Tours 20%). Summarize the information by selecting and reporting the main features.",
    recommendedMinutes: 20,
  },
];

export function filterPromptBank(options: {
  taskType?: "ALL" | "TASK_1" | "TASK_2";
  query?: string;
}): CuratedPrompt[] {
  const taskFilter = options.taskType ?? "ALL";
  const q = (options.query ?? "").trim().toLowerCase();

  return IELTS_PROMPT_BANK.filter((item) => {
    if (taskFilter !== "ALL" && item.taskType !== taskFilter) {
      return false;
    }
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.topic.toLowerCase().includes(q) ||
      item.format.toLowerCase().includes(q) ||
      item.promptText.toLowerCase().includes(q)
    );
  });
}
