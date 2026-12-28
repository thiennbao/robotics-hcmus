"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal, useFormState, useFormStatus } from "react-dom";
import type { Course, CourseFaq, CourseTopic } from "@prisma/client";
import { courseSaveAction } from "@/lib/actions";
import { courseDraftToView } from "@/lib/courseData";
import CourseDataLayout from "@/components/partials/courseDataLayout";
import { COURSE_HERO_LIMITS, COURSE_NAME_LIMIT, limitCourseHeroInput, limitCourseInput, limitCourseNameInput } from "@/lib/courseInputLimit";
import { COURSE_DIFFICULTIES, courseDifficultyBars } from "@/lib/courseDifficulty";
import CourseSchedulePicker from "./courseSchedulePicker";
import { parseSchedule, serializeSchedule, validateSchedule } from "@/lib/courseSchedule";
import { parseCourseSave } from "@/lib/courseSaveValidation";
import type { Issue } from "@/lib/validation";

type RecordWithChildren = Course & { topics: CourseTopic[]; faqs: CourseFaq[] };
type Topic = { id?: string; key: string; title: string; description: string };
type Faq = { id?: string; key: string; question: string; answer: string };
const inputClass = "mt-1 block w-full rounded border border-gray-600 bg-gray-800 p-2 text-white focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400";
const buttonClass = "rounded border border-sky-400 px-3 py-2 text-sky-300 hover:bg-sky-900 disabled:opacity-40";

function SubmitButton({ reading }: { reading: boolean }) {
  const { pending } = useFormStatus();
  return <button disabled={pending || reading} className={buttonClass}>{pending ? "Đang lưu…" : reading ? "Đang đọc ảnh…" : "Lưu khóa học"}</button>;
}

