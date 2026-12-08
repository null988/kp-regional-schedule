import { initialRotation } from "../config";
import {
  dateKey,
  isEmployee,
  preset,
  rotationError,
  type Change,
  type Period,
  type Rotation,
  validPeriod,
  validRange,
} from "../domain";

export const storageKey = "kp-regional-schedule";
export type Settings = {
  version: 1;
  rotation: Rotation;
  changes: Change[];
  period: Period;
  view: "calendar" | "list";
};

export const defaultSettings = (): Settings => ({
  version: 1,
  rotation: structuredClone(initialRotation),
  changes: [],
  period: preset("month", dateKey(new Date())),
  view: "calendar",
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isChange = (value: unknown): value is Change => {
  if (!isRecord(value)) return false;
  const { id, kind, from, to, person, note } = value;
  return (
    typeof id === "string" &&
    id.length > 0 &&
    typeof note === "string" &&
    note.length <= 120 &&
    typeof from === "string" &&
    typeof to === "string" &&
    validRange({ from, to }) &&
    (kind === "holiday"
      ? person === undefined
      : (kind === "replacement" || kind === "leave") && isEmployee(person))
  );
};

const isRotation = (value: unknown): value is Rotation => {
  if (!isRecord(value)) return false;
  const { order, anchors } = value;
  if (
    !Array.isArray(order) ||
    !order.every(isEmployee) ||
    !Array.isArray(anchors)
  )
    return false;
  const validAnchors = anchors.every(
    (item) =>
      isRecord(item) &&
      typeof item.date === "string" &&
      isEmployee(item.person),
  );
  return validAnchors && !rotationError({ order, anchors });
};

const isPeriod = (value: unknown): value is Period => {
  if (!isRecord(value)) return false;
  const { from, to, span } = value;
  if (
    typeof from !== "string" ||
    typeof to !== "string" ||
    !validPeriod({ from, to })
  )
    return false;
  if (span === "custom") return true;
  if (span !== "week" && span !== "fortnight" && span !== "month") return false;
  const expected = preset(span, from);
  return expected.from === from && expected.to === to;
};

export const parseSettings = (text: string): Settings => {
  const value: unknown = JSON.parse(text);
  if (!isRecord(value) || value.version !== 1)
    throw new Error("Файл не содержит поддерживаемую версию настроек.");
  const { rotation, changes, period, view } = value;
  if (
    !isRotation(rotation) ||
    !Array.isArray(changes) ||
    !changes.every(isChange) ||
    new Set(changes.map(({ id }) => id)).size !== changes.length ||
    !isPeriod(period) ||
    (view !== "calendar" && view !== "list")
  ) {
    throw new Error("В файле есть некорректные настройки, изменения или даты.");
  }
  return { version: 1, rotation, changes, period, view };
};

export const loadSettings = (storage: Pick<Storage, "getItem">) => {
  try {
    const saved = storage.getItem(storageKey);
    if (saved !== null) return { settings: parseSettings(saved), warning: "" };
  } catch {
    return {
      settings: defaultSettings(),
      warning:
        "Не удалось прочитать сохранённые настройки. Загружены настройки по умолчанию.",
    };
  }
  return { settings: defaultSettings(), warning: "" };
};

export const saveSettings = (
  storage: Pick<Storage, "setItem">,
  settings: Settings,
) => {
  storage.setItem(storageKey, JSON.stringify(settings));
};
