/** Arma un CSV (RFC 4180) con BOM para que Excel respete los acentos. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  const escape = (cell: string) => {
    // Evita inyección de fórmulas al abrir el CSV en planillas de cálculo.
    const safe = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return '﻿' + rows.map((row) => row.map(escape).join(',')).join('\r\n') + '\r\n';
}
