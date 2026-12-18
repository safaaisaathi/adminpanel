import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Star,
  AlertTriangle,
  CheckCircle2,
  Award,
  TrendingUp,
  Truck,
} from 'lucide-react';

export const A24_Analytics: React.FC = () => {
  const {
    performance30d,
    wards,
    complaints,
    drivers,
    vans,
    serviceRatings,
    lang,
  } = useApp();
  const isGu = lang === 'gu';

  const [selectedWardZoom, setSelectedWardZoom] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'appraisal'>('overview');

  const summary = performance30d.summary;

  // Category breakdown from real complaints
  const totalCmp = Math.max(1, complaints.length);
  const catCounts = {
    garbage_dump: complaints.filter((c) => c.category === 'garbage_dump').length,
    open_gutter: complaints.filter((c) => c.category === 'open_gutter').length,
    missed_collection: complaints.filter((c) => c.category === 'missed_collection').length,
    other: complaints.filter(
      (c) =>
        c.category !== 'garbage_dump' &&
        c.category !== 'open_gutter' &&
        c.category !== 'missed_collection'
    ).length,
  };
  const pctDump = Math.round((catCounts.garbage_dump / totalCmp) * 100);
  const pctGutter = Math.round((catCounts.open_gutter / totalCmp) * 100);
  const pctMissed = Math.round((catCounts.missed_collection / totalCmp) * 100);
  const pctOther = Math.max(0, 100 - pctDump - pctGutter - pctMissed);

  // Driver appraisal metrics
  const driverAppraisals = drivers.map((drv) => {
    const van = vans.find((v) => v.id === drv.assignedVanId);
    const drvRatings = serviceRatings.filter((r) => r.driverId === drv.id);
    const avgCitizen =
      drvRatings.length > 0
        ? +(drvRatings.reduce((a, b) => a + b.stars, 0) / drvRatings.length).toFixed(2)
        : drv.rating || 4.5;
    const punctuality = drv.id === 'DRV-MHS-03' ? 98 : drv.id === 'DRV-MHS-01' ? 96 : 91;
    const consistency = drv.id === 'DRV-MHS-03' ? 99 : drv.id === 'DRV-MHS-01' ? 95 : 89;
    const score = Math.round(punctuality * 0.35 + consistency * 0.35 + avgCitizen * 20 * 0.3);
    const tier = score >= 94 ? 'Tier A+ (Increment +12%)' : score >= 88 ? 'Tier A (Increment +8%)' : 'Tier B (Coaching)';
    return {
      ...drv,
      vanPlate: van?.plateNo || drv.assignedVanId,
      avgCitizen,
      punctuality,
      consistency,
      score,
      tier,
      ratingCount: drvRatings.length,
    };
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
            {isGu ? 'મહેસાણા ૩૦-દિવસ વિશ્લેષણ અને ડ્રાઇવર મૂલ્યાંકન' : 'Mehsana 30-Day Analytics & Driver Appraisal'}
          </h2>
          <p className="text-xs text-[#566259] dark:text-[#9DB0A2]">
            {isGu ? 'performanceMetrics30Days અને નાગરિક રેટિંગ્સ પર આધારિત' : 'Driven by performanceMetrics30Days, serviceRatings & fleet telemetry'}
          </p>
        </div>
        <div className="flex rounded-full bg-white dark:bg-[#16221B] p-1 border border-[#E5EAE3] dark:border-[#2A3B31]">
          <button
            onClick={() => setActiveTab('overview')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'overview'
                ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]'
                : 'text-[#566259] dark:text-[#9DB0A2]'
            }`}
          >
            {isGu ? '૩૦-દિવસ ઝાંખી' : '30-Day Executive'}
          </button>
          <button
            onClick={() => setActiveTab('appraisal')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'appraisal'
                ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]'
                : 'text-[#566259] dark:text-[#9DB0A2]'
            }`}
          >
            {isGu ? 'ડ્રાઇવર મૂલ્યાંકન' : 'Driver Appraisal'}
          </button>
        </div>
      </div>

      {/* Executive Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[24px] bg-white dark:bg-[#16221B] p-5 border border-[#E5EAE3] dark:border-[#2A3B31]">
          <div className="text-[11px] font-semibold text-[#566259] dark:text-[#9DB0A2]">Waste Collected (30d)</div>
          <div className="mt-1 text-2xl font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
            {summary.totalWasteCollectedTons30d} T
          </div>
          <div className="mt-1 text-[11px] font-bold text-[#1B7A3F]">{summary.avgCollectionRatePct}% avg rate</div>
        </div>
        <div className="rounded-[24px] bg-white dark:bg-[#16221B] p-5 border border-[#E5EAE3] dark:border-[#2A3B31]">
          <div className="text-[11px] font-semibold text-[#566259] dark:text-[#9DB0A2]">Grievances Resolved (30d)</div>
          <div className="mt-1 text-2xl font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
            {summary.totalResolved30d} / {summary.totalComplaints30d}
          </div>
          <div className="mt-1 text-[11px] font-bold text-[#1B7A3F]">{summary.avgSlaCompliancePct}% SLA compliance</div>
        </div>
        <div className="rounded-[24px] bg-white dark:bg-[#16221B] p-5 border border-[#E5EAE3] dark:border-[#2A3B31]">
          <div className="text-[11px] font-semibold text-[#566259] dark:text-[#9DB0A2]">Bulk Bookings Revenue (30d)</div>
          <div className="mt-1 text-2xl font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
            ₹{summary.totalBulkRevenueInr30d.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] font-bold text-[#1B7A3F]">{summary.totalBulkBookings30d} paid pickups</div>
        </div>
        <div className="rounded-[24px] bg-white dark:bg-[#16221B] p-5 border border-[#E5EAE3] dark:border-[#2A3B31]">
          <div className="text-[11px] font-semibold text-[#566259] dark:text-[#9DB0A2]">Avg Citizen Rating</div>
          <div className="mt-1 text-2xl font-extrabold text-[#14201A] dark:text-[#EAF2E6] flex items-center gap-1.5">
            {summary.avgCitizenRating} <Star size={18} className="fill-amber-400 text-amber-400" />
          </div>
          <div className="mt-1 text-[11px] font-bold text-[#566259]">{serviceRatings.length} recent reviews</div>
        </div>
      </div>

      {activeTab === 'overview' ? (
        <>
          {/* 30-Day Daily Waste & Segregated Trend + Category Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
                    30-Day Daily Collection & Segregation Trend
                  </h3>
                  <p className="text-xs text-[#566259] dark:text-[#9DB0A2]">
                    Mehsana daily tonnage (T) across all 8 beats
                  </p>
                </div>
                {selectedWardZoom && (
                  <button
                    onClick={() => setSelectedWardZoom(null)}
                    className="text-xs font-semibold text-[#1B7A3F] underline"
                  >
                    Clear focus ({selectedWardZoom})
                  </button>
                )}
              </div>

              {/* 30-day sparkline bars */}
              <div className="mt-6 flex items-end gap-1 h-44 border-b border-[#E5EAE3] dark:border-[#2A3B31] pb-2">
                {performance30d.dailySeries.map((d) => {
                  const hPct = Math.max(15, Math.round((d.totalWasteTons / 48) * 100));
                  return (
                    <div key={d.date} className="flex-1 flex flex-col items-center group relative">
                      <div className="w-full rounded-t-md bg-[#1B7A3F]/80 hover:bg-[#1B7A3F] transition-all" style={{ height: `${hPct}%` }} title={`${d.date}: ${d.totalWasteTons}T (${d.collectionRatePct}%)`} />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between text-[10px] font-bold text-[#566259] dark:text-[#9DB0A2]">
                <span>{performance30d.dailySeries[0]?.date}</span>
                <span>15-Day Midpoint</span>
                <span>{performance30d.dailySeries[performance30d.dailySeries.length - 1]?.date}</span>
              </div>
            </div>

            {/* Category Donut + Citizen Ratings */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31]">
                <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6] mb-4">
                  Complaints by category (Live MHS Tickets)
                </h3>
                <div className="flex items-center gap-6">
                  <div className="relative h-28 w-28 shrink-0">
                    <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#E5EAE3" strokeWidth="4.5" />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#1B7A3F" strokeWidth="4.5" strokeDasharray={`${pctDump} 100`} strokeDashoffset="0" />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#E8A317" strokeWidth="4.5" strokeDasharray={`${pctGutter} 100`} strokeDashoffset={`-${pctDump}`} />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#D93025" strokeWidth="4.5" strokeDasharray={`${pctMissed} 100`} strokeDashoffset={`-${pctDump + pctGutter}`} />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-sm font-extrabold text-[#14201A] dark:text-[#EAF2E6]">{complaints.length}</span>
                      <span className="text-[9px] font-bold text-[#566259]">tickets</span>
                    </div>
                  </div>
                  <div className="space-y-2 text-xs font-semibold flex-1">
                    <div className="flex justify-between"><span className="text-[#1B7A3F]">● Garbage Dump</span><b>{pctDump}%</b></div>
                    <div className="flex justify-between"><span className="text-[#E8A317]">● Open Gutter</span><b>{pctGutter}%</b></div>
                    <div className="flex justify-between"><span className="text-[#D93025]">● Missed Van</span><b>{pctMissed}%</b></div>
                    <div className="flex justify-between"><span className="text-[#566259]">● Debris / Other</span><b>{pctOther}%</b></div>
                  </div>
                </div>
              </div>

              {/* Recent Citizen Service Ratings */}
              <div className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31]">
                <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6] mb-3">
                  Recent Citizen Service Ratings
                </h3>
                <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
                  {serviceRatings.map((r) => (
                    <div key={r.id} className="rounded-xl bg-[#F8FAF7] dark:bg-[#111A14] p-3 border border-[#E5EAE3] dark:border-[#2A3B31]">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#14201A] dark:text-[#EAF2E6]">{r.wardId} · {r.vanId}</span>
                        <span className="text-amber-500">{'★'.repeat(r.stars)}</span>
                      </div>
                      <p className="text-[11px] text-[#566259] dark:text-[#9DB0A2] mt-1">{r.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Beat Breakdown Table (B1-B30 across 13 Wards) */}
          <div className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31]">
            <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6] mb-4">
              Mehsana {wards.length}-Beat 30-Day Breakdown (13 Wards)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5EAE3] dark:border-[#2A3B31] text-[#566259] dark:text-[#9DB0A2]">
                    <th className="py-2.5 px-3">Beat</th>
                    <th className="py-2.5 px-3">Collection Rate</th>
                    <th className="py-2.5 px-3">Complaints (30d)</th>
                    <th className="py-2.5 px-3">Resolved</th>
                    <th className="py-2.5 px-3">SLA %</th>
                    <th className="py-2.5 px-3">Citizen Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE3] dark:divide-[#2A3B31]">
                  {performance30d.wardBreakdown.map((wb) => {
                    const ward = wards.find((w) => w.id === wb.wardId);
                    return (
                      <tr
                        key={wb.wardId}
                        onClick={() => setSelectedWardZoom(wb.wardId)}
                        className="cursor-pointer hover:bg-[#F8FAF7] dark:hover:bg-[#1E2D24]"
                      >
                        <td className="py-3 px-3 font-bold text-[#14201A] dark:text-[#EAF2E6]">
                          {ward ? ward.name : wb.wardId}
                        </td>
                        <td className="py-3 px-3 font-semibold">{wb.collectionRatePct}%</td>
                        <td className="py-3 px-3">{wb.complaints30d}</td>
                        <td className="py-3 px-3">{wb.resolved30d}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              wb.slaPct >= 94
                                ? 'bg-[#EAF4EA] text-[#1B7A3F]'
                                : wb.slaPct >= 90
                                ? 'bg-[#FFF8E6] text-[#B57B0A]'
                                : 'bg-[#FDECEB] text-[#D93025]'
                            }`}
                          >
                            {wb.slaPct >= 94 ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                            {wb.slaPct}%
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold text-amber-500">{wb.avgRating} ★</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Driver Appraisal & Monthly Performance Analytics */
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {driverAppraisals.map((drv) => (
              <div
                key={drv.id}
                className="rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-[#1B7A3F] bg-[#EAF4EA] px-2.5 py-0.5 rounded-full">
                      {drv.id}
                    </span>
                    <h3 className="mt-2 text-base font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
                      {drv.name}
                    </h3>
                    <p className="text-xs text-[#566259] dark:text-[#9DB0A2] flex items-center gap-1 mt-0.5">
                      <Truck size={13} /> {drv.vanPlate} · {drv.assignedRouteId}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-extrabold text-[#14201A] dark:text-[#EAF2E6]">{drv.score}</div>
                    <div className="text-[10px] font-bold text-[#566259]">/ 100 Index</div>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div>
                    <div className="flex justify-between font-bold mb-1">
                      <span>Shift Punctuality</span>
                      <span>{drv.punctuality}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F3F6F2] dark:bg-[#1E2D24] overflow-hidden">
                      <div className="h-full bg-[#1B7A3F] rounded-full" style={{ width: `${drv.punctuality}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-bold mb-1">
                      <span>Route Consistency (GPS)</span>
                      <span>{drv.consistency}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F3F6F2] dark:bg-[#1E2D24] overflow-hidden">
                      <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${drv.consistency}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-semibold text-[#566259]">Citizen Rating ({drv.ratingCount} reviews)</span>
                    <span className="font-extrabold text-amber-500">{drv.avgCitizen} ★</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#566259]">30-Day Trips Completed</span>
                    <span className="font-extrabold text-[#14201A] dark:text-[#EAF2E6]">{drv.tripsCompleted30d || 28}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E5EAE3] dark:border-[#2A3B31] flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1B7A3F]">
                    <Award size={15} /> {drv.tier}
                  </span>
                  <TrendingUp size={15} className="text-[#1B7A3F]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
