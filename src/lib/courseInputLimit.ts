// Limits use JavaScript string length, matching course save validation (UTF-16 units).
export function limitCourseInput(value: string, previous: string, cursor: number, max: number) {
  if (value.length <= max || (previous.length > max && value.length <= previous.length)) {
    return { value, limited: false };
  }
  if (previous.length > max) return { value: previous, limited: true };

  const excess = value.length - max;
  let start = Math.max(0, cursor - excess);
  // Do not retain half of a surrogate pair when cutting inserted text.
  if (start > 0 && /[\uD800-\uDBFF]/.test(value[start - 1]) && /[\uDC00-\uDFFF]/.test(value[start])) start--;
  return { value: value.slice(0, start) + value.slice(cursor), limited: true };
}

export const COURSE_NAME_LIMIT = 30;

// Course names count Unicode code points; cursor offsets remain UTF-16 positions.
export function limitCourseNameInput(value: string, previous: string, cursor: number) {
  const characters = Array.from(value);
  const previousLength = Array.from(previous).length;
  if (characters.length <= COURSE_NAME_LIMIT || (previousLength > COURSE_NAME_LIMIT && characters.length <= previousLength)) {
    return { value, limited: false };
  }
  if (previousLength > COURSE_NAME_LIMIT) return { value: previous, limited: true };
  const end = Array.from(value.slice(0, cursor)).length;
  const start = Math.max(0, end - (characters.length - COURSE_NAME_LIMIT));
  return { value: characters.slice(0, start).join("") + characters.slice(end).join(""), limited: true };
}
export const COURSE_HERO_LIMITS = { brief: 100, subject: 18, ageRange: 16, duration: 16 } as const;
type CourseHeroText = Partial<Record<keyof typeof COURSE_HERO_LIMITS, string | null>>;

export function limitCourseHeroInput(value: string, previous: string, cursor: number, max: number) {
  const characters = Array.from(value);
  const previousLength = Array.from(previous).length;
  if (characters.length <= max || (previousLength > max && characters.length <= previousLength)) return { value, limited: false };
  if (previousLength > max) return { value: previous, limited: true };
  const end = Array.from(value.slice(0, cursor)).length;
  const start = Math.max(0, end - (characters.length - max));
  return { value: characters.slice(0, start).join("") + characters.slice(end).join(""), limited: true };
}

export function validateCourseHeroLimits(values: CourseHeroText, persisted: CourseHeroText | null) {
  return (Object.keys(COURSE_HERO_LIMITS) as (keyof typeof COURSE_HERO_LIMITS)[])
    .filter(key => typeof values[key] === "string" && values[key] !== persisted?.[key] && Array.from(values[key]!).length > COURSE_HERO_LIMITS[key])
    .map(key => ({ path: key, message: `Tối đa ${COURSE_HERO_LIMITS[key]} ký tự; nội dung cũ có thể giữ nguyên.` }));
}


export const COURSE_SECTIONS_JSON_LIMIT = 2_000_000;

export function canUpdateCourseSections(
  sections: { id: string; title: string; content: string }[],
  id: string,
  content: string,
  max = COURSE_SECTIONS_JSON_LIMIT,
) {
  const next = JSON.stringify(sections.map(section => section.id === id ? { ...section, content } : section)).length;
  return next <= max || next <= JSON.stringify(sections).length;
}
