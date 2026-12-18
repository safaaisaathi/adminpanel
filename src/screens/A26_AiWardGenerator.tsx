import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useApp } from '../context/AppContext';
import { Ward, Route } from '../types';
import {
  Sparkles,
  Layers,
  Merge,
  CheckCircle2,
  RotateCcw,
  MapPin,
  Route as RouteIcon,
} from 'lucide-react';

export const A26_AiWardGenerator: React.FC = () => {
  const { wards, municipalWards, applyAiGeneratedWards, availableStaff } = useApp();

  const [zonePoints, setZonePoints] = useState<[number, number][]>([
    [23.612, 72.382],
    [23.612, 72.408],
    [23.594, 72.408],
    [23.594, 72.382],
  ]);
  const [density, setDensity] = useState<'low' | 'medium' | 'high'>('high');
  const [housingType, setHousingType] = useState<'flats' | 'colonies' | 'mixed'>('flats');
  const [targetWardsCount, setTargetWardsCount] = useState<number>(2);
  const [generatedWards, setGeneratedWards] = useState<Ward[]>([]);
  const [generatedRoutes, setGeneratedRoutes] = useState<Route[]>([]);
  const [selectedForMerge, setSelectedForMerge] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [23.6, 72.4],
      zoom: 13,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    map.on('click', (e: L.LeafletMouseEvent) => {
      setZonePoints((prev) => [...prev, [e.latlng.lat, e.latlng.lng]]);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // 13 Municipal Wards (boundary outlines)
    municipalWards.forEach((mw) => {
      if (!mw.polygon || mw.polygon.length < 3) return;
      L.polygon(mw.polygon, {
        color: mw.color || '#566259',
        weight: 2,
        opacity: 0.7,
        fillOpacity: 0.04,
      })
        .bindTooltip(`${mw.name} (${mw.beatIds.join(', ')})`)
        .addTo(group);
    });

    // Existing Mehsana beats (faint)
    wards.forEach((w) => {
      if (!w.polygon || w.polygon.length < 3) return;
      L.polygon(w.polygon, {
        color: w.color || '#566259',
        weight: 1,
        dashArray: '3 3',
        fillOpacity: 0.08,
      })
        .bindTooltip(`${w.name} (${w.households || w.pointsCount || 0} houses)`)
        .addTo(group);
    });

    // Drawn target zone
    if (zonePoints.length >= 3) {
      L.polygon(zonePoints, {
        color: '#2563EB',
        weight: 2.5,
        dashArray: '6 4',
        fillColor: '#3B82F6',
        fillOpacity: 0.12,
      }).addTo(group);
    }

    // Draggable zone vertices
    zonePoints.forEach((pt, idx) => {
      const marker = L.marker(pt, {
        draggable: true,
        icon: L.divIcon({
          className: '',
          html: `<div style="width:12px;height:12px;border-radius:50%;background:#2563EB;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></div>`,
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        }),
      }).addTo(group);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        setZonePoints((prev) =>
          prev.map((p, i) => (i === idx ? [pos.lat, pos.lng] : p))
        );
      });
    });

    // AI-generated wards & swirl routes
    const colors = ['#1B7A3F', '#E8A317', '#7C3AED', '#DB2777'];
    generatedWards.forEach((gw, idx) => {
      if (!gw.polygon || gw.polygon.length < 3) return;
      const col = colors[idx % colors.length];
      L.polygon(gw.polygon, {
        color: col,
        weight: 2.5,
        fillColor: col,
        fillOpacity: 0.24,
      })
        .bindPopup(`<b>${gw.name}</b><br/>Households: ${gw.households}`)
        .addTo(group);
    });

    generatedRoutes.forEach((gr, idx) => {
      const col = colors[idx % colors.length];
      L.polyline(
        (gr.waypoints || []).map((wp) => [wp.lat, wp.lng] as [number, number]),
        { color: col, weight: 3.5, dashArray: '4 4' }
      ).addTo(group);
    });
  }, [zonePoints, generatedWards, generatedRoutes, wards, municipalWards]);

  const handleGenerateAi = () => {
    if (zonePoints.length < 3) return;
    const lats = zonePoints.map((p) => p[0]);
    const lngs = zonePoints.map((p) => p[1]);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const baseHh = density === 'high' ? 3600 : density === 'medium' ? 2400 : 1400;
    const hhMult = housingType === 'flats' ? 1.25 : housingType === 'mixed' ? 1.0 : 0.85;
    const inspector = availableStaff.find((s) => s.role === 'inspector');

    const newWards: Ward[] = [];
    const newRoutes: Route[] = [];

    for (let i = 0; i < targetWardsCount; i++) {
      const sliceMinLng = minLng + ((maxLng - minLng) * i) / targetWardsCount;
      const sliceMaxLng = minLng + ((maxLng - minLng) * (i + 1)) / targetWardsCount;
      const cLat = (minLat + maxLat) / 2;
      const cLng = (sliceMinLng + sliceMaxLng) / 2;
      const wardNum = wards.length + i + 1;
      const wardId = `B${wardNum}`;
      const routeId = `RT-MHS-AI-${wardNum}`;

      const poly: [number, number][] = [
        [maxLat, sliceMinLng],
        [maxLat, sliceMaxLng],
        [minLat, sliceMaxLng],
        [minLat, sliceMinLng],
      ];

      // Swirl waypoints inside the ward slice
      const dLat = (maxLat - minLat) * 0.25;
      const dLng = (sliceMaxLng - sliceMinLng) * 0.25;
      const swirlWaypoints = [
        { lat: cLat - dLat, lng: cLng - dLng, label: `${wardId} Swirl Entry` },
        { lat: cLat + dLat, lng: cLng - dLng, label: `${wardId} North Loop` },
        { lat: cLat + dLat, lng: cLng + dLng, label: `${wardId} East Turn` },
        { lat: cLat - dLat, lng: cLng + dLng, label: `${wardId} South Exit` },
        { lat: cLat, lng: cLng, label: `${wardId} Central Hub` },
      ];

      newWards.push({
        id: wardId,
        code: wardId,
        name: `${wardId} - AI Locality (${housingType === 'flats' ? 'High-Rise Flats' : housingType === 'colonies' ? 'Row Colonies' : 'Mixed'})`,
        nameGu: `બીટ ${wardId} (AI ઝોન)`,
        type: 'urban',
        pinCode: '384002',
        center: { lat: cLat, lng: cLng },
        radiusM: 1000,
        areaKm2: 1.6,
        pointsCount: Math.round(baseHh * hhMult),
        households: Math.round(baseHh * hhMult),
        population: Math.round(baseHh * hhMult * 4.4),
        routeId,
        inspectorId: inspector?.id || 'STF-INS-01',
        inspectorName: inspector?.name || 'Rameshbhai Chaudhri',
        escalationTo: 'STF-CO-01',
        polygon: poly,
      });

      newRoutes.push({
        id: routeId,
        name: `AI Swirl Route — ${wardId}`,
        wardIds: [wardId],
        scheduledStartTime: '07:15',
        vanId: 'VAN-01',
        vanPlate: 'GJ-02-GV-2401',
        driverId: 'DRV-MHS-01',
        totalDistanceKm: +(4.8 + i * 0.6).toFixed(1),
        estimatedDuration: '1 h 10 min',
        waypoints: swirlWaypoints,
      });
    }

    setGeneratedWards(newWards);
    setGeneratedRoutes(newRoutes);
    setSelectedForMerge([]);
    setToast(`AI generated ${newWards.length} balanced Mehsana beats & swirl routes`);
    setTimeout(() => setToast(null), 3500);
  };

  const handleMergeSelected = () => {
    if (selectedForMerge.length !== 2) return;
    const [idA, idB] = selectedForMerge;
    const wA = generatedWards.find((w) => w.id === idA);
    const wB = generatedWards.find((w) => w.id === idB);
    if (!wA || !wB) return;

    const allPts = [...(wA.polygon || []), ...(wB.polygon || [])];
    const minLat = Math.min(...allPts.map((p) => p[0]));
    const maxLat = Math.max(...allPts.map((p) => p[0]));
    const minLng = Math.min(...allPts.map((p) => p[1]));
    const maxLng = Math.max(...allPts.map((p) => p[1]));

    const merged: Ward = {
      ...wA,
      name: `${wA.id} + ${wB.id} (Merged)`,
      households: (wA.households || 0) + (wB.households || 0),
      population: (wA.population || 0) + (wB.population || 0),
      polygon: [
        [maxLat, minLng],
        [maxLat, maxLng],
        [minLat, maxLng],
        [minLat, minLng],
      ],
    };

    setGeneratedWards((prev) => [
      ...prev.filter((w) => w.id !== idA && w.id !== idB),
      merged,
    ]);
    setSelectedForMerge([]);
    setToast(`Merged ${idA} and ${idB} into ${merged.name}`);
    setTimeout(() => setToast(null), 3000);
  };

  const handleApplyToNetwork = () => {
    if (generatedWards.length === 0) return;
    applyAiGeneratedWards(generatedWards, generatedRoutes);
    setToast(`Applied ${generatedWards.length} AI beats & swirl routes to Mehsana live state!`);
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Controls */}
        <div className="lg:col-span-4 rounded-[28px] bg-white dark:bg-[#16221B] p-6 border border-[#E5EAE3] dark:border-[#2A3B31] space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-[#1B7A3F] px-3 py-1 text-[11px] font-extrabold">
              <Sparkles size={13} /> AI Beat & Swirl Route Studio
            </span>
            <h3 className="mt-2 text-base font-extrabold text-[#14201A] dark:text-[#EAF2E6]">
              Mehsana Zone Partitioner
            </h3>
            <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mt-1">
              Click map to add boundary vertices or drag blue handles. Configure density & housing type to auto-generate balanced beats + swirl routes.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold mb-1.5">Population Density</label>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDensity(d)}
                    className={`rounded-xl py-2 text-xs font-bold capitalize border ${
                      density === d
                        ? 'bg-[#111A14] text-white border-[#111A14]'
                        : 'bg-[#F8FAF7] dark:bg-[#111A14] text-[#566259] border-[#E5EAE3] dark:border-[#2A3B31]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">Housing Typology</label>
              <div className="grid grid-cols-3 gap-2">
                {(['flats', 'colonies', 'mixed'] as const).map((h) => (
                  <button
                    key={h}
                    onClick={() => setHousingType(h)}
                    className={`rounded-xl py-2 text-xs font-bold capitalize border ${
                      housingType === h
                        ? 'bg-[#1B7A3F] text-white border-[#1B7A3F]'
                        : 'bg-[#F8FAF7] dark:bg-[#111A14] text-[#566259] border-[#E5EAE3] dark:border-[#2A3B31]'
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                Target Operational Beats: <b>{targetWardsCount}</b>
              </label>
              <input
                type="range"
                min={2}
                max={4}
                value={targetWardsCount}
                onChange={(e) => setTargetWardsCount(Number(e.target.value))}
                className="w-full accent-[#1B7A3F]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={handleGenerateAi}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1B7A3F] text-white py-2.5 text-xs font-bold shadow hover:opacity-95"
            >
              <Sparkles size={15} /> Generate AI Beats & Swirl Routes
            </button>
            <button
              onClick={() => {
                setZonePoints([
                  [23.612, 72.382],
                  [23.612, 72.408],
                  [23.594, 72.408],
                  [23.594, 72.382],
                ]);
                setGeneratedWards([]);
                setGeneratedRoutes([]);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#F3F6F2] dark:bg-[#1E2D24] text-[#566259] py-2 text-xs font-bold"
            >
              <RotateCcw size={14} /> Reset Zone Boundary
            </button>
          </div>

          {/* Generated Wards List with Merge Controls */}
          {generatedWards.length > 0 && (
            <div className="pt-4 border-t border-[#E5EAE3] dark:border-[#2A3B31] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold">Generated Output ({generatedWards.length})</span>
                {selectedForMerge.length === 2 && (
                  <button
                    onClick={handleMergeSelected}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-white px-3 py-1 text-[11px] font-bold"
                  >
                    <Merge size={12} /> Merge 2 Selected
                  </button>
                )}
              </div>
              {generatedWards.map((gw) => {
                const isSel = selectedForMerge.includes(gw.id);
                return (
                  <div
                    key={gw.id}
                    onClick={() =>
                      setSelectedForMerge((prev) =>
                        prev.includes(gw.id)
                          ? prev.filter((x) => x !== gw.id)
                          : [...prev.slice(-1), gw.id]
                      )
                    }
                    className={`cursor-pointer rounded-2xl p-3 border text-xs transition-all ${
                      isSel
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30'
                        : 'border-[#E5EAE3] dark:border-[#2A3B31] bg-[#F8FAF7] dark:bg-[#111A14]'
                    }`}
                  >
                    <div className="font-extrabold flex justify-between">
                      <span>{gw.id}</span>
                      <span className="text-[#1B7A3F]">{gw.households} HH</span>
                    </div>
                    <div className="text-[11px] text-[#566259] mt-0.5 flex items-center gap-1">
                      <RouteIcon size={12} /> {gw.routeId} (Swirl)
                    </div>
                  </div>
                );
              })}

              <button
                onClick={handleApplyToNetwork}
                className="w-full rounded-full bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612] py-2.5 text-xs font-bold shadow"
              >
                Apply to Mehsana Network
              </button>
            </div>
          )}
        </div>

        {/* Right Interactive Leaflet Map */}
        <div className="lg:col-span-8 rounded-[28px] bg-white dark:bg-[#16221B] p-4 border border-[#E5EAE3] dark:border-[#2A3B31] flex flex-col">
          <div className="flex items-center justify-between px-2 pb-3 text-xs font-bold text-[#566259]">
            <span className="flex items-center gap-1.5">
              <MapPin size={14} className="text-[#1B7A3F]" /> Mehsana Municipal Canvas (23.6000° N, 72.4000° E)
            </span>
            <span className="flex items-center gap-1.5">
              <Layers size={14} /> {zonePoints.length} vertices · Drag handles to adjust
            </span>
          </div>
          <div
            ref={mapContainerRef}
            className="w-full h-[540px] rounded-2xl overflow-hidden border border-[#E5EAE3] dark:border-[#2A3B31] z-0"
          />
        </div>
      </div>
    </div>
  );
};
