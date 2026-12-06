import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  HeartPulse,
  Activity,
  LineChart,
  AlertTriangle,
  CheckCircle2,
  Users,
  Database,
  WifiOff,
  UserCheck,
  Building2,
  Stethoscope,
  GraduationCap,
  Baby,
  Eye,
  KeyRound,
  FileCheck,
  Sparkles,
  TrendingUp,
  Cpu,
  Layers,
  CalendarCheck,
  Compass,
} from 'lucide-react';
import { APP_CONFIG } from '../constants';
import { useAuthStore } from '../store/useAuthStore';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const [activePreviewTab, setActivePreviewTab] = useState('anganwadi');

  const previewTabs = [
    {
      id: 'anganwadi',
      label: 'Anganwadi Dashboard',
      image: '/previews/anganwadi-dashboard.png',
      badge: 'Frontline Field Portal',
      title: 'Actionable Anganwadi Centre Intelligence',
      description:
        'Daily operational cockpit for Anganwadi workers. Features instant pending task summaries, prioritized anthropometric lists, quick search, and immediate child measurement entry.',
      highlights: [
        'Real-time screening statistics & completion rates',
        'Direct 1-click measurement entry for enrolled children',
        'Offline banner with local draft counters',
        'Prioritized alerts for children requiring follow-up attention',
      ],
    },
    {
      id: 'registry',
      label: 'Child Registry',
      image: '/previews/child-registry.png',
      badge: 'Poshan Tracker Compatible',
      title: 'Comprehensive Sector Child Census',
      description:
        'Searchable, filterable child registry compliant with Poshan Tracker parameters. Easily filter by Severe Acute Malnutrition (SAM), Moderate Acute Malnutrition (MAM), age bracket, or center.',
      highlights: [
        'Instant multi-parameter search (Name, Aadhaar, Child ID)',
        'Nutritional status badges (SAM, MAM, Normal, Overweight)',
        'Demographic verification & guardian contact details',
        'Direct navigation to longitudinal child health records',
      ],
    },
    {
      id: 'profile',
      label: 'Child Profile & Trajectory',
      image: '/previews/child-profile.png',
      badge: 'Longitudinal Growth Tracking',
      title: 'Multi-Visit Growth Trajectory & Vital Analytics',
      description:
        'Longitudinal clinical health trajectory graphing height and weight milestones over time. Visualizes velocity curves against WHO standards to detect faltering before visible symptoms appear.',
      highlights: [
        'Interactive historical measurement trend graphs',
        'Visual WHO reference bands (±1 SD, ±2 SD, ±3 SD)',
        'Immunization, nutrition supplement, and THR tracking',
        'Detailed audit trail of past visits and clinical reviewer notes',
      ],
    },
    {
      id: 'assessment',
      label: 'Growth Assessment',
      image: '/previews/growth-assessment.png',
      badge: 'Deterministic WHO Math',
      title: 'Standardized Anthropometric Classification',
      description:
        'Rigorous mathematical derivation of WHO z-scores utilizing Box-Cox power exponential LMS formulas. Automatically corrects for recumbent length vs standing height (±0.7 cm protocol).',
      highlights: [
        'HAZ (Height-for-Age) for Stunting detection',
        'WAZ (Weight-for-Age) for Underweight screening (up to 10 yrs)',
        'WHZ (Weight-for-Height) for Wasting and SAM screening (under 5)',
        'BAZ (BMI-for-Age) for thinness and adolescent screening',
      ],
    },
    {
      id: 'supervisor',
      label: 'Supervisor Dashboard',
      image: '/previews/supervisor-dashboard.png',
      badge: 'Sector & Block Governance',
      title: 'CDPO & Medical Officer Surveillance Hub',
      description:
        'High-level clinical oversight across 48+ Anganwadi centres. Flags consecutive weight loss, tracks overdue follow-ups, and facilitates structured PHC referrals and NRC admissions.',
      highlights: [
        'Sector-wide urgent triage (Urgent Human Review, Follow-Up, Routine)',
        'Faltering detection engine flagging multi-visit weight drops',
        'Offline follow-up draft management and supervisor delegation',
        'Centre-by-centre comparative compliance tracking',
      ],
    },
  ];

  const currentPreview = previewTabs.find((t) => t.id === activePreviewTab) || previewTabs[0];

  const coreFeatures = [
    {
      icon: Baby,
      title: 'Digital Child Registration',
      description:
        'Instant onboarding of newborns and children with Aadhaar, birth date, gender, guardian information, and Anganwadi centre linkage.',
    },
    {
      icon: Activity,
      title: 'Precision Growth Measurement',
      description:
        'Support for recumbent length (<24m) and standing height (≥24m) with automatic WHO ±0.7 cm clinical posture adjustments.',
    },
    {
      icon: LineChart,
      title: 'WHO-Based Growth Assessment',
      description:
        'Automated Box-Cox LMS derivation of HAZ, WAZ, WHZ, and BAZ z-scores using official WHO 2006 & 2007 reference distributions.',
    },
    {
      icon: TrendingUp,
      title: 'Longitudinal Growth Trajectory',
      description:
        'Multi-visit historical trajectory curves plotted directly against WHO median and standard deviation bands to spot deviations early.',
    },
    {
      icon: AlertTriangle,
      title: 'Growth Faltering Early-Warning',
      description:
        'Advanced surveillance algorithm that identifies consecutive monthly weight drops and triggers priority clinical review before SAM develops.',
    },
    {
      icon: CheckCircle2,
      title: 'Measurement Quality Validation',
      description:
        'Automated data-quality gates that flag biologically implausible measurements, extreme month-to-month deltas, and transcription errors.',
    },
    {
      icon: CalendarCheck,
      title: 'Referral & Follow-Up Management',
      description:
        'Structured tracking for Home Visits, Medical Verification, Primary Health Centre (PHC) referrals, and Nutrition Rehabilitation Centre (NRC) admissions.',
    },
    {
      icon: WifiOff,
      title: 'Offline-First Field Workflow',
      description:
        'Field-ready Progressive Web App (PWA) with persistent IndexedDB storage, allowing seamless data entry without internet and idempotent background synchronization.',
    },
  ];

  const howItWorksSteps = [
    {
      step: '01',
      title: 'Register Child',
      description:
        'Anganwadi worker captures child demographics, date of birth, gender, and mother/guardian contact at the local centre.',
      icon: Baby,
    },
    {
      step: '02',
      title: 'Record Measurements',
      description:
        'Record weight in kilograms and length/height in centimetres, noting posture (recumbent infant board vs stadiometer).',
      icon: Activity,
    },
    {
      step: '03',
      title: 'Validate Values',
      description:
        'Built-in validation checks measurements against WHO physical biological plausibility boundaries and alerts on suspicious spikes.',
      icon: FileCheck,
    },
    {
      step: '04',
      title: 'Assess Growth',
      description:
        'Instant derivation of HAZ (stunting), WAZ (underweight), WHZ (wasting), and BAZ (thinness) z-scores within milliseconds.',
      icon: LineChart,
    },
    {
      step: '05',
      title: 'Identify Attention Cases',
      description:
        'Automated triage flags high-risk children into Urgent Human Review, Follow-Up Attention, or Routine Monitoring.',
      icon: AlertTriangle,
    },
    {
      step: '06',
      title: 'Track Interventions',
      description:
        'Supervisors assign actionable home visits, NRC referrals, Take-Home Ration (THR) verification, and follow-up monitoring.',
      icon: ShieldCheck,
    },
  ];

  const userGroups = [
    {
      title: 'Anganwadi Workers',
      roleKey: 'Frontline Field Staff',
      icon: Baby,
      description:
        'Conduct monthly length/height and weight monitoring, supplementary nutrition distribution, and offline home visits.',
    },
    {
      title: 'District Supervisors',
      roleKey: 'Sector Surveillance',
      icon: ShieldCheck,
      description:
        'Oversee 40+ Anganwadi centres, conduct faltering triage across sectors, review high-risk SAM cases, and allocate follow-ups.',
    },
    {
      title: 'Medical Officers',
      roleKey: 'Clinical Referral Care',
      icon: Stethoscope,
      description:
        'Conduct pediatric clinical evaluations at PHCs/NRCs, verify medical faltering flags, and direct therapeutic interventions.',
    },
    {
      title: 'School Health Staff',
      roleKey: 'Primary Education',
      icon: GraduationCap,
      description:
        'Monitor school-age children (5–19 years) using WHO growth reference charts, assess mid-day meal nutrition, and record health camps.',
    },
    {
      title: 'Parents & Guardians',
      roleKey: 'Family Nutrition Portal',
      icon: Users,
      description:
        'Directly access child longitudinal growth trajectories, receive plain-language nutritional guidance, and track immunizations.',
    },
  ];

  return (
    <div className="space-y-24 sm:space-y-32 pt-20 pb-16">
      {/* =================================================================== */}
      {/* 1. HERO SECTION                                                     */}
      {/* =================================================================== */}
      <section id="hero" className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#167D52] via-[#126642] to-[#0A3D25] text-white p-7 sm:p-12 lg:p-16 shadow-2xl shadow-[#167D52]/20">
          {/* Subtle background glow rings */}
          <div className="absolute -right-20 -bottom-20 w-96 h-96 rounded-full bg-white/5 pointer-events-none blur-3xl" />
          <div className="absolute right-1/3 -top-20 w-80 h-80 rounded-full bg-[#22C55E]/15 pointer-events-none blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Content (7 cols) */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs sm:text-sm font-medium text-emerald-100 shadow-xs">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>Next-Generation Child Nutrition &amp; Growth Intelligence</span>
              </div>

              {/* Title & Tagline */}
              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
                  {APP_CONFIG.NAME}
                </h1>
                <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-emerald-200 tracking-tight">
                  Healthy Children. Brighter Tomorrow.
                </p>
              </div>

              {/* Description */}
              <p className="text-base sm:text-lg text-emerald-50/95 leading-relaxed font-normal max-w-2xl mx-auto lg:mx-0">
                A field-optimized, offline-first digital growth monitoring platform empowering Anganwadi workers, supervisors, and healthcare professionals to detect stunting, wasting, and growth faltering before acute complications emerge.
              </p>

              {/* Feature Pills */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1 text-xs text-emerald-100">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 border border-white/15">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  WHO 2006 &amp; 2007 Standards
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 border border-white/15">
                  <WifiOff className="w-3.5 h-3.5 text-emerald-300" />
                  100% Offline-First PWA
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 border border-white/15">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  Poshan Tracker Aligned
                </span>
              </div>

              {/* CTA Buttons */}
              <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3.5">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-white text-[#167D52] hover:bg-emerald-50 font-bold text-base shadow-lg shadow-black/10 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>Get Started with Demo</span>
                  <ArrowRight className="w-5 h-5" />
                </Link>

                <a
                  href="#preview"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-base border border-white/25 transition-all backdrop-blur-xs"
                >
                  <Eye className="w-5 h-5 text-emerald-200" />
                  <span>Explore Platform Previews</span>
                </a>
              </div>

              {/* Quick Info Bar */}
              <div className="pt-2 text-xs text-emerald-200/90 flex items-center justify-center lg:justify-start gap-2">
                <KeyRound className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>1-Click sample accounts ready for evaluation &bull; Zero setup required</span>
              </div>
            </div>

            {/* Right Illustration / Logo (5 cols) */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <div className="relative group">
                <div className="absolute -inset-2 rounded-3xl bg-gradient-to-r from-emerald-400 to-teal-300 opacity-20 blur-xl group-hover:opacity-30 transition-opacity" />
                <div className="relative p-3 sm:p-4 rounded-3xl bg-white/10 backdrop-blur-md border border-white/30 shadow-2xl">
                  <img
                    src="/logo.png"
                    alt="SUPOSHIT Official Logo"
                    className="w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 object-contain rounded-2xl bg-white shadow-inner p-2"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. ABOUT SUPOSHIT                                                   */}
      {/* =================================================================== */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-[#167D52] bg-[#EAF6F0] px-3 py-1 rounded-full border border-[#9DD2BC]/40">
            About the Platform
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#132A1E] tracking-tight">
            Transforming Child Nutrition Surveillance in India
          </h2>
          <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
            Malnutrition during the first 1,000 days of life causes irreversible cognitive and physical deficits. SUPOSHIT bridges the critical gap between field data entry and clinical action.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left: The Challenge */}
          <div className="space-y-6 bg-white p-6 sm:p-8 rounded-3xl border border-[#E8EEE6] shadow-sm">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-semibold border border-red-200">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <span>The Frontline Challenge</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#132A1E]">
              Why Traditional Monitoring Leaves Vulnerable Children Behind
            </h3>
            <ul className="space-y-4 text-sm text-[#475569]">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  <strong>Delayed Faltering Detection:</strong> Paper records and isolated visits fail to surface slow, consecutive weight loss until Severe Acute Malnutrition (SAM) has already set in.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  <strong>Measurement Posture Inconsistencies:</strong> Recumbent length (under 24 months) and standing height (24 months and older) require a ±0.7 cm protocol conversion that is frequently missed in manual registers.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  <strong>Connectivity Barriers:</strong> Rural Anganwadis often lack continuous cellular data, causing paper backlogs or abandoned digital entries.
                </span>
              </li>
            </ul>
          </div>

          {/* Right: The SUPOSHIT Solution */}
          <div className="space-y-6 bg-[#F4F9F6] p-6 sm:p-8 rounded-3xl border border-[#9DD2BC]/40 shadow-sm">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#EAF6F0] text-[#167D52] text-xs font-semibold border border-[#9DD2BC]/50">
              <ShieldCheck className="w-4 h-4 text-[#167D52]" />
              <span>The SUPOSHIT Solution</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#132A1E]">
              Proactive, Automated, and Clinically Verified Surveillance
            </h3>
            <ul className="space-y-4 text-sm text-[#334A3E]">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#167D52] text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  ✓
                </span>
                <span>
                  <strong>Instant WHO Box-Cox Analytics:</strong> Automated LMS calculation derives HAZ, WAZ, WHZ, and BAZ z-scores in milliseconds, with zero calculation burden on frontline staff.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#167D52] text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  ✓
                </span>
                <span>
                  <strong>Longitudinal Faltering Signals:</strong> Detects sharp weight drops over consecutive visits, prioritizing children for Urgent Human Review before clinical deterioration.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#167D52] text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  ✓
                </span>
                <span>
                  <strong>True Offline-First Architecture:</strong> Progressive Web App with local IndexedDB storage guarantees 100% functionality without internet, syncing reliably when connected.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. CORE FEATURES                                                    */}
      {/* =================================================================== */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-[#167D52] bg-[#EAF6F0] px-3 py-1 rounded-full border border-[#9DD2BC]/40">
            System Capabilities
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#132A1E] tracking-tight">
            8 Pillars of Comprehensive Growth Intelligence
          </h2>
          <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
            Engineered to support every stage of child healthcare—from frontline field registration to district-level referral coordination.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {coreFeatures.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-6 rounded-2xl bg-white border border-[#E8EEE6] hover:border-[#167D52]/40 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-[#EAF6F0] text-[#167D52] group-hover:bg-[#167D52] group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-lg text-[#132A1E] tracking-tight group-hover:text-[#167D52] transition-colors">
                    {feat.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                    {feat.description}
                  </p>
                </div>
                <div className="pt-4 mt-2 border-t border-[#F1F5F0] text-[11px] font-semibold text-[#167D52]">
                  Pillar 0{idx + 1}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. PLATFORM PREVIEW (INTERACTIVE SHOWCASE)                          */}
      {/* =================================================================== */}
      <section id="preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#167D52] bg-[#EAF6F0] px-3 py-1 rounded-full border border-[#9DD2BC]/40">
            Platform Previews
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#132A1E] tracking-tight">
            Explore the Live Application Interface
          </h2>
          <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
            High-fidelity previews of the working SUPOSHIT application. Experience the actual screens used by frontline Anganwadi workers and supervisors.
          </p>
        </div>

        {/* Tab Selector Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 bg-[#E8EEE6]/60 rounded-2xl max-w-4xl mx-auto mb-8">
          {previewTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActivePreviewTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activePreviewTab === tab.id
                  ? 'bg-white text-[#167D52] shadow-sm'
                  : 'text-[#475569] hover:text-[#132A1E] hover:bg-white/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Active Tab Preview Display */}
        <div className="bg-white rounded-3xl border border-[#E8EEE6] p-6 sm:p-8 lg:p-10 shadow-lg shadow-black/5 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Metadata & Highlights (5 cols) */}
          <div className="lg:col-span-5 space-y-5 order-2 lg:order-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAF6F0] text-[#167D52] text-xs font-semibold border border-[#9DD2BC]/40">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{currentPreview.badge}</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#132A1E] tracking-tight">
              {currentPreview.title}
            </h3>

            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {currentPreview.description}
            </p>

            <div className="space-y-2.5 pt-2">
              <h4 className="text-xs font-bold text-[#132A1E] uppercase tracking-wider">
                Key Features Included:
              </h4>
              <ul className="space-y-2 text-xs sm:text-sm text-[#334A3E]">
                {currentPreview.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#167D52] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#167D52] text-white hover:bg-[#126642] font-semibold text-sm shadow-sm transition-all"
              >
                <span>Launch This Screen in Demo</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F8FAF6] border border-[#E8EEE6] text-[11px] text-[#64748B]">
              <strong>Transparency Notice:</strong> All displayed clinical records are synthetic demo fixtures strictly adhering to Poshan Tracker anthropometric parameters.
            </div>
          </div>

          {/* Right: Screenshot Frame (7 cols) */}
          <div className="lg:col-span-7 order-1 lg:order-2">
            <div className="rounded-2xl overflow-hidden border-2 border-[#132A1E]/10 shadow-2xl bg-slate-900 group">
              <div className="bg-[#132A1E] px-4 py-2 flex items-center justify-between text-xs text-slate-400 border-b border-white/10">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                  <span className="ml-2 font-mono text-[11px] text-slate-300">
                    SUPOSHIT &bull; {currentPreview.label}
                  </span>
                </div>
                <span className="text-[10px] uppercase font-semibold text-emerald-400">
                  Live View
                </span>
              </div>
              <img
                src={currentPreview.image}
                alt={`${currentPreview.label} Screenshot`}
                className="w-full h-auto object-cover max-h-[500px] transition-transform duration-300 group-hover:scale-[1.01]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 5. HOW IT WORKS (CLINICAL WORKFLOW)                                */}
      {/* =================================================================== */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-[#167D52] bg-[#EAF6F0] px-3 py-1 rounded-full border border-[#9DD2BC]/40">
            Field Workflow
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#132A1E] tracking-tight">
            How SUPOSHIT Works in 6 Streamlined Steps
          </h2>
          <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
            Designed for ease-of-use by frontline staff while maintaining strict clinical and mathematical rigor.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {howItWorksSteps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative p-6 sm:p-7 rounded-3xl bg-white border border-[#E8EEE6] shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-2xl sm:text-3xl font-black text-[#167D52]/30">
                      {item.step}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-[#EAF6F0] text-[#167D52] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-[#132A1E] tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =================================================================== */}
      {/* 6. WHO WE SERVE (Compact Healthcare Continuum Overview)             */}
      {/* =================================================================== */}
      <section id="who-we-serve" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-[#167D52] bg-[#EAF6F0] px-3 py-1 rounded-full border border-[#9DD2BC]/40">
            Ecosystem Stakeholders
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#132A1E] tracking-tight">
            Who We Serve
          </h2>
          <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
            Connecting frontline health workers, educational institutions, clinical officers, and families across the continuum of care.
          </p>
        </div>

        {/* Compact 5-Group Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {userGroups.map((group) => {
            const Icon = group.icon;
            return (
              <div
                key={group.title}
                className="p-5 rounded-2xl border border-[#E8EEE6] bg-white hover:border-[#167D52]/40 hover:shadow-xs transition-all flex flex-col justify-between space-y-3 group"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EAF6F0] text-[#167D52] flex items-center justify-center transition-transform group-hover:scale-105">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-[#167D52] uppercase tracking-wider block">
                      {group.roleKey}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-[#132A1E] tracking-tight mt-0.5">
                      {group.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    {group.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Informative Governance Note with Link to Registration */}
        <div className="mt-8 p-4 rounded-2xl bg-[#F9FAF7] border border-[#E8EEE6] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-2.5 text-center sm:text-left">
            <ShieldCheck className="w-5 h-5 text-[#167D52] shrink-0" />
            <span>
              Role-based access control and institutional verification are configured during account creation.
              Privileged roles require verified institutional credentials.
            </span>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 font-semibold text-[#167D52] hover:text-[#126642] hover:underline shrink-0"
          >
            <span>Select role during registration</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 7. FINAL CALL TO ACTION (Refined Healthcare Product Presentation)   */}
      {/* =================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#167D52]/20 bg-[#167D52] text-white p-8 sm:p-10 lg:p-12 text-center space-y-5 shadow-sm">
          <div className="space-y-2 max-w-3xl mx-auto">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
              Explore the SUPOSHIT Platform
            </h2>
            <p className="text-sm sm:text-base text-emerald-100 leading-relaxed">
              Discover how SUPOSHIT supports child growth monitoring, WHO-based anthropometric assessment, early-warning identification and follow-up management.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-[#167D52] hover:bg-emerald-50 font-semibold text-sm shadow-xs transition-colors"
            >
              <span>Sign In to Healthcare Portal</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <a
              href="#preview"
              onClick={(e) => {
                e.preventDefault();
                document.querySelector('#preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#126642] hover:bg-[#0E5336] text-white font-medium text-sm border border-emerald-400/30 transition-colors"
            >
              <Eye className="w-4 h-4 text-emerald-200" />
              <span>Review Platform Screenshots</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
