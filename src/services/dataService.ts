import {
  MunicipalWard,
  Ward,
  Van,
  Driver,
  AttendanceRecord,
  AlertItem,
  AuditLogEntry,
  SettingsConfig,
  Route,
  Trip,
  Complaint,
  Rating,
  Notice,
  Staff,
  PostPickupVerification,
  BulkWasteBooking,
  ServiceRating,
  ExtraVanRequest,
  CleanlinessDrive,
  SocietyViolationEscalation,
  PerformanceMetrics30Days,
} from '../types';
import {
  SEED_MUNICIPAL_WARDS,
  SEED_WARDS,
  SEED_DRIVERS,
  SEED_VANS,
  SEED_STAFF,
  SEED_COMPLAINTS,
  SEED_ATTENDANCE,
  SEED_ALERTS,
  SEED_AUDIT_LOGS,
  SEED_SETTINGS,
  SEED_ROUTES,
  SEED_TRIPS,
  SEED_RATINGS,
  SEED_NOTICES,
  SEED_REPORTS,
  SEED_POST_PICKUP_VERIFICATIONS,
  SEED_BULK_BOOKINGS,
  SEED_SERVICE_RATINGS,
  SEED_EXTRA_VAN_REQUESTS,
  SEED_CLEANLINESS_DRIVES,
  SEED_SOCIETY_VIOLATIONS,
  SEED_PERFORMANCE_30D,
} from './seedData';

const STORAGE_KEY_PREFIX = 'safai_mehsana_v3_13w_30b_';

function getStoredOr<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function setStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.error('Storage save error:', e);
  }
}

class DataService {
  private municipalWards: MunicipalWard[] = getStoredOr('municipalWards', SEED_MUNICIPAL_WARDS);
  private wards: Ward[] = getStoredOr('wards', SEED_WARDS);
  private drivers: Driver[] = getStoredOr('drivers', SEED_DRIVERS);
  private vans: Van[] = getStoredOr('vans', SEED_VANS);
  private routes: Route[] = getStoredOr('routes', SEED_ROUTES);
  private staff: Staff[] = getStoredOr('staff', SEED_STAFF);
  private complaints: Complaint[] = getStoredOr('complaints', SEED_COMPLAINTS);
  private attendance: AttendanceRecord[] = getStoredOr('attendance', SEED_ATTENDANCE);
  private alerts: AlertItem[] = getStoredOr('alerts', SEED_ALERTS);
  private auditLogs: AuditLogEntry[] = getStoredOr('auditLogs', SEED_AUDIT_LOGS);
  private settings: SettingsConfig = getStoredOr('settings', SEED_SETTINGS);
  private trips: Trip[] = getStoredOr('trips', SEED_TRIPS);
  private ratings: Rating[] = getStoredOr('ratings', SEED_RATINGS);
  private notices: Notice[] = getStoredOr('notices', SEED_NOTICES);
  private reports = getStoredOr('reports', SEED_REPORTS);
  private postPickupVerifications: PostPickupVerification[] = getStoredOr('postPickupVerifications', SEED_POST_PICKUP_VERIFICATIONS);
  private bulkBookings: BulkWasteBooking[] = getStoredOr('bulkBookings', SEED_BULK_BOOKINGS);
  private serviceRatings: ServiceRating[] = getStoredOr('serviceRatings', SEED_SERVICE_RATINGS);
  private extraVanRequests: ExtraVanRequest[] = getStoredOr('extraVanRequests', SEED_EXTRA_VAN_REQUESTS);
  private cleanlinessDrives: CleanlinessDrive[] = getStoredOr('cleanlinessDrives', SEED_CLEANLINESS_DRIVES);
  private societyViolations: SocietyViolationEscalation[] = getStoredOr('societyViolations', SEED_SOCIETY_VIOLATIONS);
  private performance30d: PerformanceMetrics30Days = SEED_PERFORMANCE_30D;

  private listeners: Set<() => void> = new Set();
  private simulationInterval: any = null;

