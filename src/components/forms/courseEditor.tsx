"use client";

import { Course, CourseFaq, CourseTopic } from "@prisma/client";
import { useFormState } from "react-dom";
import { ImageField, InputField, MultiImageField, RichTextField } from "../utils/editorUtils";
import { courseSaveAction } from "@/lib/actions";
import { courseSchema } from "@/lib/schemas";
import { useCallback, useState } from "react";
import { CourseSection, getCourseSections } from "@/lib/courseSections";
import CourseDataFields from "./courseDataFields";
import { canUpdateCourseSections, COURSE_HERO_LIMITS, COURSE_NAME_LIMIT, COURSE_SECTIONS_JSON_LIMIT, limitCourseHeroInput, limitCourseNameInput } from "@/lib/courseInputLimit";
import CourseSchedulePicker from "./courseSchedulePicker";
import { parseSchedule, serializeSchedule, validateSchedule } from "@/lib/courseSchedule";
import { parseCourseSave } from "@/lib/courseSaveValidation";
import type { Issue } from "@/lib/validation";

type CourseWithChildren = Course & { topics: CourseTopic[]; faqs: CourseFaq[] };

const CourseEditor = ({ data }: { data?: CourseWithChildren }) => {
  const [upgrade, setUpgrade] = useState(false);
  if (!data || data.layoutVersion === 1) return <CourseDataFields data={data} />;
  return <>
    <div hidden={upgrade}>
      <div className="mb-4 rounded border border-amber-400 p-4 text-amber-100">
        <p>Khóa học này đang dùng bố cục cũ. Nội dung cũ đã lưu sẽ được giữ khi chuyển sang bố cục mới. Hãy lưu các thay đổi ở bố cục cũ trước khi chuyển.</p>
        <button type="button" onClick={() => setUpgrade(true)} className="mt-3 rounded border border-sky-400 px-4 py-2 text-sky-300">Chuyển sang bố cục mới</button>
      </div>
      <LegacyCourseEditor data={data} />
    </div>
    {upgrade && <CourseDataFields data={data} onCancel={() => setUpgrade(false)} />}
  </>;
};

