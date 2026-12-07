export type CourseSection = { id: string; title: string; content: string };

type CourseSectionsSource = {
  sections: unknown;
  overview: string;
  organization: string;
  description: string;
};

export function parseCourseSections(value: unknown): CourseSection[] | null {
  if (!Array.isArray(value)) return null;
  const ids = new Set<string>();
  const sections: CourseSection[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const { id, title, content } = item as Record<string, unknown>;
    if (typeof id !== "string" || !/^[a-z0-9-]+$/.test(id) || ids.has(id) ||
        typeof title !== "string" || !title.trim() || typeof content !== "string") return null;
    ids.add(id);
    sections.push({ id, title: title.trim(), content });
  }
  return sections;
}

export function getCourseSections(course: CourseSectionsSource): CourseSection[] {
  if (course.sections !== null && course.sections !== undefined) {
    return parseCourseSections(course.sections) ?? [];
  }
  return [
    { id: "tong-quan", title: "Tổng quan khóa học", content: course.overview },
    { id: "to-chuc", title: "Tổ chức khóa học", content: course.organization },
    { id: "noi-dung", title: "Nội dung khóa học", content: course.description },
  ];
}
