export const employees = {
  employee1: "Александр",
  employee2: "Сергей",
  employee3: "Владислав",
  employee4: "Таисия",
};

export type Employee = keyof typeof employees;

export const employeeOptions = Object.entries(employees).map(
  ([value, label]) => ({ value, label }),
);

export const baseSchedule: Partial<Record<number, Employee>> = {
  2: "employee1",
  3: "employee2",
  4: "employee3",
  5: "employee4",
};

export const initialRotation = {
  order: ["employee4", "employee1", "employee2", "employee3"] as Employee[],
  anchors: [
    { date: "2026-05-04", person: "employee4" as Employee },
    { date: "2026-07-06", person: "employee1" as Employee },
    { date: "2026-09-07", person: "employee2" as Employee },
  ],
};
