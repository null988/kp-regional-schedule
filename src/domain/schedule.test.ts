import { describe, expect, it } from "vitest";
import { initialRotation } from "../config";
import {
  calculateSchedule,
  holidayFor,
  mondayDuty,
  movePeriod,
  preset,
  rotationError,
  type Change,
} from "./index";

const july = { from: "2026-07-06", to: "2026-07-12" };
const replacement: Change = {
  id: "one",
  kind: "replacement",
  from: "2026-07-06",
  to: "2026-07-07",
  person: "employee4",
  note: "Два дня",
};

describe("Расчёт графика", () => {
  it("назначает сотрудников по базовой схеме и оставляет выходные", () => {
    const { days, issues } = calculateSchedule(july, initialRotation, []);
    expect(days.map(({ person }) => person)).toEqual([
      "employee1",
      "employee1",
      "employee2",
      "employee3",
      "employee4",
      undefined,
      undefined,
    ]);
    expect(days.slice(-2).every(({ status }) => status === "off")).toBe(true);
    expect(issues).toEqual([]);
  });

  it("считает ротацию до первой опоры и переключается на новые опоры", () => {
    expect(mondayDuty("2026-04-27", initialRotation)).toBe("employee3");
    expect(mondayDuty("2026-05-04", initialRotation)).toBe("employee4");
    expect(mondayDuty("2026-07-06", initialRotation)).toBe("employee1");
    expect(mondayDuty("2026-09-07", initialRotation)).toBe("employee2");
  });

  it("учитывает праздничный понедельник в ротации", () => {
    const { days } = calculateSchedule(
      { from: "2026-05-11", to: "2026-05-18" },
      initialRotation,
      [],
    );
    expect(days[0]).toMatchObject({ status: "off", note: "Перенос выходного" });
    expect(days.at(-1)).toMatchObject({ person: "employee2" });
  });

  it("учитывает переносы 2027 года и оставляет рабочую по календарю субботу выходным отдела", () => {
    expect(holidayFor("2027-06-14")).toBe("Перенос выходного");
    const { days } = calculateSchedule(
      { from: "2027-02-20", to: "2027-02-23" },
      initialRotation,
      [],
    );
    expect(days.map(({ status }) => status)).toEqual([
      "off",
      "off",
      "off",
      "off",
    ]);
  });

  it("применяет замены на один день и диапазон без сдвига ротации", () => {
    const period = { from: july.from, to: "2026-07-13" };
    const { days } = calculateSchedule(period, initialRotation, [replacement]);
    expect(
      days.slice(0, 2).map(({ status, person }) => [status, person]),
    ).toEqual([
      ["replacement", "employee4"],
      ["replacement", "employee4"],
    ]);
    expect(days.at(-1)).toMatchObject({ person: "employee2" });
    const oneDay = calculateSchedule(july, initialRotation, [
      { ...replacement, to: replacement.from },
    ]);
    expect(oneDay.days[1].status).toBe("assigned");
  });

  it("показывает конфликты замен, отпусков и выходных", () => {
    const { issues, days } = calculateSchedule(july, initialRotation, [
      replacement,
      { ...replacement, id: "two", to: "2026-07-06", person: "employee3" },
      { ...replacement, id: "leave", kind: "leave", from: "2026-07-07" },
      {
        id: "off",
        kind: "holiday",
        from: "2026-07-09",
        to: "2026-07-10",
        note: "Выходной отдела",
      },
    ]);
    expect(issues.map(({ date }) => date)).toEqual([
      "2026-07-06",
      "2026-07-07",
    ]);
    expect(days[0].status).toBe("conflict");
    expect(days[3]).toMatchObject({ status: "off", note: "Выходной отдела" });
    expect(days[4].status).toBe("off");
  });

  it("обнаруживает ошибки диапазона и опорных дат", () => {
    expect(
      rotationError({
        ...initialRotation,
        anchors: [{ date: "2026-05-05", person: "employee1" }],
      }),
    ).toContain("понедельник");
    expect(
      calculateSchedule(july, initialRotation, [
        { ...replacement, to: "2026-07-01" },
      ]).issues,
    ).toHaveLength(1);
    expect(
      calculateSchedule({ from: july.to, to: july.from }, initialRotation, [])
        .issues,
    ).toHaveLength(1);
  });
});

describe("Выбор периода", () => {
  it("переходит между месяцами и годами", () => {
    expect(movePeriod(preset("month", "2026-12-15"), 1)).toEqual({
      span: "month",
      from: "2027-01-01",
      to: "2027-01-31",
    });
    expect(movePeriod(preset("week", "2026-12-31"), -1)).toEqual({
      span: "week",
      from: "2026-12-21",
      to: "2026-12-27",
    });
  });
});
