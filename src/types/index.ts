// Safai Sathi Admin Panel - Core Data Types & Enums
// Based on Shared Contract PRD-3 & Wireframe Specification

export type WardType = 'urban' | 'rural';
export type VanStatus = 'idle' | 'on_shift' | 'offline';
export type ComplaintCategory =
  | 'garbage_dump'
  | 'open_gutter'
  | 'missed_collection'
  | 'dead_animal'
  | 'public_toilet'
  | 'construction_debris'
  | 'hazardous_waste'
  | 'other';
export type ComplaintStatus =
  | 'received'
  | 'assigned'
  | 'in_progress'
  | 'pending_verification'
  | 'resolved'
  | 'escalated'
  | 'reopened';
export type EscalationLevel = 0 | 1 | 2; // 0 (inspector), 1 (chief officer / TDO), 2 (DDO)
export type NoticeTargetType = 'van' | 'ward' | 'all' | 'citizens';
export type StaffRole = 'inspector' | 'chief_officer' | 'tdo' | 'ddo' | 'super_admin';

export interface GeoLocation {
  lat: number;
  lng: number;
}

export interface MunicipalWard {
  id: string; // 'W01'..'W13'
  num: number; // 1..13
  name: string;
  nameGu: string;
  color: string;
  center: GeoLocation;
  areaKm2: number;
  households: number;
  population: number;
  pinCode: string;
  beatIds: string[]; // ['B1', 'B2', ...]
  polygon: [number, number][];
}

export interface Ward {
  parentWardId?: string;
  parentWardNum?: number;
  parentWardName?: string;
  locality?: string;
  color?: string;
  id: string;
  name: string;
  nameGu: string;
  code: string;
  type: WardType;
  center: GeoLocation;
  radiusM: number;
  routeId: string;
  inspectorId: string;
  escalationTo: string; // staffId
  areaKm2: number;
  pointsCount: number;
  households?: number;
  population?: number;
  pinCode?: string;
  talukaId?: string;
  inspectorName?: string;
  inspectorPhone?: string;
  escalationName?: string;
  escalationPhone?: string;
  housingType?: 'flats' | 'colonies' | 'mixed' | 'industrial';
  polygon?: [number, number][]; // vertices [lat, lng]
  createdDate?: string;
  createdBy?: string;
  history?: { date: string; action: string; user?: string }[];
}

export interface VanLocation extends GeoLocation {
  updatedAt: string;
  speedKmph: number;
}

export interface Van {
  id: string;
  plateNo: string;
  routeId: string;
  status: VanStatus;
  lastLocation: VanLocation;
  currentTripId?: string;
  batteryPct: number;
  // Extended fleet specifications from Wireframe A08
  type?: string; // 'Tata Ace' | 'Mahindra Jeeto'
  capacity?: string; // '750 kg'
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  capacityKg?: number;
  currentLoadKg?: number;
  insuranceExpiry?: string;
  pucExpiry?: string;
}

export interface Driver {
  id: string;
  driverId: string; // GJ-0042 (format: 'XX-0000')
  name: string;
  phone: string;
  dob: string;
  address: string;
  emergencyContact: {
    name: string;
    phone: string;
  };
  licenceNumber: string;
  licenceClass: string;
  licenceIssued: string;
  licenceValidUntil: string;
  vanId?: string;
  vanPlate?: string;
  wardIds: string[];
  shiftStart: string;
  shiftEnd: string;
  effectiveFrom?: string;
  status: 'on_shift' | 'late' | 'off_duty' | 'suspended';
  lateMinutes?: number;
  shiftProgressPct: number;
  photoUrl: string;
  joinedDate: string;
  oneTimePin?: string;
  licencePhotoUrl?: string;
  rating?: number;
  tripsCompleted30d?: number;
  assignedVanId?: string;
  assignedRouteId?: string;
  recentShifts?: {
    date: string;
    vanPlate: string;
    started: string;
    ended: string;
    wardsDone: string;
    status: 'on_time' | 'late';
    lateMinutes?: number;
  }[];
}

