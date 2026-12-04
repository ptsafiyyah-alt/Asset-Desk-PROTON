import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { CustodianFormData, SavedRecord, formatDisplayDate } from '../types/form';

const ORIGINAL_PDF_URL = '/assets/aistudio/custodian_form_for_PDA__1__6c411670.pdf';

/**
 * Sanitizes strings to WinAnsi-safe characters so StandardFonts in pdf-lib never throw.
 */
function sanitizePdfText(value: string): string {
  return value
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .trim();
}

/**
 * Draws text inside a bounded width, smoothly stepping down font size if needed
 * so long values never overflow table cell borders.
 */
function drawFittedText(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  font: PDFFont,
  baseSize = 9.5,
  minSize = 6.8
) {
  const clean = sanitizePdfText(text);
  if (!clean) return;

  let size = baseSize;
  while (size > minSize && font.widthOfTextAtSize(clean, size) > maxWidth) {
    size -= 0.4;
  }

  let output = clean;
  if (font.widthOfTextAtSize(output, size) > maxWidth) {
    while (output.length > 1 && font.widthOfTextAtSize(`${output}…`, size) > maxWidth) {
      output = output.slice(0, -1);
    }
    output = `${output}...`;
  }

  page.drawText(output, {
    x,
    y,
    size,
    font,
    color: rgb(0.08, 0.1, 0.14),
  });
}

async function drawSignatureImage(
  pdfDoc: PDFDocument,
  page: PDFPage,
  dataUrl: string,
  box: { x: number; y: number; width: number; height: number }
) {
  if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) return;
  try {
    const base64 = dataUrl.split(',')[1];
    const binaryStr = atob(base64);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    const pngImage = await pdfDoc.embedPng(bytes);
    const dims = pngImage.scaleToFit(box.width - 12, box.height - 6);
    const drawX = box.x + (box.width - dims.width) / 2;
    const drawY = box.y + (box.height - dims.height) / 2;
    page.drawImage(pngImage, {
      x: drawX,
      y: drawY,
      width: dims.width,
      height: dims.height,
    });
  } catch {
    // Ignore malformed signature image gracefully
  }
}

async function stampFormOnPage(
  pdfDoc: PDFDocument,
  page: PDFPage,
  data: CustodianFormData,
  regularFont: PDFFont,
  boldFont: PDFFont
) {
  // Left & right value column anchors derived directly from page 1 PDF geometry
  const LEFT_X = 161.5;
  const LEFT_MAX_W = 169;
  const RIGHT_X = 431.0;
  const RIGHT_MAX_W = 119;

  // 9-row Asset Details table
  drawFittedText(page, data.macAddress, LEFT_X, 642.0, LEFT_MAX_W, regularFont);
  drawFittedText(page, data.pdaName, RIGHT_X, 642.0, RIGHT_MAX_W, regularFont);

  drawFittedText(page, data.name, LEFT_X, 628.0, LEFT_MAX_W, regularFont);
  drawFittedText(page, data.staffNo, RIGHT_X, 628.0, RIGHT_MAX_W, regularFont);

  drawFittedText(page, data.department, LEFT_X, 614.0, LEFT_MAX_W, regularFont);
  drawFittedText(page, data.costCenter, RIGHT_X, 614.0, RIGHT_MAX_W, regularFont);

  drawFittedText(page, data.section, LEFT_X, 600.2, LEFT_MAX_W, regularFont);
  drawFittedText(page, data.contactNo, RIGHT_X, 600.2, RIGHT_MAX_W, regularFont);

  drawFittedText(page, data.assetDesc, LEFT_X, 586.2, LEFT_MAX_W, regularFont);
  drawFittedText(page, data.suppliers, RIGHT_X, 586.2, RIGHT_MAX_W, regularFont);

  drawFittedText(page, data.model, LEFT_X, 572.2, LEFT_MAX_W, regularFont);
  drawFittedText(page, formatDisplayDate(data.issuedDate), RIGHT_X, 572.2, RIGHT_MAX_W, regularFont);

  drawFittedText(page, data.serialNo, LEFT_X, 558.4, LEFT_MAX_W, regularFont);
  drawFittedText(page, data.accessories, RIGHT_X, 558.4, RIGHT_MAX_W, regularFont);

  drawFittedText(page, data.collectorName, LEFT_X, 544.4, LEFT_MAX_W, regularFont);

  // Status Items cell: cleanly mask pre-printed "New/Loan/Replace" when a status is selected
  if (data.statusItem) {
    page.drawRectangle({
      x: 427.6,
      y: 541.8,
      width: 125.6,
      height: 12.1,
      color: rgb(1, 1, 1),
    });
    drawFittedText(page, data.statusItem, RIGHT_X, 544.4, RIGHT_MAX_W, boldFont, 9.5);
  }

  drawFittedText(page, data.userId, LEFT_X, 530.4, LEFT_MAX_W, regularFont);
  drawFittedText(page, data.remark, RIGHT_X, 530.4, RIGHT_MAX_W, regularFont);

  // Approval Block 1: CUSTODIAN | CERTIFIED BY (Senior Manager)
  await drawSignatureImage(pdfDoc, page, data.custodianSignature, {
    x: 74,
    y: 199,
    width: 222,
    height: 51,
  });
  await drawSignatureImage(pdfDoc, page, data.certifiedBySignature, {
    x: 299.5,
    y: 199,
    width: 222,
    height: 51,
  });

  drawFittedText(page, data.custodianSignName, 114.5, 187.1, 179, regularFont);
  drawFittedText(page, data.certifiedByName, 337.5, 187.1, 181, regularFont);

  drawFittedText(page, formatDisplayDate(data.custodianSignDate), 114.5, 173.1, 179, regularFont);
  drawFittedText(page, formatDisplayDate(data.certifiedByDate), 337.5, 173.1, 181, regularFont);

  // Approval Block 2: GICT APPROVAL — ISSUED BY | APPROVED BY
  await drawSignatureImage(pdfDoc, page, data.issuedBySignature, {
    x: 74,
    y: 102,
    width: 222,
    height: 38.5,
  });
  await drawSignatureImage(pdfDoc, page, data.approvedBySignature, {
    x: 299.5,
    y: 102,
    width: 222,
    height: 38.5,
  });

  drawFittedText(page, data.issuedByName, 114.5, 90.1, 179, regularFont);
  drawFittedText(page, data.approvedByName, 340.0, 90.1, 179, regularFont);

  drawFittedText(page, formatDisplayDate(data.issuedByDate), 114.5, 76.3, 179, regularFont);
  drawFittedText(page, formatDisplayDate(data.approvedByDate), 340.0, 76.3, 179, regularFont);
}

