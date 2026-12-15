const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatMonthLabel(year, month) {
  return `${MONTH_NAMES[month]} ${year}`;
}

export function shiftMonth(year, month, delta) {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

export function parseIsoYearMonth(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) - 1 };
}

export function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildMonthGrid(year, month) {
  const firstWeekday = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const mm = String(month + 1).padStart(2, '0');
  const days = Array.from({ length: totalDays }, (_, i) => {
    const day = i + 1;
    const dd = String(day).padStart(2, '0');
    return { day, iso: `${year}-${mm}-${dd}` };
  });
  return { leadingEmptyCells: firstWeekday, days };
}

export function collectActiveMonths(bookedDates = [], blockedDates = []) {
  const seen = new Map();
  for (const iso of [...bookedDates, ...blockedDates].sort()) {
    const ym = parseIsoYearMonth(iso);
    if (!ym) continue;
    const key = `${ym.year}-${String(ym.month + 1).padStart(2, '0')}`;
    if (!seen.has(key)) {
      seen.set(key, { ...ym, key, label: formatMonthLabel(ym.year, ym.month) });
    }
  }
  return Array.from(seen.values());
}
