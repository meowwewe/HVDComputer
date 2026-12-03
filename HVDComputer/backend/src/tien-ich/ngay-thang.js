function ngayISO(year, month, day) {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function ngayVietNam(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const value = type => parts.find(part => part.type === type).value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function laNgayISO(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function khoangNgayTongQuan(range, from, to, today = ngayVietNam()) {
  if (!laNgayISO(today)) return null;
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  let start;
  let end;

  if (range === "ngay") {
    start = end = today;
  } else if (range === "tuan") {
    const mondayOffset = (date.getUTCDay() + 6) % 7;
    date.setUTCDate(date.getUTCDate() - mondayOffset);
    start = ngayISO(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
    date.setUTCDate(date.getUTCDate() + 6);
    end = ngayISO(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  } else if (range === "thang") {
    start = ngayISO(year, month, 1);
    end = ngayISO(year, month, new Date(Date.UTC(year, month, 0)).getUTCDate());
  } else if (range === "nam") {
    start = ngayISO(year, 1, 1);
    end = ngayISO(year, 12, 31);
  } else if (range === "tuy_chon" && laNgayISO(from) && laNgayISO(to) && from <= to) {
    start = from;
    end = to;
  } else {
    return null;
  }

  return { tu_ngay: start, den_ngay: end };
}
