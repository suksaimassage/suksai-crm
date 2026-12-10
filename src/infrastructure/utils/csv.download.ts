/**
 * csv.download.ts — triggers a browser download of a CSV document.
 *
 * Kept apart from the pure serialisers (`clientes.csv.ts`) because it touches
 * the DOM (Blob, object URL, temporary <a download>).
 */

/**
 * Downloads `content` as `filename` (text/csv, UTF-8). The content is written
 * as-is — include the BOM in `content` if the consumer needs it
 * (`buildClientesCsv` already does).
 */
export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.hidden = true;
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    // Revoke on the next task: some browsers resolve the download URL
    // asynchronously after click(), so an immediate revoke can cancel it.
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 0);
  }
}
