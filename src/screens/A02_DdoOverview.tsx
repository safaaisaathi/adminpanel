import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../components/Sidebar';
import {
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  AlertCircle,
  Star,
} from 'lucide-react';

interface A02DdoOverviewProps {
  onNavigateTo: (screen: ScreenId, param?: any) => void;
}

export const A02_DdoOverview: React.FC<A02DdoOverviewProps> = ({ onNavigateTo }) => {
  const { complaints, vans, alerts, wards, municipalWards, performance30d, lang } = useApp();
  const isGu = lang === 'gu';

  const [trendRange, setTrendRange] = useState<'7d' | '30d'>('7d');

  const summary = performance30d.summary;
  const activeVansCount = vans.filter((v) => v.status === 'on_shift').length;
  const openComplaintsCount = complaints.filter(
    (c) => c.status !== 'resolved'
  ).length;
  const escalatedCount = complaints.filter(
    (c) => c.escalationLevel > 0 || c.status === 'escalated' || c.status === 'reopened'
  ).length;

  // Map Mehsana wardBreakdown to display with ward names
  const wardsRanked = performance30d.wardBreakdown
    .map((wb) => {
      const ward = wards.find((w) => w.id === wb.wardId);
      const rate = wb.slaPct;
      const color =
        rate >= 94 ? '#1B7A3F' : rate >= 90 ? '#E8A317' : '#D93025';
      return {
        wardId: wb.wardId,
        name: ward
          ? isGu
            ? ward.nameGu
            : ward.name
          : wb.wardId,
        shortName: `${wb.wardId}`,
        rate,
        collectionRate: wb.collectionRatePct,
        rating: wb.avgRating,
        color,
      };
    })
    .sort((a, b) => b.rate - a.rate);

  // 7-day trend from dailySeries (last 7 days)
  const dailySeries = performance30d.dailySeries;
  const weeklyTrend = dailySeries.slice(-7).map((d) => ({
    day: d.date.slice(5), // MM-DD
    value: d.complaintsLogged,
    resolved: d.complaintsResolved,
    tons: d.totalWasteTons,
  }));

  // 30-day trend aggregated into 4 weeks from dailySeries
  const monthlyTrend = [0, 1, 2, 3].map((wkIdx) => {
    const slice = dailySeries.slice(wkIdx * 7, wkIdx * 7 + 8);
    const total = slice.reduce((acc, s) => acc + s.complaintsLogged, 0);
    const resolved = slice.reduce((acc, s) => acc + s.complaintsResolved, 0);
    return {
      day: isGu ? `સપ્તાહ ${wkIdx + 1}` : `Week ${wkIdx + 1}`,
      value: total,
      resolved,
    };
  });

  const activeTrend = trendRange === '7d' ? weeklyTrend : monthlyTrend;
  const maxVal = Math.max(1, ...activeTrend.map((w) => w.value));

  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged).slice(0, 3);

  return (
    <div className="space-y-6 pb-12">
      {/* 4 KPI Cards driven by performanceMetrics30Days.summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigateTo('liveMap')}
          className="cursor-pointer rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] hover:shadow-md transition-all hover:scale-[1.01]"
        >
          <div className="text-xs font-semibold text-[#566259] dark:text-[#9DB0A2]">
            {isGu ? 'કાર્યરત મહેસાણા વાન (GJ-02)' : 'Active Mehsana Vans (GJ-02)'}
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#14201A] dark:text-[#EAF2E6] tracking-tight">
            {activeVansCount} / {summary.totalVans}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#1B7A3F] dark:text-[#6DB36F]">
            <CheckCircle2 size={14} />
            <span>
              {summary.totalHouseholdsServed.toLocaleString()} {isGu ? 'ઘરો કવર' : 'households served'}
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigateTo('analytics')}
          className="cursor-pointer rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] hover:shadow-md transition-all hover:scale-[1.01]"
        >
          <div className="text-xs font-semibold text-[#566259] dark:text-[#9DB0A2]">
            {isGu ? '૩૦-દિવસ સંગ્રહ દર' : '30-Day Avg Collection Rate'}
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#14201A] dark:text-[#EAF2E6] tracking-tight">
            {summary.avgCollectionRatePct}%
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#1B7A3F] dark:text-[#6DB36F]">
            <TrendingUp size={14} />
            <span>
              {summary.totalWasteCollectedTons30d} T {isGu ? 'કચરો (૩૦ દિવસ)' : 'waste collected (30d)'}
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigateTo('complaints')}
          className="cursor-pointer rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] hover:shadow-md transition-all hover:scale-[1.01]"
        >
          <div className="text-xs font-semibold text-[#566259] dark:text-[#9DB0A2]">
            {isGu ? 'બાકી ફરિયાદો (૩૦-દિ. કુલ ' + summary.totalComplaints30d + ')' : `Open Complaints (${summary.totalComplaints30d} in 30d)`}
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#14201A] dark:text-[#EAF2E6] tracking-tight">
            {openComplaintsCount}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#E8A317]">
            <AlertTriangle size={14} />
            <span>
              {escalatedCount} {isGu ? 'એસ્કેલેટેડ / રિઓપન' : 'escalated / reopened'}
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigateTo('analytics')}
          className="cursor-pointer rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] hover:shadow-md transition-all hover:scale-[1.01]"
        >
          <div className="text-xs font-semibold text-[#566259] dark:text-[#9DB0A2]">
            {isGu ? 'SLA પાલન અને નાગરિક રેટિંગ' : 'SLA Compliance & Citizen Rating'}
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#14201A] dark:text-[#EAF2E6] tracking-tight">
            {summary.avgSlaCompliancePct}%
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#1B7A3F] dark:text-[#6DB36F]">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            <span>
              {summary.avgCitizenRating} ★ · ₹{summary.totalBulkRevenueInr30d.toLocaleString()} {isGu ? 'બલ્ક આવક' : 'bulk rev'}
            </span>
          </div>
        </div>
      </div>

      {/* Middle Row: Mehsana 8-Ward SLA Grid & Ranked Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
              {isGu
                ? `મહેસાણા નગરપાલિકા બીટ SLA મેટ્રિક્સ (${municipalWards.length} વોર્ડ · B1–B${wards.length})`
                : `Mehsana Nagarpalika Beat SLA Matrix (${municipalWards.length} Wards · B1–B${wards.length})`}
            </h3>
            <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mt-0.5">
              {isGu
                ? `૩૦-દિવસ સંગ્રહ અને ફરિયાદ નિવારણ કામગીરી (${wards.length} બીટ)`
                : `30-day collection & grievance resolution across ${wards.length} beats in ${municipalWards.length} wards`}
            </p>
          </div>

          <div className="my-5 grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[340px] overflow-y-auto pr-1">
            {performance30d.wardBreakdown.map((wb) => {
              const ward = wards.find((w) => w.id === wb.wardId);
              const bgClass =
                wb.slaPct >= 94
                  ? 'bg-[#EAF4EA] border-[#1B7A3F]/40 dark:bg-[#1B3323]'
                  : wb.slaPct >= 90
                  ? 'bg-[#FFF8E6] border-[#E8A317]/40 dark:bg-[#332914]'
                  : 'bg-[#FDECEB] border-[#D93025]/40 dark:bg-[#331817]';
              const textClass =
                wb.slaPct >= 94
                  ? 'text-[#1B7A3F] dark:text-[#6DB36F]'
                  : wb.slaPct >= 90
                  ? 'text-[#B57B0A] dark:text-[#F3BA54]'
                  : 'text-[#D93025] dark:text-[#F87171]';
              return (
                <button
                  key={wb.wardId}
                  onClick={() => onNavigateTo('wards')}
                  className={`text-left rounded-2xl border p-3.5 transition-all hover:scale-[1.02] ${bgClass}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
                      {wb.wardId}
                    </span>
                    <span className={`text-xs font-extrabold ${textClass}`}>
                      {wb.slaPct}%
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-[#566259] dark:text-[#9DB0A2] truncate">
                    {ward ? (ward.locality || ward.name) : wb.wardId}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-[#566259] dark:text-[#9DB0A2]">
                    <span>{wb.collectionRatePct}% {isGu ? 'સંગ્રહ' : 'coll.'}</span>
                    <span>{wb.avgRating} ★</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-bold pt-2 border-t border-[#E5EAE3] dark:border-[#2A3B31]">
            <div className="flex items-center gap-1.5 text-[#1B7A3F] dark:text-[#6DB36F]">
              <span className="h-3 w-3 rounded-md bg-[#C6E7C9] border border-[#1B7A3F]" />
              <span>{isGu ? '૯૪% થી વધુ' : '≥ 94% SLA'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#E8A317]">
              <span className="h-3 w-3 rounded-md bg-[#FDE4B8] border border-[#E8A317]" />
              <span>{isGu ? '૯૦% થી ૯૪%' : '90% – 94% SLA'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#D93025]">
              <span className="h-3 w-3 rounded-md bg-[#F7C6C1] border border-[#D93025]" />
              <span>{isGu ? '૯૦% થી ઓછું' : '< 90% SLA (Needs Focus)'}</span>
            </div>
          </div>
        </div>

        {/* Ranked Wards List Card */}
        <div className="lg:col-span-5 rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
              {isGu ? 'SLA પાલન મુજબ બીટ ક્રમ' : 'Beats ranked by SLA compliance'}
            </h3>
            <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mt-0.5">
              {isGu ? 'સૌથી વધુ થી સૌથી ઓછું SLA પાલન' : 'Synced from performanceMetrics30Days.wardBreakdown'}
            </p>

            <div className="mt-4 space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {wardsRanked.map((area) => (
                <div key={area.wardId}>
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span className="text-[#14201A] dark:text-[#EAF2E6] truncate max-w-[240px]">
                      {area.name}
                    </span>
                    <span style={{ color: area.color }}>{area.rate}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F3F6F2] dark:bg-[#1E2D24] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${area.rate}%`, backgroundColor: area.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 text-[11px] text-[#566259] dark:text-[#9DB0A2] text-right">
            {isGu ? 'કુલ નિવારણ: ' : 'Resolved 30d: '}
            <b className="text-[#14201A] dark:text-[#EAF2E6]">
              {summary.totalResolved30d} / {summary.totalComplaints30d}
            </b>
          </div>
        </div>
      </div>

      {/* Bottom Row: Complaints Bar Chart from dailySeries + Needs Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] flex flex-col justify-between">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
                {trendRange === '7d'
                  ? isGu ? 'ફરિયાદોનો પ્રવાહ (છેલ્લા ૭ દિવસ)' : 'Complaints logged, last 7 days'
                  : isGu ? 'ફરિયાદોનો પ્રવાહ (૩૦ દિવસ સાપ્તાહિક)' : 'Complaints logged, 30-day weekly'}
              </h3>
              <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mt-0.5">
                {isGu ? 'dailySeries માંથી દૈનિક આંકડા' : 'Live from performanceMetrics30Days.dailySeries'}
              </p>
            </div>

            <div className="flex rounded-full bg-neutral-100 dark:bg-neutral-800 p-0.5 text-xs font-bold">
              <button
                onClick={() => setTrendRange('7d')}
                className={`rounded-full px-3 py-1 transition-all ${
                  trendRange === '7d'
                    ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612] shadow-xs'
                    : 'text-[#566259] dark:text-[#9DB0A2] hover:text-[#14201A]'
                }`}
              >
                {isGu ? '૭ દિવસ' : '7 Days'}
              </button>
              <button
                onClick={() => setTrendRange('30d')}
                className={`rounded-full px-3 py-1 transition-all ${
                  trendRange === '30d'
                    ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612] shadow-xs'
                    : 'text-[#566259] dark:text-[#9DB0A2] hover:text-[#14201A]'
                }`}
              >
                {isGu ? '૩૦ દિવસ' : '30 Days'}
              </button>
            </div>
          </div>

          <div className="mt-8 flex items-end justify-between h-48 px-2 pb-2 border-b border-[#E5EAE3] dark:border-[#2A3B31] gap-2">
            {activeTrend.map((item) => {
              const heightPct = Math.max(12, Math.round((item.value / maxVal) * 100));
              return (
                <div key={item.day} className="flex-1 h-full flex flex-col justify-end items-center group">
                  <span className="text-[11px] font-bold text-[#14201A] dark:text-[#EAF2E6] mb-1.5 transition-transform group-hover:scale-110">
                    {item.value}
                  </span>
                  <div className="w-full max-w-[44px] h-32 flex items-end justify-center rounded-t-xl bg-[#F4F7F3] dark:bg-[#1E2D24]/50 p-0.5 overflow-hidden">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-[#1B7A3F] to-[#22C55E] shadow-sm transition-all duration-500 group-hover:brightness-110"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-[#566259] dark:text-[#9DB0A2] mt-2 whitespace-nowrap">
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-[#566259] dark:text-[#9DB0A2]">
            <span>
              {isGu ? 'કુલ નોંધાયેલ: ' : 'Total inflow: '}
              <b className="text-[#14201A] dark:text-[#EAF2E6]">
                {activeTrend.reduce((a, b) => a + b.value, 0)}
              </b>
            </span>
            <span>
              {isGu ? 'નિવારણ: ' : 'Resolved: '}
              <b className="text-[#1B7A3F] dark:text-[#6DB36F]">
                {activeTrend.reduce((a, b) => a + b.resolved, 0)}
              </b>
            </span>
          </div>
        </div>

        {/* Needs Attention Alert Box driven by Mehsana Alerts */}
        <div className="lg:col-span-5 rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31]">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
              {isGu ? 'ધ્યાન આપવા જેવી બાબતો' : 'Needs attention'}
            </h3>
            <span className="rounded-full bg-red-100 dark:bg-red-950/40 px-2 py-0.5 text-[10px] font-bold text-red-600 dark:text-red-400">
              {unacknowledgedAlerts.length} {isGu ? 'ચેતવણીઓ' : 'alerts'}
            </span>
          </div>
          <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mt-0.5">
            {isGu ? 'મહેસાણા નગરપાલિકા પ્રાથમિક ચેતવણીઓ' : 'Priority triggers across Mehsana Nagarpalika'}
          </p>

          <div className="mt-6 space-y-3">
            {unacknowledgedAlerts.length > 0 ? (
              unacknowledgedAlerts.map((al) => (
                <div
                  key={al.id}
                  onClick={() => onNavigateTo('alerts')}
                  className="cursor-pointer flex items-start gap-3 p-3.5 rounded-2xl bg-[#FFF8E6] dark:bg-[#332611] text-[#A66800] dark:text-[#F3BA54] text-xs font-bold hover:shadow-sm transition-all"
                >
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <div>
                    <div>{al.title}</div>
                    <div className="text-[11px] font-medium opacity-85 mt-0.5">{al.detail}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex items-center gap-2 p-4 rounded-2xl bg-[#EAF4EA] text-[#1B7A3F] text-xs font-bold">
                <AlertCircle size={16} />
                <span>{isGu ? 'બધી ચેતવણીઓ ઉકેલાઈ ગઈ છે.' : 'All active Mehsana alerts acknowledged.'}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
