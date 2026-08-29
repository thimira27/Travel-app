/**
 * ============================================================================
 * DMC INQUIRIES & BILLING DASHBOARD COMPONENT
 * ============================================================================
 * 
 * This component provides the primary operational overview for DMC consultants.
 * 
 * Key Features & Specifications:
 * 1. Streamlined Top Metric Strip:
 *    - Total Inquiries count.
 *    - Active Draft Inquiries count.
 *    - Finalized & Permanently Locked Inquiries count.
 * 2. Simplified Filtering Toolbar:
 *    - Date filter only (From Arrival Date to To Arrival Date) with quick clear.
 *    - Single prominent primary action: "Create Business Inquiry".
 * 3. Unified Full Table View:
 *    - High-density tabular layout displaying Inquiry Reference (BI-YYYY-NNNN),
 *      Customer / Agent, Destination, Travel Dates & Pax, Handling Consultant,
 *      Total Price in LKR, Status badge, and contextual action buttons.
 *    - Action buttons: View Details, Edit (Drafts only), PDF Voucher Export,
 *      Finalize Lock (Drafts only), Delete (Drafts only).
 */

import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Eye, 
  Edit, 
  Lock, 
  FileText, 
  Trash2, 
  Calendar, 
  Clock, 
  Briefcase,
  X
} from 'lucide-react';
import { Inquiry, User } from '../types';
import { formatLKR } from '../utils/currency';

