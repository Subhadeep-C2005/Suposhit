import {
  LayoutDashboard,
  Users,
  LineChart,
  Apple,
  Droplets,
  Share2,
  FileText,
  School,
  HeartPulse,
  Baby,
  Activity,
  ClipboardList,
  Stethoscope,
  Building2,
  Map,
  RefreshCw,
  Truck,
  PlusCircle,
  FileCheck2,
  CalendarCheck,
  BookOpen,
  Layers,
} from 'lucide-react';
import { ROLES } from './roles.js';

/**
 * Navigation items tailored for each of the 5 system roles
 */
export const ROLE_NAVIGATION = {
  [ROLES.ANGANWADI_WORKER]: [
    { name: 'AWC Overview', path: '/overview', icon: LayoutDashboard, exact: true },
    { name: 'Child Registry', path: '/children', icon: Baby, badge: '142' },
    { name: 'Growth Entry', path: '/growth-entry', icon: LineChart, highlight: true },
    { name: 'Offline Drafts', path: '/offline-drafts', icon: Layers, badge: 'Offline' },
    { name: 'Nutrition & Ration', path: '/nutrition', icon: Apple },
    { name: 'Referrals & Tracking', path: '/referrals', icon: Share2, badge: 'SAM' },
  ],

  [ROLES.SCHOOL_STAFF]: [
    { name: 'School Overview', path: '/overview', icon: School, exact: true },
    { name: 'Student Directory', path: '/students', icon: Users, badge: '380' },
    { name: 'BMI & Growth Screening', path: '/bmi-screening', icon: LineChart, highlight: true },
    { name: 'Mid-Day Meal Logs', path: '/meal-nutrition', icon: Apple },
    { name: 'Health Checkup Records', path: '/health-records', icon: ClipboardList },
  ],

  [ROLES.HEALTHCARE_PROFESSIONAL]: [
    { name: 'Clinical Station', path: '/overview', icon: Stethoscope, exact: true },
    { name: 'Clinical Triage (SAM)', path: '/clinical-triage', icon: Activity, badge: 'Critical', highlight: true },
    { name: 'Anemia Diagnostic Lab', path: '/anemia-lab', icon: Droplets },
    { name: 'NRC Admissions', path: '/nrc-admissions', icon: Share2, badge: '8 Beds' },
    { name: 'Medical Prescriptions', path: '/prescriptions', icon: FileCheck2 },
  ],

  [ROLES.PARENT]: [
    { name: 'Child Health Card', path: '/overview', icon: Baby, exact: true },
    { name: 'Growth Charts (WHO)', path: '/growth-charts', icon: LineChart },
    { name: 'Nutrition & Diet Guide', path: '/diet-guidance', icon: BookOpen },
    { name: 'Immunization Calendar', path: '/immunization', icon: CalendarCheck, badge: 'Due' },
    { name: 'Doctor Advice & Alerts', path: '/doctor-notes', icon: HeartPulse },
  ],

  [ROLES.SUPERVISOR]: [
    { name: 'Sector Intelligence', path: '/overview', icon: LayoutDashboard, exact: true },
    { name: 'Anganwadi Centers Audit', path: '/centers-audit', icon: Building2, badge: '48 AWC' },
    { name: 'Offline Drafts', path: '/offline-drafts', icon: Layers, badge: 'Offline' },
    { name: 'Malnutrition Heatmap', path: '/heatmap', icon: Map, highlight: true },
    { name: 'Poshan Tracker Sync', path: '/poshan-sync', icon: RefreshCw, badge: 'Live' },
    { name: 'Supply & Logistics', path: '/logistics', icon: Truck },
  ],
};

/**
 * Mobile Bottom Navigation tabs for each role (5 primary quick targets)
 */
export const ROLE_MOBILE_NAVIGATION = {
  [ROLES.ANGANWADI_WORKER]: [
    { name: 'Home', path: '/overview', icon: LayoutDashboard },
    { name: 'Children', path: '/children', icon: Baby },
    { name: 'Record', path: '/growth-entry', icon: PlusCircle, isAction: true },
    { name: 'Nutrition', path: '/nutrition', icon: Apple },
    { name: 'Referral', path: '/referrals', icon: Share2 },
  ],

  [ROLES.SCHOOL_STAFF]: [
    { name: 'Home', path: '/overview', icon: School },
    { name: 'Students', path: '/students', icon: Users },
    { name: 'Screen', path: '/bmi-screening', icon: PlusCircle, isAction: true },
    { name: 'Meals', path: '/meal-nutrition', icon: Apple },
    { name: 'Records', path: '/health-records', icon: ClipboardList },
  ],

  [ROLES.HEALTHCARE_PROFESSIONAL]: [
    { name: 'Clinic', path: '/overview', icon: Stethoscope },
    { name: 'Triage', path: '/clinical-triage', icon: Activity, isAction: true },
    { name: 'Anemia', path: '/anemia-lab', icon: Droplets },
    { name: 'NRC', path: '/nrc-admissions', icon: Share2 },
    { name: 'Rx', path: '/prescriptions', icon: FileCheck2 },
  ],

  [ROLES.PARENT]: [
    { name: 'Child', path: '/overview', icon: Baby },
    { name: 'Growth', path: '/growth-charts', icon: LineChart },
    { name: 'Diet', path: '/diet-guidance', icon: BookOpen },
    { name: 'Vaccine', path: '/immunization', icon: CalendarCheck },
    { name: 'Doctor', path: '/doctor-notes', icon: HeartPulse },
  ],

  [ROLES.SUPERVISOR]: [
    { name: 'Sector', path: '/overview', icon: LayoutDashboard },
    { name: 'Centers', path: '/centers-audit', icon: Building2 },
    { name: 'Heatmap', path: '/heatmap', icon: Map, isAction: true },
    { name: 'Sync', path: '/poshan-sync', icon: RefreshCw },
    { name: 'Supply', path: '/logistics', icon: Truck },
  ],
};

export default ROLE_NAVIGATION;
