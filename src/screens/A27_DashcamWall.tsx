import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Video,
  ShieldAlert,
  Clock,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  Gauge,
} from 'lucide-react';

export const A27_DashcamWall: React.FC = () => {
  const { vans, routes } = useApp();
  const [flaggedCamera, setFlaggedCamera] = useState<string | null>(null);

  const dashcamFeeds = vans.map((van, idx) => {
    const route = routes.find((r) => r.id === van.routeId);
    const aiTags =
      idx === 0
        ? ['Road Surface: Clean', 'Zero Litter Detected']
        : idx === 1
        ? ['Pothole Alert: Rajmahal Rd', 'Curb Swept']
        : ['Bulk Load Secured', 'Highway Corridor Clear'];
    return {
      van,
      routeName: route?.name || van.routeId,
      aiTags,
      retentionDaysLeft: 29 - idx * 2,
      camAngle: idx === 2 ? 'Rear + Cabin Dual' : 'Front Windshield Mount',
    };
  });

  return (
    <div className="space-y-6 pb-16">
      {/* 30-Day Auto-Erase Storage Banner */}
      <div className="rounded-[28px] bg-[#111A14] text-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
            <HardDrive size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold">
                Live Dashcam Surveillance Wall — Mehsana Fleet
              </h3>
              <span className="rounded-full bg-amber-500/20 text-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold border border-amber-400/30">
                30-DAY AUTO-ERASE ENABLED
              </span>
            </div>
            <p className="text-xs text-neutral-300 mt-0.5">
              Encrypted dashboard-mounted phone streams for road cleanliness & damage verification. Clips auto-purge after 30 days per privacy policy.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>{vans.length} / {vans.length} Feeds Live</span>
        </div>
      </div>

      {/* Video Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {dashcamFeeds.map(({ van, routeName, aiTags, retentionDaysLeft, camAngle }) => (
          <div
            key={van.id}
            className="rounded-[28px] bg-white dark:bg-[#16221B] overflow-hidden border border-[#E5EAE3] dark:border-[#2A3B31] shadow-sm flex flex-col"
          >
            {/* Simulated Live Dashcam Viewport */}
            <div className="relative h-52 bg-gradient-to-br from-[#0F1B15] via-[#1B2F24] to-[#0B120E] p-4 flex flex-col justify-between text-white">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/90 px-2.5 py-0.5">
                  <span className="h-2 w-2 rounded-full bg-white animate-pulse" /> LIVE · {van.plateNo}
                </span>
                <span className="rounded-full bg-black/50 px-2.5 py-0.5 text-neutral-200">
                  {camAngle}
                </span>
              </div>

              {/* Road Horizon Graphic */}
              <div className="my-auto flex flex-col items-center justify-center opacity-80">
                <Video size={34} className="text-emerald-400 mb-1.5" />
                <span className="text-[11px] font-mono text-emerald-200">
                  GPS {van.lastLocation.lat.toFixed(4)}° N, {van.lastLocation.lng.toFixed(4)}° E
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold text-neutral-200">
                <span className="flex items-center gap-1">
                  <Gauge size={13} className="text-emerald-400" /> {van.lastLocation.speedKmph} km/h
                </span>
                <span className="flex items-center gap-1 text-amber-300">
                  <Clock size={12} /> Auto-erase in {retentionDaysLeft}d
                </span>
              </div>
            </div>

            {/* Metadata & AI Road Checks */}
            <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
                    {van.driverName}
                  </h4>
                  <span className="text-[11px] font-bold text-[#1B7A3F]">{van.id}</span>
                </div>
                <p className="text-[11px] text-[#566259] dark:text-[#9DB0A2] mt-0.5 line-clamp-1">
                  {routeName}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {aiTags.map((tag) => (
                    <span
                      key={tag}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        tag.includes('Pothole')
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-[#EAF4EA] text-[#1B7A3F]'
                      }`}
                    >
                      {tag.includes('Pothole') ? <AlertTriangle size={10} /> : <CheckCircle2 size={10} />}
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setFlaggedCamera(van.plateNo)}
                className="w-full rounded-full bg-[#F3F6F2] dark:bg-[#1E2D24] hover:bg-[#111A14] hover:text-white py-2 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
              >
                <ShieldAlert size={14} /> Flag Road Damage / Snapshot
              </button>
            </div>
          </div>
        ))}
      </div>

      {flaggedCamera && (
        <div className="rounded-2xl bg-[#EAF4EA] border border-[#1B7A3F]/30 p-4 text-xs font-bold text-[#1B7A3F] flex items-center justify-between">
          <span>
            Snapshot locked for {flaggedCamera} — exempted from 30-day auto-erase and routed to Mehsana Engineering Desk.
          </span>
          <button onClick={() => setFlaggedCamera(null)} className="underline">Dismiss</button>
        </div>
      )}
    </div>
  );
};
