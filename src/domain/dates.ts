import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ru } from "date-fns/locale";

export type DateRange = { from: string; to: string };
export type Span = "week" | "fortnight" | "month" | "custom";
export type Period = DateRange & { span: Span };

export const dateKey = (date: Date) => format(date, "yyyy-MM-dd");
export const formatDay = (key: string) => format(parseISO(key), "dd.MM.yyyy");
export const formatMonth = (key: string) =>
  format(parseISO(key), "LLLL yyyy", { locale: ru });
export const formatRange = ({ from, to }: DateRange) =>
  from === to ? formatDay(from) : `${formatDay(from)} — ${formatDay(to)}`;
export const shiftDay = (key: string, days: number) =>
  dateKey(addDays(parseISO(key), days));
export const dayDifference = (from: string, to: string) =>
  differenceInCalendarDays(parseISO(to), parseISO(from));
export const weekday = (key: string) => parseISO(key).getDay();
export const validDate = (key: unknown): key is string => {
  if (
    typeof key !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(key) ||
    key < "1901-01-01" ||
    key > "9998-12-31"
  )
    return false;
  const date = parseISO(key);
  return isValid(date) && dateKey(date) === key;
};
export const validRange = ({ from, to }: DateRange) =>
  validDate(from) && validDate(to) && from <= to;
export const maxPeriodDays = 366;
export const validPeriod = (period: DateRange) =>
  validRange(period) && dayDifference(period.from, period.to) < maxPeriodDays;
export const overlaps = (a: DateRange, b: DateRange) =>
  a.from <= b.to && b.from <= a.to;
export const weekdays = [
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
  "Воскресенье",
];
export const weekdaysShort = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const weekdayIndex = (key: string) => (weekday(key) + 6) % 7;

export const preset = (span: Exclude<Span, "custom">, key: string): Period => {
  const date = parseISO(key);
  if (span === "month")
    return {
      span,
      from: dateKey(startOfMonth(date)),
      to: dateKey(endOfMonth(date)),
    };
  const from = dateKey(startOfWeek(date, { weekStartsOn: 1 }));
  return { span, from, to: shiftDay(from, span === "week" ? 6 : 13) };
};

export const movePeriod = (period: Period, direction: -1 | 1): Period => {
  if (period.span === "month")
    return preset(
      "month",
      dateKey(addMonths(parseISO(period.from), direction)),
    );
  const shift = (dayDifference(period.from, period.to) + 1) * direction;
  return {
    ...period,
    from: shiftDay(period.from, shift),
    to: shiftDay(period.to, shift),
  };
};
