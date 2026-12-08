import { expect, it } from "vitest";
import {
  defaultSettings,
  loadSettings,
  parseSettings,
  saveSettings,
  type Settings,
} from "./storage";

it("сохраняет и восстанавливает ротацию, изменения и настройки отображения", () => {
  let value: string | null = null;
  const storage = {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
  };
  const settings: Settings = {
    ...defaultSettings(),
    view: "list",
    changes: [
      {
        id: "day-off",
        kind: "holiday",
        from: "2026-12-12",
        to: "2026-12-12",
        note: "Выходной отдела",
      },
    ],
  };
  saveSettings(storage, settings);
  expect(loadSettings(storage)).toEqual({ settings, warning: "" });
  expect(parseSettings(JSON.stringify(settings))).toEqual(settings);
});

it("обрабатывает повреждённые настройки и неизвестную версию", () => {
  expect(loadSettings({ getItem: () => "сломанный JSON" }).warning).toContain(
    "по умолчанию",
  );
  expect(() =>
    parseSettings(JSON.stringify({ ...defaultSettings(), version: 2 })),
  ).toThrow("версию");
});
