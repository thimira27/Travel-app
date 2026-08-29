/**
 * ============================================================================
 * OFFICIAL PDF RESERVATION VOUCHER & INVOICE GENERATOR
 * ============================================================================
 * 
 * This module generates an official, print-ready A4 PDF document for Business
 * Inquiries and Reservation Vouchers using jsPDF and jspdf-autotable.
 * 
 * Key Features of the Generated PDF:
 * 1. Company Brand Header & Official SLTDA Registration accreditation.
 * 2. Status Badge: "FINALIZED & LOCKED" or "DRAFT VOUCHER".
 * 3. Client & Agent Specifications grid + Itinerary & Travel Dates.
 * 4. Itemized Reservation Breakdown Table with Hotel Name, Room Category, Meal Plan,
 *    Nights, Nightly Rate, Room Quantity, and Total Price in LKR.
 * 5. Terms, Payment Instructions, and Commercial Bank of Ceylon PLC account details.
 * 6. Financial summary breakdown with Gross Amount, Agency Discount, TDL Tax,
 *    and Net Payable Amount in figures and written English words.
 * 7. Multi-page pagination footer with timestamp and consultant signature.
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Inquiry } from '../types';
import { formatLKR, numberToWordsLKR } from './currency';

/**
 * Return structure of the PDF compilation process.
 */
export interface PdfGenerationResult {
  doc: jsPDF;          // Direct jsPDF document instance
  base64Data: string;  // Data URI string ('data:application/pdf;base64,...') for storage and preview
  fileName: string;    // Recommended file name for disk saving
}

/**
 * Generates an official Reservation Voucher & Invoice PDF document for a given Inquiry.
 * 
 * @param inquiry - The Inquiry data model containing business details, items, and totals.
 * @returns PdfGenerationResult with base64 data URI and fileName.
 */
