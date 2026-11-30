import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  Activity,
  Baby,
  LineChart,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Search,
  Lock,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Badge,
  Input,
  Label,
  PageHeader,
  SectionHeader,
} from '../components/ui';
import { LoadingSpinner } from '../components/common';
import { APP_CONFIG, ROLE_LABELS, ROLES } from '../constants';
import { useAppStore } from '../store/useAppStore';

export const WelcomePage = ({ onToggleLayoutPreview, isPreviewingLayout = false }) => {
  const navigate = useNavigate();
  const { currentRole, setCurrentRole } = useAppStore();

  // Interactive showcase state for Design System verification
  const [btnLoading, setBtnLoading] = useState(false);
  const [testInputVal, setTestInputVal] = useState('Ananya Sharma');
  const [hasInputError, setHasInputError] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* View Switcher / Layout Preview Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-white rounded-2xl border border-[#E8EEE6] shadow-xs">
        <div className="flex items-center gap-2.5">
          <Badge variant="primary" icon={Sparkles} dot>
            Phase 2 Design System
          </Badge>
          <span className="text-xs text-[#64748B] hidden sm:inline">
            Interactive UI &amp; Layout Demonstration
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={isPreviewingLayout ? 'primary' : 'outline'}
            size="sm"
            icon={Eye}
            onClick={onToggleLayoutPreview}
          >
            {isPreviewingLayout ? 'Active: App Shell Mode' : 'Toggle Full App Shell'}
          </Button>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#167D52] via-[#126642] to-[#0D4E33] text-white p-7 sm:p-12 shadow-lg shadow-[#167D52]/15">
        {/* Subtle decorative background rings */}
        <div className="absolute -right-16 -bottom-16 w-80 h-80 rounded-full bg-white/5 pointer-events-none blur-2xl" />
        <div className="absolute right-1/4 -top-12 w-64 h-64 rounded-full bg-[#22C55E]/10 pointer-events-none blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-medium text-emerald-100">
              <HeartPulse className="w-3.5 h-3.5 text-emerald-300" />
              Frontline Healthcare &amp; Child Growth Intelligence
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
                {APP_CONFIG.NAME}
              </h1>
              <p className="text-lg sm:text-xl font-medium text-emerald-50">
                {APP_CONFIG.TAGLINE}
              </p>
            </div>

            <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed font-normal">
              A trustworthy, field-optimized clinical growth monitoring platform designed for Anganwadi workers,
              school health coordinators, medical officers, and district supervisors. Built to accelerate early
              detection of stunting, wasting, underweight, and nutritional anemia in children aged 0–14.
            </p>

            {/* Authentication Entry Points (Phase 3A Active Routes) */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Button
                variant="secondary"
                size="lg"
                icon={Baby}
                rightIcon={ArrowRight}
                className="bg-white text-[#167D52] hover:bg-emerald-50 font-semibold shadow-md"
                onClick={() => navigate('/login')}
              >
                Anganwadi Portal Access
              </Button>

              <Button
                variant="outline-inverted"
                size="lg"
                icon={ShieldCheck}
                onClick={() => navigate('/login')}
              >
                Medical Officer &amp; Supervisor Login
              </Button>
            </div>

            <div className="pt-2 flex items-center gap-2 text-xs text-emerald-200/80">
              <Lock className="w-3.5 h-3.5" />
              <span>Phase 3A Login Interface Ready &bull; Live client authentication service configured</span>
            </div>
          </div>

          {/* Right Logo Showcase */}
          <div className="shrink-0 flex items-center justify-center lg:justify-end">
            <div className="p-3 sm:p-4 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 shadow-2xl">
              <img
                src="/logo.png"
                alt="SUPOSHIT Official Logo"
                className="w-48 h-48 sm:w-60 sm:h-60 md:w-72 md:h-72 object-contain rounded-2xl bg-white shadow-inner"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Target Healthcare Personas */}
      <section className="space-y-4">
        <SectionHeader
          title="Tailored for Diverse Frontline Roles"
          subtitle="Specialized interfaces optimized for field operations and district administration"
          icon={ShieldCheck}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              role: ROLES.ANGANWADI_WORKER,
              title: 'Anganwadi Workers',
              desc: 'High-contrast, offline-first mobile growth logging, rapid tape/weight entries & instant WHO Z-scores.',
              tag: 'Mobile First',
            },
            {
              role: ROLES.SCHOOL_STAFF,
              title: 'School Health Staff',
              desc: 'Bulk BMI tracking, mid-day meal nutrition indicators & periodic visual health screening.',
              tag: 'Periodic Screening',
            },
            {
              role: ROLES.HEALTHCARE_PROFESSIONAL,
              title: 'Medical Officers / PHC',
              desc: 'Severe acute malnutrition (SAM) clinical reviews, hemoglobin diagnostic referrals & NRC triage.',
              tag: 'Clinical Care',
            },
            {
              role: ROLES.SUPERVISOR,
              title: 'CDPO & Supervisors',
              desc: 'Sector-wide nutrition heatmaps, coverage audits, Poshan Tracker synchronizations & supply logistics.',
              tag: 'Governance',
            },
          ].map((persona) => (
            <Card
              key={persona.role}
              hoverable
              className={`cursor-pointer border-2 transition-all ${
                currentRole === persona.role ? 'border-[#167D52] ring-2 ring-[#167D52]/10 bg-emerald-50/20' : 'border-[#E8EEE6]'
              }`}
              onClick={() => setCurrentRole(persona.role)}
            >
              <CardContent className="p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <Badge variant={currentRole === persona.role ? 'primary' : 'neutral'} size="sm">
                    {persona.tag}
                  </Badge>
                  {currentRole === persona.role && (
                    <span className="text-[10px] font-bold text-[#167D52] uppercase tracking-wider">
                      Selected
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-[#132A1E]">{persona.title}</h3>
                <p className="text-xs text-[#64748B] leading-relaxed">{persona.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Interactive Design System Gallery */}
      <section className="space-y-6">
        <PageHeader
          title="SUPOSHIT Design System Components"
          description="A complete library of accessible, healthcare-grade UI primitives built specifically for frontline mobile devices and desktop monitoring stations."
          badge={
            <Badge variant="success" icon={CheckCircle2}>
              Production Ready
            </Badge>
          }
        />

        {/* Component Tabs */}
        <div className="flex border-b border-[#E8EEE6] gap-2 overflow-x-auto pb-1">
          {[
            { id: 'overview', label: '1. Buttons & Badges' },
            { id: 'inputs', label: '2. Form Inputs & Labels' },
            { id: 'cards', label: '3. Cards & Headers' },
            { id: 'tokens', label: '4. Design Tokens & Palette' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-xs sm:text-sm font-medium rounded-xl whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#167D52] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#132A1E] hover:bg-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Buttons & Badges */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Button Variants &amp; Interactive States</CardTitle>
                <CardDescription>
                  Touch-optimized with minimum 44px tap targets for Anganwadi field workers.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#64748B]">Semantic Variants</p>
                  <div className="flex flex-wrap gap-2.5 items-center">
                    <Button variant="primary" icon={Baby}>Primary (#167D52)</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="outline">Outline</Button>
                    <Button variant="danger">Danger</Button>
                    <Button variant="ghost">Ghost</Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#64748B]">Sizes &amp; Loading State</p>
                  <div className="flex flex-wrap gap-2.5 items-center">
                    <Button size="sm">Small (sm)</Button>
                    <Button size="md">Medium (md)</Button>
                    <Button size="lg">Large (lg)</Button>
                    <Button
                      variant="primary"
                      isLoading={btnLoading}
                      onClick={() => {
                        setBtnLoading(true);
                        setTimeout(() => setBtnLoading(false), 1500);
                      }}
                    >
                      {btnLoading ? 'Processing...' : 'Click to Test Loading'}
                    </Button>
                    <Button disabled variant="primary">Disabled</Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Badges &amp; Status Indicators</CardTitle>
                <CardDescription>
                  Clinical indicators for malnutrition severity and referral progress.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#64748B]">Clinical Status Variants</p>
                  <div className="flex flex-wrap gap-2 items-center">
                    <Badge variant="primary" dot>Normal Growth</Badge>
                    <Badge variant="success" dot>Nutritional Recovery</Badge>
                    <Badge variant="warning" dot>Moderate Stunting (MAM)</Badge>
                    <Badge variant="danger" dot>Severe Wasting (SAM)</Badge>
                    <Badge variant="info" dot>NRC Referred</Badge>
                    <Badge variant="neutral">Pending Verification</Badge>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#64748B]">With Contextual Icons</p>
                  <div className="flex flex-wrap gap-2 items-center">
                    <Badge variant="success" icon={CheckCircle2}>Growth Target Met</Badge>
                    <Badge variant="danger" icon={AlertTriangle}>Anemia Alert: Severe</Badge>
                    <Badge variant="info" icon={Smartphone}>Sync Status: Live</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tab 2: Form Inputs & Labels */}
        {activeTab === 'inputs' && (
          <Card>
            <CardHeader>
              <CardTitle>Form Controls &amp; Validation States</CardTitle>
              <CardDescription>
                Accessible, keyboard-navigable inputs with clear error messaging and focus rings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 max-w-2xl">
              <div className="space-y-1.5">
                <Label htmlFor="childName" required>
                  Child Full Name
                </Label>
                <Input
                  id="childName"
                  placeholder="Enter child's full name"
                  value={testInputVal}
                  onChange={(e) => setTestInputVal(e.target.value)}
                  icon={Search}
                  helperText="Search child across AWC register or enter new record."
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="metricInput" required>
                    Weight Measurement (kg)
                  </Label>
                  <button
                    type="button"
                    onClick={() => setHasInputError(!hasInputError)}
                    className="text-[11px] font-medium text-[#167D52] hover:underline"
                  >
                    Toggle Error State: {hasInputError ? 'Active' : 'Off'}
                  </button>
                </div>
                <Input
                  id="metricInput"
                  placeholder="e.g. 11.4"
                  defaultValue="11.4"
                  error={hasInputError ? 'Recorded weight is outside biologically plausible threshold (0.5kg - 60kg)' : undefined}
                  helperText={!hasInputError ? 'Standard calibrated scale measurement.' : undefined}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="disabledInput" optional>
                  POSHAN Central UID
                </Label>
                <Input
                  id="disabledInput"
                  defaultValue="POSHAN-IN-908212"
                  disabled
                  helperText="Synchronized from government server (read-only)."
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tab 3: Cards & Headers */}
        {activeTab === 'cards' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card hoverable>
              <CardHeader>
                <CardTitle>Interactive Hoverable Card</CardTitle>
                <CardDescription>
                  Supports subtle elevation, hover border accent, and rounded healthcare surface.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Hover over this card to verify the smooth transition, elevation lift, and
                  subtle green border highlight specified in the Phase 2 design tokens.
                </p>
              </CardContent>
              <CardFooter className="flex justify-between items-center">
                <Badge variant="primary">Interactive Demo</Badge>
                <Button size="sm" variant="ghost">Learn More &rarr;</Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <SectionHeader
                  title="Section Header Component"
                  subtitle="Consistent section divider with icon accent"
                  icon={HeartPulse}
                />
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-[#64748B]">
                  Used across future child growth monitoring, malnutrition referral, and screening sections.
                </p>
                <div className="p-3 rounded-xl bg-[#F5F7F2] border border-[#E8EEE6] flex items-center justify-between">
                  <span className="text-xs font-medium text-[#132A1E]">Live Spinner Verification:</span>
                  <LoadingSpinner size="sm" label="Calibrating" inline />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tab 4: Design Tokens & Palette */}
        {activeTab === 'tokens' && (
          <Card>
            <CardHeader>
              <CardTitle>SUPOSHIT Palette &amp; Token Architecture</CardTitle>
              <CardDescription>
                Strictly adheres to the approved healthcare visual identity guidelines.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 text-xs">
                {[
                  { name: 'Primary Green', hex: '#167D52', text: 'text-white', bg: 'bg-[#167D52]', desc: 'Trust & Healthcare' },
                  { name: 'Fresh Green Accent', hex: '#22C55E', text: 'text-white', bg: 'bg-[#22C55E]', desc: 'Vitality & Growth' },
                  { name: 'Warm Off-White', hex: '#F5F7F2', text: 'text-[#132A1E]', bg: 'bg-[#F5F7F2] border border-slate-300', desc: 'Calm Background' },
                  { name: 'Pure Surface', hex: '#FFFFFF', text: 'text-[#132A1E]', bg: 'bg-white border border-slate-300', desc: 'Card Surface' },
                  { name: 'Dark Charcoal Text', hex: '#132A1E', text: 'text-white', bg: 'bg-[#132A1E]', desc: 'High Contrast' },
                  { name: 'Muted Text', hex: '#64748B', text: 'text-white', bg: 'bg-[#64748B]', desc: 'Labels & Hints' },
                  { name: 'Warning Amber', hex: '#F59E0B', text: 'text-white', bg: 'bg-[#F59E0B]', desc: 'Moderate Risk (MAM)' },
                  { name: 'Danger Muted Red', hex: '#DC2626', text: 'text-white', bg: 'bg-[#DC2626]', desc: 'Severe Risk (SAM)' },
                  { name: 'Clinical Success', hex: '#16A34A', text: 'text-white', bg: 'bg-[#16A34A]', desc: 'Adequate Growth' },
                  { name: 'Subtle Light Green', hex: '#EAF6F0', text: 'text-[#167D52]', bg: 'bg-[#EAF6F0] border border-[#9DD2BC]', desc: 'Pills & Badges' },
                ].map((color) => (
                  <div key={color.name} className="p-3 rounded-xl border border-[#E8EEE6] bg-white space-y-2">
                    <div className={`h-12 rounded-lg flex items-center justify-center font-mono text-[11px] font-semibold ${color.bg} ${color.text}`}>
                      {color.hex}
                    </div>
                    <div>
                      <p className="font-semibold text-[#132A1E] text-xs truncate">{color.name}</p>
                      <p className="text-[10px] text-[#64748B]">{color.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Mobile Optimization Callout */}
      <section className="p-6 rounded-2xl bg-white border border-[#E8EEE6] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EAF6F0] text-[#167D52] flex items-center justify-center shrink-0 border border-[#9DD2BC]/50">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#132A1E]">Frontline Mobile Priority</h4>
            <p className="text-xs text-[#64748B] mt-0.5">
              Tested for single-hand mobile operations, high-contrast outdoor sunlight visibility, and touch targets ≥ 44px.
            </p>
          </div>
        </div>
        <Badge variant="primary" size="md">
          Mobile Navigation Active
        </Badge>
      </section>
    </div>
  );
};

export default WelcomePage;
