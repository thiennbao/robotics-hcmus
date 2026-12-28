import { courseSchema } from "./schemas";
import { Issue, validateAll } from "./validation";
import { CourseSection, parseCourseSections } from "./courseSections";
import { COURSE_NAME_LIMIT, COURSE_SECTIONS_JSON_LIMIT } from "./courseInputLimit";
import { courseDifficultyBars } from "./courseDifficulty";
import { normalizeCourseRegistrationUrl } from "./courseRegistrationUrl";

type Topic = { id?: string; position: number; title: string; description: string };
type Faq = { id?: string; position: number; question: string; answer: string };

const invalid = "Vui lòng kiểm tra trường này.";
const requiredMessages: Record<string, string> = {
  name: "Vui lòng nhập tên khóa học.",
  thumbnail: "Vui lòng tải lên một hình ảnh.",
  brief: "Vui lòng nhập mô tả tóm tắt.",
  time: "Vui lòng chọn khung giờ mở lớp.",
  order: "Vui lòng nhập thứ tự.",
  subject: "Vui lòng nhập chủ đề.",
  ageRange: "Vui lòng nhập độ tuổi.",
  duration: "Vui lòng nhập thời lượng.",
  level: "Vui lòng chọn độ khó.",
  layoutOverview: "Vui lòng nhập nội dung khóa học.",
  outcome: "Vui lòng nhập kết quả.",
};
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseCourseSave(form: FormData) {
  const issues: Issue[] = [];
  const text = (key: string, max: number, required = true): string => {
    const value = form.get(key);
    if (typeof value !== "string" || (required && !value.trim())) {
      if (required) issues.push({ path: key, message: requiredMessages[key] });
      return "";
    }
    if (value.length > max) {
      issues.push({ path: key, message: `Tối đa ${max} ký tự.` });
      return value;
    }
    return value;
  };
  const json = (key: string): unknown => {
    try {
      const value = form.get(key);
      if (typeof value !== "string") throw new Error();
      const max = key === "gallery" ? 70_000_000 : COURSE_SECTIONS_JSON_LIMIT;
      if (value.length > max) {
        issues.push({ path: key, message: `Dữ liệu vượt quá ${max} ký tự. Vui lòng giảm nội dung hoặc số lượng mục.` });
        return null;
      }
      const parsed: unknown = JSON.parse(value);
      if (parsed === null) throw new Error();
      return parsed;
    } catch {
      issues.push({ path: key, message: invalid });
      return null;
    }
  };
  const origin = text("origin", 255, false);
  const name = text("name", form.get("name") === origin ? 255 : Infinity);
  // An unchanged legacy name is permitted only on the update path; the action
  // subsequently verifies that the supplied origin identifies an existing course.
  if (name !== origin) {
    if (Array.from(name).length > COURSE_NAME_LIMIT) issues.push({ path: "name", message: `Tên khóa học tối đa ${COURSE_NAME_LIMIT} ký tự.` });
    else if (/[\r\n\u2028\u2029]/.test(name)) issues.push({ path: "name", message: "Tên khóa học phải nằm trên một dòng." });
  }
  const thumbnail = text("thumbnail", 15_000_000);
  // Hero text limits are checked against the persisted record by the save action,
  // so unchanged older content is never rejected or silently shortened.
  const brief = text("brief", Infinity);
  const time = text("time", 1_000);
  const orderText = text("order", 20);
  const rawRegistrationUrl = form.get("registrationUrl");
  let registrationUrl: string | null | undefined;
  if (rawRegistrationUrl !== null) {
    registrationUrl = normalizeCourseRegistrationUrl(rawRegistrationUrl);
    if (registrationUrl === undefined) {
      issues.push({ path: "registrationUrl", message: "Vui lòng nhập đường dẫn HTTP hoặc HTTPS hợp lệ (tối đa 2048 ký tự)." });
    }
  }
  const rawGallery = json("gallery");
  const gallery = Array.isArray(rawGallery) && rawGallery.length <= 50 && rawGallery.every(x => typeof x === "string" && x.length <= 15_000_000)
    ? rawGallery as string[] : [];
  if (rawGallery !== null && (!Array.isArray(rawGallery) || gallery.length !== rawGallery.length)) {
    issues.push({ path: "gallery", message: "Vui lòng chọn tối đa 50 hình ảnh hợp lệ, mỗi ảnh tối đa 15000000 ký tự dữ liệu." });
  }
  // Do not hide a more specific parsing error with a duplicate schema error.
  issues.push(...validateAll({ name, thumbnail, brief, time, gallery: JSON.stringify(gallery), order: orderText }, courseSchema)
    .filter(issue => !issues.some(existing => existing.path === issue.path)));
  const order = Number(orderText);
  if ((!Number.isSafeInteger(order) || order < 1 || order > 2147483647) && !issues.some(issue => issue.path === "order")) {
    issues.push({ path: "order", message: "Vui lòng nhập số nguyên từ 1 đến 2147483647." });
  }
  const version = form.get("layoutVersion");
  const structured = version === "1";
  if (version !== null && version !== "" && !structured) issues.push({ path: "layoutVersion", message: invalid });
  let sections: CourseSection[] | null = null;
  let layout: { subject: string; ageRange: string; duration: string; level: string; levelBars: number; layoutOverview: string; skills: string[]; outcome: string; topics: Topic[]; faqs: Faq[] } | null = null;
  if (structured) {
    const subject = text("subject", Infinity);
    const ageRange = text("ageRange", Infinity);
    const duration = text("duration", Infinity);
    const level = text("level", 500);
    const bars = courseDifficultyBars(level);
    if (bars === null && !issues.some(issue => issue.path === "level")) issues.push({ path: "level", message: "Vui lòng chọn độ khó Dễ, Trung bình hoặc Khó." });
    const layoutOverview = text("layoutOverview", 50_000);
    const outcome = text("outcome", 50_000);
    const rawSkills = json("skills");
    const skills: string[] = [];
    if (rawSkills !== null) {
      if (!Array.isArray(rawSkills) || rawSkills.length > 100) {
        issues.push({ path: "skills", message: "Vui lòng nhập tối đa 100 kỹ năng." });
      } else {
        rawSkills.forEach((skill, index) => {
          if (typeof skill !== "string" || !skill.trim()) issues.push({ path: "skills", message: `Vui lòng nhập kỹ năng ${index + 1}.` });
          else if (skill.length > 1000) issues.push({ path: "skills", message: `Kỹ năng ${index + 1} tối đa 1000 ký tự.` });
          else skills.push(skill);
        });
      }
    }
    const children = <T extends Topic | Faq>(key: string, first: string, second: string): T[] => {
      const value = json(key);
      if (value === null) return [];
      if (!Array.isArray(value) || value.length > 100) { issues.push({ path: key, message: "Vui lòng nhập tối đa 100 mục." }); return []; }
      const ids = new Set<string>();
      const result: T[] = [];
      for (let position = 0; position < value.length; position++) {
        const row = value[position];
        if (!row || typeof row !== "object" || Array.isArray(row) || row.position !== position ||
            (row.id !== undefined && (typeof row.id !== "string" || !uuidPattern.test(row.id) || ids.has(row.id.toLowerCase())))) {
          issues.push({ path: key, message: invalid }); return [];
        }
        const labels = key === "topics" ? ["Tiêu đề chủ đề", "Mô tả chủ đề"] : ["Câu hỏi", "Trả lời"];
        for (const [field, label, max] of [[first, labels[0], 1000], [second, labels[1], 50_000]] as const) {
          if (typeof row[field] !== "string" || !row[field].trim()) {
            issues.push({ path: key, message: `Vui lòng nhập ${label.toLowerCase()} ${position + 1}.` }); return [];
          }
          if (row[field].length > max) {
            issues.push({ path: key, message: `${label} ${position + 1} tối đa ${max} ký tự.` }); return [];
          }
        }
        if (row.id) ids.add(row.id.toLowerCase());
        result.push({ ...(row.id ? { id: row.id } : {}), position, [first]: row[first], [second]: row[second] } as T);
      }
      return result;
    };
    const topics = children<Topic>("topics", "title", "description");
    const faqs = children<Faq>("faqs", "question", "answer");
    layout = { subject, ageRange, duration, level, levelBars: bars ?? 0, layoutOverview, skills, outcome, topics, faqs };
  } else {
    sections = parseCourseSections(json("sections"));
    if (!sections) issues.push({ path: "sections", message: "Vui lòng kiểm tra tiêu đề và nội dung các mục." });
  }
  return { issues, origin, data: { name, thumbnail, brief, time, order, gallery, registrationUrl }, sections, layout };
}

// Existing references are accepted only if already attached to this course. New images
// must be bounded base64 image data; arbitrary remote URLs must never reach Cloudinary.
export function validCourseImage(value: string, existing: Set<string>): boolean {
  if (existing.has(value)) return true;
  const match = /^data:image\/(?:jpeg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[1].length % 4 !== 0 || match[1].length > 13_981_016) return false;
  return Buffer.from(match[1], "base64").length <= 10 * 1024 * 1024;
}
