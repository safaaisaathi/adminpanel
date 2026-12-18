import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Terminal,
  Database,
  RefreshCw,
  Play,
  Square,
  CheckCircle2,
  Shield,
  Wrench,
} from 'lucide-react';

export const A30_SuperAdmin: React.FC = () => {
  const {
    wards,
    vans,
    drivers,
    complaints,
    isSimulating,
    toggleSimulation,
    resetAllData,
    auditLogs,
  } = useApp();

  const [aiThreshold, setAiThreshold] = useState(20);
  const [dashcamRetentionDays, setDashcamRetentionDays] = useState(30);
  const [syncEndpoint, setSyncEndpoint] = useState('https://api.mehsana.safaaisathi.gov.in/v2');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="space-y-6 pb-16 relative">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl bg-[#111A14] text-white px-5 py-3 shadow-2xl flex items-center gap-2 text-xs font-bold">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Super-Admin Header */}
      <div className="rounded-[28px] bg-[#111A14] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Terminal size={22} />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
              Super-Admin · Developer Control Tier
            </span>
            <h2 className="text-base font-extrabold">
              Mehsana Nagarpalika Backend & Telemetry Console
            </h2>
          </div>
        </div>
        <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-bold text-emerald-300">
          Schema v3.0.0-mehsana-13w-30b · 1:1 Synced
        </span>
      </div>

      {/* System Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 border border-[#E5EAE3] dark:border-[#2A3B31] space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Database size={16} className="text-[#1B7A3F]" /> Live State & Telemetry Controls
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] p-3.5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-[#566259]">Beats Loaded (13 Wards)</div>
              <div className="text-lg font-extrabold mt-0.5">{wards.length} (B1–B{wards.length})</div>
            </div>
            <div className="rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] p-3.5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-[#566259]">Active Fleet / Drivers</div>
              <div className="text-lg font-extrabold mt-0.5">{vans.length} / {drivers.length}</div>
            </div>
            <div className="rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] p-3.5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-[#566259]">Synced Complaints</div>
              <div className="text-lg font-extrabold mt-0.5">{complaints.length}</div>
            </div>
            <div className="rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] p-3.5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-[#566259]">Audit Log Entries</div>
              <div className="text-lg font-extrabold mt-0.5">{auditLogs.length}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              onClick={() => {
                toggleSimulation();
                showToast(isSimulating ? 'GPS simulation paused' : 'GPS simulation started');
              }}
              className="rounded-full bg-[#1B7A3F] text-white px-4 py-2 text-xs font-bold flex items-center gap-1.5"
            >
              {isSimulating ? <Square size={14} /> : <Play size={14} />}
              {isSimulating ? 'Pause Van GPS Simulation' : 'Start Van GPS Simulation'}
            </button>
            <button
              onClick={() => {
                resetAllData();
                showToast('Reset localStorage to canonical mehsana_mock_data.json');
              }}
              className="rounded-full bg-[#F3F6F2] dark:bg-[#1E2D24] text-[#D93025] px-4 py-2 text-xs font-bold flex items-center gap-1.5"
            >
              <RefreshCw size={14} /> Reset to Canonical Mehsana Seed
            </button>
          </div>
        </div>

        {/* Backend Configuration */}
        <div className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 border border-[#E5EAE3] dark:border-[#2A3B31] space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Wrench size={16} className="text-[#1B7A3F]" /> System Configuration & Support
          </h3>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold mb-1">Citizen/Driver Sync Endpoint</label>
              <input
                type="text"
                value={syncEndpoint}
                onChange={(e) => setSyncEndpoint(e.target.value)}
                className="w-full rounded-xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-3 py-2 font-mono text-[11px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Early-Finish Audit Threshold (min)</label>
                <input
                  type="number"
                  value={aiThreshold}
                  onChange={(e) => setAiThreshold(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-3 py-2 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Dashcam Auto-Erase (Days)</label>
                <input
                  type="number"
                  value={dashcamRetentionDays}
                  onChange={(e) => setDashcamRetentionDays(Number(e.target.value))}
                  className="w-full rounded-xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-3 py-2 font-bold"
                />
              </div>
            </div>
            <button
              onClick={() => showToast('Developer system configuration saved')}
              className="rounded-full bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612] px-5 py-2 text-xs font-bold flex items-center gap-1.5"
            >
              <Shield size={14} /> Save Backend Config
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
