import {
  Button,
  Group,
  Modal,
  NativeSelect,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useState } from "react";
import { employeeOptions } from "../config";
import {
  isEmployee,
  overlaps,
  rotationError,
  validRange,
  type Change,
  type ChangeKind,
  type Rotation,
} from "../domain";
import { changeOptions } from "./schedule.helpers";

export const ChangeEditor = ({
  initial,
  existing,
  onClose,
  onSave,
  onDelete,
}: {
  initial: Change;
  existing: Change[];
  onClose: () => void;
  onSave: (change: Change) => void;
  onDelete: (id: string) => void;
}) => {
  const [change, setChange] = useState(initial);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const editing = existing.some(({ id }) => id === initial.id);
  const overlap = existing.some(
    (item) =>
      item.id !== initial.id &&
      overlaps(item, change) &&
      ((item.kind === change.kind &&
        (change.kind !== "leave" || item.person === change.person)) ||
        (item.kind === "holiday" && change.kind === "replacement") ||
        (item.kind === "replacement" && change.kind === "holiday")),
  );

  return (
    <Modal
      opened
      onClose={onClose}
      title={editing ? "Редактировать изменение" : "Добавить изменение"}
      centered
    >
      <Stack
        component="form"
        gap="sm"
        onSubmit={(event) => {
          event.preventDefault();
          if (!validRange(change))
            return setError(
              "Укажите корректные даты. Конец периода должен быть не раньше начала.",
            );
          if (change.kind !== "holiday" && !change.person)
            return setError("Выберите сотрудника.");
          onSave({
            ...change,
            person: change.kind === "holiday" ? undefined : change.person,
            note: change.note.trim(),
          });
        }}
      >
        <NativeSelect
          label="Тип изменения"
          data={changeOptions}
          value={change.kind}
          onChange={(event) => {
            const kind = event.currentTarget.value as ChangeKind;
            setChange({ ...change, kind });
          }}
        />
        {change.kind !== "holiday" && (
          <NativeSelect
            label={change.kind === "leave" ? "Кто в отпуске" : "Кто дежурит"}
            data={[
              { value: "", label: "Выберите сотрудника" },
              ...employeeOptions,
            ]}
            value={change.person ?? ""}
            onChange={(event) => {
              const person = event.currentTarget.value;
              setChange({
                ...change,
                person: isEmployee(person) ? person : undefined,
              });
            }}
            required
          />
        )}
        <Group grow>
          <TextInput
            label="С"
            type="date"
            value={change.from}
            onChange={(event) => {
              const from = event.currentTarget.value;
              setChange({
                ...change,
                from,
                to: change.to === change.from ? from : change.to,
              });
            }}
            required
          />
          <TextInput
            label="По"
            type="date"
            value={change.to}
            onChange={(event) =>
              setChange({ ...change, to: event.currentTarget.value })
            }
            required
          />
        </Group>
        <TextInput
          label="Примечание"
          maxLength={120}
          value={change.note}
          onChange={(event) =>
            setChange({ ...change, note: event.currentTarget.value })
          }
        />
        {overlap && (
          <Text c="yellow.3" size="sm">
            Даты пересекаются с другой записью. Обе записи сохранятся, а
            конфликт появится в проверке графика.
          </Text>
        )}
        {error && (
          <Text c="red.3" size="sm">
            {error}
          </Text>
        )}
        <Group justify="space-between" mt="sm">
          {editing && (
            <Button
              variant="subtle"
              color="red"
              onClick={() =>
                confirmDelete ? onDelete(initial.id) : setConfirmDelete(true)
              }
            >
              {confirmDelete ? "Подтвердить удаление" : "Удалить"}
            </Button>
          )}
          <Group gap="xs">
            <Button variant="default" onClick={onClose}>
              Отмена
            </Button>
            <Button type="submit">Сохранить</Button>
          </Group>
        </Group>
      </Stack>
    </Modal>
  );
};

export const RotationEditor = ({
  initial,
  onSave,
  onClose,
}: {
  initial: Rotation;
  onSave: (rotation: Rotation) => void;
  onClose: () => void;
}) => {
  const [order, setOrder] = useState(initial.order);
  const [anchors, setAnchors] = useState(() =>
    initial.anchors.map((anchor) => ({ ...anchor, id: crypto.randomUUID() })),
  );
  const [error, setError] = useState("");

  return (
    <Modal
      opened
      onClose={onClose}
      title="Ротация по понедельникам"
      centered
      size="lg"
    >
      <Stack
        component="form"
        gap="sm"
        onSubmit={(event) => {
          event.preventDefault();
          const rotation = {
            order,
            anchors: anchors.map(({ date, person }) => ({ date, person })),
          };
          const problem = rotationError(rotation);
          if (problem) return setError(problem);
          onSave({
            ...rotation,
            anchors: rotation.anchors.sort((a, b) =>
              a.date.localeCompare(b.date),
            ),
          });
        }}
      >
        <Text c="dimmed" size="sm">
          Порядок повторяется по календарным понедельникам, включая праздничные.
          Опорная дата задаёт, с кого начинается круг.
        </Text>
        <Group grow>
          {order.map((person, index) => (
            <NativeSelect
              key={index}
              label={`Место ${index + 1}`}
              data={employeeOptions}
              value={person}
              onChange={(event) => {
                const selected = event.currentTarget.value;
                if (isEmployee(selected))
                  setOrder(
                    order.map((item, position) =>
                      position === index ? selected : item,
                    ),
                  );
              }}
            />
          ))}
        </Group>
        <h3>Опорные понедельники</h3>
        {anchors.map((anchor, index) => (
          <Group key={anchor.id} align="end" gap="xs">
            <TextInput
              label={`Дата ${index + 1}`}
              type="date"
              value={anchor.date}
              onChange={(event) => {
                const date = event.currentTarget.value;
                setAnchors(
                  anchors.map((item) =>
                    item.id === anchor.id ? { ...item, date } : item,
                  ),
                );
              }}
              required
            />
            <NativeSelect
              label="Сотрудник"
              data={employeeOptions}
              value={anchor.person}
              onChange={(event) => {
                const person = event.currentTarget.value;
                if (isEmployee(person))
                  setAnchors(
                    anchors.map((item) =>
                      item.id === anchor.id ? { ...item, person } : item,
                    ),
                  );
              }}
            />
            <Button
              variant="subtle"
              color="red"
              onClick={() =>
                setAnchors(anchors.filter((item) => item.id !== anchor.id))
              }
            >
              Удалить
            </Button>
          </Group>
        ))}
        <Group>
          <Button
            variant="default"
            onClick={() =>
              setAnchors([
                ...anchors,
                { id: crypto.randomUUID(), date: "", person: order[0] },
              ])
            }
          >
            + Добавить дату
          </Button>
        </Group>
        {error && (
          <Text c="red.3" size="sm">
            {error}
          </Text>
        )}
        <Group justify="end" mt="sm">
          <Button variant="default" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit">Сохранить</Button>
        </Group>
      </Stack>
    </Modal>
  );
};
