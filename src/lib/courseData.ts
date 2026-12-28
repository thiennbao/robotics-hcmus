import type { DemoCourse } from "@/lib/demoCourses";

export type CourseDataTopic = { id: string; position: number; title: string; description: string };
export type CourseDataFaq = { id: string; position: number; question: string; answer: string };

export type CourseDataView = {
  title: string;
  subject: string;
  ageRange: string;
  duration: string;
  time: string;
  registrationUrl?: string | null;
  level: string;
  levelBars: 1 | 2 | 3 | null;
  brief: string;
  layoutOverview: string;
  skills: string[];
  outcome: string;
  thumbnail: string;
  gallery: string[];
  topics: CourseDataTopic[];
  faqs: CourseDataFaq[];
  imageAlt?: string;
};

// Structural types deliberately avoid coupling the presentation to generated Prisma types.
export type CourseDataRecord = {
  name: string;
  subject: string | null;
  ageRange: string | null;
  duration: string | null;
  time: string;
  registrationUrl?: string | null;
  level: string | null;
  levelBars: number | null;
  brief: string;
  layoutOverview: string | null;
  skills: string[];
  outcome: string | null;
  thumbnail: string;
  gallery: string[];
  topics: CourseDataTopic[];
  faqs: CourseDataFaq[];
};

const ordered = <T extends { id: string; position: number }>(items: T[]): T[] =>
  [...items].sort((a, b) => a.position - b.position || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

function bars(value: number | null): 1 | 2 | 3 | null {
  return value === 1 || value === 2 || value === 3 ? value : null;
}

export function courseRecordToView(record: CourseDataRecord): CourseDataView {
  const levelBars = bars(record.levelBars);
  if (levelBars === null) throw new Error("Invalid levelBars on active course layout");
  return {
    title: record.name, subject: record.subject ?? "", ageRange: record.ageRange ?? "",
    duration: record.duration ?? "", time: record.time, registrationUrl: record.registrationUrl, level: record.level ?? "", levelBars,
    brief: record.brief, layoutOverview: record.layoutOverview ?? "", skills: [...record.skills],
    outcome: record.outcome ?? "", thumbnail: record.thumbnail, gallery: [...record.gallery],
    topics: ordered(record.topics), faqs: ordered(record.faqs),
  };
}

// Drafts can be incomplete; invalid or unset bars are shown without an indicator.
export function courseDraftToView(draft: Omit<CourseDataView, "levelBars"> & { levelBars: number | null }): CourseDataView {
  return { ...draft, levelBars: bars(draft.levelBars), skills: [...draft.skills], gallery: [...draft.gallery], topics: ordered(draft.topics), faqs: ordered(draft.faqs) };
}

export function demoCourseToView(demo: DemoCourse): CourseDataView {
  const levelBars = bars(demo.levelBars);
  if (levelBars === null) throw new Error("Invalid demo levelBars");
  return {
    title: demo.title, subject: demo.subject, ageRange: demo.age, duration: demo.duration, time: "",
    level: demo.level, levelBars, brief: demo.brief, layoutOverview: demo.overview,
    skills: [...demo.skills], outcome: demo.outcome, thumbnail: demo.images[0] ?? "",
    gallery: [...demo.images], imageAlt: demo.imageAlt,
    topics: demo.topics.map(([title, description], position) => ({ id: `demo-topic-${position}`, position, title, description })),
    faqs: demo.faq.map(([question, answer], position) => ({ id: `demo-faq-${position}`, position, question, answer })),
  };
}
