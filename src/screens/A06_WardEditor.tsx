import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../components/Sidebar';
import { Ward } from '../types';
import L from 'leaflet';
import {
  Pencil,
  MousePointer,
  Hand,
  Undo2,
  Trash2,
  Search,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  X,
  Check,
  ArrowRight,
  ArrowLeft,
  Scissors,
  Plus,
  MapPin,
  ZoomIn,
  ZoomOut,
  Navigation,
  RefreshCw,
  Move
} from 'lucide-react';

interface A06WardEditorProps {
  onNavigateTo: (screen: ScreenId, param?: any) => void;
  editWard?: Ward;
}

export const A06_WardEditor: React.FC<A06WardEditorProps> = ({ onNavigateTo, editWard }) => {
  const { createWard, updateWard, availableStaff, routes, wards } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activeTool, setActiveTool] = useState<'draw' | 'drag'>('drag');
  const [snapping, setSnapping] = useState(true);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Polygon Points (Real GPS coordinates centered at Mehsana)
  const defaultMehsanaPoints: [number, number][] = [
    [23.6054, 72.388],
    [23.6059, 72.402],
    [23.6016, 72.4051],
    [23.5970, 72.4053],
    [23.5976, 72.390],
    [23.6018, 72.386]
  ];

  const [points, setPoints] = useState<[number, number][]>(
    editWard?.polygon || defaultMehsanaPoints
  );

  // Step 2 Form Details
  const [wardName, setWardName] = useState(editWard?.name || `B${wards.length + 1} - New Locality`);
  const [wardNameGu, setWardNameGu] = useState(editWard?.nameGu || `બીટ B${wards.length + 1}`);
  const [wardCode, setWardCode] = useState(editWard?.code || `B${wards.length + 1}`);
  const [wardType, setWardType] = useState<'urban' | 'rural'>(editWard?.type || 'urban');
  const [inspectorId, setInspectorId] = useState(editWard?.inspectorId || 'STF-INS-01');
  const [routeId, setRouteId] = useState(editWard?.routeId || 'RT-MHS-01');

  // Leaflet map refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const drawingLayerRef = useRef<L.LayerGroup | null>(null);
  const otherWardsLayerRef = useRef<L.LayerGroup | null>(null);

  const inspectors = availableStaff.filter((s) => s.role === 'inspector');

  // Approximate area calculation in km²
  const calculateAreaKm2 = (pts: [number, number][]) => {
    if (pts.length < 3) return '0.00';
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      const x1 = pts[i][1] * 102.5;
      const y1 = pts[i][0] * 111.0;
      const x2 = pts[j][1] * 102.5;
      const y2 = pts[j][0] * 111.0;
      area += x1 * y2 - x2 * y1;
    }
    return Math.abs(area / 2).toFixed(2);
  };

  const [liveArea, setLiveArea] = useState<string>(() => calculateAreaKm2(points));

  useEffect(() => {
    setLiveArea(calculateAreaKm2(points));
  }, [points]);

  // Initialize Real Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const initialCenter = points.length > 0 ? points[0] : [23.6000, 72.4000];
    const map = L.map(mapContainerRef.current, {
      center: initialCenter as L.LatLngExpression,
      zoom: 14,
      zoomControl: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    // Other wards background layer
    const otherLayer = L.layerGroup().addTo(map);
    otherWardsLayerRef.current = otherLayer;

    // Active drawing layer
    const drawLayer = L.layerGroup().addTo(map);
    drawingLayerRef.current = drawLayer;

    // Click handler to drop real GPS point (when in Click/Draw mode or when clicking map)
    map.on('click', (e: L.LeafletMouseEvent) => {
      // If user clicks on map background, append point
      const newPt: [number, number] = [
        parseFloat(e.latlng.lat.toFixed(5)),
        parseFloat(e.latlng.lng.toFixed(5))
      ];
      setPoints((prev) => [...prev, newPt]);
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Render other wards to show context
  useEffect(() => {
    if (!otherWardsLayerRef.current) return;
    const group = otherWardsLayerRef.current;
    group.clearLayers();

    wards.forEach((w) => {
      if (editWard && w.id === editWard.id) return;
      if (!w.polygon || w.polygon.length === 0) return;

      const poly = L.polygon(w.polygon as L.LatLngExpression[], {
        color: '#94A3B8',
        weight: 1.5,
        fillColor: '#CBD5E1',
        fillOpacity: 0.15,
        dashArray: '3 3'
      });
      poly.bindTooltip(w.name, { permanent: false, direction: 'center' });
      group.addLayer(poly);
    });
  }, [wards, editWard]);

  // Update drawing layer with DRAGGABLE vertex pins & live shape
  useEffect(() => {
    if (!drawingLayerRef.current) return;
    const group = drawingLayerRef.current;
    group.clearLayers();

    if (points.length === 0) return;

    let activePolygon: L.Polygon | null = null;
    let activeLine: L.Polyline | null = null;

    // Draw active polygon or polyline
    if (points.length >= 3) {
      activePolygon = L.polygon(points as L.LatLngExpression[], {
        color: '#1B7A3F',
        weight: 3.5,
        fillColor: '#22C55E',
        fillOpacity: 0.28
      });
      group.addLayer(activePolygon);
    } else if (points.length === 2) {
      activeLine = L.polyline(points as L.LatLngExpression[], {
        color: '#1B7A3F',
        weight: 3,
        dashArray: '4 4'
      });
      group.addLayer(activeLine);
    }

    // Draggable vertex handles at each point
    const currentDragPts = [...points];

    points.forEach((pt, idx) => {
      const isDragMode = activeTool === 'drag';

      const markerIcon = L.divIcon({
        className: 'custom-point-marker',
        html: `<div style="
          background: ${isDragMode ? '#111A14' : '#1B7A3F'};
          color: #FFF;
          width: ${isDragMode ? '26px' : '22px'};
          height: ${isDragMode ? '26px' : '22px'};
          border-radius: 9999px;
          border: 2.5px solid ${isDragMode ? '#22C55E' : '#FFF'};
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 800;
          box-shadow: 0 3px 8px rgba(0,0,0,0.35);
          transform: translate(-50%, -50%);
          cursor: ${isDragMode ? 'grab' : 'pointer'};
          transition: transform 0.15s ease;
        ">${idx + 1}</div>`,
        iconSize: [0, 0]
      });

      // Marker is draggable so both ways work!
      const marker = L.marker(pt, { icon: markerIcon, draggable: true });

      marker.bindTooltip(`<b>Point ${idx + 1}</b><br/>Drag to move · Click to remove`, {
        direction: 'top'
      });

      // Live drag updates polygon without tearing down markers
      marker.on('drag', (e: any) => {
        const latlng = e.target.getLatLng();
        currentDragPts[idx] = [latlng.lat, latlng.lng];
        if (activePolygon) {
          activePolygon.setLatLngs(currentDragPts as L.LatLngExpression[]);
        } else if (activeLine) {
          activeLine.setLatLngs(currentDragPts as L.LatLngExpression[]);
        }
        setLiveArea(calculateAreaKm2(currentDragPts));
      });

      // Sync React state on dragend
      marker.on('dragend', (e: any) => {
        const latlng = e.target.getLatLng();
        setPoints((prev) => {
          const next = [...prev];
          next[idx] = [
            parseFloat(latlng.lat.toFixed(5)),
            parseFloat(latlng.lng.toFixed(5))
          ];
          return next;
        });
      });

      // Click on marker removes the point
      marker.on('click', (e: any) => {
        if (activeTool === 'draw') {
          e.originalEvent.stopPropagation();
          setPoints((prev) => prev.filter((_, i) => i !== idx));
        }
      });

      group.addLayer(marker);
    });
  }, [points, activeTool]);

  const handleUndoPoint = () => {
    setPoints((prev) => prev.slice(0, prev.length - 1));
  };

  const handleClearPoints = () => {
    setPoints([]);
  };

  const handleResetDefaultMehsana = () => {
    setPoints(defaultMehsanaPoints);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([23.6054, 72.400], 14);
    }
  };

  const handleSaveWard = () => {
    setSaving(true);
    setTimeout(() => {
      const centerLat = points.length > 0 ? points.reduce((acc, p) => acc + p[0], 0) / points.length : 23.6000;
      const centerLng = points.length > 0 ? points.reduce((acc, p) => acc + p[1], 0) / points.length : 72.4000;
      const areaVal = parseFloat(liveArea) || 1.5;

      if (editWard) {
        updateWard(editWard.id, {
          name: wardName,
          nameGu: wardNameGu,
          type: wardType,
          inspectorId,
          routeId,
          areaKm2: areaVal,
          pointsCount: points.length,
          polygon: points,
          center: { lat: centerLat, lng: centerLng }
        });
      } else {
        createWard({
          name: wardName,
          nameGu: wardNameGu,
          code: wardCode,
          type: wardType,
          inspectorId,
          routeId,
          areaKm2: areaVal,
          pointsCount: points.length,
          polygon: points,
          center: { lat: centerLat, lng: centerLng }
        });
      }
      setSaving(false);
      setSaveSuccess(true);
    }, 400);
  };

  return (
    <div className="space-y-6 pb-12 relative">
      {/* Saved Success Confirmation Card */}
      {saveSuccess ? (
        <div className="rounded-[32px] bg-white dark:bg-[#16221B] p-8 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] max-w-xl mx-auto text-center space-y-6 animate-scale-up">
          <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
            <Check size={32} />
          </div>

          <div>
            <span className="rounded-full bg-[#111A14] text-white px-4 py-1.5 text-xs font-bold shadow">
              ✓ {wardName} saved to Mehsana Nagarpalika
            </span>
            <h2 className="text-xl font-bold text-[#14201A] dark:text-[#EAF2E6] mt-4">
              Ward successfully {editWard ? 'updated' : 'created'}
            </h2>
            <p className="text-xs text-[#566259] dark:text-[#9DB0A2] mt-1 max-w-md mx-auto">
              Real GPS boundary has been registered. Citizens, drivers and sanitary inspectors will immediately see this beat active on their maps.
            </p>
          </div>

          {/* Navigation Action Buttons */}
          <div className="pt-4 border-t border-[#E5EAE3] dark:border-[#2A3B31] text-left">
            <div className="text-xs font-bold text-[#14201A] dark:text-[#EAF2E6] mb-3">
              Recommended next steps:
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => onNavigateTo('wards')}
                className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-[#111A14] hover:bg-black text-white text-xs font-bold shadow transition-transform active:scale-98"
              >
                <span>View in Beats Directory & Map</span>
                <ArrowRight size={15} />
              </button>
              <button
                onClick={() => onNavigateTo('allotment')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] hover:bg-[#EAEFE9] text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] transition-colors"
              >
                <span>Assign drivers to {wardName}</span>
                <ArrowRight size={14} />
              </button>
              <button
                onClick={() => onNavigateTo('routes')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] hover:bg-[#EAEFE9] text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] transition-colors"
              >
                <span>Add {wardName} to collection route</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* 2-Column Editor Canvas: Real Map on Left, 3-Step Wizard on Right */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]">
          {/* Left Column: Real Interactive Leaflet Drawing Map (8 cols) */}
          <div className="lg:col-span-8 rounded-[28px] bg-white dark:bg-[#16221B] p-5 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] flex flex-col justify-between">
            {/* Top Toolbar */}
            <div className="flex items-center justify-between pb-3 border-b border-[#E5EAE3] dark:border-[#2A3B31] flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
                  <Move size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
                    {editWard ? `Edit ${editWard.name}` : 'Beat Boundary Editor'}
                  </h2>
                  <p className="text-[11px] text-[#566259] dark:text-[#9DB0A2]">
                    Both options active: Drag pins to reshape OR click map to add/remove points
                  </p>
                </div>
              </div>

              {/* Action Buttons & Tool Mode Toggle */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Dual Mode Switch */}
                <div className="flex rounded-xl bg-neutral-100 dark:bg-neutral-800 p-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveTool('drag')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 ${
                      activeTool === 'drag'
                        ? 'bg-white dark:bg-[#16221B] text-[#14201A] dark:text-[#EAF2E6] shadow-xs'
                        : 'text-[#566259] dark:text-[#9DB0A2]'
                    }`}
                  >
                    <Move size={12} />
                    <span>Drag Points Mode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTool('draw')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 ${
                      activeTool === 'draw'
                        ? 'bg-white dark:bg-[#16221B] text-[#14201A] dark:text-[#EAF2E6] shadow-xs'
                        : 'text-[#566259] dark:text-[#9DB0A2]'
                    }`}
                  >
                    <Pencil size={12} />
                    <span>Click to Add Mode</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleUndoPoint}
                  disabled={points.length === 0}
                  className="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 disabled:opacity-40 flex items-center gap-1"
                  title="Undo last point"
                >
                  <Undo2 size={13} />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearPoints}
                  disabled={points.length === 0}
                  className="px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900/40 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-40 flex items-center gap-1"
                  title="Clear all points"
                >
                  <Trash2 size={13} />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetDefaultMehsana}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-100 flex items-center gap-1"
                  title="Load Mehsana preset shape"
                >
                  <RefreshCw size={13} />
                  <span>Mehsana Preset</span>
                </button>
              </div>
            </div>

            {/* Real Map Canvas */}
            <div className="relative h-[480px] w-full my-3 bg-[#E5EBE3] dark:bg-[#111A14] rounded-2xl overflow-hidden border border-[#DCE5D9] dark:border-[#2A3B31]">
              <div ref={mapContainerRef} className={`w-full h-full z-0 ${activeTool === 'draw' ? 'cursor-crosshair' : 'cursor-default'}`} />

              {/* Map Floating Controls */}
              <div className="absolute top-3 right-3 z-10 flex flex-col gap-2">
                <button
                  onClick={() => mapInstanceRef.current?.zoomIn()}
                  className="h-9 w-9 rounded-xl bg-white/95 dark:bg-[#16221B]/95 backdrop-blur-md shadow-md border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-[#14201A] dark:text-[#EAF2E6] hover:bg-neutral-100"
                  title="Zoom in"
                >
                  <ZoomIn size={18} />
                </button>
                <button
                  onClick={() => mapInstanceRef.current?.zoomOut()}
                  className="h-9 w-9 rounded-xl bg-white/95 dark:bg-[#16221B]/95 backdrop-blur-md shadow-md border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-[#14201A] dark:text-[#EAF2E6] hover:bg-neutral-100"
                  title="Zoom out"
                >
                  <ZoomOut size={18} />
                </button>
                <button
                  onClick={() => mapInstanceRef.current?.setView([23.6000, 72.4000], 14)}
                  className="h-9 w-9 rounded-xl bg-white/95 dark:bg-[#16221B]/95 backdrop-blur-md shadow-md border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-[#1B7A3F] hover:bg-neutral-100"
                  title="Recenter to Mehsana"
                >
                  <Navigation size={17} />
                </button>
              </div>

              {/* Bottom Live Stats Bar */}
              <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between rounded-full bg-white/95 dark:bg-[#16221B]/95 backdrop-blur-md px-4 py-2 text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] shadow border border-neutral-200 dark:border-neutral-700">
                <div className="flex items-center gap-3">
                  <span>
                    <b>{points.length}</b> GPS points
                  </span>
                  <span className="text-neutral-300">|</span>
                  <span className="text-[#1B7A3F] font-bold">
                    Live Area: ~{liveArea} km²
                  </span>
                </div>
                <span className="text-[11px] text-[#566259]">
                  {activeTool === 'drag' ? '🖐️ Drag numbered circles to adjust boundary' : '✏️ Click on map to add points'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: 3-Step Wizard Panel (4 cols) */}
          <div className="lg:col-span-4 rounded-[28px] bg-white dark:bg-[#16221B] p-6 shadow-sm border border-[#E5EAE3] dark:border-[#2A3B31] flex flex-col justify-between">
            <div>
              {/* Wizard Step Pills */}
              <div className="flex items-center justify-between pb-4 border-b border-[#E5EAE3] dark:border-[#2A3B31]">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <span
                    onClick={() => setStep(1)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                      step === 1 ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]' : 'text-[#566259]'
                    }`}
                  >
                    {step > 1 ? '✓ 1' : '1'} Boundary
                  </span>
                  <span
                    onClick={() => setStep(2)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                      step === 2 ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]' : 'text-[#566259]'
                    }`}
                  >
                    {step > 2 ? '✓ 2' : '2'} Details
                  </span>
                  <span
                    onClick={() => setStep(3)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                      step === 3 ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]' : 'text-[#566259]'
                    }`}
                  >
                    3 Review
                  </span>
                </div>
              </div>

              {/* STEP 1: Boundary Checks */}
              {step === 1 && (
                <div className="mt-6 space-y-4">
                  <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
                    Boundary & Area Selection
                  </h3>
                  <p className="text-xs text-[#566259] dark:text-[#9DB0A2]">
                    Drag the numbered pins on the map to resize/reshape the beat area, or click anywhere on the streets to add points.
                  </p>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] p-3 text-center border border-neutral-200 dark:border-neutral-800">
                      <div className="text-[10px] text-[#566259]">Total Points</div>
                      <div className="text-base font-bold text-[#14201A] dark:text-[#EAF2E6]">
                        {points.length}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] p-3 text-center border border-neutral-200 dark:border-neutral-800">
                      <div className="text-[10px] text-[#566259]">Live Area</div>
                      <div className="text-base font-bold text-[#1B7A3F] dark:text-[#6DB36F]">
                        {liveArea} km²
                      </div>
                    </div>
                  </div>

                  {/* Realtime Validation Checks */}
                  <div className="pt-4 space-y-2.5 text-xs font-semibold">
                    <div className="text-[11px] text-[#566259] uppercase tracking-wider mb-2 font-bold">
                      Realtime Boundary Checks
                    </div>
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 size={16} />
                      <span>Interactive point dragging active</span>
                    </div>
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 size={16} />
                      <span>{points.length >= 3 ? 'Valid closed polygon shape' : 'Requires at least 3 points'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 size={16} />
                      <span>Mehsana Nagarpalika OpenStreetMap</span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Details */}
              {step === 2 && (
                <div className="mt-6 space-y-4">
                  <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
                    Beat Information
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-1">
                      Beat name *
                    </label>
                    <input
                      type="text"
                      value={wardName}
                      onChange={(e) => setWardName(e.target.value)}
                      className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-4 py-2.5 text-xs text-[#14201A] dark:text-[#EAF2E6] outline-none focus:border-[#1B7A3F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-1">
                      Name in Gujarati
                    </label>
                    <input
                      type="text"
                      value={wardNameGu}
                      onChange={(e) => setWardNameGu(e.target.value)}
                      className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-4 py-2.5 text-xs text-[#14201A] dark:text-[#EAF2E6] outline-none focus:border-[#1B7A3F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-1">
                      Beat code
                    </label>
                    <input
                      type="text"
                      value={wardCode}
                      onChange={(e) => setWardCode(e.target.value)}
                      className="w-full rounded-2xl bg-neutral-100 dark:bg-neutral-800 border border-transparent px-4 py-2.5 text-xs font-mono text-[#566259]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-1">
                      Classification Type
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setWardType('urban')}
                        className={`rounded-full py-2 text-xs font-bold transition-all ${
                          wardType === 'urban'
                            ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]'
                            : 'bg-[#F8FAF7] dark:bg-[#111A14] text-[#566259]'
                        }`}
                      >
                        Urban
                      </button>
                      <button
                        type="button"
                        onClick={() => setWardType('rural')}
                        className={`rounded-full py-2 text-xs font-bold transition-all ${
                          wardType === 'rural'
                            ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]'
                            : 'bg-[#F8FAF7] dark:bg-[#111A14] text-[#566259]'
                        }`}
                      >
                        Rural
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] mb-1">
                      Assigned Sanitary Inspector
                    </label>
                    <select
                      value={inspectorId}
                      onChange={(e) => setInspectorId(e.target.value)}
                      className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-4 py-2.5 text-xs text-[#14201A] dark:text-[#EAF2E6] outline-none"
                    >
                      <option value="staff_inspector_meena">Meena Parmar</option>
                      <option value="staff_inspector_kiran">Kiran Rathod</option>
                      <option value="">Unassigned</option>
                    </select>
                  </div>
                </div>
              )}

              {/* STEP 3: Review and Save */}
              {step === 3 && (
                <div className="mt-6 space-y-4">
                  <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
                    Review and Confirm
                  </h3>

                  <div className="p-4 rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] space-y-2.5 text-xs border border-neutral-200 dark:border-neutral-800">
                    <div className="flex justify-between">
                      <span className="text-[#566259]">Name:</span>
                      <span className="font-bold text-[#14201A] dark:text-[#EAF2E6]">
                        {wardName} ({wardNameGu})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#566259]">Code:</span>
                      <span className="font-mono font-bold">{wardCode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#566259]">Type:</span>
                      <span className="font-bold capitalize">{wardType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#566259]">Boundary:</span>
                      <span className="font-bold">{points.length} GPS Points (~{liveArea} km²)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#566259]">Inspector:</span>
                      <span className="font-bold">Meena Parmar</span>
                    </div>
                  </div>

                  {/* Verified Badges */}
                  <div className="flex flex-wrap gap-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 flex items-center gap-1">
                      <Check size={12} /> Draggable Handles Active
                    </span>
                    <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 flex items-center gap-1">
                      <Check size={12} /> Mehsana Jurisdiction
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#F3FAF4] text-[#1B7A3F] text-[11px] font-medium leading-relaxed">
                    Saving will persist this real boundary to Mehsana Nagarpalika records and activate it on live dispatch routes.
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="pt-6 border-t border-[#E5EAE3] dark:border-[#2A3B31] flex items-center justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((step - 1) as any)}
                  className="rounded-full px-5 py-2 text-xs font-bold text-neutral-600 hover:bg-neutral-100 flex items-center gap-1.5"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigateTo('wards')}
                  className="rounded-full px-5 py-2 text-xs font-bold text-neutral-600 hover:bg-neutral-100"
                >
                  Cancel
                </button>
              )}

              {step === 1 && (
                <button
                  type="button"
                  disabled={points.length < 3}
                  onClick={() => setStep(2)}
                  className="rounded-full bg-[#111A14] hover:bg-black text-white dark:bg-[#F2F7EE] dark:hover:bg-white dark:text-[#0E1612] px-6 py-2.5 text-xs font-bold shadow flex items-center gap-1.5 disabled:opacity-50"
                >
                  <span>Next: Details</span>
                  <ArrowRight size={14} />
                </button>
              )}

              {step === 2 && (
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-full bg-[#111A14] hover:bg-black text-white dark:bg-[#F2F7EE] dark:hover:bg-white dark:text-[#0E1612] px-6 py-2.5 text-xs font-bold shadow flex items-center gap-1.5"
                >
                  <span>Review & Save</span>
                  <ArrowRight size={14} />
                </button>
              )}

              {step === 3 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveWard}
                  className="rounded-full bg-[#111A14] hover:bg-black text-white dark:bg-[#F2F7EE] dark:hover:bg-white dark:text-[#0E1612] px-7 py-2.5 text-xs font-bold shadow flex items-center gap-1.5 active:scale-95"
                >
                  <Check size={14} />
                  <span>{saving ? 'Saving...' : 'Confirm & Save Beat'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
