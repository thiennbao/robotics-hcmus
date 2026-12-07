import type { DemoCourse } from "@/lib/demoCourses";
import { demoCourseToView } from "@/lib/courseData";
import CourseDataLayout from "./courseDataLayout";

export default function CourseDemo({ course }: { course: DemoCourse }) {
  return <CourseDataLayout course={demoCourseToView(course)} />;
}
