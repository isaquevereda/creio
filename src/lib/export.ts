export type Col = { key: string; label: string; fmt?: (v: unknown, row: Record<string, unknown>) => string };

const cell = (c: Col, r: Record<string, unknown>) => (c.fmt ? c.fmt(r[c.key], r) : String(r[c.key] ?? ""));

export async function exportExcel(title: string, cols: Col[], rows: Record<string, unknown>[]) {
  const XLSX = await import("xlsx");
  const data = rows.map((r) => Object.fromEntries(cols.map((c) => [c.label, cell(c, r)])));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 30));
  XLSX.writeFile(wb, `${slug(title)}.xlsx`);
}

export async function exportPDF(title: string, cols: Col[], rows: Record<string, unknown>[]) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: cols.length > 6 ? "landscape" : "portrait" });
  doc.setFontSize(14);
  doc.text(`GESTÃO CREIO — ${title}`, 14, 16);
  doc.setFontSize(9);
  doc.text(`Gerado em ${new Date().toLocaleString("pt-BR")}`, 14, 22);
  autoTable(doc, {
    startY: 27,
    head: [cols.map((c) => c.label)],
    body: rows.map((r) => cols.map((c) => cell(c, r))),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [30, 48, 110] },
  });
  doc.save(`${slug(title)}.pdf`);
}

const slug = (s: string) => s.normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase();
