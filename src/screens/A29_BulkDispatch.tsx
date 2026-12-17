import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Package,
  Truck,
  CheckCircle2,
  AlertTriangle,
  IndianRupee,
  FileWarning,
  Gavel,
} from 'lucide-react';

export const A29_BulkDispatch: React.FC = () => {
  const {
    bulkBookings,
    updateBulkBookingStatus,
    societyViolations,
    updateViolationStatus,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'bulk' | 'escalations'>('bulk');
  const [toast, setToast] = useState<string | null>(null);

  const totalRevenue = bulkBookings
    .filter((b) => b.paymentStatus === 'paid')
    .reduce((acc, b) => acc + b.amountInr, 0);

  const notify = (msg: string) => {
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

      {/* Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
            Paid Bulk Pickup Dispatch & Dual-Sided Escalations
          </h2>
          <p className="text-xs text-[#566259] dark:text-[#9DB0A2]">
            Manage VAN-BULK-01 (GJ-02-BW-2403) paid bookings & driver-reported society violations
          </p>
        </div>

        <div className="flex rounded-full bg-white dark:bg-[#16221B] p-1 border border-[#E5EAE3] dark:border-[#2A3B31]">
          <button
            onClick={() => setActiveTab('bulk')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'bulk'
                ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]'
                : 'text-[#566259]'
            }`}
          >
            Bulk Pickup Queue ({bulkBookings.length})
          </button>
          <button
            onClick={() => setActiveTab('escalations')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'escalations'
                ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]'
                : 'text-[#566259]'
            }`}
          >
            Society Escalations ({societyViolations.length})
          </button>
        </div>
      </div>

      {activeTab === 'bulk' ? (
        <div className="space-y-5">
          {/* Summary KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-[24px] bg-white dark:bg-[#16221B] p-5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-xs font-semibold text-[#566259]">Active Bulk Fleet</div>
              <div className="mt-1 text-xl font-extrabold flex items-center gap-2">
                <Truck size={18} className="text-[#1B7A3F]" /> GJ-02-BW-2403
              </div>
              <div className="text-[11px] font-bold text-[#1B7A3F] mt-1">VAN-BULK-01 · Bhaveshbhai N. Rabari</div>
            </div>
            <div className="rounded-[24px] bg-white dark:bg-[#16221B] p-5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-xs font-semibold text-[#566259]">Verified Booking Revenue</div>
              <div className="mt-1 text-xl font-extrabold flex items-center gap-1">
                <IndianRupee size={18} /> {totalRevenue.toLocaleString()}
              </div>
              <div className="text-[11px] font-bold text-[#566259] mt-1">100% UPI Verified</div>
            </div>
            <div className="rounded-[24px] bg-white dark:bg-[#16221B] p-5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-xs font-semibold text-[#566259]">Scheduled Pickups</div>
              <div className="mt-1 text-xl font-extrabold">
                {bulkBookings.filter((b) => b.status === 'scheduled' || b.status === 'dispatched').length}
              </div>
              <div className="text-[11px] font-bold text-[#566259] mt-1">Synced with Driver App</div>
            </div>
          </div>

          {/* Bookings List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {bulkBookings.map((bk) => (
              <div
                key={bk.bookingId}
                className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 border border-[#E5EAE3] dark:border-[#2A3B31] space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-extrabold text-[#1B7A3F] bg-[#EAF4EA] px-2.5 py-0.5 rounded-full">
                      {bk.bookingId}
                    </span>
                    <h4 className="mt-2 text-sm font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
                      {bk.occasionLabelEn} — {bk.residentName}
                    </h4>
                    <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mt-0.5">{bk.address}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
                      bk.status === 'completed'
                        ? 'bg-[#EAF4EA] text-[#1B7A3F]'
                        : bk.status === 'dispatched'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {bk.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] p-3 text-[11px] border border-[#E5EAE3] dark:border-[#2A3B31]">
                  <div>Vehicle: <b>{bk.vehicleTierLabel}</b></div>
                  <div>Slot: <b>{bk.pickupDate} ({bk.timeSlot})</b></div>
                  <div>Payment: <b className="text-[#1B7A3F]">₹{bk.amountInr} ({bk.paymentStatus.toUpperCase()})</b></div>
                  <div>TXN ID: <b className="font-mono">{bk.paymentTxnId}</b></div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {bk.status === 'scheduled' && (
                    <button
                      onClick={() => {
                        updateBulkBookingStatus(bk.bookingId, 'dispatched', 'VAN-BULK-01');
                        notify(`Dispatched VAN-BULK-01 (GJ-02-BW-2403) for ${bk.bookingId}`);
                      }}
                      className="rounded-full bg-[#111A14] text-white px-4 py-2 text-xs font-bold flex items-center gap-1.5"
                    >
                      <Package size={14} /> Dispatch VAN-BULK-01
                    </button>
                  )}
                  {bk.status !== 'completed' && (
                    <button
                      onClick={() => {
                        updateBulkBookingStatus(bk.bookingId, 'completed');
                        notify(`Marked ${bk.bookingId} completed`);
                      }}
                      className="rounded-full bg-[#1B7A3F] text-white px-4 py-2 text-xs font-bold flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={14} /> Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Dual-Sided Escalations: Driver-Reported Society Violations */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {societyViolations.map((sv) => (
            <div
              key={sv.id}
              className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 border border-[#E5EAE3] dark:border-[#2A3B31] space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-700 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                    <AlertTriangle size={11} /> {sv.violationType.replace(/_/g, ' ')}
                  </span>
                  <h4 className="mt-2 text-sm font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
                    {sv.societyName} ({sv.wardId})
                  </h4>
                  <p className="text-xs text-[#566259] dark:text-[#9DB0A2]">
                    Reported by {sv.reportedByDriverName} ({sv.reportedByDriverId})
                  </p>
                </div>
                <span className="rounded-full bg-[#F3F6F2] dark:bg-[#1E2D24] px-3 py-1 text-[11px] font-bold">
                  {sv.status.replace(/_/g, ' ')}
                </span>
              </div>

              <p className="text-xs text-[#14201A] dark:text-[#EAF2E6]">{sv.description}</p>

              <div className="text-xs font-bold text-[#D93025]">
                Proposed Municipal Penalty: ₹{sv.fineAmountInr}
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => {
                    updateViolationStatus(sv.id, 'notice_issued');
                    notify(`Official notice issued to ${sv.societyName}`);
                  }}
                  className="rounded-full bg-amber-500 text-white px-4 py-2 text-xs font-bold flex items-center gap-1.5"
                >
                  <FileWarning size={14} /> Issue Notice
                </button>
                <button
                  onClick={() => {
                    updateViolationStatus(sv.id, 'fine_levied');
                    notify(`Fine of ₹${sv.fineAmountInr} levied on ${sv.societyName}`);
                  }}
                  className="rounded-full bg-[#D93025] text-white px-4 py-2 text-xs font-bold flex items-center gap-1.5"
                >
                  <Gavel size={14} /> Impose Fine (₹{sv.fineAmountInr})
                </button>
                <button
                  onClick={() => {
                    updateViolationStatus(sv.id, 'resolved');
                    notify(`Violation ${sv.id} marked resolved`);
                  }}
                  className="rounded-full bg-[#1B7A3F] text-white px-4 py-2 text-xs font-bold"
                >
                  Resolve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
