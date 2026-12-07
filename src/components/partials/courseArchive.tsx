import db from "@/lib/db";
import Image from "next/image";
import Link from "next/link";
import { HTMLAttributes } from "react";
import { demoCourses } from "@/lib/demoCourses";

type CardCourse = {
  href: string;
  title: string;
  thumbnail: string;
  demo?: boolean;
  subject?: string | null;
  skills?: string[];
  level?: string | null;
  levelBars?: number | null;
  age?: string | null;
  brief?: string;
};

function CourseCard({ course }: { course: CardCourse }) {
  const skills = (course.skills ?? []).map((skill) => skill.trim()).filter(Boolean).slice(0, 3);
  return (
    <article className="group flex min-w-0 snap-start flex-col overflow-hidden rounded-xl border border-[#dce5f1] bg-white transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(30,70,130,0.1)]">
      <Link href={course.href} tabIndex={-1} aria-hidden="true" className="overflow-hidden bg-[#e5effc]">
        {course.demo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.thumbnail} alt="" className="aspect-video w-full object-cover" />
        ) : (
          <Image src={course.thumbnail} alt="" width={800} height={450} className="aspect-video w-full object-cover" />
        )}
      </Link>
      <div className="flex min-h-[200px] min-w-0 flex-col p-[18px]">
        {(course.subject?.trim() || skills.length > 0) && <div className="flex flex-wrap gap-2">
          {course.subject?.trim() && <span className="line-clamp-2 max-w-full rounded-full bg-[#f3edf6] px-[9px] py-[5px] text-xs font-bold text-[#674879] [overflow-wrap:anywhere]">{course.subject}</span>}
          {skills.map((skill, index) => <span key={index} className="line-clamp-2 max-w-full rounded-full bg-[#f3edf6] px-[9px] py-[5px] text-xs font-bold text-[#674879] [overflow-wrap:anywhere]">{skill}</span>)}
        </div>}
        <h3 className="mb-4 mt-[13px] min-h-[2.7em] shrink-0 text-lg font-bold leading-[1.35] [overflow-wrap:anywhere]">
          <Link href={course.href} className="line-clamp-2 hover:text-[#1752b8] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1752b8]">{course.title}</Link>
        </h3>
        {(course.level?.trim() || course.age?.trim()) ? <div className="mt-auto text-[13px] leading-normal text-[#52627a] [overflow-wrap:anywhere]">
          {course.level?.trim() && <p>Trình độ <strong className="mt-[3px] flex items-center gap-2 text-sm">{course.levelBars != null && course.levelBars >= 1 && course.levelBars <= 3 && <span aria-hidden="true" className="flex h-4 shrink-0 items-end gap-0.5">{[1, 2, 3].map((bar) => <span key={bar} className={`w-1 rounded-sm ${bar <= course.levelBars! ? "bg-[#7953a5]" : "bg-[#e4dced]"}`} style={{ height: `${bar * 4 + 3}px` }} />)}</span>}<span className="line-clamp-2 min-w-0">{course.level}</span></strong></p>}
          {course.age?.trim() && <p className="mt-2">Độ tuổi phù hợp <strong className="mt-[3px] line-clamp-2 text-sm">{course.age}</strong></p>}
        </div> : course.brief?.trim() && <p className="line-clamp-4 text-[13px] leading-normal text-[#52627a] [overflow-wrap:anywhere]">{course.brief}</p>}
      </div>
    </article>
  );
}

const CourseArchive = async (props: HTMLAttributes<HTMLDivElement>) => {
  const courses = await db.course.findMany({
    orderBy: { order: "asc" },
  });
  const visibleDemoCourses = process.env.NODE_ENV === "development" ? demoCourses : [];

  return (
    <section {...props}>
      <div className="container">
        {/*{visibleDemoCourses.length > 0 && (
          <p className="mb-5 text-center text-sm text-[#52627a]">Khóa học mẫu chỉ hiển thị trong môi trường phát triển và không nhận đăng ký.</p>
        )}*/}
        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.name} course={{ href: `/courses/${encodeURIComponent(course.name)}`, title: course.name, thumbnail: course.thumbnail, subject: course.subject, skills: course.skills, level: course.level, levelBars: course.levelBars, age: course.ageRange, brief: course.brief }} />
          ))}
          {visibleDemoCourses.map((course) => (
            <CourseCard key={course.id} course={{ href: `/courses/${course.id}`, title: course.title, thumbnail: course.images[0], demo: true, subject: course.subject, skills: course.skills, level: course.level, levelBars: course.levelBars, age: course.age, brief: course.brief }} />
          ))}
        </div>
        {courses.length === 0 && visibleDemoCourses.length === 0 && (
          <div className="rounded-xl border border-[#dce5f1] bg-white px-6 py-10 text-[#52627a]">
            <p>Hiện chưa có khóa học nào.</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default CourseArchive;
