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
