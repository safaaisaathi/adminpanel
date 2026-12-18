import mehsanaData from '../data/mehsana_mock_data.json';
import {
  MunicipalWard,
  Ward,
  Van,
  Driver,
  Staff,
  Complaint,
  AttendanceRecord,
  AlertItem,
  AuditLogEntry,
  SettingsConfig,
  Route,
  Trip,
  Rating,
  Notice,
  PostPickupVerification,
  BulkWasteBooking,
  ServiceRating,
  ExtraVanRequest,
  CleanlinessDrive,
  DailyQuote,
  SocietyViolationEscalation,
  PerformanceMetrics30Days,
} from '../types';

export const MEHSANA_DATA = mehsanaData;

const toBeatLabel = (s: string) =>
  s.replace(/\bWards\b/g, 'Beats').replace(/\bWard\b/g, 'Beat').replace(/વોર્ડ/g, 'બીટ');

// 0. MUNICIPAL WARDS (13 Mehsana Municipal Wards W01-W13)
export const SEED_MUNICIPAL_WARDS: MunicipalWard[] = (
  (mehsanaData as any).municipalWards || []
).map((mw: any) => ({
  id: mw.id,
  num: mw.num,
  name: mw.name,
  nameGu: mw.nameGu,
  color: mw.color,
  center: mw.center,
  areaKm2: mw.areaKm2,
  households: mw.households,
  population: mw.population,
  pinCode: mw.pinCode,
  beatIds: mw.beatIds,
  polygon: mw.polygon.map((pt: number[]) => [pt[0], pt[1]] as [number, number]),
}));

// 1. BEATS (30 Locality Beats B1-B30 inside the 13 Mehsana Wards)
export const SEED_WARDS: Ward[] = mehsanaData.wards.map((w: any) => ({
  id: w.id,
  name: w.name,
  nameGu: w.nameGu,
  code: w.code,
  type: w.type as 'urban' | 'rural',
  parentWardId: w.parentWardId,
  parentWardNum: w.parentWardNum,
  parentWardName: w.parentWardName,
  locality: w.locality,
  color: w.color,
  center: w.center,
  radiusM: w.radiusM,
  routeId: w.routeId,
  inspectorId: w.inspectorId,
  escalationTo: w.escalationTo,
  areaKm2: w.areaKm2,
  pointsCount: w.households,
  households: w.households,
  population: w.population,
  pinCode: w.pinCode,
  talukaId: w.talukaId,
  inspectorName: toBeatLabel(w.inspectorName),
  inspectorPhone: w.inspectorPhone,
  escalationName: w.escalationName,
  escalationPhone: w.escalationPhone,
  housingType: w.housingType || (w.type === 'rural' ? 'colonies' : 'mixed'),
  polygon: w.polygon.map((pt: number[]) => [pt[0], pt[1]] as [number, number]),
  createdDate: '18 Dec 2026',
  createdBy: 'Mehsana Nagarpalika GIS',
  history: [
    { date: '18 Dec 2026', action: `Mapped inside ${w.parentWardName || 'Mehsana Ward'} (v3.0.0)`, user: 'Smt. Hetalben Patel' },
  ],
}));



// 2. ROUTES (RT-MHS-01, RT-MHS-02, RT-MHS-BULK)
export const SEED_ROUTES: Route[] = mehsanaData.routes.map((r) => ({
  id: r.id,
  name: r.name,
  wardIds: r.wardIds,
  scheduledStartTime: r.scheduledStartTime,
  vanId: r.vanId,
  vanPlate: r.vanPlate,
  driverId: r.driverId,
  totalDistanceKm: r.totalDistanceKm,
  estimatedDuration: r.estimatedDuration,
  waypoints: r.waypoints,
}));

// 3. VANS (GJ-02-GV-2401, GJ-02-GV-2402, GJ-02-BW-2403)
export const SEED_VANS: Van[] = mehsanaData.vans.map((v) => ({
  id: v.id,
  plateNo: v.plateNo,
  routeId: v.routeId,
  status: v.status as Van['status'],
  lastLocation: v.lastLocation,
  currentTripId: v.currentTripId,
  batteryPct: v.batteryPct,
  type: v.vanType === 'bulk_waste_dumper' ? 'Heavy Hydraulic Dumper' : 'Tata Ace Tipper',
  capacity: `${v.capacityKg} kg`,
  capacityKg: v.capacityKg,
  currentLoadKg: v.currentLoadKg,
  driverId: v.driverId,
  driverName: v.driverName,
  driverPhone: v.driverPhone,
  insuranceExpiry: '2027-08-15',
  pucExpiry: '2027-03-30',
}));

