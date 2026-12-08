import { employees } from "../config";
import {
  formatDay,
  formatRange,
  statusLabels,
  weekdayIndex,
  weekdaysShort,
  type Day,
  type Period,
} from "../domain";
import { daysPerPdfPage } from "../services";

export const ExportPages = ({
  days,
  period,
  paginated,
}: {
  days: Day[];
  period: Period;
  paginated: boolean;
}) => {
  const pages = paginated
    ? Array.from(
        { length: Math.ceil(days.length / daysPerPdfPage) },
        (_, index) =>
          days.slice(index * daysPerPdfPage, (index + 1) * daysPerPdfPage),
      )
    : [days];
  return (
    <div className="export-area">
      {pages.map((page, index) => (
        <div className="export-page" key={index}>
          <h2>График дежурств КП</h2>
          <p>
            {formatRange(period)}
            {paginated && ` · ${index + 1} / ${pages.length}`}
          </p>
          <table>
            <thead>
              <tr>
                <th>Дата</th>
                <th>Дежурный</th>
                <th>Статус и примечание</th>
              </tr>
            </thead>
            <tbody>
              {page.map((day) => (
                <tr key={day.date}>
                  <td>
                    {formatDay(day.date)} ·{" "}
                    {weekdaysShort[weekdayIndex(day.date)]}
                  </td>
                  <td>{day.person ? employees[day.person] : "—"}</td>
                  <td>
                    {statusLabels[day.status]}
                    {day.note && ` · ${day.note}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
};
