/**
 * ============================================================================
 * INQUIRY & RESERVATION VOUCHER / INVOICE EDITOR COMPONENT
 * ============================================================================
 * 
 * This component provides the comprehensive dual-section editing and voucher creation
 * form for inbound Sri Lankan travel bookings.
 * 
 * Sections:
 * 1. Section 1: Business & Lead Details
 *    - Customer / Lead Name, B2B Partner Agency, Handling DMC Consultant.
 *    - Destination route presets (Cultural Triangle, Hill Country, etc.).
 *    - Arrival and Departure dates with automatic days & nights duration calculation.
 *    - Adults and Children counts with live total pax calculation.
 *    - Nationality / Source Market and Lead Source.
 *    - Tour notes and special requirements.
 * 
 * 2. Section 2: Invoice & Reservation Voucher (Hotel Reservations & Billing)
 *    - Editable line items for hotel bookings: Hotel / Property name, Room Category,
 *      Meal Plan (BB, HB, FB, AI, RO), Nights, Nightly Rate (LKR), Room Quantity,
 *      and automatically computed Subtotal.
 *    - Quick-add hotel preset dropdown for famous Sri Lankan luxury properties
 *      (Heritance Kandalama, Ceylon Tea Trails, Jetwing Lighthouse, Amanwella, etc.).
 *    - Financial Summary Panel: Total Room-Nights, Agency Discount (%), 
 *      Tourism Development Levy (TDL 1%), Grand Net Total Payable in LKR, and 
 *      formal "Amount in Words" in Sri Lankan Rupees.
 * 
 * 3. Export & Lock Controls:
 *    - "Export & Save PDF": Generates an official PDF invoice/voucher and stores it
 *      inside the SQLite inquiry record.
 *    - "Save Draft": Updates the inquiry in SQLite.
 *    - "Finalize & Lock": Opens the confirmation dialog to permanently lock the voucher.
 */

import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Save, 
  Lock, 
  FileText, 
  Download, 
  Plus, 
  Trash2, 
  Percent, 
  CheckCircle2, 
  Clock, 
  Copy,
  Receipt,
  Building
} from 'lucide-react';
import { 
  Inquiry, 
  BillItem, 
  BusinessDetails, 
  User, 
  BusinessSource,
  MealPlan,
  RoomCategory
} from '../types';
import { 
  formatLKR, 
  calculateBillSummary, 
  numberToWordsLKR 
} from '../utils/currency';
import { 
  SRI_LANKAN_DESTINATIONS, 
  BUSINESS_SOURCES, 
  NATIONALITIES, 
  DMC_USERS,
  MEAL_PLANS,
  ROOM_CATEGORIES,
  PRESET_HOTEL_RESERVATIONS
} from '../utils/sampleData';

interface InquiryFormProps {
  inquiry: Inquiry;
  currentUser: User;
  onSaveDraft: (updated: Inquiry) => Promise<void>;
  onFinalizeRequest: (inquiry: Inquiry) => void;
  onExportPdf: (inquiry: Inquiry) => void;
  onBack: () => void;
  isSaving?: boolean;
}

