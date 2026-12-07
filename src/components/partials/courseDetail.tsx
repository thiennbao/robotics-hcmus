import { Course } from "@prisma/client";
import CourseSectionNav from "./courseSectionNav";
import CourseSchedule from "./courseSchedule";
import { getCourseSections } from "@/lib/courseSections";

const CourseDetail = ({ course }: { course: Course }) => {
  const sections = getCourseSections(course).filter(({ content }) => course.sections !== null || content.replace(/<\/?(?:p|div|span|br)\b[^>]*>/gi, "").replace(/&nbsp;|&#160;|\s/gi, "").length > 0);
  const navSections = [
    ...(course.time.split(";").some((time) => time.trim()) ? [{ id: "course-schedule:time", title: "Khung giờ mở lớp" }] : []),
    ...sections.map(({ id, title }) => ({ id, title })),
  ];

  if (!navSections.length) return null;

  return (
    <div className="container py-12 md:py-16">
      <CourseSectionNav sections={navSections} />
      <div className="max-w-4xl">
        <CourseSchedule time={course.time} />
        {sections.map(({ id, title, content }) => (
          <section key={id} id={id} className="scroll-mt-40 pt-10">
            <h2 className="mb-4 text-[1.375rem] font-semibold tracking-tight text-[#14294b] [overflow-wrap:anywhere]">{title}</h2>
            <div
              className={`break-words text-lg leading-relaxed text-slate-700 [&_a]:text-primary [&_a]:underline [&_img]:mx-auto [&_img]:h-auto [&_img]:max-w-full [&_li]:ml-6 [&_ol]:list-decimal [&_p]:mb-4 [&_ul]:list-disc ${title.toLocaleLowerCase("vi").includes("chương trình") ? "[&_:is(h1,h2,h3,h4,h5,h6)]:font-[550] [&_:is(h1,h2,h3,h4,h5,h6)]:[font-family:var(--font-course-heading)]" : ""}`}
              dangerouslySetInnerHTML={{ __html: content }}
            />
          </section>
        ))}
      </div>
    </div>
  );
};

export default CourseDetail;
