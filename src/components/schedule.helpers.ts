import { changeLabels, type Day, type Span } from "../domain";

export const periodOptions: { value: Span; label: string }[] = [
  { value: "week", label: "Неделя" },
  { value: "fortnight", label: "2 недели" },
  { value: "month", label: "Месяц" },
  { value: "custom", label: "Свой период" },
];

export const viewOptions = [
  { value: "calendar", label: "Календарь" },
  { value: "list", label: "Список" },
];
export const changeOptions = Object.entries(changeLabels).map(
  ([value, label]) => ({ value, label }),
);

export const calendarWeeks = (days: Day[], offset: number) => {
  const cells: (Day | undefined)[] = [
    ...Array<undefined>(offset).fill(undefined),
    ...days,
  ];
  while (cells.length % 7) cells.push(undefined);
  return Array.from({ length: cells.length / 7 }, (_, index) =>
    cells.slice(index * 7, index * 7 + 7),
  );
};
