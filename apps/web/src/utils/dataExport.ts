import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export type ExportRow = Record<string, unknown>;

export type PdfPrintTarget = {
    kind: 'iframe';
    iframe: HTMLIFrameElement;
};

export function cleanCellValue(value: unknown): string | number | boolean {
    if (value === null || value === undefined) return '';
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
    try {
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
}

function escapeCsvCell(value: unknown): string {
    const v = cleanCellValue(value);
    const s = String(v);
    const needsQuotes = /[",\n\r]/.test(s);
    const escaped = s.replace(/"/g, '""');
    return needsQuotes ? `"${escaped}"` : escaped;
}

export function exportToCsv(rows: ExportRow[], fileName: string): void {
    if (!rows || rows.length === 0) return;

    const headers = Object.keys(rows[0]);
    const lines: string[] = [];

    lines.push(headers.map(escapeCsvCell).join(','));
    for (const row of rows) {
        lines.push(headers.map((h) => escapeCsvCell(row[h])).join(','));
    }

    // UTF-8 BOM helps Excel open Thai text correctly
    const csv = `\ufeff${lines.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

export function exportToXlsx(rows: ExportRow[], fileName: string, sheetName = 'Sheet1'): void {
    if (!rows || rows.length === 0) return;

    const normalized = rows.map((r) => {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(r)) out[k] = cleanCellValue(v);
        return out;
    });

    const worksheet = XLSX.utils.json_to_sheet(normalized);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

function hasNonLatinText(rows: ExportRow[]): boolean {
    const headers = rows[0] ? Object.keys(rows[0]) : [];
    const sample = [
        ...headers,
        ...rows.slice(0, 25).flatMap((r) => headers.map((h) => String(cleanCellValue(r[h])))),
    ].join(' ');

    // Avoid regex ranges like \u0000 that can trigger no-control-regex warnings.
    // We treat any code point > 0xFF as “non-Latin-1” (Thai, CJK, etc.).
    for (const ch of sample) {
        const cp = ch.codePointAt(0);
        if (cp !== undefined && cp > 0xff) return true;
    }
    return false;
}

function writeIframeHtml(iframe: HTMLIFrameElement, html: string): void {
    const doc = iframe.contentDocument;
    if (!doc) return;
    doc.open();
    doc.write(html);
    doc.close();
}

export function openPdfPrintTarget(title = 'Preparing PDF...'): PdfPrintTarget {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '0';
    iframe.style.top = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.opacity = '0';
    iframe.style.border = '0';
    iframe.style.pointerEvents = 'none';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.src = 'about:blank';

    document.body.appendChild(iframe);

    // Put a tiny loading screen into the iframe (helps avoid blank state in some browsers)
    writeIframeHtml(
        iframe,
        `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;padding:16px;color:#111827;font-size:12px}</style>
  </head>
  <body>${title}</body>
</html>`,
    );

    return { kind: 'iframe', iframe };
}

export function closePdfPrintTarget(target: PdfPrintTarget | null | undefined): void {
    if (!target) return;
    try {
        target.iframe.remove();
    } catch {
        // ignore
    }
}

function exportToPdfViaPrintTarget(target: PdfPrintTarget, rows: ExportRow[], options?: { title?: string; }): void {
    // Use a neutral document title so browser headers/footers don't show
    // table-specific slugs like "stay-history".
    const visibleTitle = options?.title?.trim();
    const headers = Object.keys(rows[0] || {});

    const escapeHtml = (s: string) =>
        s
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');

    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
        <title>HMS</title>
    <style>
      @page { size: A4; margin: 12mm; }
      body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; color: #000; }
      h1 { font-size: 16px; margin: 0 0 12px 0; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; }
      th, td { border: 1px solid #e5e7eb; padding: 6px; text-align: left; vertical-align: top; }
      th { background: #f3f4f6; font-weight: 700; }
      tr { page-break-inside: avoid; }
    </style>
  </head>
  <body>
    ${visibleTitle ? `<h1>${escapeHtml(visibleTitle)}</h1>` : ''}
    <table>
      <thead>
        <tr>
          ${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${rows
            .map((row) => {
                const tds = headers
                    .map((h) => `<td>${escapeHtml(String(cleanCellValue(row[h])))}</td>`)
                    .join('');
                return `<tr>${tds}</tr>`;
            })
            .join('')}
      </tbody>
    </table>
  </body>
</html>`;

    const iframe = target.iframe;
    writeIframeHtml(iframe, html);

    const cw = iframe.contentWindow;
    if (cw) {
        try {
            // Cleanup after printing (best-effort)
            cw.onafterprint = () => closePdfPrintTarget(target);
        } catch {
            // ignore
        }

        // Try to trigger print; if blocked, user can still print manually.
        setTimeout(() => {
            try {
                cw.focus();
                cw.print();
            } catch {
                // ignore
            }
            // Fallback cleanup in case onafterprint doesn't fire
            setTimeout(() => closePdfPrintTarget(target), 30_000);
        }, 50);
    }
}

export async function exportToPdf(
    rows: ExportRow[],
    fileName: string,
    options?: { title?: string; },
    printTarget?: PdfPrintTarget | null,
): Promise<void> {
    if (!rows || rows.length === 0) return;

    const headers = Object.keys(rows[0]);
    const body = rows.map((row) => headers.map((h) => String(cleanCellValue(row[h]))));

    const doc = new jsPDF({
        orientation: headers.length > 6 ? 'landscape' : 'portrait',
        unit: 'pt',
        format: 'a4',
    });

    const title = options?.title?.trim();
    let startY = 40;
    const useHtml = hasNonLatinText(rows);

    if (useHtml) {
        // For Thai (and other non-Latin scripts), the most reliable approach without bundling fonts
        // is the browser's Print-to-PDF which uses real system fonts.
        if (!printTarget) {
            throw new Error('PDF print target is not available.');
        }
        exportToPdfViaPrintTarget(printTarget, rows, { title: title || options?.title });
        return;
    }

    if (title) {
        doc.setFontSize(14);
        doc.text(title, 40, 30);
        startY = 50;
    }

    autoTable(doc, {
        startY,
        head: [headers],
        body,
        styles: { fontSize: 9, cellPadding: 4 },
        headStyles: { fillColor: [245, 245, 245], textColor: 20 },
        margin: { left: 40, right: 40 },
    });

    doc.save(`${fileName}.pdf`);
}
