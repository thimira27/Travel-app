/**
 * ============================================================================
 * DESKTOP HEADER COMPONENT
 * ============================================================================
 * 
 * This component provides the top horizontal application header bar.
 * 
 * Features:
 * - Dynamic view title based on active view ('dashboard' vs 'inquiry_editor').
 * - Live SQLite database record count pill with direct link to SQL Studio.
 * - Manual database refresh trigger button.
 * - Primary CTA: "Create Business Inquiry" button.
 */

import React from 'react';
import { 
  Database, 
  Plus, 
  RefreshCw
} from 'lucide-react';
import { User } from '../types';

interface DesktopHeaderProps {
  currentUser: User | null;
  activeView: 'dashboard' | 'inquiry_editor';
  inquiryCount: number;
  dbStatus: 'ready' | 'loading' | 'error';
  onNewInquiry: () => void;
  onOpenSqliteManager: () => void;
  onRefresh: () => void;
  onLogout: () => void;
}

export const DesktopHeader: React.FC<DesktopHeaderProps> = ({
  activeView,
  inquiryCount,
  onNewInquiry,
  onOpenSqliteManager,
  onRefresh,
}) => {
  return (
    <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shadow-xs z-10 flex-shrink-0">
      
      {/* -------------------------------------------------------------------- */}
      {/* 1. LEFT TITLE DISPLAY                                                */}
      {/* -------------------------------------------------------------------- */}
      <div className="flex items-center gap-4">
        <h1 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight">
          {activeView === 'dashboard' 
            ? 'Business Inquiry & Billing Dashboard' 
            : 'Reservation Voucher & Invoice Editor'}
        </h1>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* 2. RIGHT ACTION CONTROLS & PRIMARY CTA                               */}
      {/* -------------------------------------------------------------------- */}
      <div className="flex items-center gap-2 sm:gap-3">
        
        {/* SQLite Database status pill (clicking opens SQL Studio) */}
        <button
          onClick={onOpenSqliteManager}
          id="btn-header-sqlite"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-[11px] font-medium transition"
          title="Open SQLite Studio"
        >
          <Database className="w-3.5 h-3.5 text-emerald-600" />
          <span className="font-mono text-slate-900 font-semibold">{inquiryCount}</span>
          <span className="text-slate-500">records</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
        </button>

        {/* Sync & Refresh Button */}
        <button
          id="btn-header-refresh"
          onClick={onRefresh}
          className="p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
          title="Sync & Refresh Database"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>

        {/* Primary CTA: Create Business Inquiry */}
        <button
          id="btn-create-inquiry-primary"
          onClick={onNewInquiry}
          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded flex items-center gap-1.5 transition-colors shadow-xs active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Business Inquiry</span>
        </button>
      </div>
    </header>
  );
};
