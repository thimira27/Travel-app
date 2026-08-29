/**
 * ============================================================================
 * NAVIGATION SIDEBAR COMPONENT
 * ============================================================================
 * 
 * This component provides the primary high-density desktop navigation sidebar
 * for the LankaDMC application.
 * 
 * Features:
 * - Ceylon DMC branding and SQLite engine version indicator.
 * - Workspace links: Main Inquiries Dashboard with live record count badge.
 * - Action buttons: Direct "Create Business Inquiry" launcher.
 * - Database & Tools section: SQLite SQL Studio modal launcher and sync/refresh.
 * - Consultant profile display with initials avatar and sign-out/switch user action.
 */

import React from 'react';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Database, 
  RefreshCw, 
  LogOut
} from 'lucide-react';
import { User, Inquiry } from '../types';

interface SidebarProps {
  currentUser: User | null;
  activeView: 'dashboard' | 'inquiry_editor';
  inquiries: Inquiry[];
  onSelectView: (view: 'dashboard' | 'inquiry_editor') => void;
  onNewInquiry: () => void;
  onOpenSqliteManager: () => void;
  onRefresh: () => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeView,
  inquiries,
  onSelectView,
  onNewInquiry,
  onOpenSqliteManager,
  onRefresh,
  onLogout,
}) => {
  // Count total inquiries currently stored in SQLite
  const totalCount = inquiries.length;

  /**
   * Helper to extract a 2-letter uppercase monogram from the user's name
   */
  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <aside className="w-60 bg-[#0f172a] text-slate-300 flex flex-col flex-shrink-0 h-screen border-r border-slate-800 select-none z-20">
      
      {/* -------------------------------------------------------------------- */}
      {/* 1. BRAND HEADER & DATABASE ENGINE INDICATOR                          */}
      {/* -------------------------------------------------------------------- */}
      <div className="p-4 flex items-center gap-3 border-b border-slate-800 bg-[#0b1120]">
        <div className="w-8 h-8 bg-emerald-500 rounded flex items-center justify-center text-slate-900 font-bold text-base shadow-sm">
          D
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-white tracking-tight uppercase text-xs truncate">
            Ceylon DMC Pro
          </div>
          <div className="text-[9px] text-emerald-400 font-medium tracking-wider uppercase flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span>SQLite v3.45</span>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* 2. PRIMARY WORKSPACE NAVIGATION LINKS                                */}
      {/* -------------------------------------------------------------------- */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
          Workspace
        </div>

        {/* Dashboard Navigation Item */}
        <button
          id="sidebar-nav-dashboard"
          onClick={() => onSelectView('dashboard')}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-semibold transition-colors ${
            activeView === 'dashboard'
              ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 shadow-xs'
              : 'hover:bg-slate-800 text-slate-300 hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <LayoutDashboard className="w-4 h-4 text-emerald-400" />
            <span>Dashboard</span>
          </div>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
            {totalCount}
          </span>
        </button>

        {/* Create Business Inquiry Action Button */}
        <button
          id="sidebar-nav-create-inquiry"
          onClick={onNewInquiry}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-semibold transition-colors ${
            activeView === 'inquiry_editor'
              ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white group'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <PlusCircle className="w-4 h-4 text-emerald-400 group-hover:scale-105 transition-transform" />
            <span>Create Business Inquiry</span>
          </div>
        </button>

        {/* ------------------------------------------------------------------ */}
        {/* 3. DATABASE MANAGEMENT & TOOLS                                     */}
        {/* ------------------------------------------------------------------ */}
        <div className="px-3 py-1.5 mt-5 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
          Database & Tools
        </div>

        {/* SQLite SQL Studio Modal Launcher */}
        <button
          id="sidebar-nav-sqlite"
          onClick={onOpenSqliteManager}
          className="w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Database className="w-4 h-4 text-cyan-400" />
            <span>SQLite SQL Studio</span>
          </div>
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
            SQL
          </span>
        </button>

        {/* Manual Synchronization / Refresh Trigger */}
        <button
          id="sidebar-nav-refresh"
          onClick={onRefresh}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <RefreshCw className="w-4 h-4 text-slate-400" />
          <span>Sync / Refresh</span>
        </button>
      </nav>

      {/* -------------------------------------------------------------------- */}
      {/* 4. AUTHENTICATED CONSULTANT PROFILE FOOTER                           */}
      {/* -------------------------------------------------------------------- */}
      {currentUser && (
        <div className="p-3 border-t border-slate-800 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white border border-slate-600 flex-shrink-0">
              {getUserInitials(currentUser.name)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate leading-tight">
                {currentUser.name}
              </p>
              <p className="text-[10px] text-slate-400 truncate leading-tight">
                {currentUser.roleTitle}
              </p>
            </div>
            <button
              id="sidebar-btn-logout"
              onClick={onLogout}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition"
              title="Switch Staff / Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
