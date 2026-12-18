import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../components/Sidebar';
import { Van, Driver, Ward } from '../types';
import {
  Search,
  Phone,
  MessageSquare,
  Route as RouteIcon,
  ArrowRight,
  X,
  SlidersHorizontal,
  ChevronDown,
  ChevronRight,
  Activity,
  Layers,
  MapPin,
  Compass,
  Copy,
  Check
} from 'lucide-react';

interface A15LiveMapProps {
  onNavigateTo: (screen: ScreenId, param?: any) => void;
}

export const A15_LiveMap: React.FC<A15LiveMapProps> = ({ onNavigateTo }) => {
  const { vans, drivers, wards, municipalWards, routes, isSimulating, toggleSimulation, lang } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'moving' | 'stopped' | 'offline'>('all');
  const [selectedRoute, setSelectedRoute] = useState('all');
  const [selectedParentWardId, setSelectedParentWardId] = useState<string>('all');
  const [showWardBoundaries, setShowWardBoundaries] = useState<boolean>(true);
  const [showBeatLabels, setShowBeatLabels] = useState<boolean>(true);

  // De-bloated: Vehicles drawer starts collapsed by default
  const [isVehiclesOpen, setIsVehiclesOpen] = useState(false);

  // Selected van for A16 Van Details Bubble (null by default to avoid covering the map)
  const [selectedVan, setSelectedVan] = useState<Van | null>(null);

  // Call modal state
  const [showCallModal, setShowCallModal] = useState(false);
  const [phoneCopied, setPhoneCopied] = useState(false);

  // Map Tile Style ('streets' | 'satellite')
  const [mapStyle, setMapStyle] = useState<'streets' | 'satellite'>('streets');

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const wardsLayerRef = useRef<L.LayerGroup | null>(null);
  const municipalWardsLayerRef = useRef<L.LayerGroup | null>(null);

  // Filtered vans based on search & status
  const filteredVans = vans.filter((v) => {
    if (statusFilter === 'moving') return v.status === 'on_shift' && (v.lastLocation?.speedKmph || 0) > 0;
    if (statusFilter === 'stopped') return v.status === 'idle' || (v.status === 'on_shift' && (v.lastLocation?.speedKmph || 0) === 0);
    if (statusFilter === 'offline') return v.status === 'offline';
    return true;
  }).filter((v) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return v.plateNo.toLowerCase().includes(q) || (v.driverName && v.driverName.toLowerCase().includes(q));
  });

  const getDriver = (driverId?: string) => {
    return drivers.find(d => d.id === driverId || d.name === driverId) || drivers[0];
  };

  const selectedDriver = selectedVan ? getDriver(selectedVan.driverId) : drivers[0];

  const movingCount = vans.filter(v => v.status === 'on_shift' && (v.lastLocation?.speedKmph || 0) > 0).length;
  const stoppedCount = vans.filter(v => v.status === 'idle' || (v.status === 'on_shift' && (v.lastLocation?.speedKmph || 0) === 0)).length;
  const offlineCount = vans.filter(v => v.status === 'offline').length;

  // Initialize Real Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return; // Prevent double initialization

    // Mehsana center coordinates: 23.6000° N, 72.4000° E
    const map = L.map(mapContainerRef.current, {
      center: [23.598, 72.396],
      zoom: 13,
      zoomControl: false // We will add custom styled zoom control
    });

    // Custom positioned zoom control on top-right
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Standard OpenStreetMap Tile Layer
    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    tileLayerRef.current = tileLayer;

    // Layer groups for municipal wards, locality beats, and markers
    municipalWardsLayerRef.current = L.layerGroup().addTo(map);
    wardsLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    setTimeout(() => map.invalidateSize(), 250);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Tile Style (Streets vs Satellite)
  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    const newUrl = mapStyle === 'satellite'
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution = mapStyle === 'satellite'
      ? '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
      : '&copy; OpenStreetMap contributors';

    const newLayer = L.tileLayer(newUrl, { maxZoom: 19, attribution }).addTo(mapInstanceRef.current);
    tileLayerRef.current = newLayer;
  }, [mapStyle]);

  // Render 13 Municipal Ward Boundaries + 30 Locality Beats (B1..B30) on the Map
  useEffect(() => {
    if (!mapInstanceRef.current || !wardsLayerRef.current || !municipalWardsLayerRef.current) return;
    municipalWardsLayerRef.current.clearLayers();
    wardsLayerRef.current.clearLayers();

    // 1. Render 13 Municipal Ward outer boundaries (matching uploaded Mehsana Ward Map)
    if (showWardBoundaries) {
      municipalWards.forEach((mw) => {
        if (!mw.polygon || mw.polygon.length < 3) return;
        const isFiltered = selectedParentWardId !== 'all' && selectedParentWardId !== mw.id;
        const wardPoly = L.polygon(mw.polygon as [number, number][], {
          color: mw.color || '#1B7A3F',
          weight: selectedParentWardId === mw.id ? 4 : 2.8,
          opacity: isFiltered ? 0.25 : 0.95,
          fillColor: mw.color || '#1B7A3F',
          fillOpacity: selectedParentWardId === mw.id ? 0.08 : 0.03,
        });

        wardPoly.bindTooltip(
          `<div style="font-weight:800;font-size:12px;color:#111A14;">${mw.name}</div>
           <div style="font-size:11px;color:#555;">Beats: ${mw.beatIds.join(', ')} · Houses: ${mw.households.toLocaleString()} · Area: ${mw.areaKm2} km²</div>`,
          { permanent: false, direction: 'top' }
        );
        wardPoly.on('click', () => {
          setSelectedParentWardId(mw.id);
          mapInstanceRef.current?.fitBounds(wardPoly.getBounds(), { padding: [45, 45] });
        });
        municipalWardsLayerRef.current?.addLayer(wardPoly);

        if (!isFiltered && mw.center) {
          const wardTag = L.divIcon({
            className: 'municipal-ward-tag',
            html: `<div style="
              background:${mw.color || '#1B7A3F'};
              color:#FFFFFF;
              font-size:10px;
              font-weight:800;
              padding:1px 6px;
              border-radius:999px;
              border:1.5px solid #fff;
              box-shadow:0 2px 5px rgba(0,0,0,0.3);
              transform:translate(-50%,-50%);
              white-space:nowrap;
            ">Ward ${mw.num}</div>`,
            iconSize: [0, 0],
          });
          municipalWardsLayerRef.current?.addLayer(L.marker([mw.center.lat, mw.center.lng], { icon: wardTag, interactive: false }));
        }
      });
    }

    // 2. Render each Locality Beat Polygon (B1..B30)
    const fallbackColors = ['#1B7A3F', '#2F6FDE', '#E87A17', '#7C3AED', '#0D9488', '#D97706'];
    const visibleBeats = selectedParentWardId === 'all'
      ? wards
      : wards.filter((w) => w.parentWardId === selectedParentWardId);

    visibleBeats.forEach((beat, index) => {
      const color = beat.color || fallbackColors[index % fallbackColors.length];
      const points = beat.polygon && beat.polygon.length > 2
        ? beat.polygon
        : [
            [beat.center.lat + 0.003, beat.center.lng - 0.003],
            [beat.center.lat + 0.003, beat.center.lng + 0.003],
            [beat.center.lat - 0.003, beat.center.lng + 0.003],
            [beat.center.lat - 0.003, beat.center.lng - 0.003]
          ];

      const assignedRoute = routes.find((r) => r.id === beat.routeId || r.wardIds.includes(beat.id));
      const assignedVan = vans.find((v) => v.routeId === assignedRoute?.id || v.plateNo === assignedRoute?.vanPlate);
      const assignedDriver = drivers.find((d) => d.wardIds.includes(beat.id)) || drivers.find((d) => d.id === assignedVan?.driverId);

      const polygon = L.polygon(points as [number, number][], {
        color: color,
        fillColor: color,
        fillOpacity: selectedParentWardId !== 'all' ? 0.24 : 0.14,
        weight: 1.6,
        dashArray: '4, 4'
      });

      polygon.bindTooltip(
        `<div style="font-weight: 800; font-size: 12px; color: #111A14;">${beat.name}</div>
         <div style="font-size: 11px; color: #374151; margin-top:2px;">${beat.parentWardName || 'Mehsana Ward'} · ${(beat.households || beat.pointsCount || 0).toLocaleString()} houses</div>
         <div style="font-size: 11px; color: #1B7A3F; font-weight:700; margin-top:2px;">Van: ${assignedVan?.plateNo || assignedRoute?.vanPlate || 'Unassigned'} · ${assignedDriver?.name || 'Inspector'}</div>`,
        { permanent: false, direction: 'center' }
      );

      polygon.on('click', () => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.fitBounds(polygon.getBounds(), { padding: [60, 60] });
        }
      });

      wardsLayerRef.current?.addLayer(polygon);

      if (showBeatLabels && beat.center) {
        const beatLabel = L.divIcon({
          className: 'beat-code-pill',
          html: `<div style="
            background: rgba(255,255,255,0.92);
            color: #111A14;
            border: 1.5px solid ${color};
            border-radius: 6px;
            padding: 1px 5px;
            font-size: 10px;
            font-weight: 800;
            box-shadow: 0 1px 4px rgba(0,0,0,0.2);
            transform: translate(-50%, -50%);
            white-space: nowrap;
            cursor: pointer;
          ">${beat.code}</div>`,
          iconSize: [0, 0],
        });
        const labelMarker = L.marker([beat.center.lat, beat.center.lng], { icon: beatLabel });
        labelMarker.on('click', () => {
          mapInstanceRef.current?.fitBounds(polygon.getBounds(), { padding: [60, 60] });
        });
        wardsLayerRef.current?.addLayer(labelMarker);
      }
    });
  }, [wards, municipalWards, routes, vans, drivers, selectedParentWardId, showWardBoundaries, showBeatLabels]);

  // Render Real Van Markers on the Map
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;
    markersLayerRef.current.clearLayers();

    filteredVans.forEach((v) => {
      const isSelected = selectedVan?.id === v.id;
      const isMoving = v.status === 'on_shift' && (v.lastLocation?.speedKmph || 0) > 0;
      const isOffline = v.status === 'offline';
      const color = isOffline ? '#D93025' : isMoving ? '#1B7A3F' : '#E8A317';

      // Fallback coordinates in Mehsana if lastLocation missing
      const lat = v.lastLocation?.lat || 23.6000;
      const lng = v.lastLocation?.lng || 72.4000;

      const customIcon = L.divIcon({
        className: 'custom-fleet-van-marker',
        html: `
          <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
            ${isSelected ? `<div style="position: absolute; width: 44px; height: 44px; border: 3px solid #111A14; border-radius: 50%; top: -6px; animation: pulse 1.5s infinite;"></div>` : ''}
            <div style="
              width: 34px;
              height: 34px;
              background-color: ${color};
              border: 3px solid #FFFFFF;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 10px rgba(0,0,0,0.35);
              transform: ${isSelected ? 'scale(1.15)' : 'scale(1)'};
              transition: transform 0.2s ease;
            ">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;">
                <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
                <path d="M15 18H9"/>
                <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.24-4.05a1 1 0 0 0-.78-.38H14v9.7"/>
                <circle cx="7" cy="18" r="2" fill="#FFFFFF"/>
                <circle cx="17" cy="18" r="2" fill="#FFFFFF"/>
              </svg>
            </div>
            <div style="
              background: #111A14;
              color: #FFF;
              font-size: 9.5px;
              font-weight: 700;
              padding: 1px 6px;
              border-radius: 12px;
              margin-top: 2px;
              white-space: nowrap;
              box-shadow: 0 2px 6px rgba(0,0,0,0.3);
            ">
              ${v.plateNo.slice(-7)}
            </div>
          </div>
        `,
        iconSize: [40, 52],
        iconAnchor: [20, 26]
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      marker.on('click', () => {
        setSelectedVan(v);
        mapInstanceRef.current?.panTo([lat, lng], { animate: true });
      });

      markersLayerRef.current?.addLayer(marker);
    });
  }, [filteredVans, selectedVan]);

  const handleFitMehsana = () => {
    setSelectedParentWardId('all');
    mapInstanceRef.current?.setView([23.598, 72.396], 13, { animate: true });
  };

  return (
    <div className="relative w-full h-[calc(100vh-140px)] min-h-[640px] rounded-[32px] overflow-hidden border border-[#E5EAE3] dark:border-[#2A3B31] shadow-sm bg-neutral-100">
      {/* Real Leaflet Map Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* TOP FLOATING SLIM TOOLBAR (Non-intrusive) */}
      <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2 max-w-[calc(100%-140px)]">
        {/* Vehicles Drawer Toggle Button */}
        <button
          onClick={() => setIsVehiclesOpen(!isVehiclesOpen)}
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-lg backdrop-blur-md transition-all ${
            isVehiclesOpen
              ? 'bg-[#111A14] text-white dark:bg-[#F2F7EE] dark:text-[#0E1612]'
              : 'bg-white/95 dark:bg-[#16221B]/95 text-[#14201A] dark:text-[#EAF2E6] hover:bg-neutral-50 border border-[#E5EAE3] dark:border-[#2A3B31]'
          }`}
        >
          <SlidersHorizontal size={14} />
          <span>Vehicles ({vans.length})</span>
          {isVehiclesOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>

        {/* Compact Quick Filter Chips */}
        <div className="flex items-center gap-1.5 rounded-full bg-white/95 dark:bg-[#16221B]/95 backdrop-blur-md p-1 shadow-lg border border-[#E5EAE3] dark:border-[#2A3B31] text-xs font-bold">
          <button
            onClick={() => setStatusFilter('all')}
            className={`rounded-full px-3 py-1 transition-colors ${
              statusFilter === 'all'
                ? 'bg-[#111A14] text-white dark:bg-white dark:text-[#111A14]'
                : 'text-[#566259] dark:text-[#9DB0A2] hover:text-black dark:hover:text-white'
            }`}
          >
            All {vans.length}
          </button>
          <button
            onClick={() => setStatusFilter(statusFilter === 'moving' ? 'all' : 'moving')}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
              statusFilter === 'moving'
                ? 'bg-[#1B7A3F] text-white'
                : 'text-[#1B7A3F] hover:bg-[#EAF5EC]'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Moving {movingCount}</span>
          </button>
          <button
            onClick={() => setStatusFilter(statusFilter === 'stopped' ? 'all' : 'stopped')}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
              statusFilter === 'stopped'
                ? 'bg-[#E8A317] text-white'
                : 'text-[#A66800] hover:bg-[#FFF8E6]'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-amber-500"></span>
            <span>Stopped {stoppedCount}</span>
          </button>
          <button
            onClick={() => setStatusFilter(statusFilter === 'offline' ? 'all' : 'offline')}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
              statusFilter === 'offline'
                ? 'bg-[#D93025] text-white'
                : 'text-red-600 hover:bg-red-50'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-red-500"></span>
            <span>Offline {offlineCount}</span>
          </button>
        </div>

        {/* Ward (1-13) & Beat (B1-B30) Layer Controls */}
        <div className="flex items-center gap-1.5 rounded-full bg-white/95 dark:bg-[#16221B]/95 backdrop-blur-md p-1 shadow-lg border border-[#E5EAE3] dark:border-[#2A3B31] text-xs font-bold">
          <select
            value={selectedParentWardId}
            onChange={(e) => {
              const wid = e.target.value;
              setSelectedParentWardId(wid);
              if (wid === 'all') {
                mapInstanceRef.current?.setView([23.598, 72.396], 13, { animate: true });
              } else {
                const mw = municipalWards.find((m) => m.id === wid);
                if (mw?.polygon?.length && mapInstanceRef.current) {
                  mapInstanceRef.current.fitBounds(mw.polygon as [number, number][], { padding: [45, 45] });
                }
              }
            }}
            className="rounded-full bg-transparent px-2.5 py-1 text-xs font-bold text-[#14201A] dark:text-[#EAF2E6] focus:outline-none cursor-pointer"
          >
            <option value="all">All {municipalWards.length} Wards ({wards.length} Beats)</option>
            {municipalWards.map((mw) => (
              <option key={mw.id} value={mw.id}>
                Ward {mw.num} ({mw.beatIds.join(', ')})
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowWardBoundaries((v) => !v)}
            className={`rounded-full px-2.5 py-1 transition-colors ${
              showWardBoundaries ? 'bg-[#1B7A3F] text-white' : 'text-[#566259] hover:bg-neutral-100'
            }`}
          >
            Wards
          </button>
          <button
            onClick={() => setShowBeatLabels((v) => !v)}
            className={`rounded-full px-2.5 py-1 transition-colors ${
              showBeatLabels ? 'bg-[#111A14] text-white' : 'text-[#566259] hover:bg-neutral-100'
            }`}
          >
            Beats (B1–B{wards.length})
          </button>
        </div>
      </div>

      {/* TOP RIGHT: Real Map View Options (Fit Mehsana & Satellite Toggle) */}
      <div className="absolute top-4 right-16 z-10 flex items-center gap-1.5 rounded-full bg-white/95 dark:bg-[#16221B]/95 backdrop-blur-md p-1 shadow-lg border border-[#E5EAE3] dark:border-[#2A3B31]">
        <button
          onClick={handleFitMehsana}
          title="Center Mehsana Map"
          className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-[#14201A] dark:text-[#EAF2E6] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
        >
          <Compass size={14} className="text-[#1B7A3F]" />
          <span>Mehsana</span>
        </button>

        <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-700" />

        <button
          onClick={() => setMapStyle(mapStyle === 'streets' ? 'satellite' : 'streets')}
          title="Toggle Street / Satellite Map"
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
            mapStyle === 'satellite'
              ? 'bg-[#111A14] text-white dark:bg-white dark:text-[#111A14]'
              : 'text-[#566259] hover:text-black dark:hover:text-white'
          }`}
        >
          <Layers size={13} />
          <span>{mapStyle === 'satellite' ? 'Satellite' : 'Street'}</span>
        </button>
      </div>

      {/* SLIDE-OUT VEHICLES FILTER DRAWER */}
      {isVehiclesOpen && (
        <div className="absolute top-16 left-4 z-20 w-80 max-h-[calc(100%-80px)] rounded-3xl bg-white/98 dark:bg-[#16221B]/98 backdrop-blur-md p-5 shadow-2xl border border-[#E5EAE3] dark:border-[#2A3B31] flex flex-col animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6] flex items-center gap-2">
              <span>Filter & Search</span>
              <span className="text-xs font-normal text-[#566259]">({filteredVans.length} vans)</span>
            </h3>
            <button
              onClick={() => setIsVehiclesOpen(false)}
              className="p-1 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          {/* Search bar */}
          <div className="flex items-center gap-2 rounded-full bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-3.5 py-2 text-xs text-[#566259] mb-3">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search plate or driver..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent outline-none text-xs text-[#14201A] dark:text-[#EAF2E6]"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-neutral-400 hover:text-neutral-600">
                <X size={12} />
              </button>
            )}
          </div>

          {/* Route Filter Dropdown */}
          <div className="mb-3">
            <label className="block text-[11px] font-semibold text-[#566259] mb-1">Route Sector</label>
            <select
              value={selectedRoute}
              onChange={(e) => setSelectedRoute(e.target.value)}
              className="w-full rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] px-3.5 py-2 text-xs font-semibold text-[#14201A] dark:text-[#EAF2E6] outline-none"
            >
              <option value="all">All routes</option>
              <option value="east">East route (Beat 4, 5)</option>
              <option value="west">West route (Beat 6, 7)</option>
              <option value="north">North route (Beat 8)</option>
            </select>
          </div>

          {/* Scrollable List of Vans */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-72">
            {filteredVans.length === 0 ? (
              <div className="text-center py-6 text-xs text-neutral-400">
                No matching vans found
              </div>
            ) : (
              filteredVans.map((v) => {
                const isSelected = selectedVan?.id === v.id;
                return (
                  <div
                    key={v.id}
                    onClick={() => {
                      setSelectedVan(v);
                      if (v.lastLocation?.lat && v.lastLocation?.lng) {
                        mapInstanceRef.current?.setView([v.lastLocation.lat, v.lastLocation.lng], 16, { animate: true });
                      }
                    }}
                    className={`cursor-pointer p-3 rounded-2xl border transition-all ${
                      isSelected
                        ? 'bg-[#111A14] text-white border-[#111A14] dark:bg-[#F2F7EE] dark:text-[#0E1612]'
                        : 'bg-[#F8FAF7] dark:bg-[#111A14] border-[#E5EAE3] dark:border-[#2A3B31] hover:bg-[#EAEFE9]'
                    }`}
                  >
                    <div className="flex justify-between items-center text-xs font-bold">
                      <span>{v.plateNo}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        v.status === 'on_shift'
                          ? 'bg-emerald-100 text-emerald-800'
                          : v.status === 'offline'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {v.status === 'on_shift' ? 'Moving' : v.status === 'offline' ? 'Offline' : 'Stopped'}
                      </span>
                    </div>
                    <div className="text-[11px] opacity-80 mt-1 flex justify-between">
                      <span>{v.driverName}</span>
                      <span>{v.lastLocation?.speedKmph || 0} km/h</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SLIDE-OVER VAN & DRIVER DETAILS (Only Shown When A Van Is Selected) */}
      {selectedVan && (
        <div className="absolute top-16 right-4 z-20 w-84 sm:w-92 max-w-[calc(100vw-32px)] rounded-3xl bg-white/98 dark:bg-[#16221B]/98 backdrop-blur-md p-5 shadow-2xl border border-[#E5EAE3] dark:border-[#2A3B31] animate-slide-left">
          {/* Header */}
          <div className="flex items-start justify-between pb-3 border-b border-[#E5EAE3] dark:border-[#2A3B31]">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-[#1B7A3F] text-white font-bold text-sm flex items-center justify-center shrink-0">
                {selectedDriver?.name?.slice(0, 2).toUpperCase() || 'RB'}
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#14201A] dark:text-[#EAF2E6] truncate">
                  {selectedDriver?.name || 'Ramesh Bhai'}
                </h4>
                <div className="text-[11px] text-[#566259] dark:text-[#9DB0A2] truncate">
                  {selectedDriver?.driverId || 'GJ-0042'} · {selectedDriver?.phone || '+91 98251 04200'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="rounded-full bg-[#EAF5EC] text-[#1B7A3F] px-2 py-0.5 text-[10px] font-bold">
                ✓ {selectedVan.lastLocation?.speedKmph || 18} km/h
              </span>
              <button
                onClick={() => setSelectedVan(null)}
                className="p-1 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                title="Close details (view full map)"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Van Plate & Route */}
          <div className="py-2.5 text-xs">
            <div className="font-mono font-bold text-[#14201A] dark:text-[#EAF2E6]">
              {selectedVan.plateNo} <span className="font-sans font-normal text-[#566259]">• {selectedVan.type || 'Tata Ace'}</span>
            </div>
            <div className="text-[11px] text-[#566259] mt-0.5">
              East route · started 07:28
            </div>
          </div>

          {/* Wards progress */}
          <div className="py-2 text-xs">
            <div className="flex justify-between font-bold text-[#14201A] dark:text-[#EAF2E6] mb-1">
              <span>Beats done: 4 of 9</span>
              <span>44%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F3F6F2] dark:bg-[#1E2D24] overflow-hidden mb-2">
              <div className="h-full bg-[#1B7A3F] rounded-full" style={{ width: '44%' }} />
            </div>

            <div className="flex flex-wrap gap-1">
              <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5">
                ✓ Beat 4
              </span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5">
                ✓ Beat 5
              </span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5">
                ✓ Beat 6
              </span>
            </div>
          </div>

          {/* 4 Stat Boxes (Speed, Battery, Updated, GPS) */}
          <div className="grid grid-cols-4 gap-1.5 py-2 text-center">
            <div className="rounded-xl bg-[#F8FAF7] dark:bg-[#111A14] p-1.5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-[9px] text-[#566259]">Speed</div>
              <div className="text-xs font-bold text-[#14201A] dark:text-[#EAF2E6]">
                {selectedVan.lastLocation?.speedKmph || 18} km/h
              </div>
            </div>
            <div className="rounded-xl bg-[#F8FAF7] dark:bg-[#111A14] p-1.5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-[9px] text-[#566259]">Battery</div>
              <div className="text-xs font-bold text-[#14201A] dark:text-[#EAF2E6]">
                {selectedVan.batteryPct}%
              </div>
            </div>
            <div className="rounded-xl bg-[#F8FAF7] dark:bg-[#111A14] p-1.5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-[9px] text-[#566259]">Updated</div>
              <div className="text-xs font-bold text-[#14201A] dark:text-[#EAF2E6]">
                8s ago
              </div>
            </div>
            <div className="rounded-xl bg-[#F8FAF7] dark:bg-[#111A14] p-1.5 border border-[#E5EAE3] dark:border-[#2A3B31]">
              <div className="text-[9px] text-[#566259]">GPS</div>
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Good
              </div>
            </div>
          </div>

          {/* Action Buttons: Call, Message, Trail */}
          <div className="grid grid-cols-3 gap-1.5 mt-2">
            <button
              type="button"
              onClick={() => {
                setShowCallModal(true);
                setPhoneCopied(false);
              }}
              className="flex items-center justify-center gap-1 rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111A14] py-1.5 text-xs font-bold text-[#14201A] dark:text-[#EAF2E6] hover:bg-neutral-50 active:scale-95 transition-all"
            >
              <Phone size={12} className="text-[#1B7A3F]" />
              <span>Call</span>
            </button>
            <button
              onClick={() => onNavigateTo('notices')}
              className="flex items-center justify-center gap-1 rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111A14] py-1.5 text-xs font-bold text-[#14201A] dark:text-[#EAF2E6] hover:bg-neutral-50"
            >
              <MessageSquare size={12} />
              <span>Message</span>
            </button>
            <button
              onClick={() => onNavigateTo('tripReplay')}
              className="flex items-center justify-center gap-1 rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111A14] py-1.5 text-xs font-bold text-[#14201A] dark:text-[#EAF2E6] hover:bg-neutral-50"
            >
              <RouteIcon size={12} />
              <span>Trail</span>
            </button>
          </div>

          {/* Full Driver & Van Details Button */}
          <button
            onClick={() => onNavigateTo('driverProfile', selectedDriver)}
            className="w-full mt-2.5 rounded-full bg-[#111A14] hover:bg-black text-white dark:bg-[#F2F7EE] dark:text-[#0E1612] py-2 text-xs font-bold shadow flex items-center justify-center gap-1.5 active:scale-98 transition-all"
          >
            <span>Open driver and van details</span>
            <ArrowRight size={13} />
          </button>
        </div>
      )}

      {/* Driver Contact & Call Modal */}
      {showCallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-[24px] bg-white dark:bg-[#16221B] border border-[#E5EAE3] dark:border-[#2A3B31] shadow-2xl overflow-hidden p-5 space-y-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-[#1B7A3F] dark:text-[#6DB36F] flex items-center justify-center">
                  <Phone size={16} />
                </div>
                <h3 className="text-sm font-bold text-[#14201A] dark:text-[#EAF2E6]">
                  Driver Contact Details
                </h3>
              </div>
              <button
                onClick={() => {
                  setShowCallModal(false);
                  setPhoneCopied(false);
                }}
                className="p-1 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Driver summary card */}
            <div className="p-3.5 rounded-2xl bg-[#F8FAF7] dark:bg-[#111A14] border border-[#E5EAE3] dark:border-[#2A3B31] flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-[#1B7A3F] text-white font-bold text-base flex items-center justify-center shrink-0">
                {(selectedDriver?.name || 'RB').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-[#14201A] dark:text-[#EAF2E6] truncate">
                  {selectedDriver?.name || 'Ramesh Bhai'}
                </div>
                <div className="text-xs text-[#566259] dark:text-[#9DB0A2]">
                  ID: <span className="font-mono font-bold text-[#1B7A3F] dark:text-[#6DB36F]">{selectedDriver?.driverId || 'GJ-0042'}</span> · {selectedVan?.plateNo || 'GJ-02-AB-1234'}
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                  ● On Duty · Van Speed: {selectedVan?.lastLocation?.speedKmph || 18} km/h
                </div>
              </div>
            </div>

            {/* Phone Number Display Box */}
            <div className="p-3.5 rounded-2xl bg-[#EAF5EC] dark:bg-[#162B1D] border border-emerald-300 dark:border-emerald-800">
              <div className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 dark:text-emerald-300">
                Driver Phone Number
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-xl font-bold font-mono tracking-wide text-[#14201A] dark:text-[#EAF2E6]">
                  {selectedDriver?.phone || '+91 98251 04200'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(selectedDriver?.phone || '+91 98251 04200');
                    setPhoneCopied(true);
                    setTimeout(() => setPhoneCopied(false), 2500);
                  }}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
                    phoneCopied
                      ? 'bg-[#1B7A3F] text-white'
                      : 'bg-white dark:bg-[#111A14] text-[#1B7A3F] dark:text-[#6DB36F] border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                  }`}
                  title="Copy Phone Number"
                >
                  {phoneCopied ? (
                    <>
                      <Check size={14} />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Emergency Phone if available */}
            {selectedDriver?.emergencyContact && (
              <div className="text-[11px] text-[#566259] dark:text-[#9DB0A2] px-1">
                Emergency: {selectedDriver.emergencyContact.name} ({selectedDriver.emergencyContact.phone})
              </div>
            )}

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href={`tel:${(selectedDriver?.phone || '+919825104200').replace(/\s+/g, '')}`}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1B7A3F] hover:bg-[#145d30] text-white py-2.5 text-xs font-bold shadow transition-colors active:scale-95"
              >
                <Phone size={14} />
                <span>Call Now</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setShowCallModal(false);
                  setPhoneCopied(false);
                }}
                className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111A14] py-2.5 text-xs font-bold text-[#14201A] dark:text-[#EAF2E6] hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM RIGHT: Simulation Pill */}
      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
        <button
          onClick={toggleSimulation}
          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold shadow-lg transition-all ${
            isSimulating
              ? 'bg-emerald-600 text-white'
              : 'bg-white/95 dark:bg-[#16221B]/95 text-[#14201A] dark:text-[#EAF2E6] border border-[#E5EAE3] dark:border-[#2A3B31]'
          }`}
        >
          <Activity size={13} className={isSimulating ? 'animate-pulse' : ''} />
          <span>{isSimulating ? 'Simulating GPS' : 'Simulate GPS'}</span>
        </button>
      </div>

      {/* MAP HINT PILL BOTTOM LEFT */}
      <div className="absolute bottom-4 left-4 z-10 hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-[#566259] dark:text-[#9DB0A2] bg-white/90 dark:bg-black/60 backdrop-blur-sm px-3.5 py-1.5 rounded-full shadow pointer-events-none">
        <MapPin size={12} className="text-[#1B7A3F]" />
        <span>Real OpenStreetMap · Mehsana Nagarpalika · Click van or beat polygon</span>
      </div>
    </div>
  );
};