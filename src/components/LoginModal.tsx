/**
 * ============================================================================
 * INTERNAL DMC TEAM LOGIN & SESSION MODAL
 * ============================================================================
 * 
 * This component provides authentication and profile switching for internal
 * DMC travel consultants and contracting executives.
 * 
 * Features:
 * - One-click consultant profile selector (Chaminda, Ananya, Roshan, Dilini).
 * - Direct credential form with fallback dynamic user creation.
 * - Branding sidebar summarizing DMC operational capabilities.
 */

import React, { useState } from 'react';
import { 
  KeyRound, 
  Mail, 
  ArrowRight, 
  CheckCircle2, 
  Lock,
} from 'lucide-react';
import { User } from '../types';
import { DMC_USERS } from '../utils/sampleData';

interface LoginModalProps {
  onLogin: (user: User) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLogin }) => {
  const [emailOrUsername, setEmailOrUsername] = useState('chaminda.j@lankadmc.lk');
  const [password, setPassword] = useState('pass123');
  const [selectedUser, setSelectedUser] = useState<User>(DMC_USERS[0]);
  const [errorMsg, setErrorMsg] = useState('');

  /**
   * Handles direct form submission
   */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOrUsername.trim()) {
      setErrorMsg('Please enter your DMC email or username');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Please enter your password');
      return;
    }

    // Match existing user profile or create temporary session user
    const matched = DMC_USERS.find(
      u => u.email.toLowerCase() === emailOrUsername.toLowerCase() ||
           u.name.toLowerCase().includes(emailOrUsername.toLowerCase())
    );

    if (matched) {
      onLogin(matched);
    } else {
      const newUser: User = {
        id: 'usr_' + Date.now().toString(36),
        name: emailOrUsername.includes('@') ? emailOrUsername.split('@')[0] : emailOrUsername,
        email: emailOrUsername.includes('@') ? emailOrUsername : `${emailOrUsername}@lankadmc.lk`,
        roleTitle: 'Inbound Travel Executive',
        department: 'Inbound DMC Operations',
        avatarColor: 'bg-indigo-600',
      };
      onLogin(newUser);
    }
  };

  /**
   * One-click consultant profile selection handler
   */
  const handleQuickSelect = (user: User) => {
    setSelectedUser(user);
    setEmailOrUsername(user.email);
    setPassword('pass123');
    setErrorMsg('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col md:flex-row">
        
        {/* ------------------------------------------------------------------ */}
        {/* 1. LEFT SIDE: CEYLON DMC BRAND PANEL                               */}
        {/* ------------------------------------------------------------------ */}
        <div className="w-full md:w-5/12 bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 p-6 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-emerald-500/10 rounded-full blur-2xl"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center font-bold text-white text-lg shadow-md border border-emerald-400/30">
                LK
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight">LankaDMC Suite</h2>
                <p className="text-[11px] text-emerald-300 font-medium">Desktop Operations Edition</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              Internal Business Inquiry, PAC Tariff Costing, and Finalized Billing System for Sri Lankan Inbound Tourism.
            </p>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2.5 text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Automatic Inquiry ID generation</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Comprehensive PAC Bill calculation (LKR)</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>One-click PDF generation & auto-store</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Draft & Finalize permanent lock workflow</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-6 mt-6 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-slate-400" />
              <span>Embedded SQLite</span>
            </div>
            <span>v2.6.4</span>
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 2. RIGHT SIDE: CONSULTANT PROFILE SELECTOR & LOGIN FORM             */}
        {/* ------------------------------------------------------------------ */}
        <div className="w-full md:w-7/12 p-6 bg-slate-50 flex flex-col justify-between">
          <div>
            <div className="mb-5">
              <h3 className="text-lg font-bold text-slate-900">Sign In to LankaDMC</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Log in to create inquiries or review finalized billing statements.
              </p>
            </div>

            {/* Quick Profile Selection Buttons */}
            <div className="mb-4">
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-2">
                Select Team Consultant Profile
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DMC_USERS.map((u) => {
                  const isSelected = selectedUser.id === u.id;
                  return (
                    <button
                      type="button"
                      key={u.id}
                      onClick={() => handleQuickSelect(u)}
                      className={`p-2 rounded-lg border text-left transition flex items-start gap-2 ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/80 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-6 h-6 rounded-full ${u.avatarColor} text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        {u.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">{u.name}</div>
                        <div className="text-[10px] text-slate-500 truncate">{u.roleTitle.split(' ')[0]}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Direct Input Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              {errorMsg && (
                <div className="p-2 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email / Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    id="input-login-email"
                    value={emailOrUsername}
                    onChange={(e) => setEmailOrUsername(e.target.value)}
                    placeholder="user@lankadmc.lk"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    id="input-login-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                id="btn-login-submit"
                className="w-full mt-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center justify-center gap-2 transition"
              >
                <span>Launch DMC Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="pt-3 mt-3 border-t border-slate-200 text-center">
            <p className="text-[11px] text-slate-500">
              No administrator role required. All staff can create and finalize inquiries.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
