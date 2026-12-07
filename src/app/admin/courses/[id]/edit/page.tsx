import CourseEditor from "@/components/forms/courseEditor";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaAngleDoubleRight } from "react-icons/fa";
import db from "@/lib/db";

export default async function CourseEditPage({ params }: { params: { id: string } }) {
  const name = decodeURIComponent(params.id);
  const data = await db.course.findUnique({
    where: { name },
    include: {
      topics: { orderBy: { position: "asc" } },
      faqs: { orderBy: { position: "asc" } },
    },
  });

  if (!data) notFound();

  return (
    <div className="course-editor-page text-light">
      <h2 className="text-3xl mb-6">COURSE DASHBOARD</h2>
      <div className="bg-gray-700 rounded-xl *:px-4 sm:*:px-8 xl:*:px-12 *:py-6">
        <div className="border-b border-gray-500 flex items-center">
          <Link href="/admin/courses" className="font-bold hover:text-sky-500 transition">
            Courses
          </Link>
          <FaAngleDoubleRight className="mx-2" />
          <span className="text-nowrap overflow-hidden text-ellipsis">{data.name}</span>
        </div>
        <CourseEditor data={data} />
      </div>
    </div>
  );
}
