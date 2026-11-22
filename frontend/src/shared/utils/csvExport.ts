/**
 * Chuẩn xuất file CSV Doanh nghiệp (RFC 4180 + UTF-8 Byte Order Mark \uFEFF cho Microsoft Excel Tiếng Việt)
 *
 * Tiêu chuẩn kỹ thuật:
 * 1. Byte Order Mark (BOM \uFEFF): Đảm bảo mở trực tiếp trên Excel Windows/Mac không bị lỗi font Tiếng Việt (mojibake).
 * 2. Blob & Object URL: Loại bỏ triệt để lỗi cắt chuỗi của data: URI khi gặp ký tự '#' hoặc khi file có dung lượng lớn.
 * 3. Chuẩn RFC 4180: Bọc các trường trong dấu nháy kép "", xử lý dấu nháy kép bên trong thành "", xuống dòng CRLF (\r\n).
 * 4. Chống CSV Formula Injection: Tự động vô hiệu hóa ký tự khởi đầu công thức (=, +, -, @) để tránh lỗ hổng bảo mật.
 */

export interface CSVExportOptions {
  filename: string;
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
}

export function exportToCSV({ filename, headers, rows }: CSVExportOptions): void {
  const sanitizeCell = (cell: string | number | boolean | null | undefined): string => {
    if (cell === null || cell === undefined) return '""';
    let str = String(cell);
    // Chống CSV Formula Injection: nếu ký tự đầu là =, +, -, @ thì thêm dấu ' để Excel hiểu là text thuần túy
    if (/^[=+\-@]/.test(str)) {
      str = `'${str}`;
    }
    // Escape dấu ngoặc kép theo chuẩn RFC 4180
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const headerRow = headers.map(sanitizeCell).join(',');
  const dataRows = rows.map((row) => row.map(sanitizeCell).join(','));

  // Tiền tố \uFEFF báo cho Excel Windows/Mac biết đây là UTF-8 có dấu tiếng Việt
  const csvContent = '\uFEFF' + [headerRow, ...dataRows].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  const cleanFilename = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  link.setAttribute('href', url);
  link.setAttribute('download', cleanFilename);
  link.style.display = 'none';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Thu hồi URL Blob giải phóng bộ nhớ
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
