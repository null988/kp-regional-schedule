import {
  daySummary,
  formatDay,
  formatRange,
  weekdays,
  weekdayIndex,
  type DateRange,
  type Day,
} from "../domain";

export const copySchedule = async (days: Day[], period: DateRange) =>
  navigator.clipboard.writeText(
    [
      `График дежурств КП · ${formatRange(period)}`,
      ...days.map(
        (day) =>
          `${formatDay(day.date)}, ${weekdays[weekdayIndex(day.date)]} — ${daySummary(day)}`,
      ),
    ].join("\n"),
  );

export const download = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const daysPerPdfPage = 14;

export const savePng = async (node: HTMLElement, name: string) => {
  const { toBlob } = await import("html-to-image");
  await document.fonts.ready;
  const blob = await toBlob(node, {
    backgroundColor: "#ffffff",
    pixelRatio: 2,
  });
  if (!blob) throw new Error("Не удалось создать изображение.");
  download(blob, `${name}.png`);
};

export const savePdf = async (pages: HTMLElement[], name: string) => {
  if (!pages.length) throw new Error("График для экспорта пуст.");
  const [{ toCanvas, getFontEmbedCSS }, { jsPDF }] = await Promise.all([
    import("html-to-image"),
    import("jspdf"),
  ]);
  await document.fonts.ready;
  const fontEmbedCSS = await getFontEmbedCSS(pages[0]);
  const pdf = new jsPDF({ format: "a4", unit: "mm", compress: true });
  for (const [index, page] of pages.entries()) {
    if (index) pdf.addPage();
    const canvas = await toCanvas(page, {
      backgroundColor: "#ffffff",
      pixelRatio: 2,
      fontEmbedCSS,
    });
    const width = Math.min(190, (277 * canvas.width) / canvas.height);
    pdf.addImage(
      canvas,
      "PNG",
      10,
      10,
      width,
      (width * canvas.height) / canvas.width,
      undefined,
      "FAST",
    );
  }
  pdf.save(`${name}.pdf`);
};
