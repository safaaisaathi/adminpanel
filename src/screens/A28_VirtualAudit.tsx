import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldAlert,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Siren,
} from 'lucide-react';

export const A28_VirtualAudit: React.FC = () => {
  const {
    drivers,
    routes,
    postPickupVerifications,
    triggerSurpriseAudit,
  } = useApp();

  const [toast, setToast] = useState<string | null>(null);

  // Early-completion flags (comparing estimated duration vs actual recorded completion)
  const earlyFlags = [
    {
      id: 'AUD-FLG-01',
      driverId: 'DRV-MHS-02',
      driverName: drivers.find((d) => d.id === 'DRV-MHS-02')?.name || 'Sureshbhai K. Thakor',
      vanPlate: 'GJ-02-GV-2402',
      wardId: 'W07',
      routeId: 'RT-MHS-02',
      estimatedMin: 125,
      actualMin: 74,
      skippedWaypoints: ['Dediyasan GIDC Inner Lane'],
      riskLevel: 'high',
    },
    {
      id: 'AUD-FLG-02',
      driverId: 'DRV-MHS-01',
      driverName: drivers.find((d) => d.id === 'DRV-MHS-01')?.name || 'Maheshbhai R. Patel',
      vanPlate: 'GJ-02-GV-2401',
      wardId: 'W01',
      routeId: 'RT-MHS-01',
      estimatedMin: 105,
      actualMin: 84,
      skippedWaypoints: ['Nagalpur Outer Row Houses'],
      riskLevel: 'medium',
    },
  ];

  // Citizen "No" / missed_by_van confirmations from postPickupVerifications
  const citizenNoFlags = postPickupVerifications.filter(
    (pv) => pv.collectionStatus === 'missed_by_van' || !pv.hadGarbage === false && pv.collectionStatus !== 'collected'
  );

  const handleTriggerInspection = (wardId: string, driverId: string, note: string) => {
    triggerSurpriseAudit(wardId, driverId, note);
    setToast(`Surprise inspection dispatched to ${wardId} for ${driverId}. Alert & Audit Log updated.`);
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div className="space-y-6 pb-16 relative">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl bg-[#111A14] text-white px-5 py-3 shadow-2xl flex items-center gap-2 text-xs font-bold">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 border border-[#E5EAE3] dark:border-[#2A3B31] flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 text-red-700 px-3 py-1 text-[11px] font-extrabold">
            <Eye size={13} /> Anti-Collusion & Virtual Audit Engine
          </span>
          <h3 className="mt-2 text-base font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
            Early-Completion Flags & Citizen "No" Pickup Confirmations
          </h3>
          <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mt-0.5">
            Cross-checks driver GPS trip duration against Citizen App postPickupVerifications to detect skipped lanes or sweeper-driver collusion.
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-extrabold text-[#D93025]">{earlyFlags.length + citizenNoFlags.length}</div>
          <div className="text-[11px] font-bold text-[#566259]">Active Audit Flags</div>
        </div>
      </div>

      {/* Early Completion Flags */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {earlyFlags.map((flag) => {
          const route = routes.find((r) => r.id === flag.routeId);
          return (
            <div
              key={flag.id}
              className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 border border-[#E5EAE3] dark:border-[#2A3B31] space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                      flag.riskLevel === 'high'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {flag.riskLevel} risk · Early Finish
                  </span>
                  <h4 className="mt-2 text-sm font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
                    {flag.driverName} ({flag.vanPlate})
                  </h4>
                  <p className="text-xs text-[#566259] dark:text-[#9DB0A2]">
                    {flag.wardId} · {route?.name || flag.routeId}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold text-[#D93025]">
                    -{flag.estimatedMin - flag.actualMin} min
                  </div>
                  <div className="text-[10px] font-bold text-[#566259]">
                    {flag.actualMin}m vs {flag.estimatedMin}m est.
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] p-3.5 text-xs border border-[#E5EAE3] dark:border-[#2A3B31]">
                <div className="font-bold text-[#14201A] dark:text-[#EAF2E6] flex items-center gap-1.5">
                  <Clock size={14} className="text-amber-500" />
                  Possible Skipped Segment: {flag.skippedWaypoints.join(', ')}
                </div>
              </div>

              <button
                onClick={() =>
                  handleTriggerInspection(
                    flag.wardId,
                    flag.driverId,
                    `Finished ${flag.estimatedMin - flag.actualMin}m early; skipped ${flag.skippedWaypoints.join(', ')}`
                  )
                }
                className="w-full rounded-full bg-[#111A14] hover:bg-black text-white dark:bg-[#F2F7EE] dark:text-[#0E1612] py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Siren size={14} /> Trigger Surprise Beat Inspection
              </button>
            </div>
          );
        })}
      </div>

      {/* Citizen "No" Pickup Confirmations from postPickupVerifications */}
      <div className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 border border-[#E5EAE3] dark:border-[#2A3B31]">
        <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6] mb-1">
          Citizen "No" / Missed Pickup Reports (User App)
        </h3>
        <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mb-4">
          Households reporting missed doorstep pickup even when driver marked shift complete
        </p>

        <div className="space-y-3">
          {postPickupVerifications.map((pv) => {
            const isMissed = pv.collectionStatus === 'missed_by_van';
            return (
              <div
                key={pv.id}
                className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-4 ${
                  isMissed
                    ? 'bg-[#FDECEB]/60 border-[#D93025]/30 dark:bg-[#331817]'
                    : 'bg-[#F8FAF7] border-[#E5EAE3] dark:bg-[#111A14] dark:border-[#2A3B31]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    {isMissed ? (
                      <AlertTriangle size={15} className="text-[#D93025]" />
                    ) : (
                      <CheckCircle2 size={15} className="text-[#1B7A3F]" />
                    )}
                    <span>{pv.wardId} · {pv.vanId} ({pv.driverId})</span>
                    <span className="text-[11px] font-semibold text-[#566259]">· {pv.date}</span>
                  </div>
                  <p className="text-xs text-[#566259] dark:text-[#9DB0A2]">
                    Status: <b>{pv.collectionStatus.replace(/_/g, ' ')}</b> — {pv.reason || pv.note || 'Verified by citizen'}
                  </p>
                </div>

                {isMissed && (
                  <button
                    onClick={() =>
                      handleTriggerInspection(
                        pv.wardId,
                        pv.driverId,
                        `Citizen missed pickup report (${pv.id}): ${pv.reason}`
                      )
                    }
                    className="rounded-full bg-[#D93025] text-white px-4 py-2 text-xs font-bold flex items-center gap-1.5"
                  >
                    <ShieldAlert size={14} /> Dispatch Surprise Audit
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
