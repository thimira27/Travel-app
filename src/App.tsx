/**
 * ============================================================================
 * LANKADMC SUITE - MAIN ROOT APPLICATION COMPONENT (App.tsx)
 * ============================================================================
 * 
 * This is the central orchestrator component for the Sri Lankan Destination
 * Management Company (DMC) Business Inquiry, Tariff Costing, and Reservation
 * Billing application.
 * 
 * Architecture & Data Flow:
 * 1. Storage & Persistence: Communicates directly with the embedded WebAssembly
 *    SQLite database (`sqliteService`). All state mutations (creation, draft saving,
 *    finalization lock, PDF saving, and deletion) are executed via SQL transactions.
 * 2. User Authentication: Manages the active consultant session stored in `sessionStorage`.
 * 3. View Routing:
 *    - 'dashboard': Streamlined operational overview with metrics, date filtering,
 *      and full tabular view.
 *    - 'inquiry_editor': Dual-section form for customer lead details and reservation
 *      voucher / invoice billing items.
 * 4. Modals:
 *    - `LoginModal`: Switch consultant profile or sign in.
 *    - `FinalizeConfirmModal`: Enforces permanent database lock on finalization.
 *    - `PdfPreviewModal`: View, print, and download generated official PDF vouchers.
 *    - `SqliteDatabaseManagerModal`: Direct SQL execution console and .sqlite binary export.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { DesktopHeader } from './components/DesktopHeader';
import { Dashboard } from './components/Dashboard';
import { InquiryForm } from './components/InquiryForm';
import { LoginModal } from './components/LoginModal';
import { FinalizeConfirmModal } from './components/FinalizeConfirmModal';
import { PdfPreviewModal } from './components/PdfPreviewModal';
import { SqliteDatabaseManagerModal } from './components/SqliteDatabaseManagerModal';
import { sqliteService } from './db/sqliteService';
import { generateInquiryBillPdf } from './utils/pdfGenerator';
import { calculateBillSummary } from './utils/currency';
import { Inquiry, User } from './types';
import { DMC_USERS, SRI_LANKAN_DESTINATIONS } from './utils/sampleData';

/** Key used in sessionStorage to remember the logged-in consultant across page reloads */
const SESSION_USER_KEY = 'lankadmc_current_user_v1';