export default function CourseDataFields({ data, onCancel }: { data?: RecordWithChildren; onCancel?: () => void }) {
  const [state, dispatch] = useFormState(courseSaveAction, undefined);
  const [localIssues, setLocalIssues] = useState<{ serverState: typeof state; issues: Issue[] } | null>(null);
  const [name, setName] = useState(data?.name ?? "");
  const [brief, setBrief] = useState(data?.brief ?? "");
  const [registrationUrl, setRegistrationUrl] = useState(data?.registrationUrl ?? "");
  const [thumbnail, setThumbnail] = useState(data?.thumbnail ?? "");
  const [gallery, setGallery] = useState<string[]>(data?.gallery ?? []);
  const [schedule, setSchedule] = useState(() => parseSchedule(data?.time ?? ""));
  const [scheduleErrors, setScheduleErrors] = useState<string[]>([]);
  const time = serializeSchedule(schedule);
  const [order, setOrder] = useState(data ? String(data.order) : "");
  const [subject, setSubject] = useState(data?.subject ?? "");
  const [ageRange, setAgeRange] = useState(data?.ageRange ?? "");
  const [duration, setDuration] = useState(data?.duration ?? "");
  const [level, setLevel] = useState(() => courseDifficultyBars(data?.level ?? "") === null ? "" : data!.level!);
  const levelBars = courseDifficultyBars(level);
  const [layoutOverview, setLayoutOverview] = useState(data?.layoutOverview ?? "");
  const [outcome, setOutcome] = useState(data?.outcome ?? "");
  const [skills, setSkills] = useState<string[]>(data?.skills ?? []);
  const [topics, setTopics] = useState<Topic[]>(() => (data?.topics ?? []).map(item => ({ id: item.id, key: item.id, title: item.title, description: item.description })));
  const [faqs, setFaqs] = useState<Faq[]>(() => (data?.faqs ?? []).map(item => ({ id: item.id, key: item.id, question: item.question, answer: item.answer })));
  const [dirty, setDirty] = useState(false);
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [reading, setReading] = useState(0);
  const [imageError, setImageError] = useState("");
  const previousInput = useRef(new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>());
  const [limitWarning, setLimitWarning] = useState<{ target: HTMLElement; max: number } | null>(null);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const issues = localIssues && localIssues.serverState === state ? localIssues.issues : state?.issues ?? [];
  const error = (field: string) => issues.filter(issue => issue.path === field || issue.path.startsWith(`${field}.`) || issue.path.startsWith(`${field}[`)).map(issue => issue.message).join(" ");
  const limits: Record<string, number> = { name: COURSE_NAME_LIMIT, ...COURSE_HERO_LIMITS, layoutOverview: 50000, outcome: 50000, time: 1000, order: 20 };
  const field = (label: string, fieldName: string, value: string, setValue: (value: string) => void, multiline = false) => {
    const heroField = fieldName in COURSE_HERO_LIMITS ? fieldName as keyof typeof COURSE_HERO_LIMITS : null;
    const original = heroField ? data?.[heroField] : fieldName === "name" ? data?.name : undefined;
    const exceedsChanged = (heroField || fieldName === "name") && value !== original && Array.from(value).length > limits[fieldName];
    return <label className="block font-bold">{label}{multiline ? <textarea data-course-limit={limits[fieldName]} data-course-hero={!!heroField || undefined} className={`${inputClass} min-h-28 font-normal`} value={value} onChange={e => setValue(e.target.value)} /> : <input data-course-limit={limits[fieldName]} data-course-name={fieldName === "name" || undefined} data-course-hero={!!heroField || undefined} className={`${inputClass} font-normal`} value={value} onChange={e => setValue(e.target.value)} />}{heroField && <span className="block text-sm font-normal text-gray-300">Tối đa {limits[fieldName]} ký tự; nội dung cũ có thể giữ nguyên.</span>}{exceedsChanged && <span role="alert" className="block text-sm font-normal text-red-400">Nội dung mới tối đa {limits[fieldName]} ký tự; nội dung cũ có thể giữ nguyên.</span>}{error(fieldName) && <span role="alert" className="block text-sm font-normal text-red-400">{error(fieldName)}</span>}</label>;
  };
  const move = <T,>(items: T[], index: number, direction: number): T[] => { const next = [...items]; const target = index + direction; if (target >= 0 && target < next.length) [next[index], next[target]] = [next[target], next[index]]; return next; };
  const readFile = useCallback((file: File) => {
    const { promise, resolve, reject } = Promise.withResolvers<string>();
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
    return promise;
  }, []);
  const selectImages = (files: File[], apply: (images: string[]) => void) => {
    if (!files.length) return;
    setImageError("");
    setReading(count => count + 1);
    void Promise.all(files.map(readFile)).then(apply).catch(() => setImageError("Không thể đọc ảnh. Vui lòng chọn lại.")).finally(() => setReading(count => count - 1));
  };
  const preview = courseDraftToView({ title: name, brief, registrationUrl, thumbnail, gallery, subject, ageRange, duration, time, level, levelBars, layoutOverview, outcome, skills, topics: topics.map((item, position) => ({ ...item, id: item.id ?? item.key, position })), faqs: faqs.map((item, position) => ({ ...item, id: item.id ?? item.key, position })) });
  const submit = () => {
    const errors = validateSchedule(schedule);
    setScheduleErrors(errors);
    const form = new FormData();
    Object.entries({ origin: data?.name ?? "", name, brief, registrationUrl, thumbnail, gallery: JSON.stringify(gallery), time, order, layoutVersion: "1", subject, ageRange, duration, level, layoutOverview, outcome, skills: JSON.stringify(skills), topics: JSON.stringify(topics.map(({ id, title, description }, position) => ({ ...(id ? { id } : {}), position, title, description }))), faqs: JSON.stringify(faqs.map(({ id, question, answer }, position) => ({ ...(id ? { id } : {}), position, question, answer }))) }).forEach(([key, value]) => form.set(key, value));
    setLocalIssues({ serverState: state, issues: errors.length ? parseCourseSave(form).issues.filter(issue => issue.path !== "time") : [] });
    if (errors.length) return;
    dispatch(form);
  };
  return <div className="min-w-0">
    {onCancel && <div className="mb-4 rounded border border-amber-400 p-4 text-amber-100"><p>Khóa học này đang dùng bố cục cũ. Lưu biểu mẫu này sẽ chuyển riêng khóa học sang bố cục mới; nội dung cũ vẫn được giữ lại.</p><button type="button" className={`${buttonClass} mt-2`} onClick={() => { if (!dirty || window.confirm("Bỏ các thay đổi chưa lưu và quay lại bố cục cũ?")) onCancel(); }}>Quay lại bố cục cũ</button></div>}
    <div className="mb-4 flex gap-2 xl:hidden"><button type="button" aria-pressed={mobileView === "edit"} className={buttonClass} onClick={() => setMobileView("edit")}>Chỉnh sửa</button><button type="button" aria-pressed={mobileView === "preview"} className={buttonClass} onClick={() => setMobileView("preview")}>Xem trước</button></div>
    <div className="grid min-w-0 gap-6 xl:grid-cols-2">
      <form action={submit} noValidate onChange={() => setDirty(true)} onFocusCapture={e => { const target = e.target; if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) previousInput.current.set(target, target.value); }} onInputCapture={e => {
        const target = e.target;
        if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
        const max = Number(target.dataset.courseLimit) || (target.closest("fieldset") ? (target instanceof HTMLTextAreaElement ? 50000 : 1000) : 0);
        if (!max) return;
        const previous = previousInput.current.get(target) ?? target.defaultValue;
        const result = target.dataset.courseName ? limitCourseNameInput(target.value, previous, target.selectionEnd ?? target.value.length) : target.dataset.courseHero ? limitCourseHeroInput(target.value, previous, target.selectionEnd ?? target.value.length, max) : limitCourseInput(target.value, previous, target.selectionEnd ?? target.value.length, max);
        if (result.limited) {
          const cursor = target.selectionEnd ?? target.value.length;
          const removed = target.value.length - result.value.length;
          target.value = result.value;
          const position = Math.max(0, cursor - removed);
          target.setSelectionRange(position, position);
          setLimitWarning({ target, max });
        } else {
          setLimitWarning(null);
        }
        previousInput.current.set(target, result.value);
      }} onClick={e => { if ((e.target as HTMLElement).closest('button[type="button"]')) setDirty(true); }} className={`${mobileView === "preview" ? "hidden xl:block" : "block"} min-w-0 space-y-5`}>
        {limitWarning?.target.parentElement && createPortal(<span role="alert" className="block text-sm font-normal text-red-400">Tối đa {limitWarning.max} ký tự. Nội dung vượt quá đã bị loại bỏ.</span>, limitWarning.target.parentElement)}
        <p role="status" className="text-sm text-gray-300">{dirty ? "Có thay đổi chưa lưu" : "Bản xem trước chưa được lưu"}</p>
        {(issues.length > 0 || scheduleErrors.length > 0) && <div role="alert" className="rounded border border-red-400 p-3 text-red-300"><p>Không thể lưu. Vui lòng kiểm tra các lỗi:</p><ul className="list-inside list-disc">{issues.map((issue, index) => <li key={`issue-${index}`}>{issue.message}</li>)}{scheduleErrors.map((message, index) => <li key={`schedule-${index}`}>{message}</li>)}</ul></div>}
        {imageError && <p role="alert" className="text-red-400">{imageError}</p>}
        {field("Tên khóa học", "name", name, setName)}
        {field("Đường dẫn Google Form đăng ký (không bắt buộc)", "registrationUrl", registrationUrl, setRegistrationUrl)}
        <p className="text-sm text-gray-300">Để trống để dùng biểu mẫu đăng ký mặc định.</p>
        {field("Mô tả tóm tắt", "brief", brief, setBrief, true)}
        <div><label className="block font-bold">Ảnh đại diện<input type="file" accept="image/*" className={`${inputClass} font-normal`} onChange={e => { selectImages(Array.from(e.target.files ?? []), images => setThumbnail(images[0])); e.target.value = ""; }} /></label>{thumbnail && <div className="mt-2 flex items-center gap-3"><img src={thumbnail} alt="Ảnh đại diện đã chọn" className="h-24 w-36 rounded object-cover" /><button type="button" className={buttonClass} onClick={() => setThumbnail("")}>Xóa ảnh đại diện</button></div>}{error("thumbnail") && <p role="alert" className="text-red-400">{error("thumbnail")}</p>}</div>
        {field("Chủ đề", "subject", subject, setSubject)}{field("Độ tuổi", "ageRange", ageRange, setAgeRange)}{field("Thời lượng", "duration", duration, setDuration)}
        <label className="block font-bold">Độ khó<select className={`${inputClass} font-normal`} value={level} onChange={e => setLevel(e.target.value)}><option value="">Chọn độ khó</option>{COURSE_DIFFICULTIES.map(difficulty => <option key={difficulty} value={difficulty}>{difficulty}</option>)}</select>{data?.level && !courseDifficultyBars(data.level) && !level && <span className="block text-sm font-normal text-amber-300">Trình độ cũ: {data.level}. Vui lòng chọn độ khó mới.</span>}{error("level") && <span role="alert" className="block text-sm font-normal text-red-400">{error("level")}</span>}</label>
        {field("Nội dung khóa học", "layoutOverview", layoutOverview, setLayoutOverview, true)}{field("Kết quả", "outcome", outcome, setOutcome, true)}
        <fieldset className="space-y-3"><legend className="font-bold">Kỹ năng</legend>{error("skills") && <p role="alert" className="text-red-400">{error("skills")}</p>}{skills.map((skill, index) => <div key={index} className="rounded border border-gray-600 p-3"><label>Kỹ năng {index + 1}<input className={inputClass} value={skill} onChange={e => setSkills(items => items.map((item, i) => i === index ? e.target.value : item))} /></label><div className="mt-2 flex flex-wrap gap-2"><button type="button" className={buttonClass} disabled={index === 0} onClick={() => setSkills(items => move(items, index, -1))} aria-label={`Chuyển kỹ năng ${index + 1} lên`}>Lên</button><button type="button" className={buttonClass} disabled={index === skills.length - 1} onClick={() => setSkills(items => move(items, index, 1))} aria-label={`Chuyển kỹ năng ${index + 1} xuống`}>Xuống</button><button type="button" className={buttonClass} onClick={() => setSkills(items => items.filter((_, i) => i !== index))} aria-label={`Xóa kỹ năng ${index + 1}`}>Xóa</button></div></div>)}<button type="button" className={buttonClass} onClick={() => setSkills(items => [...items, ""])}>Thêm kỹ năng</button></fieldset>
        <fieldset className="space-y-3"><legend className="font-bold">Chương trình học</legend>{error("topics") && <p role="alert" className="text-red-400">{error("topics")}</p>}{topics.map((item, index) => <div key={item.key} className="space-y-3 rounded border border-gray-600 p-3"><label>Tiêu đề chủ đề {index + 1}<input className={inputClass} value={item.title} onChange={e => setTopics(items => items.map(row => row.key === item.key ? { ...row, title: e.target.value } : row))} /></label><label>Mô tả chủ đề {index + 1}<textarea className={inputClass} value={item.description} onChange={e => setTopics(items => items.map(row => row.key === item.key ? { ...row, description: e.target.value } : row))} /></label><div className="flex flex-wrap gap-2"><button type="button" className={buttonClass} disabled={!index} onClick={() => setTopics(items => move(items, index, -1))} aria-label={`Chuyển chủ đề ${index + 1} lên`}>Lên</button><button type="button" className={buttonClass} disabled={index === topics.length - 1} onClick={() => setTopics(items => move(items, index, 1))} aria-label={`Chuyển chủ đề ${index + 1} xuống`}>Xuống</button><button type="button" className={buttonClass} onClick={() => setTopics(items => items.filter(row => row.key !== item.key))} aria-label={`Xóa chủ đề ${index + 1}`}>Xóa</button></div></div>)}<button type="button" className={buttonClass} onClick={() => setTopics(items => [...items, { key: crypto.randomUUID(), title: "", description: "" }])}>Thêm chủ đề</button></fieldset>
        <fieldset className="space-y-3"><legend className="font-bold">Câu hỏi thường gặp</legend>{error("faqs") && <p role="alert" className="text-red-400">{error("faqs")}</p>}{faqs.map((item, index) => <div key={item.key} className="space-y-3 rounded border border-gray-600 p-3"><label>Câu hỏi {index + 1}<input className={inputClass} value={item.question} onChange={e => setFaqs(items => items.map(row => row.key === item.key ? { ...row, question: e.target.value } : row))} /></label><label>Trả lời {index + 1}<textarea className={inputClass} value={item.answer} onChange={e => setFaqs(items => items.map(row => row.key === item.key ? { ...row, answer: e.target.value } : row))} /></label><div className="flex flex-wrap gap-2"><button type="button" className={buttonClass} disabled={!index} onClick={() => setFaqs(items => move(items, index, -1))} aria-label={`Chuyển câu hỏi ${index + 1} lên`}>Lên</button><button type="button" className={buttonClass} disabled={index === faqs.length - 1} onClick={() => setFaqs(items => move(items, index, 1))} aria-label={`Chuyển câu hỏi ${index + 1} xuống`}>Xuống</button><button type="button" className={buttonClass} onClick={() => setFaqs(items => items.filter(row => row.key !== item.key))} aria-label={`Xóa câu hỏi ${index + 1}`}>Xóa</button></div></div>)}<button type="button" className={buttonClass} onClick={() => setFaqs(items => [...items, { key: crypto.randomUUID(), question: "", answer: "" }])}>Thêm câu hỏi</button></fieldset>
        <CourseSchedulePicker rows={schedule} onChange={rows => { setSchedule(rows); if (scheduleErrors.length) setScheduleErrors(validateSchedule(rows)); }} errors={scheduleErrors} serverError={error("time")} />
        <div><label className="block font-bold">Hình ảnh khóa học<input type="file" accept="image/*" multiple className={`${inputClass} font-normal`} onChange={e => { selectImages(Array.from(e.target.files ?? []), images => setGallery(current => [...current, ...images])); e.target.value = ""; }} /></label>{error("gallery") && <p role="alert" className="text-red-400">{error("gallery")}</p>}<div className="mt-3 space-y-2">{gallery.map((image, index) => <div key={`${image.slice(0, 40)}-${index}`} className="flex flex-wrap items-center gap-2"><img src={image} alt={`Hình khóa học ${index + 1}`} className="h-20 w-28 rounded object-cover" /><button type="button" className={buttonClass} disabled={!index} onClick={() => setGallery(items => move(items, index, -1))} aria-label={`Chuyển hình ${index + 1} lên`}>Lên</button><button type="button" className={buttonClass} disabled={index === gallery.length - 1} onClick={() => setGallery(items => move(items, index, 1))} aria-label={`Chuyển hình ${index + 1} xuống`}>Xuống</button><button type="button" className={buttonClass} onClick={() => setGallery(items => items.filter((_, i) => i !== index))} aria-label={`Xóa hình ${index + 1}`}>Xóa</button></div>)}</div></div>
        {field("Thứ tự", "order", order, setOrder)}<SubmitButton reading={reading > 0} />
      </form>
      <section aria-label="Xem trước khóa học chưa lưu" className={`${mobileView === "edit" ? "hidden xl:block" : "block"} min-w-0 overflow-clip rounded border border-gray-600 bg-white text-gray-900`}><div className="bg-gray-100 p-3 text-sm font-bold">Xem trước — thay đổi chưa được lưu</div><CourseDataLayout course={preview} preview /></section>
    </div>
  </div>;
}