export interface AttendanceRecord {
  id: string;
  driverId: string;
  driverName: string;
  driverCode: string;
  vanPlate: string;
  scheduled: string;
  started: string;
  ended: string;
  wardsDone: string; // e.g. "5 of 9"
  status: 'on_time' | 'late' | 'absent' | 'off_duty';
  lateMinutes?: number;
  date: 'today' | 'yesterday' | 'week';
  tripId?: string;
}

export interface AlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  timeAgo: string;
  timestamp: string;
  driverPhone?: string;
  vanId?: string;
  wardId?: string;
  complaintId?: string;
  acknowledged: boolean;
}

export interface AuditLogEntry {
  id: string;
  time: string;
  user: {
    name: string;
    role: StaffRole;
    initials: string;
  };
  role: StaffRole;
  action: string;
  target: string;
  device: string;
}

export interface SettingsConfig {
  escalationL1Hours: number;
  escalationL2Hours: number;
  resolveTargetHours: number;
  categories: {
    garbageDump: { targetHours: number; notifyInspector: boolean };
    openGutter: { targetHours: number; notifyInspector: boolean };
    missedCollection: { targetHours: number; notifyInspector: boolean };
    other: { targetHours: number; notifyInspector: boolean };
  };
  alerts: {
    vanOffline10m: boolean;
    lateStart15m: boolean;
    vanLeavesArea: boolean;
    docExpiring30d: boolean;
    threeMissedReports: boolean;
  };
}

export interface Route {
  id: string;
  name: string;
  wardIds: string[]; // in visiting order
  scheduledStartTime: string; // "HH:mm"
  vanPlate?: string;
  totalDistanceKm?: number;
  estimatedDuration?: string;
  vanId?: string;
  driverId?: string;
  waypoints?: { lat: number; lng: number; label: string }[];
}

export interface WardDoneItem {
  wardId: string;
  doneAt: string;
  flagged?: boolean;
}

export interface GpsTrailPoint extends GeoLocation {
  t: string;
  isStop?: boolean;
  stopDurationMin?: number;
  isFlagged?: boolean;
  flagReason?: string;
}

export interface Trip {
  id: string;
  vanId: string;
  routeId: string;
  driverId?: string;
  driverName?: string;
  date: string; // "YYYY-MM-DD"
  startedAt: string;
  endedAt?: string;
  wardsDone: WardDoneItem[];
  alertedWardIds: string[];
  gpsTrail: GpsTrailPoint[];
  mockLocationDetected?: boolean;
  distanceKm?: number;
  duration?: string;
  stopsCount?: number;
  flaggedCount?: number;
  flaggedReason?: string;
}

export interface Complaint {
  id: string;
  ticketId: string; // MHS-YYYYMMDD-NNNN
  deviceId: string;
  category: ComplaintCategory;
  photoUrl: string;
  location: GeoLocation;
  wardId: string;
  createdAt: string;
  status: ComplaintStatus;
  assignedTo?: string; // staffId
  assignedToName?: string;
  escalationLevel: EscalationLevel;
  resolvedPhotoUrl?: string;
  resolvedAt?: string;
  mergedInto?: string;
  note?: string;
  reportedBy?: 'citizen' | 'driver';
  driverId?: string;
  address?: string;
  assignedName?: string;
  assignedPhone?: string;
  citizenVerifiedStatus?: string;
  citizenRejectReason?: string;
  workerName?: string;
  adminResolvedNote?: string;
  citizenDeviceId?: string;
  timeline?: {
    receivedAt: string;
    assignedAt?: string;
    escalatedAt?: string;
    resolvedAt?: string;
  };
}

export interface Rating {
  id: string;
  wardId: string;
  date: string;
  stars: number;
  deviceId: string;
}

export interface Notice {
  id: string;
  title?: string;
  targetType: NoticeTargetType;
  targetId?: string;
  wardIds?: string[];
  message: string;
  createdAt: string;
  createdBy: string;
  when?: string;
  language?: string;
  photoUrl?: string;
  deliveredCount?: number;
  totalTarget?: number;
}