export const InquiryForm: React.FC<InquiryFormProps> = ({
  inquiry,
  currentUser,
  onSaveDraft,
  onFinalizeRequest,
  onExportPdf,
  onBack,
  isSaving = false,
}) => {
  // Check whether the inquiry has been permanently finalized and locked
  const isFinalized = inquiry.status === 'FINALIZED';
  
  // --------------------------------------------------------------------------
  // FORM STATE MANAGEMENT
  // --------------------------------------------------------------------------

  // Section 1: Business Details state
  const [businessDetails, setBusinessDetails] = useState<BusinessDetails>({
    ...inquiry.businessDetails,
  });

  // Section 2: Reservation Voucher / Bill Items state
  const [billItems, setBillItems] = useState<BillItem[]>([...inquiry.billItems]);

  // Discount percentage and Tourism Development Levy (TDL) rate
  const [discountPercentage, setDiscountPercentage] = useState<number>(
    inquiry.billSummary.discountPercentage || 0
  );
  const [taxTdlRate, setTaxTdlRate] = useState<number>(
    inquiry.billSummary.taxTdlRate || 1
  );

  // Selected preset hotel reservation for quick-add
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<string>('');

  // Save confirmation notification toast message
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // --------------------------------------------------------------------------
  // AUTOMATIC DURATION & PAX SYNCHRONIZATION
  // --------------------------------------------------------------------------

  // Automatically recalculate duration (Days and Nights) when arrival or departure changes
  useEffect(() => {
    if (businessDetails.arrivalDate && businessDetails.departureDate) {
      const arr = new Date(businessDetails.arrivalDate);
      const dep = new Date(businessDetails.departureDate);
      if (!isNaN(arr.getTime()) && !isNaN(dep.getTime()) && dep >= arr) {
        const diffTime = Math.abs(dep.getTime() - arr.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        const diffNights = Math.max(0, diffDays - 1);
        setBusinessDetails(prev => ({
          ...prev,
          daysCount: diffDays,
          nightsCount: diffNights,
        }));
      }
    }
  }, [businessDetails.arrivalDate, businessDetails.departureDate]);

  // Automatically recalculate Total Pax when adults or children change
  useEffect(() => {
    const total = (Number(businessDetails.adultsCount) || 0) + (Number(businessDetails.childrenCount) || 0);
    setBusinessDetails(prev => ({
      ...prev,
      totalPax: total > 0 ? total : 1,
    }));
  }, [businessDetails.adultsCount, businessDetails.childrenCount]);

  // Live calculation of gross, discount, tax, and net payable amounts
  const liveSummary = calculateBillSummary(billItems, discountPercentage, taxTdlRate);

  /**
   * Helper to construct a unified Inquiry object from current component state
   */
  const getUpdatedInquiryObject = (): Inquiry => {
    return {
      ...inquiry,
      businessDetails,
      billItems,
      billSummary: liveSummary,
    };
  };

  /**
   * Saves the current inquiry state into SQLite as a Draft
   */
  const handleSave = async () => {
    if (isFinalized) return;
    if (!businessDetails.customerName.trim()) {
      alert('Please provide Customer / Lead Name before saving.');
      return;
    }
    const updated = getUpdatedInquiryObject();
    await onSaveDraft(updated);
    setToastMsg('Draft saved to SQLite database.');
    setTimeout(() => setToastMsg(null), 3000);
  };

  /**
   * Appends a new blank reservation line item to the voucher
   */
  const handleAddBillItem = () => {
    if (isFinalized) return;
    const defaultNights = businessDetails.nightsCount || 1;
    const newItem: BillItem = {
      id: 'bi_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      inquiryId: inquiry.id,
      hotelName: 'New Hotel / Property Reservation',
      roomCategory: 'Standard Deluxe Room',
      mealPlan: 'Bed & Breakfast (BB)',
      nights: defaultNights,
      rate: 45000,
      quantity: 1,
      subtotal: 45000 * defaultNights * 1,
      notes: '',
    };
    setBillItems(prev => [...prev, newItem]);
  };

  /**
   * Appends a pre-configured hotel stay from the Sri Lankan master presets
   */
  const handleAddPresetReservation = () => {
    if (selectedPresetIndex === '' || isFinalized) return;
    const preset = PRESET_HOTEL_RESERVATIONS[parseInt(selectedPresetIndex, 10)];
    if (!preset) return;

    const newItem: BillItem = {
      id: 'bi_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      inquiryId: inquiry.id,
      hotelName: preset.hotelName,
      roomCategory: preset.roomCategory,
      mealPlan: preset.mealPlan,
      nights: preset.nights,
      rate: preset.defaultRate,
      quantity: 1,
      subtotal: preset.defaultRate * preset.nights * 1,
      notes: `Located in ${preset.region}.`,
    };

    setBillItems(prev => [...prev, newItem]);
    setSelectedPresetIndex('');
  };

  /**
   * Updates an individual field on a line item and recalculates its subtotal
   */
  const handleUpdateItem = (id: string, field: keyof BillItem, value: any) => {
    if (isFinalized) return;
    setBillItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, [field]: value };
      const nights = Number(updated.nights) || 0;
      const rate = Number(updated.rate) || 0;
      const quantity = Number(updated.quantity) || 0;
      updated.subtotal = rate * nights * quantity;
      return updated;
    }));
  };

  /**
   * Removes a reservation line item from the list
   */
  const handleDeleteItem = (id: string) => {
    if (isFinalized) return;
    setBillItems(prev => prev.filter(item => item.id !== id));
  };

  /**
   * Clones an existing reservation line item for rapid multi-room or multi-stage entry
   */
  const handleDuplicateItem = (item: BillItem) => {
    if (isFinalized) return;
    const copy: BillItem = {
      ...item,
      id: 'bi_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      hotelName: `${item.hotelName} (Copy)`,
    };
    setBillItems(prev => [...prev, copy]);
  };

  return (
    <div className="space-y-3 pb-12">
      
      {/* -------------------------------------------------------------------- */}
      {/* TOP HEADER & STICKY CONTROL RIBBON                                   */}
      {/* -------------------------------------------------------------------- */}
      <div className="bg-white p-3 rounded border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button
            id="btn-inquiry-back"
            onClick={onBack}
            className="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 font-mono flex items-center gap-2">
                <span>{inquiry.inquiryNumber}</span>
              </h2>

              {isFinalized ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 uppercase">
                  <Lock className="w-2.5 h-2.5 text-emerald-700" />
                  <span>Finalized & Locked</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 uppercase">
                  <Clock className="w-2.5 h-2.5 text-amber-600" />
                  <span>Draft Inquiry</span>
                </span>
              )}
            </div>

            <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
              <span>Created by: <strong className="text-slate-700">{inquiry.createdByUserName}</strong></span>
              <span>•</span>
              <span>{new Date(inquiry.createdAt).toLocaleDateString()}</span>
              {inquiry.finalizedAt && (
                <>
                  <span>•</span>
                  <span className="text-emerald-700 font-medium">
                    Locked on {new Date(inquiry.finalizedAt).toLocaleDateString()} by {inquiry.finalizedByUserName}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {toastMsg && (
            <div className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] rounded flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* Export & Save PDF Invoice / Reservation Voucher */}
          <button
            id="btn-export-pdf"
            onClick={() => onExportPdf(getUpdatedInquiryObject())}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold shadow-xs transition"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export & Save PDF</span>
          </button>

          {/* Save Draft (Only available when not finalized) */}
          {!isFinalized && (
            <button
              id="btn-save-draft"
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-1 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition active:scale-95"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
            </button>
          )}

          {/* Finalize & Lock (Only available when not finalized) */}
          {!isFinalized && (
            <button
              id="btn-finalize-inquiry"
              onClick={() => onFinalizeRequest(getUpdatedInquiryObject())}
              className="flex items-center gap-1 px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition active:scale-95"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Finalize & Lock</span>
            </button>
          )}
        </div>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* FINALIZED LOCK BANNER                                                */}
      {/* -------------------------------------------------------------------- */}
      {isFinalized && (
        <div className="p-3 rounded bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs flex items-start gap-2.5 shadow-xs">
          <Lock className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-emerald-950 text-xs uppercase tracking-wide">
              Official Finalized & Locked Reservation Voucher & Invoice
            </h4>
            <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
              This reservation voucher has been permanently signed and locked. The hotel rates and guest parameters are strictly immutable in SQLite.
            </p>
          </div>
          {inquiry.savedPdfBase64 && (
            <button
              onClick={() => onExportPdf(inquiry)}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------------- */}
      {/* SECTION 1: BUSINESS & LEAD DETAILS                                   */}
      {/* -------------------------------------------------------------------- */}
      <section className="bg-white rounded border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-800 text-white text-[10px] font-bold uppercase tracking-wider flex justify-between items-center">
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 bg-emerald-500 text-slate-900 rounded-full flex items-center justify-center font-bold text-[9px]">1</span>
            <span>Business & Lead Details</span>
          </span>
          <span className="text-slate-400 font-normal">Customer Parameters</span>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            
            {/* Customer Name */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Customer / Lead Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                id="input-customer-name"
                disabled={isFinalized}
                value={businessDetails.customerName}
                onChange={(e) => setBusinessDetails({ ...businessDetails, customerName: e.target.value })}
                placeholder="e.g. Lord & Lady Harrington Party"
                className="w-full px-2.5 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Customer Agency / B2B Partner */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Customer / Travel Agency (B2B Partner)
              </label>
              <input
                type="text"
                id="input-customer-agency"
                disabled={isFinalized}
                value={businessDetails.customerAgency}
                onChange={(e) => setBusinessDetails({ ...businessDetails, customerAgency: e.target.value })}
                placeholder="e.g. Abercrombie & Kent UK / Direct FIT"
                className="w-full px-2.5 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Received By User */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Staff Who Received Business <span className="text-rose-500">*</span>
              </label>
              <select
                id="select-received-by-user"
                disabled={isFinalized}
                value={businessDetails.receivedByUserId}
                onChange={(e) => {
                  const u = DMC_USERS.find(user => user.id === e.target.value);
                  setBusinessDetails({
                    ...businessDetails,
                    receivedByUserId: e.target.value,
                    receivedByUserName: u ? u.name : currentUser.name,
                  });
                }}
                className="w-full px-2.5 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {DMC_USERS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.roleTitle.split(' ')[0]})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Contact Email */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                id="input-contact-email"
                disabled={isFinalized}
                value={businessDetails.contactEmail}
                onChange={(e) => setBusinessDetails({ ...businessDetails, contactEmail: e.target.value })}
                placeholder="e.g. agent@travelpartner.com"
                className="w-full px-2.5 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Contact Phone / WhatsApp */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Contact Phone / WhatsApp
              </label>
              <input
                type="text"
                id="input-contact-phone"
                disabled={isFinalized}
                value={businessDetails.contactPhone}
                onChange={(e) => setBusinessDetails({ ...businessDetails, contactPhone: e.target.value })}
                placeholder="e.g. +44 20 7559 8600"
                className="w-full px-2.5 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Business Source */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Business Source
              </label>
              <select
                id="select-business-source"
                disabled={isFinalized}
                value={businessDetails.businessSource}
                onChange={(e) => setBusinessDetails({ ...businessDetails, businessSource: e.target.value as BusinessSource })}
                className="w-full px-2.5 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {BUSINESS_SOURCES.map((src) => (
                  <option key={src} value={src}>{src}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Destination */}
            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Destination Route <span className="text-rose-500">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  disabled={isFinalized}
                  onChange={(e) => {
                    if (e.target.value) {
                      setBusinessDetails({ ...businessDetails, destination: e.target.value });
                    }
                  }}
                  className="px-2 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-700 focus:bg-white"
                >
                  <option value="">Route presets...</option>
                  {SRI_LANKAN_DESTINATIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <input
                  type="text"
                  id="input-destination"
                  disabled={isFinalized}
                  value={businessDetails.destination}
                  onChange={(e) => setBusinessDetails({ ...businessDetails, destination: e.target.value })}
                  placeholder="e.g. Cultural Triangle, Kandy, Ella, Yala, Galle"
                  className="flex-1 px-2.5 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Nationality */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Nationality / Market
              </label>
              <select
                id="select-nationality"
                disabled={isFinalized}
                value={businessDetails.nationality}
                onChange={(e) => setBusinessDetails({ ...businessDetails, nationality: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {NATIONALITIES.map((nat) => (
                  <option key={nat} value={nat}>{nat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {/* Arrival Date */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Arrival Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                id="input-arrival-date"
                disabled={isFinalized}
                value={businessDetails.arrivalDate}
                onChange={(e) => setBusinessDetails({ ...businessDetails, arrivalDate: e.target.value })}
                className="w-full px-2 py-1 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white font-mono"
              />
            </div>

            {/* Departure Date */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Departure Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                id="input-departure-date"
                disabled={isFinalized}
                value={businessDetails.departureDate}
                onChange={(e) => setBusinessDetails({ ...businessDetails, departureDate: e.target.value })}
                className="w-full px-2 py-1 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white font-mono"
              />
            </div>

            {/* Duration */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Duration
              </label>
              <div className="px-2 py-1 bg-slate-100 border border-slate-200 rounded text-xs font-semibold text-slate-800 font-mono">
                {businessDetails.daysCount}D / {businessDetails.nightsCount}N
              </div>
            </div>

            {/* Adults */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Adults
              </label>
              <input
                type="number"
                id="input-adults-count"
                min={1}
                disabled={isFinalized}
                value={businessDetails.adultsCount}
                onChange={(e) => setBusinessDetails({ ...businessDetails, adultsCount: parseInt(e.target.value, 10) || 1 })}
                className="w-full px-2 py-1 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white font-mono"
              />
            </div>

            {/* Children */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Children
              </label>
              <input
                type="number"
                id="input-children-count"
                min={0}
                disabled={isFinalized}
                value={businessDetails.childrenCount}
                onChange={(e) => setBusinessDetails({ ...businessDetails, childrenCount: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-2 py-1 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white font-mono"
              />
            </div>

            {/* Total Pax */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Total Pax
              </label>
              <div className="px-2 py-1 bg-emerald-50 border border-emerald-200 rounded text-xs font-bold text-emerald-800 text-center font-mono">
                {businessDetails.totalPax} Pax
              </div>
            </div>
          </div>

          {/* Tour Notes & Special Requests */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Tour Notes & Special Requirements
            </label>
            <textarea
              id="input-notes"
              rows={2}
              disabled={isFinalized}
              value={businessDetails.notes}
              onChange={(e) => setBusinessDetails({ ...businessDetails, notes: e.target.value })}
              placeholder="e.g. VIP ground handling, honeymoon amenities, lake facing rooms, German speaking chauffeur guide..."
              className="w-full px-2.5 py-1.5 bg-slate-50 disabled:bg-slate-100 border border-slate-300 rounded text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------------- */}
      {/* SECTION 2: INVOICE & RESERVATION VOUCHER (HOTEL BILLING)             */}
      {/* -------------------------------------------------------------------- */}
      <section className="bg-white rounded border border-slate-200 shadow-xs overflow-hidden">
        {/* Tab & Section Heading: Invoice / Reservation Voucher */}
        <div className="px-4 py-2.5 bg-slate-800 text-white text-[10px] font-bold uppercase tracking-wider flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 bg-emerald-500 text-slate-900 rounded-full flex items-center justify-center font-bold text-[9px]">2</span>
            <span className="text-xs text-emerald-400">Invoice</span>
            <span className="text-slate-400">•</span>
            <span className="text-xs">Reservation Voucher</span>
          </div>

          {/* Quick-Add Hotel Presets Toolbar */}
          {!isFinalized && (
            <div className="flex items-center gap-2">
              <select
                value={selectedPresetIndex}
                onChange={(e) => setSelectedPresetIndex(e.target.value)}
                className="px-2.5 py-1 bg-slate-900 border border-slate-700 rounded text-xs text-slate-200 max-w-[280px]"
              >
                <option value="">+ Quick Add Hotel Preset...</option>
                {PRESET_HOTEL_RESERVATIONS.map((preset, idx) => (
                  <option key={idx} value={idx}>
                    {preset.hotelName} ({formatLKR(preset.defaultRate, false)}/nt)
                  </option>
                ))}
              </select>
              <button
                type="button"
                id="btn-add-preset-reservation"
                onClick={handleAddPresetReservation}
                disabled={selectedPresetIndex === ''}
                className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white text-xs font-bold rounded transition"
              >
                Add Preset
              </button>
              <button
                type="button"
                id="btn-add-custom-hotel-item"
                onClick={handleAddBillItem}
                className="flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded shadow-xs transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Reservation</span>
              </button>
            </div>
          )}
        </div>

        {/* Reservation Voucher Table (Hotel, Price, Nights, Rate, Room Category, Meal Plan, Rooms/Qty) */}
        <div className="overflow-x-auto border-b border-slate-200">
          <table className="w-full text-left text-xs border-collapse min-w-[900px]">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 text-[10px] uppercase">
              <tr>
                <th className="py-2.5 px-3 w-8 text-center">#</th>
                <th className="py-2.5 px-3 min-w-[220px]">Hotel / Property Name</th>
                <th className="py-2.5 px-3 w-48">Room Category</th>
                <th className="py-2.5 px-3 w-40">Meal Plan</th>
                <th className="py-2.5 px-3 w-20 text-center">Nights</th>
                <th className="py-2.5 px-3 w-28 text-right">Rate / Night (LKR)</th>
                <th className="py-2.5 px-3 w-20 text-center">Rooms / Qty</th>
                <th className="py-2.5 px-3 w-32 text-right">Price / Subtotal (LKR)</th>
                {!isFinalized && <th className="py-2.5 px-3 w-16 text-center">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {billItems.length === 0 ? (
                <tr>
                  <td colSpan={isFinalized ? 8 : 9} className="py-12 text-center text-slate-400 text-xs">
                    <Building className="w-6 h-6 mx-auto text-slate-300 mb-1.5" />
                    <p className="font-semibold text-slate-600">No hotel reservations added yet.</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Click "Add Reservation" or select a preset hotel above to populate the invoice.</p>
                  </td>
                </tr>
              ) : (
                billItems.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="py-2 px-3 font-mono text-slate-400 text-center text-[11px]">{idx + 1}</td>
                    
                    {/* Hotel / Property Name */}
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        disabled={isFinalized}
                        value={item.hotelName}
                        onChange={(e) => handleUpdateItem(item.id, 'hotelName', e.target.value)}
                        placeholder="e.g. Heritance Kandalama - Dambulla"
                        className="w-full px-2.5 py-1 bg-slate-50 disabled:bg-transparent border border-slate-300 rounded text-xs font-semibold text-slate-900 focus:bg-white focus:ring-1 focus:ring-emerald-500"
                      />
                      <input
                        type="text"
                        disabled={isFinalized}
                        value={item.notes || ''}
                        onChange={(e) => handleUpdateItem(item.id, 'notes', e.target.value)}
                        placeholder="Reservation remarks or view preferences..."
                        className="w-full px-1.5 py-0.5 mt-1 bg-transparent border-b border-slate-200 text-[10px] text-slate-500 focus:border-emerald-500 focus:outline-none"
                      />
                    </td>

                    {/* Room Category */}
                    <td className="py-2 px-3">
                      <select
                        disabled={isFinalized}
                        value={item.roomCategory}
                        onChange={(e) => handleUpdateItem(item.id, 'roomCategory', e.target.value as RoomCategory)}
                        className="w-full px-2 py-1 bg-slate-50 disabled:bg-transparent border border-slate-300 rounded text-xs text-slate-800 focus:bg-white"
                      >
                        {ROOM_CATEGORIES.map(rc => (
                          <option key={rc} value={rc}>{rc}</option>
                        ))}
                      </select>
                    </td>

                    {/* Meal Plan */}
                    <td className="py-2 px-3">
                      <select
                        disabled={isFinalized}
                        value={item.mealPlan}
                        onChange={(e) => handleUpdateItem(item.id, 'mealPlan', e.target.value as MealPlan)}
                        className="w-full px-2 py-1 bg-slate-50 disabled:bg-transparent border border-slate-300 rounded text-xs text-slate-800 focus:bg-white"
                      >
                        {MEAL_PLANS.map(mp => (
                          <option key={mp} value={mp}>{mp}</option>
                        ))}
                      </select>
                    </td>

                    {/* Nights */}
                    <td className="py-2 px-3 text-center">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        disabled={isFinalized}
                        value={item.nights}
                        onChange={(e) => handleUpdateItem(item.id, 'nights', parseFloat(e.target.value) || 1)}
                        className="w-16 px-1.5 py-1 bg-slate-50 disabled:bg-transparent border border-slate-300 rounded text-xs text-center font-mono font-semibold text-slate-900 focus:bg-white"
                      />
                    </td>

                    {/* Rate / Night (LKR) */}
                    <td className="py-2 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        step={500}
                        disabled={isFinalized}
                        value={item.rate}
                        onChange={(e) => handleUpdateItem(item.id, 'rate', parseFloat(e.target.value) || 0)}
                        className="w-28 px-2 py-1 bg-slate-50 disabled:bg-transparent border border-slate-300 rounded text-xs text-right font-mono font-semibold text-slate-900 focus:bg-white"
                      />
                    </td>

                    {/* Rooms / Quantity */}
                    <td className="py-2 px-3 text-center">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        disabled={isFinalized}
                        value={item.quantity}
                        onChange={(e) => handleUpdateItem(item.id, 'quantity', parseFloat(e.target.value) || 1)}
                        className="w-14 px-1 py-1 bg-slate-50 disabled:bg-transparent border border-slate-300 rounded text-xs text-center font-mono font-semibold text-slate-900 focus:bg-white"
                      />
                    </td>

                    {/* Price / Subtotal (LKR) */}
                    <td className="py-2 px-3 text-right">
                      <div className="font-mono font-bold text-slate-900 text-xs">
                        {formatLKR(item.subtotal)}
                      </div>
                      <div className="text-[9px] text-slate-400 font-mono">
                        {item.nights}N × {item.quantity}R
                      </div>
                    </td>

                    {/* Row Action Controls */}
                    {!isFinalized && (
                      <td className="py-2 px-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDuplicateItem(item)}
                            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded"
                            title="Duplicate Reservation"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                            title="Delete Reservation"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* FINANCIAL SUMMARY & TOTALS PANEL                                   */}
        {/* ------------------------------------------------------------------ */}
        <div className="p-4 bg-slate-50/80 grid grid-cols-1 lg:grid-cols-12 gap-4">
          
          {/* Left: Summary Metrics & In Words */}
          <div className="lg:col-span-6 space-y-3">
            <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-slate-400" />
              <span>Voucher Summary & Export Notes</span>
            </h4>
            
            <div className="p-3 bg-white rounded border border-slate-200 text-xs space-y-1.5 text-slate-600">
              <div className="flex justify-between">
                <span>Total Stays / Items:</span>
                <span className="font-mono font-semibold text-slate-900">{billItems.length} Reservations</span>
              </div>
              <div className="flex justify-between">
                <span>Total Room-Nights:</span>
                <span className="font-mono font-semibold text-slate-900">
                  {billItems.reduce((sum, it) => sum + (it.nights * it.quantity), 0)} Room Nights
                </span>
              </div>
              <div className="flex justify-between">
                <span>Currency / Settlement:</span>
                <span className="font-mono font-semibold text-slate-900">Sri Lankan Rupee (LKR / ₨)</span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-900">
              <span className="font-bold text-[10px] uppercase text-emerald-800 block mb-0.5">Amount in Words:</span>
              <span className="italic text-xs leading-relaxed">{numberToWordsLKR(liveSummary.netPayableAmount)}</span>
            </div>
          </div>

          {/* Right: Calculations (Gross, Discount, TDL Tax, Net Total) */}
          <div className="lg:col-span-6 bg-white p-4 rounded border border-slate-200 shadow-xs space-y-2.5 text-xs">
            <div className="flex justify-between items-center text-slate-600">
              <span className="text-xs font-medium">Hotel & Services Subtotal:</span>
              <span className="font-mono font-bold text-slate-900">{formatLKR(liveSummary.itemsSubtotal)}</span>
            </div>

            {/* Discount Control */}
            <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-slate-100">
              <div className="flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs text-slate-600">Agency Discount (%):</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  disabled={isFinalized}
                  value={discountPercentage}
                  onChange={(e) => setDiscountPercentage(parseFloat(e.target.value) || 0)}
                  className="w-14 px-1.5 py-0.5 bg-slate-50 border border-slate-300 rounded text-center font-mono text-xs focus:bg-white"
                />
              </div>
              <span className="font-mono font-semibold text-rose-600">
                - {formatLKR(liveSummary.discountAmount)}
              </span>
            </div>

            {/* Tourism Development Levy (TDL) */}
            <div className="flex justify-between items-center text-slate-600">
              <span className="text-xs">Tourism Development Levy (TDL {liveSummary.taxTdlRate}%):</span>
              <span className="font-mono font-semibold text-slate-700">+{formatLKR(liveSummary.taxTdlAmount)}</span>
            </div>

            {/* Grand Net Total */}
            <div className="pt-2.5 border-t-2 border-slate-900 flex justify-between items-center">
              <div>
                <span className="text-xs font-bold uppercase text-slate-900">NET TOTAL PAYABLE (LKR):</span>
                <div className="text-[10px] text-slate-400">All local tariffs inclusive</div>
              </div>
              <div className="text-lg font-bold font-mono text-emerald-600">
                {formatLKR(liveSummary.netPayableAmount)}
              </div>
            </div>
          </div>

        </div>
      </section>
    </div>
  );
};
