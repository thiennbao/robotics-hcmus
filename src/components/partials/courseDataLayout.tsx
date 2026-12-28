import Link from "next/link";
import type { CourseDataView } from "@/lib/courseData";
import CourseGallery from "./courseGallery";
import CourseRegister from "./courseRegister";
import CourseSectionNav from "./courseSectionNav";
import CourseSchedule from "./courseSchedule";

import { courseRegistrationUrl } from "@/lib/courseRegistrationUrl";
const buttonClass = "mt-7 inline-flex min-h-12 items-center rounded-md bg-primary px-6 py-3 font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#163675] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transform-none motion-reduce:transition-none";

export default function CourseDataLayout({ course, preview = false }: { course: CourseDataView; preview?: boolean }) {
  const schedule = course.time.split(";").some((slot) => slot.trim());
  const registrationUrl = courseRegistrationUrl(course.registrationUrl);
  const sections = [
    ...(schedule ? [{ id: "course-schedule:time", title: "Khung giờ mở lớp" }] : []),
    ...(course.layoutOverview.trim() ? [{ id: "noi-dung", title: "Nội dung" }] : []),
    ...(course.skills.some((skill) => skill.trim()) ? [{ id: "ky-nang", title: "Kỹ năng" }] : []),
    ...(course.outcome.trim() ? [{ id: "ket-qua", title: "Kết quả" }] : []),
    ...(course.topics.length ? [{ id: "chuong-trinh", title: "Chương trình học" }] : []),
  ];
  const images = course.gallery.filter((image) => image.trim());
  const facts = [["Trình độ", course.level], ["Độ tuổi", course.ageRange], ["Chủ đề", course.subject], ["Thời lượng", course.duration]];
  const imageAlt = course.imageAlt || course.title || "Hình ảnh khóa học";

  return (
    <main className="min-w-0 [overflow-wrap:anywhere]">
      <div aria-hidden="true" className="h-40 bg-[#14294b] md:h-32" />
      <section className="border-b border-slate-200 bg-[#f6f5f4]">
        <div className="container grid items-center gap-8 pb-20 pt-10 md:grid-cols-[1.2fr_.8fr] md:gap-14 md:pb-24">
          <div className="order-2 min-w-0 md:order-1">
            <nav aria-label="Đường dẫn" className="mb-7 flex min-w-0 items-baseline gap-1 text-sm text-slate-600">{preview ? <span className="shrink-0 font-semibold text-primary">Khóa học</span> : <Link href="/courses" className="shrink-0 font-semibold text-primary hover:underline">Khóa học</Link>} <span aria-hidden="true">/</span> <span className="min-w-0 truncate" title={course.title}>{course.title}</span></nav>
            <p title={course.subject} className={`${course.subject.trim() ? "" : "hidden md:block"} truncate text-xs font-bold uppercase tracking-[.12em] text-primary md:min-h-4`}>{course.subject}</p>
            <h1 title={course.title} className="mt-4 line-clamp-2 text-4xl font-bold leading-tight tracking-tight text-[#14294b] md:min-h-[2em] md:max-w-[30rem] md:text-5xl">{course.title}</h1>
            <p title={course.brief} className={`${course.brief.trim() ? "" : "hidden md:block"} mt-5 line-clamp-3 max-w-2xl whitespace-pre-wrap text-lg leading-relaxed text-slate-600 md:line-clamp-2 md:min-h-[3.25em] md:max-w-[30rem]`}>{course.brief}</p>
            {preview ? <button type="button" disabled className={`${buttonClass} cursor-not-allowed opacity-60`}>Đăng ký khóa học</button> : <a href={registrationUrl} target="_blank" rel="noopener noreferrer" className={buttonClass}>Đăng ký khóa học</a>}
            {preview && <p className="mt-2 text-sm text-slate-600">Đường dẫn đăng ký: {course.registrationUrl?.trim() && registrationUrl !== course.registrationUrl.trim() ? "Không hợp lệ" : registrationUrl}</p>}
          </div>
          {course.thumbnail.trim() && (
            // Raw images also support local data URLs in the unsaved preview.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={course.thumbnail} alt={imageAlt} className="order-1 aspect-[16/10] w-full max-w-md justify-self-center rounded-xl object-cover shadow-[0_16px_36px_rgba(30,70,130,0.13)] md:order-2" />
          )}
        </div>
      </section>
      <div className="container relative -mt-12"><dl aria-label="Thông tin khóa học" className="grid grid-cols-2 rounded-[10px] bg-white py-2 shadow-[0_10px_24px_rgba(20,41,75,0.15)] md:grid-cols-4 md:py-6">{facts.map(([label, value], index) => <div key={label} className="min-w-0 border-[#dce5f1] px-5 py-4 even:border-l md:py-1 md:[&:not(:first-child)]:border-l"><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 flex min-w-0 items-center gap-2 text-lg font-bold text-[#14294b]">{index === 0 && course.levelBars !== null && <span aria-hidden="true" className="flex h-4 shrink-0 items-end gap-0.5">{[1, 2, 3].map((bar) => <span key={bar} className={`w-1 rounded-sm ${bar <= course.levelBars! ? "bg-[#7953a5]" : "bg-[#e4dced]"}`} style={{ height: `${bar * 4 + 3}px` }} />)}</span>}<span title={value} className="min-w-0 truncate">{value}</span></dd></div>)}</dl></div>
      <div className="container pb-12 pt-10"><div>
        {sections.length > 0 && <CourseSectionNav sections={sections} preview={preview} />}
        <CourseSchedule time={course.time} />
        {course.layoutOverview.trim() && <section id="noi-dung" className="scroll-mt-24 pt-10"><h2 className="text-[1.375rem] font-semibold text-[#14294b]">Nội dung</h2><p className="mt-4 whitespace-pre-wrap text-lg leading-relaxed text-slate-600">{course.layoutOverview}</p></section>}
        {course.skills.some((skill) => skill.trim()) && <section id="ky-nang" className="scroll-mt-24 pt-10"><h2 className="text-[1.375rem] font-semibold text-[#14294b]">Kỹ năng</h2><ul className="mt-5 flex flex-wrap gap-2.5">{course.skills.map((skill, index) => skill.trim() && <li key={index} className="max-w-full rounded-2xl bg-[#f3edf6] px-4 py-2.5 text-sm font-bold text-[#674879]">{skill}</li>)}</ul></section>}
        {course.outcome.trim() && <section id="ket-qua" className="scroll-mt-24 pt-10"><h2 className="text-[1.375rem] font-semibold text-[#14294b]">Kết quả</h2><p className="mt-4 whitespace-pre-wrap text-lg leading-relaxed text-slate-600">{course.outcome}</p></section>}
        {course.topics.length > 0 && <section id="chuong-trinh" className="scroll-mt-24 pt-10"><h2 id="curriculum-heading" className="text-[1.375rem] font-semibold text-[#14294b]">Chương trình học</h2><p className="mt-4 text-lg leading-relaxed text-slate-600">Khám phá các chủ đề trong chương trình học.</p><div role="region" aria-labelledby="curriculum-heading" tabIndex={0} className="mt-5 max-h-[351px] w-full overflow-y-auto rounded-[10px] border border-[#dce5f1] px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary md:max-h-[521px] md:px-6">{course.topics.map((topic, index) => <details key={topic.id} className="group border-[#dce5f1] [&:not(:first-child)]:border-t"><summary className="flex cursor-pointer list-none items-center gap-4 py-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">{images.length > 0 && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={images[index % images.length]} alt="" className="aspect-video w-20 shrink-0 rounded-md object-cover md:w-28" />)}<span className="min-w-0 flex-1"><span className="block text-lg font-[550] [font-family:var(--font-course-heading)] text-[#14294b] underline underline-offset-2">{topic.title}</span><span className="mt-1 block text-sm text-slate-600">Chủ đề {index + 1}</span></span><span aria-hidden="true" className="mr-1 h-2.5 w-2.5 shrink-0 rotate-45 border-b-2 border-r-2 border-primary group-open:rotate-[225deg]" /></summary><p className="whitespace-pre-wrap pb-6 text-lg leading-relaxed text-slate-600">{topic.description}</p></details>)}</div></section>}
      </div></div>
      {images.length > 0 && <CourseGallery gallery={images} imageAlts={images.map((_, index) => `${imageAlt}, hình ${index + 1}`)} className="overflow-hidden pb-12" />}
      {course.faqs.length > 0 && <section className="container pb-16" aria-labelledby="course-faq-heading"><h2 id="course-faq-heading" className="text-2xl font-[550] [font-family:var(--font-course-heading)] text-[#14294b]">Câu hỏi thường gặp</h2><p className="mt-2 text-sm text-slate-600">Những điều cần biết về khóa học</p><div className="mt-5 w-full rounded-[10px] border border-[#dce5f1] px-5 md:px-7">{course.faqs.map((faq) => <details key={faq.id} className="group border-[#dce5f1] [&:not(:first-child)]:border-t"><summary className="flex cursor-pointer list-none items-center gap-4 py-5 font-bold text-[#14294b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden"><span aria-hidden="true" className="ml-1 h-2.5 w-2.5 shrink-0 rotate-45 border-b-2 border-r-2 border-primary group-open:rotate-[225deg]" /><span className="min-w-0">{faq.question}</span></summary><p className="whitespace-pre-wrap pb-6 leading-relaxed text-slate-600">{faq.answer}</p></details>)}</div></section>}
      {preview ? <section className="container pb-16 md:pb-20"><div className="mx-auto max-w-4xl rounded-[10px] bg-[#e7f0ff] p-7 text-center"><h2 className="text-2xl font-[550] [font-family:var(--font-course-heading)] text-[#14294b]">Quan tâm đến khóa học?</h2><p className="mt-3 leading-relaxed text-slate-600">Điền biểu mẫu đăng ký để liên hệ về khóa học.</p><button type="button" disabled className="mt-5 inline-flex min-h-12 cursor-not-allowed items-center rounded-md bg-primary px-6 py-3 font-bold text-white opacity-60">Đăng ký khóa học ↗</button></div></section> : <CourseRegister registrationUrl={registrationUrl} />}
    </main>
  );
}