interface DashboardProps {
  inquiries: Inquiry[];
  currentUser: User;
  onNewInquiry: () => void;
  onViewInquiry: (inquiry: Inquiry) => void;
  onEditInquiry: (inquiry: Inquiry) => void;
  onFinalizeRequest: (inquiry: Inquiry) => void;
  onExportPdf: (inquiry: Inquiry) => void;
  onDeleteInquiry: (inquiry: Inquiry) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  inquiries,
  onNewInquiry,
  onViewInquiry,
  onEditInquiry,
  onFinalizeRequest,
  onExportPdf,
  onDeleteInquiry,
}) => {
  // Date filter state (Start Arrival Date and End Arrival Date)
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  /**
   * Calculates dashboard summary counts: Total, Drafts, and Finalized
   */
  const metrics = useMemo(() => {
    const total = inquiries.length;
    const drafts = inquiries.filter(i => i.status === 'DRAFT').length;
    const finalized = inquiries.filter(i => i.status === 'FINALIZED').length;
    return { total, drafts, finalized };
  }, [inquiries]);

  /**
   * Filters inquiries strictly by arrival date range and sorts newest first
   */
  const filteredInquiries = useMemo(() => {
    return inquiries.filter((item) => {
      if (startDate && item.businessDetails.arrivalDate < startDate) {
        return false;
      }
      if (endDate && item.businessDetails.arrivalDate > endDate) {
        return false;
      }
      return true;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [inquiries, startDate, endDate]);

  /**
   * Resets active date filters
   */
  const clearDateFilter = () => {
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="flex flex-col h-full space-y-3">
      
      {/* -------------------------------------------------------------------- */}
      {/* 1. TOP METRIC STRIP (Total, Drafts, Finalized)                       */}
      {/* -------------------------------------------------------------------- */}
      <div className="grid grid-cols-3 gap-3 flex-shrink-0">
        
        {/* Metric 1: Total Inquiries */}
        <div className="p-3 rounded bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total Inquiries
            </span>
            <span className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
              ALL
            </span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <div className="text-2xl font-bold font-mono text-slate-900">{metrics.total}</div>
            <div className="text-[11px] text-slate-400">Total Entries</div>
          </div>
        </div>

        {/* Metric 2: Drafts */}
        <div className="p-3 rounded bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
              Draft Inquiries
            </span>
            <Clock className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <div className="text-2xl font-bold font-mono text-amber-600">{metrics.drafts}</div>
            <div className="text-[11px] text-slate-400">Editable</div>
          </div>
        </div>

        {/* Metric 3: Finalized & Locked */}
        <div className="p-3 rounded bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Finalized (Locked)
            </span>
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <div className="text-2xl font-bold font-mono text-emerald-600">{metrics.finalized}</div>
            <div className="text-[11px] text-slate-400">Permanent Vouchers</div>
          </div>
        </div>

      </div>

      {/* -------------------------------------------------------------------- */}
      {/* 2. FILTER TOOLBAR (Date Filter + Primary Create Button)              */}
      {/* -------------------------------------------------------------------- */}
      <div className="bg-white rounded border border-slate-200 shadow-xs p-2.5 flex flex-wrap items-center justify-between gap-3 text-xs flex-shrink-0">
        
        {/* Date Filter Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-slate-600 font-semibold text-xs">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <span>Filter by Date:</span>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              id="filter-start-date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              title="From Arrival Date"
            />
            <span className="text-slate-400 text-xs">to</span>
            <input
              type="date"
              id="filter-end-date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              title="To Arrival Date"
            />

            {(startDate || endDate) && (
              <button
                onClick={clearDateFilter}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[11px] font-medium flex items-center gap-1 transition"
                title="Clear Date Filter"
              >
                <X className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Primary Action Button */}
        <div>
          <button
            id="btn-dashboard-create-business-inquiry"
            onClick={onNewInquiry}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded shadow-xs transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create Business Inquiry</span>
          </button>
        </div>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* 3. MAIN FULL TABLE VIEW                                              */}
      {/* -------------------------------------------------------------------- */}
      <div className="bg-white rounded border border-slate-200 shadow-xs overflow-hidden flex-1 flex flex-col min-h-[440px]">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 bg-slate-100 text-slate-700 font-semibold border-b border-slate-200 z-10">
              <tr>
                <th className="py-2.5 px-3 w-32 text-[10px] font-bold uppercase text-slate-500">Inquiry / Ref ID</th>
                <th className="py-2.5 px-3 text-[10px] font-bold uppercase text-slate-500">Customer / Partner Agent</th>
                <th className="py-2.5 px-3 text-[10px] font-bold uppercase text-slate-500">Destination / Tour</th>
                <th className="py-2.5 px-3 text-[10px] font-bold uppercase text-slate-500">Dates & Pax</th>
                <th className="py-2.5 px-3 text-[10px] font-bold uppercase text-slate-500">Handled By</th>
                <th className="py-2.5 px-3 text-right text-[10px] font-bold uppercase text-slate-500">Total Price (LKR)</th>
                <th className="py-2.5 px-3 text-center text-[10px] font-bold uppercase text-slate-500">Status</th>
                <th className="py-2.5 px-3 text-right text-[10px] font-bold uppercase text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInquiries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <Briefcase className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-600">No Inquiries found for selected dates.</p>
                    <button
                      onClick={onNewInquiry}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold text-xs transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create Business Inquiry</span>
                    </button>
                  </td>
                </tr>
              ) : (
                filteredInquiries.map((inq) => {
                  const isFinalized = inq.status === 'FINALIZED';
                  return (
                    <tr key={inq.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Inquiry Ref Number */}
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">
                        <button
                          onClick={() => onViewInquiry(inq)}
                          className="hover:text-emerald-600 transition text-left"
                          title="View Inquiry Details"
                        >
                          {inq.inquiryNumber}
                        </button>
                      </td>

                      {/* Customer / Partner Agency */}
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">
                          {inq.businessDetails.customerName || 'Untitled Client'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {inq.businessDetails.customerAgency || 'Direct FIT Inquiry'}
                        </div>
                      </td>

                      {/* Destination Name */}
                      <td className="py-3 px-3 text-slate-800 font-medium">
                        {inq.businessDetails.destination}
                      </td>

                      {/* Dates and Guest Count */}
                      <td className="py-3 px-3 text-slate-700">
                        <div className="font-mono text-xs">{inq.businessDetails.arrivalDate}</div>
                        <div className="text-[10px] text-slate-500">
                          {inq.businessDetails.daysCount} Days / {inq.businessDetails.nightsCount} Nights • {inq.businessDetails.totalPax} Pax
                        </div>
                      </td>

                      {/* Handled By Consultant */}
                      <td className="py-3 px-3 text-slate-700">
                        {inq.businessDetails.receivedByUserName}
                      </td>

                      {/* Total Net Payable (LKR) */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 text-xs">
                        {formatLKR(inq.billSummary.netPayableAmount)}
                      </td>

                      {/* Status Badge */}
                      <td className="py-3 px-3 text-center">
                        {isFinalized ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase">
                            <Lock className="w-2.5 h-2.5" />
                            Finalized
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                            <Clock className="w-2.5 h-2.5" />
                            Draft
                          </span>
                        )}
                      </td>

                      {/* Row Action Buttons */}
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View Full Details */}
                          <button
                            onClick={() => onViewInquiry(inq)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition"
                            title="View Full Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit (Draft inquiries only) */}
                          {!isFinalized ? (
                            <button
                              onClick={() => onEditInquiry(inq)}
                              className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition"
                              title="Edit Inquiry & Voucher"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          ) : null}

                          {/* View / Download PDF Reservation Voucher */}
                          <button
                            onClick={() => onExportPdf(inq)}
                            className="p-1.5 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 rounded transition"
                            title="View & Download PDF Reservation Voucher"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>

                          {/* Finalize Request (Draft inquiries only) */}
                          {!isFinalized ? (
                            <button
                              onClick={() => onFinalizeRequest(inq)}
                              className="p-1.5 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 rounded transition"
                              title="Finalize and Permanently Lock"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </button>
                          ) : null}

                          {/* Delete (Draft inquiries only) */}
                          {!isFinalized ? (
                            <button
                              onClick={() => onDeleteInquiry(inq)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded transition"
                              title="Delete Draft"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 4. FOOTER STATUS BAR                                               */}
        {/* ------------------------------------------------------------------ */}
        <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600 flex-shrink-0">
          <div>
            Showing <strong>{filteredInquiries.length}</strong> of <strong>{inquiries.length}</strong> inquiries
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
              <Lock className="w-3 h-3 text-emerald-600" />
              Finalized inquiries are permanently locked and cannot be modified.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