const LegacyCourseEditor = ({ data }: { data: Course }) => {
  const [state, dispatch] = useFormState(courseSaveAction, undefined);
  const [localIssues, setLocalIssues] = useState<{ serverState: typeof state; issues: Issue[] } | null>(null);
  const [formData] = useState(() => new FormData());
  const [sections, setSections] = useState<CourseSection[]>(() => data ? getCourseSections(data) : []);
  const [name, setName] = useState(data.name);
  const [nameLimited, setNameLimited] = useState(false);
  const [brief, setBrief] = useState(data.brief);
  const [briefLimited, setBriefLimited] = useState(false);
  const [schedule, setSchedule] = useState(() => parseSchedule(data.time));
  const [scheduleErrors, setScheduleErrors] = useState<string[]>([]);
  const updateContent = useCallback((id: string, content: string) => {
    setSections(current => current.map(section => section.id === id ? { ...section, content } : section));
  }, []);

  const moveSection = (index: number, direction: number) => {
    setSections(current => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const issues = localIssues && localIssues.serverState === state ? localIssues.issues : state?.issues ?? [];
  const submitErr = issues.reduce((obj, error) => Object.assign(obj, { [error.path]: error.message }), {}) as
    | { [key in keyof typeof courseSchema | "sections" | "registrationUrl"]: string }
    | undefined;

  const setData = useCallback((key: string, value: string) => {
    formData.set(key, value);
  }, [formData]);

  const preDispatch = () => {
    const errors = validateSchedule(schedule);
    setScheduleErrors(errors);
    formData.set("time", serializeSchedule(schedule));
    formData.set("origin", data?.name || "");
    formData.set("name", name);
    formData.set("brief", brief);
    formData.set("sections", JSON.stringify(sections));
    setLocalIssues({ serverState: state, issues: errors.length ? parseCourseSave(formData).issues.filter(issue => issue.path !== "time") : [] });
    if (errors.length) return;
    dispatch(formData);
  };

  return (
    <form action={preDispatch} noValidate className="*:mb-4">
      {(issues.length > 0 || scheduleErrors.length > 0) && <div role="alert" className="rounded border border-red-400 p-3 text-red-300"><p>Không thể lưu. Vui lòng kiểm tra các lỗi:</p><ul className="list-inside list-disc">{issues.map((issue, index) => <li key={`issue-${index}`}>{issue.message}</li>)}{scheduleErrors.map((error, index) => <li key={`schedule-${index}`}>{error}</li>)}</ul></div>}
      <label className="block font-bold">Tên khóa học
        <input className="mt-2 block w-full rounded-lg bg-gray-800 p-2 outline-none focus:ring-1 focus:ring-sky-500" value={name} onChange={event => {
          const result = limitCourseNameInput(event.target.value, name, event.target.selectionEnd ?? event.target.value.length);
          setName(result.value);
          setNameLimited(result.limited);
        }} />
        {nameLimited && <span role="alert" className="block text-sm font-normal text-red-400">Tối đa {COURSE_NAME_LIMIT} ký tự. Nội dung vượt quá đã bị loại bỏ.</span>}
        {name !== data.name && Array.from(name).length > COURSE_NAME_LIMIT && <span role="alert" className="block text-sm font-normal text-red-400">Tên mới tối đa {COURSE_NAME_LIMIT} ký tự; tên cũ có thể giữ nguyên.</span>}
        {submitErr?.name && <span role="alert" className="block text-sm font-normal text-red-400">{submitErr.name}</span>}
      </label>
      <InputField label="Đường dẫn Google Form đăng ký (không bắt buộc)" name="registrationUrl" data={data.registrationUrl ?? ""} setData={setData} submitErr={submitErr?.registrationUrl} inputAttr={{ type: "url" }} />
      <p className="text-sm text-gray-300">Để trống để dùng biểu mẫu đăng ký mặc định.</p>
      <ImageField
        label="Thumbnail"
        name="thumbnail"
        validation={courseSchema.thumbnail}
        submitErr={submitErr?.thumbnail}
        data={data?.thumbnail}
        setData={setData}
      />
      <label className="block font-bold">Mô tả tóm tắt
        <textarea className="mt-2 block h-60 w-full rounded-lg bg-gray-800 p-2 outline-none focus:ring-1 focus:ring-sky-500" value={brief} onChange={event => {
          const result = limitCourseHeroInput(event.target.value, brief, event.target.selectionEnd ?? event.target.value.length, COURSE_HERO_LIMITS.brief);
          setBrief(result.value);
          setBriefLimited(result.limited);
        }} />
        <span className="block text-sm font-normal text-gray-300">Tối đa {COURSE_HERO_LIMITS.brief} ký tự; nội dung cũ có thể giữ nguyên.</span>
        {briefLimited && <span role="alert" className="block text-sm font-normal text-red-400">Tối đa {COURSE_HERO_LIMITS.brief} ký tự. Nội dung vượt quá đã bị loại bỏ.</span>}
        {brief !== data.brief && Array.from(brief).length > COURSE_HERO_LIMITS.brief && <span role="alert" className="block text-sm font-normal text-red-400">Nội dung mới tối đa {COURSE_HERO_LIMITS.brief} ký tự; nội dung cũ có thể giữ nguyên.</span>}
        {submitErr?.brief && <span role="alert" className="block text-sm font-normal text-red-400">{submitErr.brief}</span>}
      </label>
      <div>
        <p className="mb-3 text-sm text-gray-300">Các mục bên dưới tạo nội dung và mục lục trên trang khóa học. Bạn có thể thêm, xóa và sắp xếp lại các mục.</p>
        {submitErr?.sections && <p role="alert" className="mb-3 text-sm text-red-400">{submitErr.sections}</p>}
        <div className="space-y-6">
          {sections.map((section, index) => (
            <div key={section.id} className="space-y-3 rounded-lg border border-gray-500 p-4">
              <label className="block font-bold">
                Tiêu đề mục {index + 1}
                <input
                  className="mt-2 block w-full rounded-lg bg-gray-800 p-2 outline-none focus:ring-1 focus:ring-sky-500"
                  value={section.title}
                  onChange={event => setSections(current => current.map(item => item.id === section.id ? { ...item, title: event.target.value } : item))}
                />
              </label>
              <RichTextField label="Nội dung" name={section.id} data={section.content} setData={updateContent} acceptValue={content => canUpdateCourseSections(sections, section.id, content)} limitMessage={`Tổng dữ liệu các mục tối đa ${COURSE_SECTIONS_JSON_LIMIT} ký tự (bao gồm mã định dạng). Phần nội dung vượt quá đã bị từ chối.`} />
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={index === 0} onClick={() => moveSection(index, -1)} className="rounded border px-3 py-1 disabled:opacity-40">Lên</button>
                <button type="button" disabled={index === sections.length - 1} onClick={() => moveSection(index, 1)} className="rounded border px-3 py-1 disabled:opacity-40">Xuống</button>
                <button type="button" onClick={() => setSections(current => current.filter(item => item.id !== section.id))} className="rounded border border-red-400 px-3 py-1 text-red-400">Xóa mục</button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setSections(current => [...current, { id: `muc-${crypto.randomUUID()}`, title: "", content: "" }])} className="mt-4 rounded border border-sky-400 px-4 py-2 text-sky-400">Thêm mục</button>
      </div>
      <CourseSchedulePicker rows={schedule} onChange={rows => { setSchedule(rows); if (scheduleErrors.length) setScheduleErrors(validateSchedule(rows)); }} errors={scheduleErrors} serverError={submitErr?.time} />
      <MultiImageField
        label="Hình ảnh"
        name="gallery"
        validation={courseSchema.gallery}
        submitErr={submitErr?.gallery}
        data={JSON.stringify(data?.gallery)}
        setData={setData}
      />
      <InputField
        label="Thứ tự"
        name="order"
        validation={courseSchema.order}
        submitErr={submitErr?.order}
        data={data ? String(data.order) : ""}
        setData={setData}
      />
      <div className="text-center pt-4">
        <button className="w-1/2 py-2 rounded-lg border border-sky-400 text-sky-400 hover:bg-sky-400 hover:text-white transition">
          XÁC NHẬN
        </button>
      </div>
    </form>
  );
};

export default CourseEditor;
