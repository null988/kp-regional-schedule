import {
  Alert,
  Badge,
  Button,
  Checkbox,
  FileButton,
  Group,
  Paper,
  Stack,
  Text,
} from "@mantine/core";
import { useEffect, useRef, useState } from "react";
import {
  ChangeEditor,
  ExportPages,
  PeriodControls,
  RotationEditor,
  Schedule,
} from "./components";
import { baseSchedule, employees } from "./config";
import {
  calculateSchedule,
  changeLabels,
  dateKey,
  formatDay,
  formatRange,
  overlaps,
  validDate,
  weekdays,
  type Change,
  type Day,
  type Period,
} from "./domain";
import {
  copySchedule,
  download,
  loadSettings,
  parseSettings,
  savePdf,
  savePng,
  saveSettings,
  type Settings,
} from "./services";

export const App = () => {
  const [{ settings, warning }, setState] = useState(() =>
    loadSettings({ getItem: (key) => window.localStorage.getItem(key) }),
  );
  const [editing, setEditing] = useState<Change>();
  const [editingRotation, setEditingRotation] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState<{
    format: "png" | "pdf";
    days: Day[];
    period: Period;
  }>();
  const exportRoot = useRef<HTMLDivElement>(null);
  const fileInput = useRef<() => void>(null);
  const today = dateKey(new Date());
  const { period, rotation, changes, view } = settings;
  const { days, issues } = calculateSchedule(period, rotation, changes);
  const visibleChanges = changes
    .filter((change) => showAll || overlaps(change, period))
    .sort((a, b) => a.from.localeCompare(b.from));
  const save = (next: Settings) => {
    try {
      saveSettings(window.localStorage, next);
      setState({ settings: next, warning: "" });
    } catch {
      setState({
        settings: next,
        warning:
          "Браузер не смог сохранить настройки. Скачайте резервную копию JSON перед закрытием страницы.",
      });
    }
  };
  const openChange = (date: string, changeId?: string) => {
    setEditing(
      changes.find(({ id }) => id === changeId) ?? {
        id: crypto.randomUUID(),
        kind: "replacement",
        from: date,
        to: date,
        note: "",
      },
    );
  };

  useEffect(() => {
    if (!exporting || !exportRoot.current) return;
    const nodes = [
      ...exportRoot.current.querySelectorAll<HTMLElement>(".export-page"),
    ];
    const { format, period: exportedPeriod } = exporting;
    const name = `kp-duty-${exportedPeriod.from}-${exportedPeriod.to}`;
    const task =
      format === "pdf" ? savePdf(nodes, name) : savePng(nodes[0], name);
    task
      .then(() => setMessage(`Файл ${format.toUpperCase()} скачан.`))
      .catch(() => setMessage(`Не удалось скачать ${format.toUpperCase()}.`))
      .finally(() => setExporting(undefined));
  }, [exporting]);

  const importSettings = async (file: File | null) => {
    if (!file) return;
    try {
      const next = parseSettings(await file.text());
      if (
        window.confirm(
          "Заменить текущие настройки и изменения данными из файла?",
        )
      ) {
        save(next);
        setMessage("Настройки импортированы.");
      }
    } catch (error) {
      setMessage(
        error instanceof Error && !(error instanceof SyntaxError)
          ? error.message
          : "Не удалось прочитать файл JSON.",
      );
    } finally {
      fileInput.current?.();
    }
  };

  return (
    <>
      <header className="top">
        <Group className="container top-inner" justify="space-between">
          <Group gap="sm">
            <span className="logo">КП</span>
            <div>
              <strong>Региональный видеомонтаж</strong>
              <Text size="sm" c="dimmed">КП</Text>
            </div>
          </Group>
          <Group gap="xs">
            <Button
              variant="default"
              loading={exporting?.format === "png"}
              disabled={exporting?.format === "pdf"}
              onClick={() => setExporting({ format: "png", days, period })}
            >
              Скачать PNG
            </Button>
            <Button
              loading={exporting?.format === "pdf"}
              disabled={exporting?.format === "png"}
              onClick={() => setExporting({ format: "pdf", days, period })}
            >
              Скачать PDF
            </Button>
          </Group>
        </Group>
      </header>
      <main className="container workspace">
        <h1>График дежурств</h1>
        {warning && (
          <Alert color="yellow" mb="md">
            {warning}
          </Alert>
        )}
        <Group className="layout" align="start" gap="md">
          <Stack className="main-column" gap="md">
            <Paper className="panel" withBorder>
              <PeriodControls
                key={`${period.from}:${period.to}:${period.span}`}
                period={period}
                today={today}
                onChange={(next) => save({ ...settings, period: next })}
              />
              <Schedule
                days={days}
                today={today}
                view={view}
                onView={(next) => save({ ...settings, view: next })}
                onEdit={openChange}
                onCopy={() => {
                  copySchedule(days, period)
                    .then(() => setMessage("Список скопирован."))
                    .catch(() =>
                      setMessage(
                        "Не удалось скопировать список. Разрешите браузеру доступ к буферу обмена.",
                      ),
                    );
                }}
              />
            </Paper>
            <Paper className="panel padded" withBorder>
              <Group justify="space-between">
                <h2>Проверка графика</h2>
                <Badge
                  color={issues.length ? "yellow" : "teal"}
                  variant="light"
                >
                  {issues.length
                    ? `Проблем: ${issues.length}`
                    : "Всё в порядке"}
                </Badge>
              </Group>
              {issues.length ? (
                <ul className="issues">
                  {issues.map((issue, index) => (
                    <li key={`${issue.date}-${index}`}>
                      {validDate(issue.date) && (
                        <>
                          <Button
                            variant="subtle"
                            size="compact-sm"
                            onClick={() =>
                              openChange(issue.date, issue.changeId)
                            }
                          >
                            {formatDay(issue.date)}
                          </Button>{" "}
                          ·{" "}
                        </>
                      )}
                      {issue.message}
                    </li>
                  ))}
                </ul>
              ) : (
                <Text size="sm" c="dimmed" mt="xs">
                  Рабочих дней: {days.filter(({ person }) => person).length}.
                  Назначения проверены.
                </Text>
              )}
              {(period.from < "2026-01-01" || period.to > "2027-12-31") && (
                <Text size="sm" c="dimmed" mt="xs">
                  Для лет без отдельного календаря учтены постоянные федеральные
                  праздники и обычные переносы.
                </Text>
              )}
            </Paper>
          </Stack>
          <Stack className="side-column" gap="md">
            <Paper className="panel padded" withBorder>
              <h2>Базовая схема</h2>
              <dl className="rules">
                <Group component="div" justify="space-between">
                  <dt>Понедельник</dt>
                  <dd>
                    <Badge variant="light">Ротация</Badge>
                  </dd>
                </Group>
                {Object.entries(baseSchedule).map(
                  ([day, employee]) =>
                    employee && (
                      <Group component="div" key={day} justify="space-between">
                        <dt>{weekdays[Number(day) - 1]}</dt>
                        <dd>{employees[employee]}</dd>
                      </Group>
                    ),
                )}
                <Group component="div" justify="space-between">
                  <dt>Суббота и воскресенье</dt>
                  <dd>Выходные</dd>
                </Group>
              </dl>
              <Button
                variant="default"
                fullWidth
                onClick={() => setEditingRotation(true)}
              >
                Настроить ротацию
              </Button>
            </Paper>
            <Paper className="panel padded" withBorder>
              <Group justify="space-between">
                <h2>Изменения</h2>
                <Button
                  size="compact-sm"
                  onClick={() =>
                    openChange(
                      today >= period.from && today <= period.to
                        ? today
                        : period.from,
                    )
                  }
                >
                  + Добавить
                </Button>
              </Group>
              <Checkbox
                my="sm"
                checked={showAll}
                onChange={(event) => setShowAll(event.currentTarget.checked)}
                label="Показать изменения за все даты"
              />
              {!visibleChanges.length && (
                <Text c="dimmed" size="sm">
                  Изменений {showAll ? "пока нет" : "за выбранный период нет"}.
                </Text>
              )}
              {visibleChanges.map((change) => (
                <Group
                  key={change.id}
                  className="change"
                  wrap="nowrap"
                  justify="space-between"
                >
                  <div>
                    <strong>
                      {changeLabels[change.kind]} · {formatRange(change)}
                    </strong>
                    {change.person && (
                      <Text size="sm">{employees[change.person]}</Text>
                    )}
                    {change.note && (
                      <Text c="dimmed" size="sm">
                        {change.note}
                      </Text>
                    )}
                  </div>
                  <Button
                    size="compact-sm"
                    variant="default"
                    onClick={() => openChange(change.from, change.id)}
                  >
                    Править
                  </Button>
                </Group>
              ))}
            </Paper>
            <Paper className="panel padded" withBorder>
              <h2>Праздники и переносы</h2>
              <Text c="dimmed" size="sm" mt="xs">
                Учтены федеральные праздники и переносы РФ на{" "}
                <a href="https://www.consultant.ru/law/ref/calendar/proizvodstvennye/2026/">
                  2026
                </a>{" "}
                и{" "}
                <a href="https://publication.pravo.gov.ru/document/0001202609180037">
                  2027
                </a>{" "}
                годы. Суббота и воскресенье остаются выходными.
              </Text>
            </Paper>
          </Stack>
        </Group>
        <Group className="backup" justify="space-between">
          <Text size="sm" c="dimmed">
            Настройки и изменения сохраняются в этом браузере.
          </Text>
          <Group gap="xs">
            <Button
              variant="subtle"
              size="compact-sm"
              onClick={() =>
                download(
                  new Blob([JSON.stringify(settings, null, 2)], {
                    type: "application/json",
                  }),
                  "kp-duty-settings.json",
                )
              }
            >
              Экспорт настроек JSON
            </Button>
            <FileButton
              resetRef={fileInput}
              accept="application/json,.json"
              onChange={importSettings}
            >
              {(props) => (
                <Button {...props} variant="subtle" size="compact-sm">
                  Импорт настроек JSON
                </Button>
              )}
            </FileButton>
          </Group>
        </Group>
      </main>
      {editing && (
        <ChangeEditor
          initial={editing}
          existing={changes}
          onClose={() => setEditing(undefined)}
          onSave={(change) => {
            save({
              ...settings,
              changes: [
                ...changes.filter(({ id }) => id !== change.id),
                change,
              ],
            });
            setEditing(undefined);
            setMessage("Изменение сохранено.");
          }}
          onDelete={(id) => {
            save({
              ...settings,
              changes: changes.filter((change) => change.id !== id),
            });
            setEditing(undefined);
            setMessage("Изменение удалено.");
          }}
        />
      )}
      {editingRotation && (
        <RotationEditor
          initial={rotation}
          onClose={() => setEditingRotation(false)}
          onSave={(next) => {
            save({ ...settings, rotation: next });
            setEditingRotation(false);
            setMessage("Ротация сохранена.");
          }}
        />
      )}
      {message && (
        <Alert
          className="notice"
          withCloseButton
          onClose={() => setMessage("")}
        >
          {message}
        </Alert>
      )}
      {exporting && (
        <div ref={exportRoot}>
          <ExportPages
            days={exporting.days}
            period={exporting.period}
            paginated={exporting?.format === "pdf"}
          />
        </div>
      )}
    </>
  );
};
