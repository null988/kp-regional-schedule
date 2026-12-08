import {
  Button,
  Group,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import clsx from "clsx";
import { useState } from "react";
import { employees } from "../config";
import {
  formatDay,
  formatMonth,
  formatRange,
  maxPeriodDays,
  movePeriod,
  preset,
  statusLabels,
  validPeriod,
  weekdayIndex,
  weekdays,
  weekdaysShort,
  type Day,
  type Period,
} from "../domain";
import { calendarWeeks, periodOptions, viewOptions } from "./schedule.helpers";

type View = "calendar" | "list";
type EditDay = (date: string, changeId?: string) => void;

type PeriodControlsProps = {
  period: Period;
  today: string;
  onChange: (period: Period) => void;
};

export const PeriodControls = ({
  period,
  today,
  onChange,
}: PeriodControlsProps) => {
  const [custom, setCustom] = useState(period.span === "custom");
  const [from, setFrom] = useState(period.from);
  const [to, setTo] = useState(period.to);
  const [error, setError] = useState("");

  const apply = (next: Period) => {
    if (!validPeriod(next)) {
      setError(
        `Выберите корректный период до ${maxPeriodDays} дней включительно.`,
      );
      return;
    }
    setError("");
    onChange(next);
  };

  return (
    <Stack className="period" gap="sm">
      <Group justify="space-between" align="end">
        <Stack gap={5}>
          <h2>Период</h2>
          <Group gap={8}>
            <Button
              className="arrow"
              variant="default"
              title="Предыдущий период"
              onClick={() => apply(movePeriod(period, -1))}
            >
              ‹
            </Button>
            <strong className="range">
              {period.span === "month"
                ? formatMonth(period.from)
                : formatRange(period)}
            </strong>
            <Button
              className="arrow"
              variant="default"
              title="Следующий период"
              onClick={() => apply(movePeriod(period, 1))}
            >
              ›
            </Button>
          </Group>
        </Stack>
        <Button
          variant="default"
          onClick={() =>
            apply(
              preset(period.span === "custom" ? "month" : period.span, today),
            )
          }
        >
          Сегодня
        </Button>
      </Group>
      <Group justify="space-between" align="end">
        <SegmentedControl
          className="period-presets"
          data={periodOptions}
          value={custom ? "custom" : period.span}
          onChange={(value) => {
            if (value === "custom") return setCustom(true);
            if (
              value === "week" ||
              value === "fortnight" ||
              value === "month"
            ) {
              setCustom(false);
              apply(
                preset(
                  value,
                  today >= period.from && today <= period.to
                    ? today
                    : period.from,
                ),
              );
            }
          }}
        />
        <Group
          component="form"
          gap="xs"
          align="end"
          onSubmit={(event) => {
            event.preventDefault();
            apply({ span: "custom", from, to });
          }}
        >
          <TextInput
            label="С"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.currentTarget.value)}
            required
          />
          <TextInput
            label="По"
            type="date"
            value={to}
            onChange={(event) => setTo(event.currentTarget.value)}
            required
          />
          <Button type="submit" variant="default">
            Применить
          </Button>
        </Group>
      </Group>
      {error && (
        <Text c="red.3" size="sm">
          {error}
        </Text>
      )}
    </Stack>
  );
};

const DayContent = ({ day, compact }: { day: Day; compact?: boolean }) => (
  <>
    <span className={clsx("status", day.status)}>
      {day.person
        ? compact
          ? employees[day.person].replace(/^\S+\s+/, "")
          : employees[day.person]
        : statusLabels[day.status]}
    </span>
    {day.status === "replacement" && <span className="day-note">Замена</span>}
    {day.note && <span className="day-note">{day.note}</span>}
  </>
);

export const Schedule = ({
  days,
  today,
  view,
  onView,
  onEdit,
  onCopy,
}: {
  days: Day[];
  today: string;
  view: View;
  onView: (view: View) => void;
  onEdit: EditDay;
  onCopy: () => void;
}) => (
  <>
    <Group className="viewbar" justify="space-between">
      <SegmentedControl
        data={viewOptions}
        value={view}
        onChange={(value) => onView(value === "list" ? "list" : "calendar")}
      />
      <Button variant="default" onClick={onCopy}>
        Копировать список
      </Button>
    </Group>
    {view === "calendar" && days.length > 0 ? (
      <div className="calendar-scroll">
        <div className="calendar">
          <Group className="week" gap={0} wrap="nowrap" grow>
            {weekdaysShort.map((day) => (
              <span className="weekday" key={day}>
                {day}
              </span>
            ))}
          </Group>
          {calendarWeeks(days, weekdayIndex(days[0].date)).map(
            (week, index) => (
              <Group
                className="week"
                key={index}
                gap={0}
                wrap="nowrap"
                align="stretch"
                grow
              >
                {week.map((day, column) =>
                  day ? (
                    <Stack
                      component={UnstyledButton}
                      gap={3}
                      key={day.date}
                      className={clsx("day", day.status, {
                        today: day.date === today,
                      })}
                      onClick={() => onEdit(day.date, day.changeId)}
                      title={day.person ? employees[day.person] : undefined}
                    >
                      <time dateTime={day.date} className="day-date">
                        {day.date.slice(8)}.{day.date.slice(5, 7)}
                      </time>
                      <DayContent day={day} compact />
                    </Stack>
                  ) : (
                    <div className="day empty-day" key={column} />
                  ),
                )}
              </Group>
            ),
          )}
        </div>
      </div>
    ) : (
      <Stack gap={0}>
        {days.map((day) => (
          <Group
            className={clsx("list-day", { today: day.date === today })}
            key={day.date}
            wrap="wrap"
          >
            <time dateTime={day.date}>
              {formatDay(day.date)} · {weekdays[weekdayIndex(day.date)]}
            </time>
            <Stack className="list-duty" gap={2}>
              <DayContent day={day} />
            </Stack>
            <Button
              variant="default"
              size="compact-sm"
              onClick={() => onEdit(day.date, day.changeId)}
            >
              Править
            </Button>
          </Group>
        ))}
      </Stack>
    )}
    <Group className="legend" gap="md">
      {Object.entries(statusLabels).map(([status, label]) => (
        <span className={clsx("status", status)} key={status}>
          {label}
        </span>
      ))}
    </Group>
  </>
);