  constructor() {
    if (this.complaints.length < 15) {
      this.complaints = SEED_COMPLAINTS;
      setStored('complaints', SEED_COMPLAINTS);
    }
  }

  public subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  // Getters
  public getMunicipalWards(): MunicipalWard[] { return [...this.municipalWards]; }
  public getWards(): Ward[] { return [...this.wards]; }
  public getDrivers(): Driver[] { return [...this.drivers]; }
  public getVans(): Van[] { return [...this.vans]; }
  public getRoutes(): Route[] { return [...this.routes]; }
  public getStaff(): Staff[] { return [...this.staff]; }
  public getComplaints(): Complaint[] { return [...this.complaints]; }
  public getAttendance(): AttendanceRecord[] { return [...this.attendance]; }
  public getAlerts(): AlertItem[] { return [...this.alerts]; }
  public getAuditLogs(): AuditLogEntry[] { return [...this.auditLogs]; }
  public getSettings(): SettingsConfig { return { ...this.settings }; }
  public getTrips(): Trip[] { return [...this.trips]; }
  public getRatings(): Rating[] { return [...this.ratings]; }
  public getNotices(): Notice[] { return [...this.notices]; }
  public getReports() { return [...this.reports]; }
  public getPostPickupVerifications(): PostPickupVerification[] { return [...this.postPickupVerifications]; }
  public getBulkBookings(): BulkWasteBooking[] { return [...this.bulkBookings]; }
  public getServiceRatings(): ServiceRating[] { return [...this.serviceRatings]; }
  public getExtraVanRequests(): ExtraVanRequest[] { return [...this.extraVanRequests]; }
  public getCleanlinessDrives(): CleanlinessDrive[] { return [...this.cleanlinessDrives]; }
  public getSocietyViolations(): SocietyViolationEscalation[] { return [...this.societyViolations]; }
  public getPerformance30d(): PerformanceMetrics30Days { return this.performance30d; }