export interface Staff {
  id: string;
  authUid: string;
  name: string;
  role: StaffRole;
  wardIds: string[];
  talukaId?: string;
  phone: string;
  email?: string;
  jurisdiction?: string;
  lastActive?: string;
  active?: boolean;
}

// Mehsana Extended Types (mehsana_mock_data.json v2.0.0-mehsana)
export interface PostPickupVerification {
  id: string;
  wardId: string;
  vanId: string;
  driverId: string;
  date: string;
  deviceId: string;
  hadGarbage: boolean;
  collectionStatus: 'collected' | 'no_garbage_today' | 'missed_by_van';
  reason: string;
  note: string;
  timestamp: string;
  syncStatus: string;
}

export interface BulkWasteBooking {
  bookingId: string;
  residentId: string;
  deviceId: string;
  residentName: string;
  phone: string;
  wardId: string;
  wardName: string;
  address: string;
  location: GeoLocation;
  occasion: string;
  occasionLabelEn: string;
  occasionLabelGu: string;
  vehicleTier: string;
  vehicleTierLabel: string;
  pickupDate: string;
  timeSlot: string;
  amountInr: number;
  paymentMethod: string;
  paymentStatus: 'paid' | 'pending' | 'refunded';
  paymentTxnId: string;
  assignedVanId: string;
  assignedVanPlate: string;
  assignedDriverId: string;
  status: 'scheduled' | 'dispatched' | 'in_progress' | 'completed';
  createdAt: string;
}

export interface ServiceRating {
  id: string;
  wardId: string;
  vanId: string;
  driverId: string;
  deviceId: string;
  stars: number;
  aspects: string[];
  comment: string;
  createdAt: string;
}

export interface ExtraVanRequest {
  id: string;
  wardId: string;
  wardName: string;
  locality: string;
  requestedByDeviceId: string;
  householdsCount: number;
  preferredSlot: string;
  reason: string;
  urgency: 'high' | 'medium' | 'low';
  status: 'under_review' | 'approved_queued' | 'dispatched' | 'rejected';
  createdAt: string;
}

export interface CleanlinessDrive {
  id: string;
  badgeEn: string;
  badgeGu: string;
  titleEn: string;
  titleGu: string;
  descEn: string;
  descGu: string;
  dateLabel: string;
  wardIds: string[];
  venue: string;
  pledgeCount: number;
}

export interface DailyQuote {
  id: string;
  quoteEn: string;
  quoteGu: string;
  authorEn: string;
  authorGu: string;
}

export interface SocietyViolationEscalation {
  id: string;
  reportedByDriverId: string;
  reportedByDriverName: string;
  vanPlate: string;
  wardId: string;
  societyName: string;
  address: string;
  violationType: 'unsegregated_waste' | 'blocked_lane' | 'commercial_dumping' | 'burning_waste';
  description: string;
  fineAmountInr: number;
  status: 'pending_review' | 'notice_issued' | 'fine_levied' | 'resolved';
  reportedAt: string;
}

export interface PerformanceMetrics30Days {
  summary: {
    totalWards: number;
    totalVans: number;
    totalDrivers: number;
    totalHouseholdsServed: number;
    avgCollectionRatePct: number;
    totalWasteCollectedTons30d: number;
    totalComplaints30d: number;
    totalResolved30d: number;
    avgSlaCompliancePct: number;
    avgCitizenRating: number;
    totalBulkBookings30d: number;
    totalBulkRevenueInr30d: number;
  };
  wardBreakdown: Array<{
    wardId: string;
    collectionRatePct: number;
    avgRating: number;
    complaints30d: number;
    resolved30d: number;
    slaPct: number;
  }>;
  dailySeries: Array<{
    date: string;
    collectionRatePct: number;
    totalWasteTons: number;
    segregatedWastePct: number;
    complaintsLogged: number;
    complaintsResolved: number;
    slaCompliancePct: number;
    avgCitizenRating: number;
    bulkBookingsCount: number;
    bulkBookingsRevenueInr: number;
    activeVansCount: number;
  }>;
}