export default function App() {
  // --------------------------------------------------------------------------
  // 1. AUTHENTICATION & USER SESSION STATE
  // --------------------------------------------------------------------------
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_USER_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse saved user from sessionStorage', e);
    }
    // Default to Chaminda Jayawardena (Senior Inbound Consultant)
    return DMC_USERS[0];
  });

  // --------------------------------------------------------------------------
  // 2. MAIN APPLICATION DATA & SQLITE ENGINE STATES
  // --------------------------------------------------------------------------
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [dbStatus, setDbStatus] = useState<'ready' | 'loading' | 'error'>('loading');
  const [isLoading, setIsLoading] = useState(true);

  // --------------------------------------------------------------------------
  // 3. NAVIGATION VIEW & ACTIVE SELECTION STATE
  // --------------------------------------------------------------------------
  const [activeView, setActiveView] = useState<'dashboard' | 'inquiry_editor'>('dashboard');
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);

  // --------------------------------------------------------------------------
  // 4. MODAL DIALOG CONTROLS
  // --------------------------------------------------------------------------
  // Finalize & Permanent Lock Modal
  const [isFinalizeModalOpen, setIsFinalizeModalOpen] = useState(false);
  const [inquiryToFinalize, setInquiryToFinalize] = useState<Inquiry | null>(null);
  const [isFinalizing, setIsFinalizing] = useState(false);

  // PDF Preview & Download Modal
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfInquiry, setPdfInquiry] = useState<Inquiry | null>(null);
  const [pdfDataUri, setPdfDataUri] = useState<string>('');
  const [pdfFileName, setPdfFileName] = useState<string>('');

  // Embedded SQLite Studio Modal
  const [isSqliteManagerOpen, setIsSqliteManagerOpen] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  // --------------------------------------------------------------------------
  // 5. DATABASE LOAD & REFRESH LOGIC
  // --------------------------------------------------------------------------
  const loadInquiriesFromDb = useCallback(async () => {
    try {
      setDbStatus('loading');
      await sqliteService.initialize();
      const allInquiries = await sqliteService.getAllInquiries();
      setInquiries(allInquiries);
      setDbStatus('ready');
    } catch (error) {
      console.error('Failed to load inquiries from SQLite DB:', error);
      setDbStatus('error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInquiriesFromDb();
  }, [loadInquiriesFromDb]);

  // --------------------------------------------------------------------------
  // 6. AUTHENTICATION HANDLERS
  // --------------------------------------------------------------------------
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem(SESSION_USER_KEY);
    setActiveView('dashboard');
    setSelectedInquiry(null);
  };

  // --------------------------------------------------------------------------
  // 7. INQUIRY CREATION FLOW (NEW INQUIRY WITH FORMATTED NUMBER)
  // --------------------------------------------------------------------------
  const handleNewInquiry = async () => {
    if (!currentUser) return;

    try {
      // Generate formatted sequential inquiry reference (e.g. BI-2026-0004)
      const nextNumber = await sqliteService.generateNextInquiryNumber();
      
      // Default dates: Arrival in 30 days, 7 nights duration
      const today = new Date();
      const arrival = new Date(today);
      arrival.setDate(arrival.getDate() + 30);
      const departure = new Date(arrival);
      departure.setDate(departure.getDate() + 7);

      const arrivalStr = arrival.toISOString().split('T')[0];
      const departureStr = departure.toISOString().split('T')[0];

      const newInquiryId = 'inq_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 4);

      const initialInquiry: Inquiry = {
        id: newInquiryId,
        inquiryNumber: nextNumber,
        businessDetails: {
          customerName: '',
          customerAgency: '',
          receivedByUserId: currentUser.id,
          receivedByUserName: currentUser.name,
          contactEmail: '',
          contactPhone: '',
          destination: SRI_LANKAN_DESTINATIONS[0],
          arrivalDate: arrivalStr,
          departureDate: departureStr,
          daysCount: 8,
          nightsCount: 7,
          adultsCount: 2,
          childrenCount: 0,
          totalPax: 2,
          nationality: 'United Kingdom (British)',
          businessSource: 'B2B Partner Agent',
          notes: '',
        },
        billItems: [],
        billSummary: calculateBillSummary([], 0, 1),
        status: 'DRAFT',
        createdById: currentUser.id,
        createdByUserName: currentUser.name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setSelectedInquiry(initialInquiry);
      setActiveView('inquiry_editor');
    } catch (e) {
      console.error('Failed to create new inquiry', e);
    }
  };

  // --------------------------------------------------------------------------
  // 8. SAVE DRAFT HANDLER
  // --------------------------------------------------------------------------
  const handleSaveDraft = async (updated: Inquiry) => {
    if (!currentUser) return;
    setIsSavingDraft(true);
    try {
      const isNew = !inquiries.some(i => i.id === updated.id);
      const saved = await sqliteService.saveInquiry(updated, currentUser, isNew);
      setSelectedInquiry(saved);
      await loadInquiriesFromDb();
    } catch (e: any) {
      alert(e.message || 'Failed to save draft');
    } finally {
      setIsSavingDraft(false);
    }
  };

  // --------------------------------------------------------------------------
  // 9. FINALIZE & PERMANENT LOCK HANDLER
  // --------------------------------------------------------------------------
  const handleFinalizeRequest = (inquiry: Inquiry) => {
    setInquiryToFinalize(inquiry);
    setIsFinalizeModalOpen(true);
  };

  const handleConfirmFinalize = async () => {
    if (!inquiryToFinalize || !currentUser) return;
    setIsFinalizing(true);
    try {
      // 1. Save any pending field edits first
      await sqliteService.saveInquiry(inquiryToFinalize, currentUser, false);
      
      // 2. Finalize status and record digital signature timestamp in SQLite
      const finalized = await sqliteService.finalizeInquiry(inquiryToFinalize.id, currentUser);
      
      // 3. Automatically generate and persist the official PDF voucher in SQLite
      const pdfRes = generateInquiryBillPdf(finalized);
      await sqliteService.saveInquiryPdf(finalized.id, pdfRes.base64Data, pdfRes.fileName, currentUser);
      
      // 4. Refresh local state
      const refreshedInquiry = await sqliteService.getInquiryById(finalized.id);
      if (refreshedInquiry) {
        setSelectedInquiry(refreshedInquiry);
      }

      await loadInquiriesFromDb();
      setIsFinalizeModalOpen(false);
      setInquiryToFinalize(null);

      // 5. Open PDF Preview Modal immediately for user confirmation
      if (refreshedInquiry) {
        setPdfInquiry(refreshedInquiry);
        setPdfDataUri(pdfRes.base64Data);
        setPdfFileName(pdfRes.fileName);
        setIsPdfModalOpen(true);
      }
    } catch (e: any) {
      alert(e.message || 'Finalization error');
    } finally {
      setIsFinalizing(false);
    }
  };

  // --------------------------------------------------------------------------
  // 10. PDF EXPORT & STORAGE HANDLER
  // --------------------------------------------------------------------------
  const handleExportPdf = async (inquiry: Inquiry) => {
    if (!currentUser) return;
    try {
      // Generate PDF document using jsPDF
      const pdfRes = generateInquiryBillPdf(inquiry);
      
      // Store PDF base64 binary inside SQLite record
      await sqliteService.saveInquiryPdf(inquiry.id, pdfRes.base64Data, pdfRes.fileName, currentUser);
      
      setPdfInquiry(inquiry);
      setPdfDataUri(pdfRes.base64Data);
      setPdfFileName(pdfRes.fileName);
      setIsPdfModalOpen(true);

      await loadInquiriesFromDb();
    } catch (e) {
      console.error('Failed to generate PDF:', e);
      alert('Failed to generate PDF document.');
    }
  };

  // --------------------------------------------------------------------------
  // 11. DELETE DRAFT INQUIRY HANDLER
  // --------------------------------------------------------------------------
  const handleDeleteInquiry = async (inquiry: Inquiry) => {
    if (!currentUser) return;
    if (inquiry.status === 'FINALIZED') {
      alert('Violation: FINALIZED inquiries are permanently locked and cannot be deleted.');
      return;
    }

    if (window.confirm(`Are you sure you want to delete draft inquiry ${inquiry.inquiryNumber} (${inquiry.businessDetails.customerName})? This action cannot be undone.`)) {
      try {
        await sqliteService.deleteDraftInquiry(inquiry.id, currentUser);
        if (selectedInquiry?.id === inquiry.id) {
          setSelectedInquiry(null);
          setActiveView('dashboard');
        }
        await loadInquiriesFromDb();
      } catch (e: any) {
        alert(e.message || 'Failed to delete inquiry');
      }
    }
  };

  // --------------------------------------------------------------------------
  // 12. RENDER APPLICATION LAYOUT
  // --------------------------------------------------------------------------
  return (
    <div className="h-screen w-screen bg-[#f1f5f9] text-slate-900 font-sans flex overflow-hidden selection:bg-emerald-500 selection:text-white">
      
      {/* Navigation Sidebar */}
      <Sidebar
        currentUser={currentUser}
        activeView={activeView}
        inquiries={inquiries}
        onSelectView={(view) => {
          setActiveView(view);
          if (view === 'dashboard') {
            setSelectedInquiry(null);
          }
        }}
        onNewInquiry={handleNewInquiry}
        onOpenSqliteManager={() => setIsSqliteManagerOpen(true)}
        onRefresh={loadInquiriesFromDb}
        onLogout={handleLogout}
      />

      {/* Main Right Content Panel */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#f1f5f9]">
        
        {/* Desktop Header */}
        <DesktopHeader
          currentUser={currentUser}
          activeView={activeView}
          inquiryCount={inquiries.length}
          dbStatus={dbStatus}
          onNewInquiry={handleNewInquiry}
          onOpenSqliteManager={() => setIsSqliteManagerOpen(true)}
          onRefresh={loadInquiriesFromDb}
          onLogout={handleLogout}
        />

        {/* Scrollable View Container */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-5 bg-[#f1f5f9]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-500 space-y-3">
              <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs font-semibold tracking-wide">Initializing SQLite Embedded Database & LankaDMC Suite...</p>
            </div>
          ) : activeView === 'dashboard' || !selectedInquiry ? (
            <Dashboard
              inquiries={inquiries}
              currentUser={currentUser || DMC_USERS[0]}
              onNewInquiry={handleNewInquiry}
              onViewInquiry={(inq) => {
                setSelectedInquiry(inq);
                setActiveView('inquiry_editor');
              }}
              onEditInquiry={(inq) => {
                setSelectedInquiry(inq);
                setActiveView('inquiry_editor');
              }}
              onFinalizeRequest={handleFinalizeRequest}
              onExportPdf={handleExportPdf}
              onDeleteInquiry={handleDeleteInquiry}
            />
          ) : (
            <InquiryForm
              inquiry={selectedInquiry}
              currentUser={currentUser || DMC_USERS[0]}
              onSaveDraft={handleSaveDraft}
              onFinalizeRequest={handleFinalizeRequest}
              onExportPdf={handleExportPdf}
              onBack={() => {
                setActiveView('dashboard');
                setSelectedInquiry(null);
              }}
              isSaving={isSavingDraft}
            />
          )}
        </main>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* MODAL DIALOGS                                                        */}
      {/* -------------------------------------------------------------------- */}

      {/* 1. Login Modal (Shown if user is logged out) */}
      {!currentUser && (
        <LoginModal onLogin={handleLogin} />
      )}

      {/* 2. Finalize & Permanent Lock Confirmation Modal */}
      {isFinalizeModalOpen && inquiryToFinalize && (
        <FinalizeConfirmModal
          inquiry={inquiryToFinalize}
          onConfirm={handleConfirmFinalize}
          onCancel={() => {
            setIsFinalizeModalOpen(false);
            setInquiryToFinalize(null);
          }}
          isSubmitting={isFinalizing}
        />
      )}

      {/* 3. PDF Preview & Download Modal */}
      {isPdfModalOpen && pdfInquiry && (
        <PdfPreviewModal
          inquiry={pdfInquiry}
          pdfDataUri={pdfDataUri}
          fileName={pdfFileName}
          onClose={() => setIsPdfModalOpen(false)}
        />
      )}

      {/* 4. SQLite Embedded Database Studio Modal */}
      {isSqliteManagerOpen && (
        <SqliteDatabaseManagerModal
          onClose={() => setIsSqliteManagerOpen(false)}
          onDatabaseChanged={loadInquiriesFromDb}
        />
      )}

    </div>
  );
}
