"use client";

import { emptyScheduleRow, ScheduleRow, WEEKDAYS } from "@/lib/courseSchedule";

const inputClass = "mt-1 block w-full rounded border border-gray-600 bg-gray-800 p-2 font-normal text-white";
const buttonClass = "rounded border border-sky-400 px-3 py-2 text-sky-300";

export default function CourseSchedulePicker({ rows, onChange, errors, serverError }: {
  rows: ScheduleRow[];
  onChange: (rows: ScheduleRow[]) => void;
  errors: string[];
  serverError?: string;
}) {
  const update = (index: number, patch: Partial<ScheduleRow>) => onChange(rows.map((row, i) => i === index ? { ...row, ...patch, original: undefined } : row));
  return <fieldset className="space-y-3">
    <legend className="font-bold">Khung giờ mở lớp</legend>
    {serverError && <p role="alert" className="text-red-400">{serverError}</p>}
    {errors.map((error, index) => <p key={index} role="alert" className="text-red-400">{error}</p>)}
    {rows.map((row, index) => <div key={index} className="space-y-3 rounded border border-gray-600 p-3">
      <p className="font-semibold">Khung giờ {index + 1}</p>
      {row.legacy !== undefined ? <>
        <p className="whitespace-pre-wrap break-words text-amber-300">Lịch cũ: {row.legacy || "(trống)"}</p>
        <button type="button" className={buttonClass} onClick={() => update(index, { ...emptyScheduleRow(), legacy: undefined })}>Thay lịch cũ {index + 1}</button>
      </> : <>
        <label className="block">Thứ của khung giờ {index + 1}<select className={inputClass} value={row.day} onChange={event => update(index, { day: event.target.value })}>
          <option value="">Chọn thứ</option>{WEEKDAYS.map(day => <option key={day} value={day}>{day}</option>)}
        </select></label>
        {row.day && <div className="flex flex-wrap gap-3">
          <label className="block flex-1">Giờ bắt đầu khung giờ {index + 1}<input type="time" className={inputClass} value={row.start} onChange={event => update(index, { start: event.target.value })} /></label>
          <label className="block flex-1">Giờ kết thúc khung giờ {index + 1}<input type="time" className={inputClass} value={row.end} onChange={event => update(index, { end: event.target.value })} /></label>
        </div>}
      </>}
      <button type="button" className={buttonClass} onClick={() => onChange(rows.filter((_, i) => i !== index))}>Xóa khung giờ {index + 1}</button>
    </div>)}
    <button type="button" className={buttonClass} onClick={() => onChange([...rows, emptyScheduleRow()])}>Thêm khung giờ</button>
  </fieldset>;
}