export function generateInquiryBillPdf(inquiry: Inquiry): PdfGenerationResult {
  // Initialize standard A4 Portrait PDF
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Design Color Palette (RGB tuples)
  const primaryColor: [number, number, number] = [15, 23, 42];   // Slate 900
  const emeraldColor: [number, number, number] = [5, 150, 105];  // Emerald 600
  const darkTextColor: [number, number, number] = [30, 41, 59];  // Slate 800
  const lightBgColor: [number, number, number] = [248, 250, 252];// Slate 50
  const borderColor: [number, number, number] = [226, 232, 240]; // Slate 200

  // --------------------------------------------------------------------------
  // 1. BRAND HEADER & SLTDA ACCREDITATION BANNER
  // --------------------------------------------------------------------------
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Decorative Emerald Accent Strip
  doc.setFillColor(...emeraldColor);
  doc.rect(0, 28, pageWidth, 2, 'F');

  // Company Name & Official Credentials
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('CEYLON DESTINATIONS & TOURS DMC (PVT) LTD', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Official Inbound Tour Operator | SLTDA Approved DMC Reg: DMC/LK/2026/0842', margin, 18);
  doc.text('Level 08, World Trade Center, Echelon Square, Colombo 01, Sri Lanka | +94 11 245 8800', margin, 23);

  // Status Badge on Header Right (Finalized vs Draft)
  const isFinalized = inquiry.status === 'FINALIZED';
  if (isFinalized) {
    doc.setFillColor(16, 185, 129); // Emerald Green
    doc.roundedRect(pageWidth - margin - 44, 8, 44, 14, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('FINALIZED & LOCKED', pageWidth - margin - 42, 13.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text('RESERVATION VOUCHER', pageWidth - margin - 42, 18.5);
  } else {
    doc.setFillColor(234, 179, 8); // Amber
    doc.roundedRect(pageWidth - margin - 40, 8, 40, 14, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('DRAFT VOUCHER', pageWidth - margin - 37, 13.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text('UNLOCKED QUOTE', pageWidth - margin - 35, 18.5);
  }

  // --------------------------------------------------------------------------
  // 2. DOCUMENT TITLE & REFERENCE METADATA
  // --------------------------------------------------------------------------
  let currentY = 36;
  doc.setTextColor(...darkTextColor);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('RESERVATION VOUCHER & INVOICE', margin, currentY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Voucher / Ref No: ${inquiry.inquiryNumber}`, pageWidth - margin - 55, currentY);

  currentY += 6;

  // --------------------------------------------------------------------------
  // 3. TWO-COLUMN CLIENT & ITINERARY SPECIFICATION BOX
  // --------------------------------------------------------------------------
  doc.setFillColor(...lightBgColor);
  doc.setDrawColor(...borderColor);
  doc.roundedRect(margin, currentY, contentWidth, 38, 2, 2, 'FD');

  const bd = inquiry.businessDetails;
  const col1X = margin + 4;
  const col2X = margin + (contentWidth / 2) + 4;
  let infoY = currentY + 6;

  // Section Sub-headers
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...emeraldColor);
  doc.text('1. CLIENT & AGENT SPECIFICATIONS', col1X, infoY);
  doc.text('2. ITINERARY & TRAVEL SCHEDULE', col2X, infoY);

  infoY += 5;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...darkTextColor);
  doc.setFontSize(7.5);

  // Column 1 & Column 2 Details
  doc.text(`Customer / Lead: ${bd.customerName}`, col1X, infoY);
  doc.text(`Destination / Tour: ${bd.destination.length > 38 ? bd.destination.substring(0, 36) + '...' : bd.destination}`, col2X, infoY);
  infoY += 4.5;

  doc.text(`Agent / Partner: ${bd.customerAgency || 'Direct FIT Booking'}`, col1X, infoY);
  doc.text(`Travel Dates: ${bd.arrivalDate} to ${bd.departureDate} (${bd.daysCount}D / ${bd.nightsCount}N)`, col2X, infoY);
  infoY += 4.5;

  doc.text(`Contact: ${bd.contactEmail || '-'} | ${bd.contactPhone || '-'}`, col1X, infoY);
  doc.text(`Total Pax: ${bd.totalPax} (${bd.adultsCount} Adults, ${bd.childrenCount} Children)`, col2X, infoY);
  infoY += 4.5;

  doc.text(`Consultant: ${bd.receivedByUserName}`, col1X, infoY);
  doc.text(`Market / Nationality: ${bd.nationality}`, col2X, infoY);
  infoY += 4.5;

  doc.text(`Source: ${bd.businessSource}`, col1X, infoY);
  doc.text(`Issue Date: ${new Date(inquiry.createdAt).toLocaleDateString()}`, col2X, infoY);

  currentY += 42;

  // Optional Special Tour Notes
  if (bd.notes) {
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, currentY, contentWidth, 10, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...emeraldColor);
    doc.text('Reservation Remarks:', margin + 3, currentY + 4);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...darkTextColor);
    const splitNotes = doc.splitTextToSize(bd.notes, contentWidth - 40);
    doc.text(splitNotes[0] || '', margin + 34, currentY + 4);
    currentY += 13;
  }

  // --------------------------------------------------------------------------
  // 4. RESERVATION VOUCHER ITEM TABLE (HOTELS & SERVICES)
  // --------------------------------------------------------------------------
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...primaryColor);
  doc.text('RESERVATION VOUCHER - HOTEL & SERVICE BREAKDOWN', margin, currentY);
  currentY += 3;

  // Format tabular data for autoTable
  const tableData = inquiry.billItems.map((item, index) => {
    const rateFormatted = new Intl.NumberFormat('en-LK').format(item.rate);
    const subtotalFormatted = new Intl.NumberFormat('en-LK').format(item.subtotal);

    return [
      String(index + 1),
      item.hotelName,
      item.roomCategory,
      item.mealPlan,
      String(item.nights),
      rateFormatted,
      String(item.quantity),
      subtotalFormatted,
    ];
  });

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [[
      '#',
      'Hotel / Property Name',
      'Room Category',
      'Meal Plan',
      'Nights',
      'Rate/Night (LKR)',
      'Rooms',
      'Total Price (LKR)',
    ]],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: primaryColor,
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
    },
    styles: {
      fontSize: 7,
      textColor: darkTextColor,
      cellPadding: 2.2,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 7 },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 32 },
      3: { cellWidth: 26 },
      4: { halign: 'center', cellWidth: 14 },
      5: { halign: 'right', cellWidth: 24 },
      6: { halign: 'center', cellWidth: 14 },
      7: { halign: 'right', cellWidth: 28, fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  // Calculate position after table finishes
  const finalTableY = (doc as any).lastAutoTable.finalY + 4;
  currentY = finalTableY;

  // Add new page if content overflows near page bottom
  if (currentY > pageHeight - 60) {
    doc.addPage();
    currentY = 20;
  }

  // --------------------------------------------------------------------------
  // 5. TERMS, BANK DETAILS & FINANCIAL CALCULATION BREAKDOWN
  // --------------------------------------------------------------------------
  const summaryBoxWidth = 85;
  const summaryX = pageWidth - margin - summaryBoxWidth;
  const termsX = margin;
  const termsWidth = contentWidth - summaryBoxWidth - 6;

  // Left Side: Terms & Bank Account Details
  doc.setFillColor(...lightBgColor);
  doc.setDrawColor(...borderColor);
  doc.roundedRect(termsX, currentY, termsWidth, 42, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...emeraldColor);
  doc.text('TERMS & DMC PAYMENT INSTRUCTIONS', termsX + 3, currentY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...darkTextColor);
  doc.text('• All reservation tariffs are in Sri Lankan Rupees (LKR) inclusive of all applicable service taxes.', termsX + 3, currentY + 10);
  doc.text('• Bank: Commercial Bank of Ceylon PLC | Branch: Colombo City Office', termsX + 3, currentY + 14);
  doc.text('• Account Name: Ceylon Destinations & Tours DMC (Pvt) Ltd', termsX + 3, currentY + 18);
  doc.text('• Account No: 1000 4829 3840 (LKR) | SWIFT: CCEYLKLX', termsX + 3, currentY + 22);
  doc.text('• Please present this official reservation voucher upon hotel check-in.', termsX + 3, currentY + 26);
  if (inquiry.finalizedAt) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(5, 150, 105);
    doc.text(`[CONFIRMED & LOCKED] Finalized by: ${inquiry.finalizedByUserName || 'Authorized Officer'} on ${new Date(inquiry.finalizedAt).toLocaleString()}`, termsX + 3, currentY + 34);
  }

  // Right Side: Financial Calculation Box
  const sm = inquiry.billSummary;
  doc.setFillColor(...lightBgColor);
  doc.setDrawColor(...borderColor);
  doc.roundedRect(summaryX, currentY, summaryBoxWidth, 42, 2, 2, 'FD');

  let sumY = currentY + 5;
  const sumLabelX = summaryX + 4;
  const sumValX = summaryX + summaryBoxWidth - 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...darkTextColor);

  doc.text('Hotel Items Subtotal:', sumLabelX, sumY);
  doc.text(formatLKR(sm.itemsSubtotal), sumValX, sumY, { align: 'right' });
  sumY += 4.5;

  doc.text('Gross Amount:', sumLabelX, sumY);
  doc.text(formatLKR(sm.grossAmount), sumValX, sumY, { align: 'right' });
  sumY += 4.5;

  if (sm.discountPercentage > 0) {
    doc.setTextColor(220, 38, 38);
    doc.text(`Agency Discount (${sm.discountPercentage}%):`, sumLabelX, sumY);
    doc.text(`- ${formatLKR(sm.discountAmount)}`, sumValX, sumY, { align: 'right' });
    sumY += 4.5;
  }

  doc.setTextColor(...darkTextColor);
  doc.text(`Tourism Dev. Levy (TDL ${sm.taxTdlRate}%):`, sumLabelX, sumY);
  doc.text(formatLKR(sm.taxTdlAmount), sumValX, sumY, { align: 'right' });
  sumY += 6;

  // Highlighted Net Payable Banner
  doc.setFillColor(...emeraldColor);
  doc.roundedRect(summaryX + 2, sumY - 3, summaryBoxWidth - 4, 10, 1.5, 1.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('NET PAYABLE (LKR):', sumLabelX + 2, sumY + 3.5);
  doc.text(formatLKR(sm.netPayableAmount), sumValX - 2, sumY + 3.5, { align: 'right' });

  currentY += 46;

  // Net Total in Formal English Words
  doc.setTextColor(...darkTextColor);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.text(`Amount in Words: ${numberToWordsLKR(sm.netPayableAmount)}`, margin, currentY);

  // --------------------------------------------------------------------------
  // 6. MULTI-PAGE NUMBERING & FOOTER
  // --------------------------------------------------------------------------
  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...borderColor);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`LankaDMC Reservation Voucher & Invoice Suite • Ref: ${inquiry.inquiryNumber}`, margin, pageHeight - 7);
    doc.text(`Generated: ${new Date().toLocaleString()} | Handled by: ${inquiry.createdByUserName}`, pageWidth / 2, pageHeight - 7, { align: 'center' });
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  }

  // Convert to Base64 Data URI for storage in SQLite and immediate preview
  const base64Data = doc.output('datauristring');
  const fileName = `${inquiry.inquiryNumber}_Reservation_Voucher.pdf`;

  return {
    doc,
    base64Data,
    fileName,
  };
}