  // Logging
  public logAction(action: string, target: string, role: Staff['role'] = 'inspector', user = 'Kiranbhai Prajapati') {
    const initials = user.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'AD';
    const newLog: AuditLogEntry = {
      id: 'aud_' + Date.now(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      user: { name: user, role, initials },
      role,
      action,
      target,
      device: 'Chrome, Mehsana Nagarpalika'
    };
    this.auditLogs = [newLog, ...this.auditLogs];
    setStored('auditLogs', this.auditLogs);
    this.notify();
  }

  // Driver Operations
  public enrollDriver(driverData: Omit<Driver, 'id' | 'driverId' | 'status' | 'shiftProgressPct' | 'joinedDate'> & { driverId?: string }) {
    const nextNum = Math.max(1, 48 + this.drivers.length - 6);
    const driverId = driverData.driverId || `GJ-${String(nextNum).padStart(4, '0')}`;
    const oneTimePin = `${Math.floor(1000 + Math.random() * 9000)}`;

    const newDriver: Driver = {
      ...driverData,
      id: 'drv_' + Date.now(),
      driverId,
      status: 'off_duty',
      shiftProgressPct: 0,
      joinedDate: 'Today',
      oneTimePin,
      recentShifts: []
    };

    this.drivers = [newDriver, ...this.drivers];
    setStored('drivers', this.drivers);

    // If van assigned, update fleet van
    if (newDriver.vanId) {
      this.vans = this.vans.map(v => v.id === newDriver.vanId ? { ...v, driverId: newDriver.id, driverName: newDriver.name } : v);
      setStored('vans', this.vans);
    }

    this.logAction('Enrolled driver', driverId, 'inspector');
    this.notify();
    return newDriver;
  }

  public resetDriverPin(driverId: string): string {
    const newPin = `${Math.floor(1000 + Math.random() * 9000)}`;
    let driverName = '';
    this.drivers = this.drivers.map(d => {
      if (d.id === driverId || d.driverId === driverId) {
        driverName = d.name;
        return { ...d, oneTimePin: newPin };
      }
      return d;
    });
    setStored('drivers', this.drivers);
    this.logAction('Reset PIN', driverName || driverId, 'inspector');
    this.notify();
    return newPin;
  }

  public toggleDriverSuspension(driverId: string): boolean {
    let nowSuspended = false;
    let driverName = '';
    this.drivers = this.drivers.map(d => {
      if (d.id === driverId || d.driverId === driverId) {
        nowSuspended = d.status !== 'suspended';
        driverName = d.name;
        return {
          ...d,
          status: nowSuspended ? 'suspended' : 'off_duty'
        };
      }
      return d;
    });
    setStored('drivers', this.drivers);
    this.logAction(nowSuspended ? 'Suspended driver' : 'Reinstated driver', driverName, 'inspector');
    this.notify();
    return nowSuspended;
  }

  // Allotment
  public saveAllotments(allotmentMap: Record<string, { driverIds: string[]; vanId?: string; vanPlate?: string }>) {
    // Update each driver's assigned beat IDs (B1, B2, ...) & van
    this.drivers = this.drivers.map(d => {
      const assignedBeats = Object.keys(allotmentMap).filter(bId => allotmentMap[bId]?.driverIds?.includes(d.id));
      const entry = assignedBeats.length > 0 ? allotmentMap[assignedBeats[0]] : undefined;
      const matchedVan = entry
        ? this.vans.find(v => (entry.vanId && v.id === entry.vanId) || (entry.vanPlate && v.plateNo === entry.vanPlate))
        : undefined;
      const vanId = matchedVan?.id || entry?.vanId || d.vanId;

      return {
        ...d,
        wardIds: assignedBeats,
        vanId,
        assignedVanId: vanId,
        vanPlate: matchedVan?.plateNo || entry?.vanPlate || d.vanPlate
      };
    });
    setStored('drivers', this.drivers);
    this.logAction('Saved driver & vehicle beat allotments', 'Beats B1–B30', 'inspector');
    this.notify();
  }

  // Beat Operations
  public createWard(wardData: Partial<Ward>): Ward {
    const nextNum = this.wards.length + 1;
    const nextCode = `B${nextNum}`;
    const newWard: Ward = {
      id: nextCode,
      name: wardData.name || `${nextCode} - New Locality`,
      nameGu: wardData.nameGu || `બીટ ${nextCode}`,
      code: wardData.code || nextCode,
      type: wardData.type || 'urban',
      parentWardId: wardData.parentWardId || 'W01',
      parentWardNum: wardData.parentWardNum || 1,
      parentWardName: wardData.parentWardName || 'Ward 1 - Radhanpur Road & Nagalpur',
      locality: wardData.locality || wardData.name || 'New Locality',
      color: wardData.color || '#1B7A3F',
      center: wardData.center || { lat: 23.600, lng: 72.400 },
      radiusM: wardData.radiusM || 450,
      routeId: wardData.routeId || 'RT-MHS-01',
      inspectorId: wardData.inspectorId || 'STF-INS-01',
      escalationTo: 'STF-CO-01',
      areaKm2: wardData.areaKm2 || 1.25,
      households: wardData.households || 1200,
      pointsCount: wardData.pointsCount || wardData.households || 1200,
      polygon: wardData.polygon || [
        [23.608, 72.390],
        [23.610, 72.405],
        [23.605, 72.408],
        [23.598, 72.400],
        [23.595, 72.392],
        [23.600, 72.388],
        [23.608, 72.390],
      ],
      createdDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      createdBy: 'Smt. Hetalben Patel',
      history: [{ date: 'Today', action: 'Created by Smt. Hetalben Patel' }]
    };

    this.wards = [...this.wards, newWard];
    setStored('wards', this.wards);
    this.logAction('Created ward', `${newWard.name} (${newWard.pointsCount} points)`, 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
    return newWard;
  }

  public updateWard(wardId: string, updates: Partial<Ward>): Ward | null {
    let updatedWard: Ward | null = null;
    this.wards = this.wards.map(w => {
      if (w.id === wardId) {
        updatedWard = {
          ...w,
          ...updates,
          history: [
            ...(w.history || []),
            { date: 'Today', action: 'Boundary / Details updated' }
          ]
        };
        return updatedWard;
      }
      return w;
    });
    setStored('wards', this.wards);
    if (updatedWard) {
      this.logAction('Updated ward boundary', (updatedWard as Ward).name, 'chief_officer', 'Smt. Hetalben Patel');
    }
    this.notify();
    return updatedWard;
  }

  public deleteWard(wardId: string): { success: boolean; reasons?: string[] } {
    const targetWard = this.wards.find(w => w.id === wardId);
    if (!targetWard) return { success: false, reasons: ['Ward not found'] };

    // Edge case 3: Check blockers
    const driversInWard = this.drivers.filter(d => d.wardIds.includes(wardId));
    const openComplaints = this.complaints.filter(c => c.wardId === wardId && c.status !== 'resolved');
    const onRoute = this.routes.find(r => r.wardIds.includes(wardId));

    const reasons: string[] = [];
    if (driversInWard.length > 0) {
      reasons.push(`${driversInWard.length} drivers allotted (${driversInWard.map(d => d.name).join(', ')})`);
    }
    if (openComplaints.length > 0) {
      reasons.push(`${openComplaints.length} open complaints`);
    }
    if (onRoute) {
      reasons.push(`On the ${onRoute.name}`);
    }

    if (reasons.length > 0) {
      return { success: false, reasons };
    }

    this.wards = this.wards.filter(w => w.id !== wardId);
    setStored('wards', this.wards);
    this.logAction('Deleted ward', targetWard.name, 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
    return { success: true };
  }

  // Fleet Operations
  public registerVan(vanData: Partial<Van>): Van {
    const newVan: Van = {
      id: 'van_' + Date.now(),
      plateNo: vanData.plateNo || `GJ-02-EF-${Math.floor(1000 + Math.random() * 9000)}`,
      routeId: vanData.routeId || 'RT-MHS-01',
      status: 'idle',
      lastLocation: {
        lat: 23.6000,
        lng: 72.4000,
        updatedAt: new Date().toISOString(),
        speedKmph: 0
      },
      batteryPct: 100,
      type: vanData.type || 'Tata Ace',
      capacity: vanData.capacity || '750 kg',
      driverName: 'Unassigned',
      insuranceExpiry: vanData.insuranceExpiry || 'Mar 2028',
      pucExpiry: vanData.pucExpiry || 'Dec 2027'
    };
    this.vans = [...this.vans, newVan];
    setStored('vans', this.vans);
    this.logAction('Registered van', newVan.plateNo, 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
    return newVan;
  }

  // Route Operations
  public saveRoute(routeId: string, wardIds: string[], startTime: string, vanPlate?: string) {
    this.routes = this.routes.map(r => {
      if (r.id === routeId) {
        return {
          ...r,
          wardIds,
          scheduledStartTime: startTime,
          vanPlate: vanPlate || r.vanPlate
        };
      }
      return r;
    });
    setStored('routes', this.routes);
    this.logAction('Updated route sequence', routeId, 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
  }

  // Complaints
  public assignComplaint(complaintId: string, staffId: string) {
    const staffMember = this.staff.find(s => s.id === staffId);
    this.complaints = this.complaints.map(c => {
      if (c.id === complaintId) {
        return {
          ...c,
          assignedTo: staffId,
          assignedToName: staffMember?.name || 'Assigned Officer',
          status: 'assigned',
          timeline: {
            ...c.timeline,
            receivedAt: c.timeline?.receivedAt || 'Today 08:00',
            assignedAt: `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
          }
        };
      }
      return c;
    });
    setStored('complaints', this.complaints);
    this.logAction('Assigned complaint', complaintId, 'inspector');
    this.notify();
  }

  public resolveComplaint(complaintId: string, proofPhotoUrl: string, note?: string) {
    this.complaints = this.complaints.map(c => {
      if (c.id === complaintId) {
        return {
          ...c,
          status: 'resolved',
          resolvedPhotoUrl: proofPhotoUrl,
          resolvedAt: new Date().toISOString(),
          note: note ? (c.note ? `${c.note} | ${note}` : note) : c.note,
          timeline: {
            ...c.timeline,
            receivedAt: c.timeline?.receivedAt || 'Yesterday 08:12',
            resolvedAt: `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
          }
        };
      }
      return c;
    });
    setStored('complaints', this.complaints);
    this.logAction('Resolved complaint', complaintId, 'inspector');
    this.notify();
  }

  public escalateComplaint(complaintId: string, reason: string) {
    this.complaints = this.complaints.map(c => {
      if (c.id === complaintId) {
        const nextLevel = Math.min(2, c.escalationLevel + 1) as 0 | 1 | 2;
        return {
          ...c,
          status: 'escalated',
          escalationLevel: nextLevel,
          note: c.note ? `${c.note} | Escalation Reason: ${reason}` : `Escalation Reason: ${reason}`,
          timeline: {
            ...c.timeline,
            receivedAt: c.timeline?.receivedAt || 'Yesterday 08:12',
            escalatedAt: `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${reason})`
          }
        };
      }
      return c;
    });
    setStored('complaints', this.complaints);
    this.logAction('Escalated complaint', complaintId, 'chief_officer');
    this.notify();
  }

  // Alerts
  public acknowledgeAlert(alertId: string) {
    this.alerts = this.alerts.map(a => a.id === alertId ? { ...a, acknowledged: true } : a);
    setStored('alerts', this.alerts);
    this.notify();
  }

  // Settings
  public updateSettings(newSettings: SettingsConfig) {
    this.settings = newSettings;
    setStored('settings', this.settings);
    this.logAction('Updated SLA & Alert settings', 'District rules', 'ddo', 'Dr. A. Patel');
    this.notify();
  }

  // Notices
  public sendNotice(notice: Omit<Notice, 'id' | 'createdAt'>) {
    const newNotice: Notice = {
      ...notice,
      id: 'not_' + Date.now(),
      createdAt: 'Just now',
      deliveredCount: notice.targetType === 'all' ? 6 : 4,
      totalTarget: 6
    };
    this.notices = [newNotice, ...this.notices];
    setStored('notices', this.notices);
    this.logAction('Broadcasted notice', notice.title || 'Notice', 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
    return newNotice;
  }

  // Staff
  public addStaff(staffData: Omit<Staff, 'id'>) {
    const newStaff: Staff = {
      ...staffData,
      id: 'staff_' + Date.now(),
      lastActive: 'Invited just now',
      active: true
    };
    this.staff = [...this.staff, newStaff];
    setStored('staff', this.staff);
    this.logAction('Invited staff member', newStaff.name, 'ddo', 'Dr. A. Patel');
    this.notify();
    return newStaff;
  }

  public toggleStaffActive(staffId: string) {
    this.staff = this.staff.map(s => s.id === staffId ? { ...s, active: !s.active } : s);
    setStored('staff', this.staff);
    this.notify();
  }


  // Mehsana Bulk Waste, Extra Van, Drives, Violations & Virtual Audit Actions
  public updateBulkBookingStatus(bookingId: string, status: BulkWasteBooking['status'], vanId?: string) {
    this.bulkBookings = this.bulkBookings.map((b) =>
      b.bookingId === bookingId
        ? {
            ...b,
            status,
            assignedVanId: vanId || b.assignedVanId,
          }
        : b
    );
    setStored('bulkBookings', this.bulkBookings);
    this.logAction(`Bulk booking ${status}`, bookingId, 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
  }

  public updateExtraVanRequestStatus(requestId: string, status: ExtraVanRequest['status']) {
    this.extraVanRequests = this.extraVanRequests.map((r) =>
      r.id === requestId ? { ...r, status } : r
    );
    setStored('extraVanRequests', this.extraVanRequests);
    this.logAction(`Extra van request ${status}`, requestId, 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
  }

  public updateViolationStatus(violationId: string, status: SocietyViolationEscalation['status']) {
    this.societyViolations = this.societyViolations.map((v) =>
      v.id === violationId ? { ...v, status } : v
    );
    setStored('societyViolations', this.societyViolations);
    this.logAction(`Society violation -> ${status}`, violationId, 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
  }

  public triggerSurpriseAudit(wardId: string, driverId: string, note: string) {
    const newAlert: AlertItem = {
      id: 'alt_audit_' + Date.now(),
      severity: 'warning',
      title: `Surprise Virtual Audit Triggered — ${wardId}`,
      detail: `Inspector dispatched for spot check on ${driverId}. ${note}`,
      timeAgo: 'Just now',
      timestamp: new Date().toISOString(),
      wardId,
      acknowledged: false,
    };
    this.alerts = [newAlert, ...this.alerts];
    setStored('alerts', this.alerts);
    this.logAction('Triggered surprise virtual audit', `${wardId} / ${driverId}`, 'ddo', 'Shri M. S. Chauhan, IAS');
    this.notify();
  }

  public applyAiGeneratedWards(newWards: Ward[], newRoutes: Route[]) {
    this.wards = [...this.wards, ...newWards];
    this.routes = [...this.routes, ...newRoutes];
    setStored('wards', this.wards);
    setStored('routes', this.routes);
    this.logAction('AI-generated wards & swirl routes', `+${newWards.length} wards, +${newRoutes.length} routes`, 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
  }

  public addCleanlinessDrive(drive: Omit<CleanlinessDrive, 'id'>) {
    const newDrive: CleanlinessDrive = {
      ...drive,
      id: 'DRV-EVENT-' + Date.now(),
    };
    this.cleanlinessDrives = [newDrive, ...this.cleanlinessDrives];
    setStored('cleanlinessDrives', this.cleanlinessDrives);
    this.logAction('Created cleanliness drive', newDrive.titleEn, 'chief_officer', 'Smt. Hetalben Patel');
    this.notify();
  }

  // Simulation
  public startSimulation() {
    if (this.simulationInterval) return;
    this.simulationInterval = setInterval(() => {
      this.vans = this.vans.map(van => {
        if (van.status !== 'on_shift') return van;
        const deltaLat = (Math.random() - 0.49) * 0.0007;
        const deltaLng = (Math.random() - 0.49) * 0.0007;
        return {
          ...van,
          lastLocation: {
            lat: van.lastLocation.lat + deltaLat,
            lng: van.lastLocation.lng + deltaLng,
            updatedAt: new Date().toISOString(),
            speedKmph: +(14 + Math.random() * 8).toFixed(1)
          }
        };
      });
      this.notify();
    }, 2500);
  }

  public stopSimulation() {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }
  }

  public isSimulating() {
    return this.simulationInterval !== null;
  }

  public resetToDefault() {
    this.stopSimulation();
    localStorage.clear();
    this.municipalWards = SEED_MUNICIPAL_WARDS;
    this.wards = SEED_WARDS;
    this.drivers = SEED_DRIVERS;
    this.vans = SEED_VANS;
    this.routes = SEED_ROUTES;
    this.staff = SEED_STAFF;
    this.complaints = SEED_COMPLAINTS;
    this.attendance = SEED_ATTENDANCE;
    this.alerts = SEED_ALERTS;
    this.auditLogs = SEED_AUDIT_LOGS;
    this.settings = SEED_SETTINGS;
    this.trips = SEED_TRIPS;
    this.ratings = SEED_RATINGS;
    this.notices = SEED_NOTICES;
    this.notify();
  }
}

export const dataService = new DataService();
