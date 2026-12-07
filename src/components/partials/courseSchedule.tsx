export default function CourseSchedule({ time }: { time: string }) {
  const slots = time.split(";").map((slot) => slot.trim()).filter(Boolean);
  if (!slots.length) return null;

  return (
    <section id="course-schedule:time" className="scroll-mt-40 pt-10">
      <h2 className="text-[1.375rem] font-semibold text-[#14294b]">Khung giờ mở lớp</h2>
      <ul className="mt-2 w-full max-w-[560px] divide-y divide-[#dce5f1]">
        {slots.map((slot, index) => {
          const timeFirst = slot.match(/^(\d{1,2}(?::\d{2}|h\d{0,2})(?:\s*[-–—]\s*\d{1,2}(?::\d{2}|h\d{0,2}))?)\s*[,–—-]?\s+((?:thứ\s*(?:[2-7]|hai|ba|tư|năm|sáu|bảy)|chủ\s*nhật)(?:\s*(?:,|và|&)\s*(?:thứ\s*(?:[2-7]|hai|ba|tư|năm|sáu|bảy)|chủ\s*nhật))*)$/i);
          const timeStart = slot.search(/\b\d{1,2}(?::\d{2}|[hH](?:\d{1,2})?)/);
          const day = timeFirst ? timeFirst[2] : timeStart > 0 ? slot.slice(0, timeStart).replace(/\s*[-–—,:]\s*$/, "").trim() : "";
          const hours = timeFirst ? timeFirst[1] : day ? slot.slice(timeStart).trim() : "";
          return (
            <li key={index} className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-4 py-2 text-base text-[#14294b]">
              <span className="min-w-0 font-normal [overflow-wrap:anywhere]">{day || slot}</span>
              {hours && <span className="min-w-0 text-slate-600 [overflow-wrap:anywhere]">{hours}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
