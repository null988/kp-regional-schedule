import {
  baseSchedule,
  employees,
  federalHolidays,
  holidaysByYear,
  type Employee,
} from "../config";
import {
  dayDifference,
  overlaps,
  shiftDay,
  validDate,
  validPeriod,
  validRange,
  weekday,
  type DateRange,
} from "./dates";

export type Rotation = {
  order: Employee[];
  anchors: { date: string; person: Employee }[];
};
export const changeLabels = {
  replacement: "Замена",
  leave: "Отпуск",
  holiday: "Дополнительный выходной",
};
export type ChangeKind = keyof typeof changeLabels;
export type Change = DateRange & {
  id: string;
  kind: ChangeKind;
  person?: Employee;
  note: string;
};
export const statusLabels = {
  assigned: "Назначено",
  replacement: "Замена",
  conflict: "Конфликт",
  off: "Выходной",
};
export type Status = keyof typeof statusLabels;
export type Day = {
  date: string;
  status: Status;
  person?: Employee;
  note: string;
  changeId?: string;
};
export type Issue = { date: string; message: string; changeId?: string };

export const isEmployee = (person: unknown): person is Employee =>
  typeof person === "string" && Object.hasOwn(employees, person);

export const rotationError = ({ order, anchors }: Rotation) => {
  if (
    order.length !== Object.keys(employees).length ||
    new Set(order).size !== order.length ||
    !order.every(isEmployee)
  ) {
    return "Укажите каждого сотрудника в порядке ротации ровно один раз.";
  }
  if (
    !anchors.length ||
    anchors.some(
      ({ date, person }) =>
        !validDate(date) || weekday(date) !== 1 || !order.includes(person),
    )
  ) {
    return "Добавьте хотя бы один опорный понедельник и выберите сотрудника.";
  }
  if (new Set(anchors.map(({ date }) => date)).size !== anchors.length)
    return "Опорные понедельники должны иметь разные даты.";
  return "";
};

export const mondayDuty = (date: string, rotation: Rotation) => {
  const anchors = [...rotation.anchors].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const anchor =
    [...anchors].reverse().find((item) => item.date <= date) ?? anchors[0];
  if (!anchor) return undefined;
  const { order } = rotation;
  const index =
    order.indexOf(anchor.person) + dayDifference(anchor.date, date) / 7;
  return order[((index % order.length) + order.length) % order.length];
};

export const holidayFor = (date: string) => {
  const fixed = federalHolidays[date.slice(5)];
  const year = holidaysByYear[date.slice(0, 4)];
  if (fixed || year) return fixed ?? year[date];
  if (
    weekday(date) === 1 &&
    date.slice(5, 7) !== "01" &&
    [-2, -1].some((days) => federalHolidays[shiftDay(date, days).slice(5)])
  ) {
    return "Перенос выходного";
  }
  return undefined;
};

export const calculateSchedule = (
  period: DateRange,
  rotation: Rotation,
  changes: Change[],
) => {
  const days: Day[] = [];
  const issues: Issue[] = [];
  if (!validPeriod(period))
    return {
      days,
      issues: [
        { date: period.from, message: "Некорректный диапазон периода." },
      ],
    };
  const rotationProblem = rotationError(rotation);
  if (rotationProblem)
    issues.push({ date: period.from, message: rotationProblem });
  const relevant = changes.filter((change) => {
    if (validRange(change)) return overlaps(change, period);
    issues.push({
      date: change.from,
      message: "Некорректный диапазон изменения.",
      changeId: change.id,
    });
    return false;
  });

  for (let date = period.from; date <= period.to; date = shiftDay(date, 1)) {
    const active = relevant.filter(
      (change) => change.from <= date && date <= change.to,
    );
    const replacements = active.filter(({ kind }) => kind === "replacement");
    const holidays = active.filter(({ kind }) => kind === "holiday");
    const leaves = active.filter(({ kind }) => kind === "leave");
    const duplicateLeave = leaves.find((leave, index) =>
      leaves.slice(0, index).some((item) => item.person === leave.person),
    );
    const replacement = replacements[0];
    const extraHoliday = holidays[0];
    const holiday = holidayFor(date);
    const day = weekday(date);
    const off = Boolean(extraHoliday || holiday || day === 0 || day === 6);
    const base =
      day === 1
        ? rotationProblem
          ? undefined
          : mondayDuty(date, rotation)
        : baseSchedule[day];
    const person = replacement?.person ?? base;
    const leave = person && leaves.find((item) => item.person === person);
    const conflicts = [
      off &&
        replacement && {
          message: "Замена внесена на нерабочий день",
          changeId: replacement.id,
        },
      replacements.length > 1 && {
        message: "На один день внесено несколько замен",
        changeId: replacement.id,
      },
      holidays.length > 1 && {
        message: "Пересекаются записи о дополнительных выходных",
        changeId: extraHoliday.id,
      },
      duplicateLeave && {
        message: "Пересекаются записи об отпуске одного сотрудника",
        changeId: duplicateLeave.id,
      },
      !off &&
        leave && {
          message: `${employees[person]} в отпуске. Нужна замена`,
          changeId: replacement?.id ?? leave.id,
        },
      !off &&
        !person && { message: "Рабочий день без назначенного сотрудника" },
    ];
    const messages = conflicts.flatMap((issue) =>
      issue ? [{ date, ...issue }] : [],
    );
    issues.push(...messages);
    if (messages.length) {
      days.push({
        date,
        status: "conflict",
        note: messages.map(({ message }) => message).join(". "),
        changeId: messages[0].changeId,
      });
    } else if (off) {
      days.push({
        date,
        status: "off",
        note: extraHoliday
          ? extraHoliday.note || changeLabels.holiday
          : (holiday ?? ""),
        changeId: extraHoliday?.id,
      });
    } else {
      days.push({
        date,
        status: replacement ? "replacement" : "assigned",
        person,
        note: replacement?.note ?? "",
        changeId: replacement?.id,
      });
    }
  }
  return { days, issues };
};

export const daySummary = ({ person, status, note }: Day) =>
  [person && employees[person], statusLabels[status], note]
    .filter(Boolean)
    .join(" · ");