// 4. DRIVERS (DRV-MHS-01..03)
export const SEED_DRIVERS: Driver[] = mehsanaData.drivers.map((d) => {
  const route = mehsanaData.routes.find((r) => r.id === d.assignedRouteId);
  const van = mehsanaData.vans.find((v) => v.id === d.assignedVanId);
  return {
    id: d.id,
    driverId: d.id,
    name: d.name,
    phone: d.phone,
    dob: '1989-05-14',
    address: 'Mehsana Nagarpalika Staff Quarters, Mehsana 384001',
    emergencyContact: {
      name: 'Family Contact',
      phone: '+91 98252 00099',
    },
    licenceNumber: d.licenseNo,
    licenceClass: 'LMV-TR / HMV',
    licenceIssued: '2019-04-10',
    licenceValidUntil: '2029-04-09',
    vanId: d.assignedVanId,
    vanPlate: van?.plateNo,
    assignedVanId: d.assignedVanId,
    assignedRouteId: d.assignedRouteId,
    wardIds: route?.wardIds || [],
    shiftStart: d.shiftStart,
    shiftEnd: d.assignedVanId === 'VAN-BULK-01' ? '17:00' : '13:30',
    status: d.shiftStatus as Driver['status'],
    shiftProgressPct: d.id === 'DRV-MHS-01' ? 72 : d.id === 'DRV-MHS-02' ? 65 : 54,
    photoUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(d.name)}&background=1B7A3F&color=fff&bold=true`,
    joinedDate: '2022-01-15',
    oneTimePin: d.pin,
    rating: d.rating,
    tripsCompleted30d: d.tripsCompleted30d,
    recentShifts: [
      {
        date: '16 Dec 2026',
        vanPlate: van?.plateNo || 'GJ-02-GV-2401',
        started: d.shiftStart,
        ended: 'Active',
        wardsDone: `${Math.max(1, (route?.wardIds.length || 4) - 1)} of ${route?.wardIds.length || 4}`,
        status: 'on_time',
      },
      {
        date: '15 Dec 2026',
        vanPlate: van?.plateNo || 'GJ-02-GV-2401',
        started: d.shiftStart,
        ended: d.id === 'DRV-MHS-02' ? '08:42' : '11:45',
        wardsDone: `${route?.wardIds.length || 4} of ${route?.wardIds.length || 4}`,
        status: 'on_time',
      },
    ],
  };
});

// 5. STAFF (Inspectors, Chief Officer, TDO, DDO + Super-Admin Developer Tier)
export const SEED_STAFF: Staff[] = [
  ...mehsanaData.staff.map((s) => ({
    id: s.id,
    authUid: s.authUid,
    name: s.name,
    role: s.role as Staff['role'],
    wardIds: s.wardIds,
    talukaId: s.talukaId,
    phone: s.phone,
    jurisdiction:
      s.role === 'ddo'
        ? 'Mehsana District (All 13 Wards · B1–B30)'
        : s.role === 'chief_officer'
        ? 'Mehsana Nagarpalika (Urban Beats)'
        : s.role === 'tdo'
        ? 'Mehsana Taluka Belt (Rural Beats)'
        : `Beats ${s.wardIds.join(', ')}`,
    lastActive: 'Just now',
    active: true,
  })),
  {
    id: 'STF-DEV-01',
    authUid: 'uid_mhs_superadmin_01',
    name: 'Safai Sathi Core Engineering (Super-Admin)',
    role: 'super_admin',
    wardIds: mehsanaData.wards.map((w: any) => w.id),
    talukaId: 'mehsana_district',
    phone: '+91 98252 99999',
    jurisdiction: 'Platform Super-Admin & DevOps Tier',
    lastActive: 'Online',
    active: true,
  },
];

// 6. COMPLAINTS (MHS-... tickets synced 1:1)
export const SEED_COMPLAINTS: Complaint[] = mehsanaData.complaints.map((c) => ({
  id: c.id,
  ticketId: c.ticketId,
  deviceId: c.deviceId,
  reportedBy: c.reportedBy as 'citizen' | 'driver',
  driverId: (c as any).driverId,
  category: c.category as Complaint['category'],
  photoUrl: c.photoUrl,
  location: c.location,
  wardId: c.wardId,
  address: c.address,
  createdAt: c.createdAt,
  status: c.status as Complaint['status'],
  assignedTo: c.assignedTo,
  assignedToName: c.assignedName,
  assignedName: c.assignedName,
  assignedPhone: c.assignedPhone,
  escalationLevel: c.escalationLevel as Complaint['escalationLevel'],
  resolvedPhotoUrl: (c as any).resolvedPhotoUrl,
  resolvedAt: (c as any).resolvedAt,
  note: c.note,
  citizenDeviceId: c.deviceId,
  citizenVerifiedStatus: (c as any).citizenVerifiedStatus,
  citizenRejectReason: (c as any).citizenRejectReason,
  workerName: (c as any).workerName,
  adminResolvedNote: (c as any).adminResolvedNote,
  timeline: {
    receivedAt: c.createdAt,
    assignedAt: (c as any).assignedAt,
    resolvedAt: (c as any).resolvedAt,
  },
}));

// 7. ATTENDANCE (Synced with Mehsana Drivers & Vans)
export const SEED_ATTENDANCE: AttendanceRecord[] = [
  {
    id: 'att_mhs_01',
    driverId: 'DRV-MHS-01',
    driverName: 'Maheshbhai R. Patel',
    driverCode: 'DRV-MHS-01',
    vanPlate: 'GJ-02-GV-2401',
    scheduled: '07:00 AM',
    started: '07:02 AM',
    ended: 'Active',
    wardsDone: '3 of 4',
    status: 'on_time',
    date: 'today',
    tripId: 'TRIP-MHS-20261216-01',
  },
  {
    id: 'att_mhs_02',
    driverId: 'DRV-MHS-02',
    driverName: 'Sureshbhai K. Thakor',
    driverCode: 'DRV-MHS-02',
    vanPlate: 'GJ-02-GV-2402',
    scheduled: '07:30 AM',
    started: '07:31 AM',
    ended: 'Active',
    wardsDone: '3 of 4',
    status: 'on_time',
    date: 'today',
    tripId: 'TRIP-MHS-20261216-02',
  },
  {
    id: 'att_mhs_03',
    driverId: 'DRV-MHS-03',
    driverName: 'Bhaveshbhai N. Rabari',
    driverCode: 'DRV-MHS-03',
    vanPlate: 'GJ-02-BW-2403',
    scheduled: '08:00 AM',
    started: '07:58 AM',
    ended: 'Active',
    wardsDone: 'On-Demand Bulk',
    status: 'on_time',
    date: 'today',
    tripId: 'TRIP-MHS-20261216-BLK',
  },
];

// 8. ALERTS (Mehsana Operational & Early-Completion Alerts)
export const SEED_ALERTS: AlertItem[] = [
  {
    id: 'alt_mhs_01',
    severity: 'critical',
    title: 'Citizen "No" Pickup Flag — Beat B2 - Nagalpur (Ward 1)',
    detail: 'Resident DEV-MHS-1012 reported missed_by_van behind Nagalpur circle (VAN-01 / DRV-MHS-01).',
    timeAgo: '14m ago',
    timestamp: '2026-12-16T09:01:00+05:30',
    driverPhone: '+91 98254 10001',
    vanId: 'VAN-01',
    wardId: 'B2',
    acknowledged: false,
  },
  {
    id: 'alt_mhs_02',
    severity: 'warning',
    title: 'Early Route Completion Flag — DRV-MHS-02',
    detail: 'RT-MHS-02 completed 48 mins ahead of 2h 05m baseline on 15 Dec. Virtual audit recommended.',
    timeAgo: '32m ago',
    timestamp: '2026-12-16T08:43:00+05:30',
    driverPhone: '+91 98254 10002',
    vanId: 'VAN-02',
    wardId: 'B23',
    acknowledged: false,
  },
  {
    id: 'alt_mhs_03',
    severity: 'warning',
    title: 'Reopened Grievance — MHS-20261211-0005 (Toranwali Chowk)',
    detail: 'Citizen rejected resolution on Beat B25 (Ward 11) inner lane; escalated to Level 1 (Chief Officer).',
    timeAgo: '1h ago',
    timestamp: '2026-12-16T08:15:00+05:30',
    wardId: 'B25',
    complaintId: 'CMP-MHS-0005',
    acknowledged: false,
  },
];

// 9. AUDIT LOGS
export const SEED_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud_mhs_01',
    time: '09:10 AM',
    user: { name: 'Smt. Hetalben Patel', role: 'chief_officer', initials: 'HP' },
    role: 'chief_officer',
    action: 'Assigned Bulk Tipper VAN-BULK-01 (GJ-02-BW-2403)',
    target: 'Booking MHS-BLK-20261216-101',
    device: 'Chrome, Mehsana Nagarpalika',
  },
  {
    id: 'aud_mhs_02',
    time: '08:12 AM',
    user: { name: 'Kiranbhai Prajapati', role: 'inspector', initials: 'KP' },
    role: 'inspector',
    action: 'Submitted drainage resolution proof',
    target: 'MHS-20261215-0002 (T.B. Road)',
    device: 'Safari, Mehsana',
  },
  {
    id: 'aud_mhs_03',
    time: '07:20 AM',
    user: { name: 'Rameshbhai Chaudhri', role: 'inspector', initials: 'RC' },
    role: 'inspector',
    action: 'Published Modhera Road diversion notice',
    target: 'Beat B17 - ONGC Colony (Ward 7)',
    device: 'Chrome, Mehsana',
  },
];

// 10. SETTINGS
export const SEED_SETTINGS: SettingsConfig = {
  escalationL1Hours: 24,
  escalationL2Hours: 48,
  resolveTargetHours: 24,
  categories: {
    garbageDump: { targetHours: 12, notifyInspector: true },
    openGutter: { targetHours: 24, notifyInspector: true },
    missedCollection: { targetHours: 6, notifyInspector: true },
    other: { targetHours: 48, notifyInspector: true },
  },
  alerts: {
    vanOffline10m: true,
    lateStart15m: true,
    vanLeavesArea: true,
    docExpiring30d: true,
    threeMissedReports: true,
  },
};

// 11. TRIPS (Built from Mehsana Routes & Waypoints)
export const SEED_TRIPS: Trip[] = mehsanaData.routes.map((r, idx) => ({
  id: mehsanaData.vans[idx]?.currentTripId || `TRIP-MHS-20261216-0${idx + 1}`,
  vanId: r.vanId,
  routeId: r.id,
  driverId: r.driverId,
  driverName: mehsanaData.drivers.find((d) => d.id === r.driverId)?.name,
  date: '2026-12-16',
  startedAt: r.scheduledStartTime,
  endedAt: idx === 1 ? '08:42' : undefined,
  wardsDone: r.wardIds.slice(0, Math.max(1, r.wardIds.length - 1)).map((wId, wIdx) => ({
    wardId: wId,
    doneAt: `0${7 + Math.floor(wIdx / 2)}:${15 + (wIdx % 2) * 25}`,
    flagged: idx === 1 && wId === 'B14',
  })),
  alertedWardIds: idx === 0 ? ['B2'] : [],
  gpsTrail: r.waypoints.map((wp, wpIdx) => ({
    lat: wp.lat,
    lng: wp.lng,
    t: `0${7 + Math.floor(wpIdx / 3)}:${String((wpIdx * 12) % 60).padStart(2, '0')}`,
    isStop: wpIdx % 2 === 1,
    stopDurationMin: wpIdx % 2 === 1 ? 6 : 0,
    isFlagged: idx === 1 && wpIdx === 3,
    flagReason: idx === 1 && wpIdx === 3 ? 'Completed 48 min earlier than baseline' : undefined,
  })),
  mockLocationDetected: false,
  distanceKm: r.totalDistanceKm,
  duration: idx === 1 ? '1 h 12 min (Early)' : r.estimatedDuration,
  stopsCount: r.waypoints.length,
  flaggedCount: idx === 1 ? 1 : 0,
  flaggedReason: idx === 1 ? 'Early completion vs 2h 05m baseline' : undefined,
}));

// 12. NOTICES (Synced from mehsana_mock_data.json)
export const SEED_NOTICES: Notice[] = mehsanaData.notices.map((n) => ({
  id: n.id,
  title: n.title,
  targetType: n.targetType as Notice['targetType'],
  targetId: n.targetId || undefined,
  message: n.message,
  createdAt: n.createdAt,
  createdBy: n.createdBy,
  language: n.language,
  deliveredCount: n.targetType === 'all' ? 25160 : 3420,
  totalTarget: n.targetType === 'all' ? 25160 : 3420,
}));

// 13. LEGACY RATINGS + SERVICE RATINGS
export const SEED_RATINGS: Rating[] = mehsanaData.serviceRatings.map((r) => ({
  id: r.id,
  wardId: r.wardId,
  date: r.createdAt.slice(0, 10),
  stars: r.stars,
  deviceId: r.deviceId,
}));

export const SEED_POST_PICKUP_VERIFICATIONS: PostPickupVerification[] =
  mehsanaData.postPickupVerifications as PostPickupVerification[];

export const SEED_BULK_BOOKINGS: BulkWasteBooking[] =
  mehsanaData.bulkWasteBookings as BulkWasteBooking[];

export const SEED_SERVICE_RATINGS: ServiceRating[] =
  mehsanaData.serviceRatings as ServiceRating[];

export const SEED_EXTRA_VAN_REQUESTS: ExtraVanRequest[] =
  mehsanaData.extraVanRequests as ExtraVanRequest[];

export const SEED_CLEANLINESS_DRIVES: CleanlinessDrive[] =
  mehsanaData.cleanlinessDrives as CleanlinessDrive[];

export const SEED_DAILY_QUOTES: DailyQuote[] =
  mehsanaData.dailyQuotes as DailyQuote[];

export const SEED_PERFORMANCE_30D: PerformanceMetrics30Days =
  mehsanaData.performanceMetrics30Days as PerformanceMetrics30Days;

// Driver-reported society violations for Dual-Sided Escalations
export const SEED_SOCIETY_VIOLATIONS: SocietyViolationEscalation[] = [
  {
    id: 'VIO-MHS-001',
    reportedByDriverId: 'DRV-MHS-01',
    reportedByDriverName: 'Maheshbhai R. Patel',
    vanPlate: 'GJ-02-GV-2401',
    wardId: 'B8',
    societyName: 'Shantiniketan Co-op Housing Society',
    address: 'Visnagar Link Road, Beat B8 (Ward 4), Mehsana 384001',
    violationType: 'unsegregated_waste',
    description: 'Repeatedly mixing wet kitchen waste with dry plastic packaging at gate bin for 4 consecutive days.',
    fineAmountInr: 1000,
    status: 'pending_review',
    reportedAt: '2026-12-16T08:45:00+05:30',
  },
  {
    id: 'VIO-MHS-002',
    reportedByDriverId: 'DRV-MHS-02',
    reportedByDriverName: 'Sureshbhai K. Thakor',
    vanPlate: 'GJ-02-GV-2402',
    wardId: 'B25',
    societyName: 'Toranwali Commercial Complex',
    address: 'Toranwali Chowk, Beat B25 (Ward 11), Mehsana 384001',
    violationType: 'commercial_dumping',
    description: 'Shopkeepers dumping cardboard & food stall waste on footpath after morning tipper departure.',
    fineAmountInr: 2500,
    status: 'notice_issued',
    reportedAt: '2026-12-15T10:20:00+05:30',
  },
];

// 14. REPORTS (Mehsana Executive Reports)
export const SEED_REPORTS = [
  {
    id: 'REP-MHS-001',
    name: 'Mehsana 30-Day Collection & SLA Summary',
    range: '17 Nov – 16 Dec 2026',
    format: 'PDF',
    createdBy: 'Smt. Hetalben Patel (Chief Officer)',
  },
  {
    id: 'REP-MHS-002',
    name: 'Beat-wise Grievance Resolution (13 Wards · B1–B30)',
    range: '10 Dec – 16 Dec 2026',
    format: 'CSV',
    createdBy: 'Shri M. S. Chauhan, IAS (DDO)',
  },
  {
    id: 'REP-MHS-003',
    name: 'Bulk Waste Revenue & Fleet Utilization',
    range: 'Dec 2026',
    format: 'PDF',
    createdBy: 'Smt. Hetalben Patel (Chief Officer)',
  },
  {
    id: 'REP-MHS-004',
    name: 'Driver Punctuality & Citizen Rating Appraisal',
    range: 'Last 30 Days',
    format: 'PDF',
    createdBy: 'Shri B. R. Thakor (TDO Mehsana)',
  },
];
