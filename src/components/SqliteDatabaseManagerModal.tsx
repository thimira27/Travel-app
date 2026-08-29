/**
 * ============================================================================
 * SQLITE DATABASE STUDIO & INSPECTOR MODAL
 * ============================================================================
 * 
 * This component provides an embedded developer and administrative SQLite studio
 * directly within the web application.
 * 
 * Key Features:
 * 1. Table Browser: Inspect raw rows across `inquiries`, `bill_items`, and `users`.
 * 2. SQL Query Console: Write and execute custom SQL SELECT / UPDATE statements
 *    against the in-memory WebAssembly SQLite engine.
 * 3. Database Export: Download the active database as a standalone `.sqlite` binary file.
 * 4. Schema & Architecture Inspector: Review relational tables, column types, and constraints.
 * 5. Reset Seeds: Re-seed default realistic sample data when testing.
 */

import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Terminal, 
  Download, 
  RotateCcw, 
  X, 
  Play, 
  Table as TableIcon, 
  AlertCircle,
  HardDrive
} from 'lucide-react';
import { sqliteService } from '../db/sqliteService';

interface SqliteDatabaseManagerModalProps {
  onClose: () => void;
  onDatabaseChanged: () => void;
}

export const SqliteDatabaseManagerModal: React.FC<SqliteDatabaseManagerModalProps> = ({
  onClose,
  onDatabaseChanged,
}) => {
  // Navigation tabs within SQLite Studio
  const [activeTab, setActiveTab] = useState<'tables' | 'query' | 'info'>('tables');
  
  // SQL Query Console state
  const [queryText, setQueryText] = useState('SELECT inquiry_number, customer_name, destination, status, net_payable_amount FROM inquiries ORDER BY created_at DESC;');
  const [queryResult, setQueryResult] = useState<{ columns: string[]; values: any[][] }[] | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  
  // Table Browser state
  const [selectedTable, setSelectedTable] = useState('inquiries');
  const [tableData, setTableData] = useState<{ columns: string[]; values: any[][] } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Automatically load selected table records when tab or table changes
  useEffect(() => {
    loadTableData(selectedTable);
  }, [selectedTable]);

  /**
   * Fetches the first 50 rows of the selected SQLite table
   */
  const loadTableData = async (table: string) => {
    try {
      const res = await sqliteService.executeRawQuery(`SELECT * FROM ${table} LIMIT 50;`);
      if (res && res.length > 0) {
        setTableData(res[0]);
      } else {
        setTableData(null);
      }
    } catch (e: any) {
      console.error(e);
    }
  };

  /**
   * Executes the raw SQL query entered into the console
   */
  const handleRunQuery = async () => {
    setQueryError(null);
    try {
      const res = await sqliteService.executeRawQuery(queryText);
      setQueryResult(res);
      onDatabaseChanged();
    } catch (err: any) {
      setQueryError(err.message || 'Query failed');
      setQueryResult(null);
    }
  };

  /**
   * Downloads the raw binary SQLite database as a .sqlite file
   */
  const handleExportSqliteFile = async () => {
    setIsExporting(true);
    try {
      const binary = await sqliteService.exportSqliteBinary();
      const blob = new Blob([binary], { type: 'application/x-sqlite3' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lankadmc_database_${new Date().toISOString().slice(0, 10)}.sqlite`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Failed to export SQLite binary', e);
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Resets database back to default seed records
   */
  const handleResetDefaults = async () => {
    if (window.confirm('Reset SQLite Database to initial DMC seed inquiries? All custom unsaved changes will be refreshed.')) {
      await sqliteService.resetToDefaults();
      onDatabaseChanged();
      loadTableData(selectedTable);
      alert('SQLite Database has been re-seeded with initial sample inquiries.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-5xl h-[88vh] bg-slate-900 text-slate-100 rounded-xl shadow-2xl border border-slate-700 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* ------------------------------------------------------------------ */}
        {/* 1. TOP HEADER & DATABASE EXPORT TOOLBAR                            */}
        {/* ------------------------------------------------------------------ */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-950 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">
                  SQLite Embedded Database Studio & Inspector
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                  WASM SQLite Engine
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Direct relational table queries, ACID transaction logs, and desktop .sqlite database export
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Export .sqlite binary file button */}
            <button
              onClick={handleExportSqliteFile}
              disabled={isExporting}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white transition shadow-sm"
              title="Download raw .sqlite binary file to local disk"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Exporting...' : 'Export .sqlite File'}</span>
            </button>

            {/* Reset to factory sample seeds */}
            <button
              onClick={handleResetDefaults}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/50 text-xs text-slate-300 hover:text-rose-200 border border-slate-700 transition"
              title="Reset to default seed data"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Seeds</span>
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
        {/* 2. TAB SELECTION BAR                                               */}
        {/* ------------------------------------------------------------------ */}
        <div className="flex items-center gap-1 px-5 pt-2 bg-slate-950 border-b border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('tables')}
            className={`px-3 py-2 font-medium border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'tables'
                ? 'border-cyan-400 text-cyan-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>Table Browser</span>
          </button>
          <button
            onClick={() => setActiveTab('query')}
            className={`px-3 py-2 font-medium border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'query'
                ? 'border-cyan-400 text-cyan-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>SQL Query Console</span>
          </button>
          <button
            onClick={() => setActiveTab('info')}
            className={`px-3 py-2 font-medium border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'info'
                ? 'border-cyan-400 text-cyan-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Schema & Architecture</span>
          </button>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 3. TAB CONTENT AREA                                                */}
        {/* ------------------------------------------------------------------ */}
        <div className="flex-1 overflow-hidden p-4 bg-slate-900">
          
          {/* TAB 1: Table Browser */}
          {activeTab === 'tables' && (
            <div className="h-full flex flex-col">
              {/* Table Selector */}
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-slate-400 font-medium">Select SQLite Table:</span>
                {['inquiries', 'bill_items', 'users'].map((tbl) => (
                  <button
                    key={tbl}
                    onClick={() => setSelectedTable(tbl)}
                    className={`px-3 py-1 rounded text-xs font-mono font-semibold transition ${
                      selectedTable === tbl
                        ? 'bg-cyan-600 text-white shadow-xs'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {tbl}
                  </button>
                ))}
              </div>

              {/* Table Grid Display */}
              <div className="flex-1 overflow-auto border border-slate-800 rounded-lg bg-slate-950">
                {tableData && tableData.columns.length > 0 ? (
                  <table className="w-full text-left text-xs font-mono border-collapse">
                    <thead className="bg-slate-800 text-cyan-300 sticky top-0 border-b border-slate-700">
                      <tr>
                        {tableData.columns.map((col, idx) => (
                          <th key={idx} className="p-2.5 font-bold border-r border-slate-700 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {tableData.values.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-800/50">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="p-2 border-r border-slate-800/80 text-slate-300 max-w-xs truncate">
                              {cell === null ? (
                                <span className="text-slate-600 italic">NULL</span>
                              ) : typeof cell === 'object' ? (
                                JSON.stringify(cell)
                              ) : (
                                String(cell)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-slate-500 text-xs">
                    No records found in table "{selectedTable}".
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SQL Query Console */}
          {activeTab === 'query' && (
            <div className="h-full flex flex-col space-y-3">
              <div className="flex gap-2">
                <textarea
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  rows={4}
                  className="flex-1 p-3 bg-slate-950 border border-slate-700 rounded-lg font-mono text-xs text-emerald-300 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  placeholder="Enter SQL statement..."
                />
                <div className="flex flex-col gap-2">
                  <button
                    onClick={handleRunQuery}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Run SQL</span>
                  </button>
                  <button
                    onClick={() => setQueryText('SELECT inquiry_number, customer_name, destination, gross_amount, discount_amount, net_payable_amount, status FROM inquiries;')}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] rounded border border-slate-700"
                  >
                    Quick: Inquiries
                  </button>
                  <button
                    onClick={() => setQueryText('SELECT meal_plan, count(*) as count, sum(subtotal) as total_lkr FROM bill_items GROUP BY meal_plan;')}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] rounded border border-slate-700"
                  >
                    Quick: Meal Plans
                  </button>
                </div>
              </div>

              {queryError && (
                <div className="p-2.5 rounded bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
                  <span>{queryError}</span>
                </div>
              )}

              {/* Query Results Table */}
              <div className="flex-1 overflow-auto border border-slate-800 rounded-lg bg-slate-950">
                {queryResult && queryResult.length > 0 && queryResult[0].columns.length > 0 ? (
                  <table className="w-full text-left text-xs font-mono border-collapse">
                    <thead className="bg-slate-800 text-cyan-300 sticky top-0 border-b border-slate-700">
                      <tr>
                        {queryResult[0].columns.map((col, idx) => (
                          <th key={idx} className="p-2.5 font-bold border-r border-slate-700 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {queryResult[0].values.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-800/50">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="p-2 border-r border-slate-800/80 text-slate-300">
                              {cell === null ? (
                                <span className="text-slate-600 italic">NULL</span>
                              ) : (
                                String(cell)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-slate-500 text-xs font-mono">
                    Execute a SQL statement above to see results.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Schema & Architecture */}
          {activeTab === 'info' && (
            <div className="h-full overflow-y-auto space-y-4 text-xs">
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2">
                <h4 className="font-bold text-cyan-400 flex items-center gap-2">
                  <HardDrive className="w-4 h-4" />
                  <span>Desktop DMC Relational Schema (SQLite 3 WASM Engine)</span>
                </h4>
                <p className="text-slate-300 leading-relaxed">
                  The application operates on an embedded SQLite database engine. All inquiries, itemized hotel reservation records, and base64-encoded PDF attachments are persisted with relational integrity and foreign keys.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <h5 className="font-bold text-emerald-400 mb-1 font-mono">inquiries table</h5>
                  <p className="text-[11px] text-slate-400">
                    Stores inquiry ID (e.g. BI-2026-0001), customer/agent, travel dates, pax, nationality, source, gross, discount, TDL levy, net payable, locked status, and finalized signature.
                  </p>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <h5 className="font-bold text-emerald-400 mb-1 font-mono">bill_items table</h5>
                  <p className="text-[11px] text-slate-400">
                    Relational reservation line items with hotel name, room category, meal plan, nights, rate, quantity, and calculated subtotal.
                  </p>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <h5 className="font-bold text-purple-400 mb-1 font-mono">users table</h5>
                  <p className="text-[11px] text-slate-400">
                    DMC inbound team members, consultants, and contracting officers.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* 4. MODAL FOOTER                                                    */}
        {/* ------------------------------------------------------------------ */}
        <div className="px-5 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Embedded SQLite 3 • Inbound DMC Business Engine</span>
          <button
            onClick={onClose}
            className="px-3.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition"
          >
            Close Studio
          </button>
        </div>
      </div>
    </div>
  );
};
