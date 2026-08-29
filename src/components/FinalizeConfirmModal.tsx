/**
 * ============================================================================
 * FINALIZE & PERMANENT LOCK CONFIRMATION MODAL
 * ============================================================================
 * 
 * This modal dialog enforces the critical business and compliance rule:
 * "Once finalized, an inquiry becomes permanently locked in SQLite."
 * 
 * Highlights:
 * - Clear warning banner explaining that finalized inquiries cannot be edited,
 *   modified, or deleted by any user or administrator.
 * - Summary preview of the customer, destination, item count, and net payable amount.
 * - Action buttons: "Cancel (Keep as Draft)" and "Finalize & Permanently Lock".
 */

import React from 'react';
import { Lock, AlertTriangle } from 'lucide-react';
import { Inquiry } from '../types';
import { formatLKR } from '../utils/currency';

interface FinalizeConfirmModalProps {
  inquiry: Inquiry;
  onConfirm: () => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export const FinalizeConfirmModal: React.FC<FinalizeConfirmModalProps> = ({
  inquiry,
  onConfirm,
  onCancel,
  isSubmitting = false,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-2xl border border-amber-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* ------------------------------------------------------------------ */}
        {/* 1. WARNING HEADER BANNER                                           */}
        {/* ------------------------------------------------------------------ */}
        <div className="bg-amber-500 p-4 text-white flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-600/60 flex items-center justify-center flex-shrink-0">
            <Lock className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-base">Permanent Finalization & Lock</h3>
            <p className="text-xs text-amber-100">
              Inquiry Reference: <span className="font-mono font-bold text-white">{inquiry.inquiryNumber}</span>
            </p>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 2. DMC POLICY EXPLANATION & CONSEQUENCES                           */}
        {/* ------------------------------------------------------------------ */}
        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed space-y-2">
            <div className="flex items-start gap-2 font-semibold text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <span>CRITICAL DMC POLICY RULE:</span>
            </div>
            <p>
              Once you click <strong>Finalize & Lock</strong>, this Business Inquiry and Billing Sheet will become 
              <strong> permanently LOCKED</strong> in the SQLite database.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-amber-950/80">
              <li>It cannot be edited, modified, or re-opened by anyone.</li>
              <li>It cannot be deleted by any user or administrator.</li>
              <li>All DMC team members will be able to view the finalized record and download the official PDF quotation.</li>
              <li>The official timestamp and your user signature will be permanently attached to the record.</li>
            </ul>
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* 3. QUICK SUMMARY PREVIEW                                         */}
          {/* ---------------------------------------------------------------- */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Customer / Agent:</span>
              <span className="font-semibold text-slate-800">{inquiry.businessDetails.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Destination:</span>
              <span className="font-medium text-slate-700 truncate max-w-[260px]">{inquiry.businessDetails.destination}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Bill Items:</span>
              <span className="font-medium text-slate-700">{inquiry.billItems.length} items</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm">
              <span className="font-bold text-slate-800">Final Net Payable:</span>
              <span className="font-bold text-emerald-700">{formatLKR(inquiry.billSummary.netPayableAmount)}</span>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 4. MODAL FOOTER ACTIONS                                            */}
        {/* ------------------------------------------------------------------ */}
        <div className="px-5 py-3.5 bg-slate-100 border-t border-slate-200 flex justify-end gap-2.5">
          <button
            type="button"
            id="btn-cancel-finalize"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 transition"
          >
            Cancel (Keep as Draft)
          </button>
          <button
            type="button"
            id="btn-confirm-finalize"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white shadow-sm flex items-center gap-1.5 transition active:scale-95"
          >
            {isSubmitting ? (
              <span>Finalizing & Locking...</span>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Finalize & Permanently Lock</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
