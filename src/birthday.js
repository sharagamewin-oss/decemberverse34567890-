import { MONTHS } from './ui.js';

export const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

// 29 Feb birthdays are celebrated on 28 Feb in years that have no 29 Feb.
function celebrationDate(year, day, month) {
  const d = month === 2 && day === 29 && !isLeap(year) ? 28 : day;
  return new Date(year, month - 1, d);
}

/** Whole local calendar days until the next birthday (0 = today). Uses the device's local date. */
export function daysUntil(day, month, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = celebrationDate(today.getFullYear(), day, month);
  if (next < today) next = celebrationDate(today.getFullYear() + 1, day, month);
  return { days: Math.round((next - today) / 86400000), next };
}

export const formatBirthday = (day, month) => `${day} ${MONTHS[month - 1]}`;
