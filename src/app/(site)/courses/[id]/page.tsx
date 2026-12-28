import CourseDetail from "@/components/partials/courseDetail";
import CourseGallery from "@/components/partials/courseGallery";
import CourseRegister from "@/components/partials/courseRegister";
import CourseDemo from "@/components/partials/courseDemo";
import { demoCourses } from "@/lib/demoCourses";
import CourseDataLayout from "@/components/partials/courseDataLayout";
import { courseRecordToView } from "@/lib/courseData";
import { courseRegistrationUrl } from "@/lib/courseRegistrationUrl";
import Image from "next/image";
import Link from "next/link";
import db from "@/lib/db";
import { Metadata } from "next";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const name = decodeURIComponent(params.id);
  const demo = process.env.NODE_ENV === "development" ? demoCourses.find((course) => course.id === name) : undefined;
  if (demo) {
    return { title: `${demo.title} (minh họa) | Robotics & IoT HCMUS`, robots: { index: false, follow: false } };
  }
  const course = await db.course.findUnique({ where: { name } });
  if (!course) return {};

  return {
    title: `${course?.name} | Robotics & IoT HCMUS`,
    description: `Khóa học ${course?.name} tại câu lạc bộ Robotics and IoT (Internet of Things) Trường Đại học Khoa học Tự nhiên - Đại học Quốc gia TP.HCM`,
    openGraph: {
      title: `${course?.name} | Robotics & IoT HCMUS`,
      description: `Khóa học ${course?.name} tại câu lạc bộ Robotics and IoT (Internet of Things) Trường Đại học Khoa học Tự nhiên - Đại học Quốc gia TP.HCM`,
      type: "website",
      images: [course.thumbnail, ...course.gallery],
    },
    twitter: {
      card: "summary_large_image",
      title: `${course?.name} | Robotics & IoT HCMUS`,
      description: `${course?.name} tại câu lạc bộ Robotics and IoT (Internet of Things) Trường Đại học Khoa học Tự nhiên - Đại học Quốc gia TP.HCM`,
      images: [course.thumbnail, ...course.gallery],
    },
  };
}

export default async function CourseDetailPage({ params }: { params: { id: string } }) {
  const name = decodeURIComponent(params.id);
  const demo = process.env.NODE_ENV === "development" ? demoCourses.find((course) => course.id === name) : undefined;
  if (demo) return <CourseDemo course={demo} />;

  const course = await db.course.findUnique({
    where: { name },
    include: {
      topics: { orderBy: [{ position: "asc" }, { id: "asc" }] },
      faqs: { orderBy: [{ position: "asc" }, { id: "asc" }] },
    },
  });

  if (!course) notFound();


  if (course.layoutVersion === 1) {
    return <CourseDataLayout course={courseRecordToView(course)} />;
  }

  return (
    <main>
      <div aria-hidden="true" className="h-32 bg-[#14294b]" />
      <section className="border-b border-slate-200 bg-[#f6f5f4]">
        <div className="container grid items-center gap-8 pb-20 pt-10 md:grid-cols-[1.2fr_.8fr] md:gap-14 md:pb-24 md:pt-16">
          <div className="order-2 min-w-0 [overflow-wrap:anywhere] md:order-1">
            <nav aria-label="Đường dẫn" className="mb-7 flex min-w-0 items-baseline gap-1 text-sm text-slate-600">
              <Link href="/courses" className="shrink-0 font-semibold text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                Khóa học
              </Link>
              <span aria-hidden="true"> / </span>
              <span title={course.name} className="min-w-0 truncate">{course.name}</span>
            </nav>
            <p className="text-xs font-bold uppercase tracking-[.12em] text-primary">Robotics &amp; IoT HCMUS</p>
            <h1 title={course.name} className="mt-4 line-clamp-2 text-4xl font-bold leading-tight tracking-tight text-[#14294b] md:min-h-[2em] md:max-w-[30rem] md:text-5xl">{course.name}</h1>
            <p title={course.brief} className={`${course.brief.trim() ? "" : "hidden md:block"} mt-5 line-clamp-3 max-w-2xl whitespace-pre-wrap text-lg leading-relaxed text-slate-600 md:line-clamp-2 md:min-h-[3.25em] md:max-w-[30rem]`}>{course.brief}</p>
            <a href={courseRegistrationUrl(course.registrationUrl)} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex min-h-12 items-center rounded-md bg-primary px-6 py-3 font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#163675] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary motion-reduce:transform-none motion-reduce:transition-none">
              Đăng ký khóa học
            </a>
          </div>
          <div className="order-1 w-full max-w-md justify-self-center overflow-hidden rounded-xl shadow-[0_16px_36px_rgba(30,70,130,0.13)] md:order-2">
            <Image src={course.thumbnail} alt={course.name} width={1200} height={750} priority className="aspect-[16/10] w-full object-cover" />
          </div>
        </div>
      </section>
      <CourseDetail course={course} />
      {course.gallery.length > 0 && (
        <CourseGallery gallery={course.gallery} className="overflow-hidden pb-16 md:pb-20" />
      )}
      <CourseRegister registrationUrl={courseRegistrationUrl(course.registrationUrl)} />
    </main>
  );
}