/**
 * Loads the exact original PROTON Holdings Berhad PDF, removes the blank page 2,
 * and stamps all form fields & digital signatures at verified sub-point coordinates.
 */
export async function generateFilledPdfBytes(data: CustodianFormData): Promise<Uint8Array> {
  const response = await fetch(ORIGINAL_PDF_URL);
  if (!response.ok) {
    throw new Error('Could not load the original Custodian Form PDF template.');
  }
  const existingPdfBytes = await response.arrayBuffer();
  const pdfDoc = await PDFDocument.load(existingPdfBytes);

  // Strip the trailing blank page 2 from the original template
  while (pdfDoc.getPageCount() > 1) {
    pdfDoc.removePage(pdfDoc.getPageCount() - 1);
  }

  const page = pdfDoc.getPage(0);
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  await stampFormOnPage(pdfDoc, page, data, regularFont, boldFont);

  pdfDoc.setTitle('PROTON Holdings Berhad — Custodian of Company Asset');
  pdfDoc.setAuthor('Proton Asset Desk');
  pdfDoc.setSubject(`PDA Custodian Form - ${data.pdaName || data.serialNo || 'Asset'}`);

  return pdfDoc.save();
}

/**
 * Generates a single combined multi-page PDF with one filled PROTON Custodian Form page per item.
 */
export async function generateBatchPdfBytes(items: CustodianFormData[]): Promise<Uint8Array> {
  if (items.length === 0) {
    throw new Error('Add at least one unit row before exporting a batch PDF.');
  }

  const response = await fetch(ORIGINAL_PDF_URL);
  if (!response.ok) {
    throw new Error('Could not load the original Custodian Form PDF template.');
  }
  const templateBytes = await response.arrayBuffer();
  const templateDoc = await PDFDocument.load(templateBytes);

  const outputDoc = await PDFDocument.create();
  const regularFont = await outputDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await outputDoc.embedFont(StandardFonts.HelveticaBold);

  for (const item of items) {
    const [copiedPage] = await outputDoc.copyPages(templateDoc, [0]);
    outputDoc.addPage(copiedPage);
    await stampFormOnPage(outputDoc, copiedPage, item, regularFont, boldFont);
  }

  outputDoc.setTitle(`PROTON Holdings Berhad — Custodian Batch (${items.length} Units)`);
  outputDoc.setAuthor('Proton Asset Desk');
  outputDoc.setSubject(`Batch PDA Custodian Forms (${items.length} pages)`);

  return outputDoc.save();
}

export async function downloadBatchPdf(
  items: CustodianFormData[],
  batchLabel?: string
): Promise<string> {
  const bytes = await generateBatchPdfBytes(items);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);

  const slug = (batchLabel || 'Batch')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const datePart = items[0]?.issuedDate || new Date().toISOString().slice(0, 10);
  const filename = `PROTON_Custodian_${slug}_${items.length}units_${datePart}.pdf`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return filename;
}

export function buildPdfFilename(data: CustodianFormData): string {
  const token = (data.pdaName || data.staffNo || data.serialNo || 'Form')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const datePart = data.issuedDate || new Date().toISOString().slice(0, 10);
  return `PROTON_Custodian_${token}_${datePart}.pdf`;
}

export async function downloadFilledPdf(data: CustodianFormData): Promise<string> {
  const bytes = await generateFilledPdfBytes(data);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const filename = buildPdfFilename(data);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return filename;
}

export function exportRecordsToCsv(records: SavedRecord[]): void {
  const headers = [
    'Saved At',
    'PDA Name',
    'Mac Address',
    'Name',
    'Staff No',
    'Department',
    'Cost Center',
    'Section',
    'Contact No',
    'Asset Desc',
    'Suppliers',
    'Model',
    'Issued Date',
    'Serial No',
    'Accessories',
    'Collector Name',
    'Status Items',
    'User ID',
    'Remark',
    'Certified By',
    'Issued By',
    'Approved By',
  ];

  const escapeCsv = (val: string) => {
    const str = val ?? '';
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((rec) => {
    const d = rec.data;
    return [
      rec.savedAt,
      d.pdaName,
      d.macAddress,
      d.name,
      d.staffNo,
      d.department,
      d.costCenter,
      d.section,
      d.contactNo,
      d.assetDesc,
      d.suppliers,
      d.model,
      formatDisplayDate(d.issuedDate),
      d.serialNo,
      d.accessories,
      d.collectorName,
      d.statusItem,
      d.userId,
      d.remark,
      d.certifiedByName,
      d.issuedByName,
      d.approvedByName,
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `PROTON_PDA_Custodian_Records_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
