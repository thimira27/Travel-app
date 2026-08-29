/**
 * ============================================================================
 * PDF PREVIEW, PRINT & DOWNLOAD MODAL
 * ============================================================================
 * 
 * This component provides an in-browser PDF viewer and action toolbar for
 * generated Reservation Vouchers and Invoices.
 * 
 * Features:
 * - Direct iframe rendering of the base64-encoded PDF document.
 * - One-click PDF download action triggering browser download.
 * - Browser native print dialog launcher.
 * - Status indicator showing lock/finalization state and SQLite persistence.
 */

import React from 'react';
import { 
  Download, 
  Printer, 
  X, 
  FileCheck2, 
  CheckCircle, 
  Building
} from 'lucide-react';
import { Inquiry } from '../types';
import { formatLKR } from '../utils/currency';

interface PdfPreviewModalProps {
  inquiry: Inquiry;
  pdfDataUri: string;
  fileName: string;
  onClose: () => void;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  inquiry,
  pdfDataUri,
  fileName,
  onClose,
}) => {
  /**
   * Triggers client-side download of the base64 PDF document
   */
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = pdfDataUri;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  /**
   * Opens the PDF in a new window to trigger the browser's native print interface
   */
  const handlePrint = () => {
    const printWindow = window.open(pdfDataUri, '_blank');
    if (printWindow) {
      printWindow.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-5xl h-[90vh] bg-white rounded-xl shadow-2xl border border-slate-300 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* ------------------------------------------------------------------ */}
        {/* 1. HEADER TOOLBAR                                                  */}
        {/* ------------------------------------------------------------------ */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900 text-white flex-shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">
                  Official DMC Billing Statement PDF
                </h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-emerald-300 border border-slate-700">
                  {inquiry.inquiryNumber}
                </span>
                {inquiry.status === 'FINALIZED' ? (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    LOCKED & FINALIZED
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    DRAFT ESTIMATE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                {inquiry.businessDetails.customerName} • {formatLKR(inquiry.billSummary.netPayableAmount)}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              id="btn-pdf-print"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition"
              title="Print PDF"
            >
              <Printer className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              id="btn-pdf-download"
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-sm transition active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition ml-2"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 2. SQLITE STORAGE CONFIRMATION BANNER                              */}
        {/* ------------------------------------------------------------------ */}
        <div className="px-5 py-2 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between text-xs text-emerald-900 flex-shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>
              <strong>PDF Saved Inside Record:</strong> This official PDF document has been automatically stored in the SQLite database record for inquiry <strong>{inquiry.inquiryNumber}</strong>.
            </span>
          </div>
          <span className="text-[11px] text-emerald-700 hidden md:inline">
            File: {fileName}
          </span>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 3. EMBEDDED PDF VIEWER IFRAME                                      */}
        {/* ------------------------------------------------------------------ */}
        <div className="flex-1 bg-slate-200 relative">
          <iframe
            src={pdfDataUri}
            title="DMC Inquiry Billing Statement PDF"
            className="w-full h-full border-0"
          />
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 4. MODAL FOOTER                                                    */}
        {/* ------------------------------------------------------------------ */}
        <div className="px-5 py-2.5 bg-slate-100 border-t border-slate-300 flex items-center justify-between text-xs text-slate-600 flex-shrink-0">
          <div className="flex items-center gap-2 text-[11px]">
            <Building className="w-3.5 h-3.5 text-slate-400" />
            <span>Ceylon Destinations & Tours DMC (Pvt) Ltd • Colombo, Sri Lanka</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition"
            >
              Close Viewer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
