export const WEEKDAYS = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"] as const;

export type ScheduleRow = { day: string; start: string; end: string; legacy?: string; original?: string };
export const emptyScheduleRow = (): ScheduleRow => ({ day: "", start: "", end: "" });

const days: Record<string, string> = {
  "thứ hai": "Thứ Hai", "thứ 2": "Thứ Hai", monday: "Thứ Hai",
  "thứ ba": "Thứ Ba", "thứ 3": "Thứ Ba", tuesday: "Thứ Ba",
  "thứ tư": "Thứ Tư", "thứ 4": "Thứ Tư", wednesday: "Thứ Tư",
  "thứ năm": "Thứ Năm", "thứ 5": "Thứ Năm", thursday: "Thứ Năm",
  "thứ sáu": "Thứ Sáu", "thứ 6": "Thứ Sáu", friday: "Thứ Sáu",
  "thứ bảy": "Thứ Bảy", "thứ 7": "Thứ Bảy", saturday: "Thứ Bảy",
  "chủ nhật": "Chủ nhật", sunday: "Chủ nhật",
};

export function parseSchedule(value: string): ScheduleRow[] {
  if (!value.trim()) return [emptyScheduleRow()];
  return value.split(";").map(original => {
    const slot = original.trim();
    const timeFirst = slot.match(/^(\d{2}:\d{2})\s*[-–—]\s*(\d{2}:\d{2})\s+(.+)$/);
    const dayFirst = slot.match(/^(.+?)\s+(\d{2}:\d{2})\s*[-–—]\s*(\d{2}:\d{2})$/);
    const day = days[(timeFirst?.[3] ?? dayFirst?.[1] ?? "").toLowerCase()];
    const start = timeFirst?.[1] ?? dayFirst?.[2] ?? "";
    const end = timeFirst?.[2] ?? dayFirst?.[3] ?? "";
    if (day && validTime(start) && validTime(end) && end > start) return { day, start, end, original };
    return { ...emptyScheduleRow(), legacy: slot, original };
  });
}

function validTime(value: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function serializeSchedule(rows: ScheduleRow[]): string {
  return rows.map((row, index) => row.original ?? `${index ? " " : ""}${row.legacy !== undefined ? row.legacy : `${row.day} ${row.start} - ${row.end}`}`).join(";");
}

export function validateSchedule(rows: ScheduleRow[]): string[] {
  if (!rows.length) return ["Khung giờ mở lớp: vui lòng thêm ít nhất một khung giờ."];
  const errors: string[] = [];
  rows.forEach((row, index) => {
    if (row.legacy !== undefined) return;
    const prefix = `Khung giờ ${index + 1}:`;
    if (!row.day) errors.push(`${prefix} vui lòng chọn thứ.`);
    if (row.day && !validTime(row.start)) errors.push(`${prefix} vui lòng nhập giờ bắt đầu.`);
    if (row.day && !validTime(row.end)) errors.push(`${prefix} vui lòng nhập giờ kết thúc.`);
    if (validTime(row.start) && validTime(row.end) && row.end <= row.start) errors.push(`${prefix} giờ kết thúc phải sau giờ bắt đầu.`);
  });
  if (!errors.length && !serializeSchedule(rows).trim()) errors.push("Khung giờ mở lớp không được để trống.");
  if (serializeSchedule(rows).length > 1000) errors.push("Khung giờ mở lớp tối đa 1000 ký tự.");
  return errors;
}
