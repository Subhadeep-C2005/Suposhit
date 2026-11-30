/**
 * ============================================================================
 * SUPOSHIT – GROWTH TRAJECTORY & FALTERING SIGNALS SECTION (PHASE 7B)
 * ============================================================================
 * 
 * Clinical Governance Notice:
 * Frontline longitudinal trajectory visualization and early growth-faltering
 * signal review for Anganwadi Workers, ANMs, and Supervisors.
 * 
 * - Decision support tool; does NOT provide automated clinical diagnoses.
 * - Displays exact velocities, interval days, and z-score channel crossings.
 * - Reusable and responsive across Desktop, Tablet, and Mobile viewports.
 */

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  Scale,
  Ruler,
  Info,
  Clock,
  ArrowRight,
  X,
  FileCheck,
  ExternalLink,
  ChevronRight,
  ListChecks,
} from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  Button,
} from '../ui';

export const GrowthTrajectorySection = ({
  child,
  trajectoryData,
  onSelectVisit,
  onOpenCorrection,
}) => {
  const [selectedSignalForModal, setSelectedSignalForModal] = useState(null);
  const [checkedGuidanceItems, setCheckedGuidanceItems] = useState({});

  if (!trajectoryData || !trajectoryData.visits || trajectoryData.visits.length === 0) {
    return (
      <Card className="border border-slate-200 shadow-xs">
        <CardContent className="p-8 text-center text-slate-500">
          <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="font-semibold text-slate-700">No Longitudinal History Recorded</p>
          <p className="text-xs text-slate-500 mt-1">
            At least two visits separated by &gt; 14 days are required to calculate velocity and faltering signals.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { summary, visits, signals, pattern, counts } = trajectoryData;

  // Toggle guidance checklist item
  const handleToggleChecklist = (signalCode, itemIndex) => {
    const key = `${signalCode}_${itemIndex}`;
    setCheckedGuidanceItems((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Recharts formatted data
  const chartPoints = visits.map((v) => {
    const d = new Date(v.date);
    const shortDate = isNaN(d.getTime())
      ? v.date
      : d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

    return {
      date: shortDate,
      fullDate: v.date,
      ageDisplay: v.preciseAge?.ageDisplay || `${v.ageMonths} mo`,
      weight: Number(v.weightKg),
      height: Number(v.heightCm),
      deltaWeight: v.interval?.deltaWeightKg ?? 0,
      weightVel: v.interval?.weightVelocityKgMo ?? 0,
      heightVel: v.interval?.heightVelocityCmMo ?? 0,
      waz: v.whoAssessment?.indicators?.WFA?.zScore ?? null,
      haz: v.whoAssessment?.indicators?.HAZ?.zScore ?? null,
    };
  });

  // Custom Chart Tooltip
  const CustomTrajectoryTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-lg text-xs space-y-1.5 min-w-[180px]">
          <div className="border-b border-slate-100 pb-1">
            <p className="font-bold text-slate-900">{data.fullDate}</p>
            <p className="text-[11px] text-slate-500">Age: {data.ageDisplay}</p>
          </div>
          <div className="space-y-1 font-mono text-[11px]">
            <p className="text-emerald-700 flex justify-between">
              <span>Weight:</span>
              <strong>{data.weight} kg</strong>
            </p>
            <p className="text-sky-700 flex justify-between">
              <span>Height:</span>
              <strong>{data.height} cm</strong>
            </p>
            {data.weightVel !== null && (
              <p className="text-amber-800 flex justify-between text-[10px]">
                <span>Velocity:</span>
                <span>{data.weightVel > 0 ? `+${data.weightVel}` : data.weightVel} kg/mo</span>
              </p>
            )}
            {data.waz !== null && (
              <p className="text-slate-600 flex justify-between text-[10px] border-t border-slate-100 pt-0.5">
                <span>WAZ:</span>
                <span>{data.waz > 0 ? `+${data.waz}` : data.waz} SD</span>
              </p>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6" data-testid="trajectory-tab-content">
      {/* ------------------------------------------------------------------- */}
      {/* 1. Header & Clinical Governance Notice                              */}
      {/* ------------------------------------------------------------------- */}
      <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300">
                <TrendingUp className="w-5 h-5" />
              </span>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                Longitudinal Growth Trajectory & Early Faltering Signals
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl">
              Chronological velocity and trajectory assessment across actual measurement visits. Identifies potential
              growth stagnation and WHO z-score channel deviations before acute undernutrition develops.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-xs text-xs font-semibold text-emerald-200 border border-white/10 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>{summary.totalVisits} Monitoring Visits ({summary.totalSpanMonths} Months)</span>
            </span>
          </div>
        </div>

        {/* Non-Diagnostic Decision Support Disclaimer */}
        <div className="mt-4 pt-3.5 border-t border-white/15 flex items-start gap-2.5 text-xs text-emerald-200/90 leading-relaxed">
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
          <p>
            <strong>Clinical Safety Notice:</strong> Growth trajectories and faltering signals are automated
            early-warning decision-support indicators. They do NOT constitute medical diagnoses or prescriptions.
            Always correlate findings with clinical history, recent illness episodes, and refer to medical officers as
            appropriate.
          </p>
        </div>
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* 2. Trajectory KPI Summary Cards (4 Columns)                         */}
      {/* ------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card A: Overall Trajectory Pattern */}
        <Card className="border border-slate-200 shadow-xs" data-testid="trajectory-pattern-card">
          <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Trajectory Pattern
                </span>
                <Badge variant={pattern.badgeVariant} size="sm" dot>
                  {pattern.label}
                </Badge>
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {pattern.description}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between items-center">
              <span>Span: {summary.totalSpanDays} days</span>
              <span className="font-semibold text-slate-700">{summary.totalVisits} visits</span>
            </div>
          </CardContent>
        </Card>

        {/* Card B: Weight Velocity */}
        <Card className="border border-slate-200 shadow-xs" data-testid="trajectory-weight-velocity-card">
          <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Weight Velocity</span>
                </span>
                <Badge
                  variant={
                    summary.latestWeightVelocityKgMo === null
                      ? 'neutral'
                      : summary.latestWeightVelocityKgMo > 0.05
                      ? 'success'
                      : summary.latestWeightVelocityKgMo < 0
                      ? 'danger'
                      : 'warning'
                  }
                  size="sm"
                >
                  {summary.latestWeightVelocityKgMo === null
                    ? 'Interval Too Short'
                    : summary.latestWeightVelocityKgMo >= 0
                    ? `+${summary.latestWeightVelocityKgMo} kg/mo`
                    : `${summary.latestWeightVelocityKgMo} kg/mo`}
                </Badge>
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {summary.latestWeightVelocityKgMo !== null
                  ? `${summary.latestWeightVelocityKgMo >= 0 ? '+' : ''}${summary.latestWeightVelocityKgMo}`
                  : 'N/A'}{' '}
                <span className="text-xs font-semibold text-slate-500">kg/month</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {summary.currentBenchmark?.isSupported
                  ? `Expected increment: ≥ ${summary.currentBenchmark.minWeightIncrementKg >= 0 ? `+${summary.currentBenchmark.minWeightIncrementKg}` : summary.currentBenchmark.minWeightIncrementKg} kg over official ${summary.currentBenchmark.intervalLabel} (WHO 2009).`
                  : summary.currentBenchmark?.reason
                  ? summary.currentBenchmark.reason
                  : 'WHO velocity standards apply to 0–24 months & official intervals only.'}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-600 flex justify-between items-center">
              <span>Net Gain from Baseline:</span>
              <strong className={summary.netWeightGainKg >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                {summary.netWeightGainKg >= 0 ? `+${summary.netWeightGainKg}` : summary.netWeightGainKg} kg
              </strong>
            </div>
          </CardContent>
        </Card>

        {/* Card C: Height Velocity */}
        <Card className="border border-slate-200 shadow-xs" data-testid="trajectory-height-velocity-card">
          <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5 text-sky-600" />
                  <span>Height Velocity</span>
                </span>
                <Badge
                  variant={
                    summary.latestHeightVelocityCmMo === null
                      ? 'neutral'
                      : summary.latestHeightVelocityCmMo >= 0.5
                      ? 'success'
                      : summary.latestHeightVelocityCmMo < 0
                      ? 'danger'
                      : 'warning'
                  }
                  size="sm"
                >
                  {summary.latestHeightVelocityCmMo === null
                    ? 'Interval Too Short'
                    : summary.latestHeightVelocityCmMo >= 0
                    ? `+${summary.latestHeightVelocityCmMo} cm/mo`
                    : `${summary.latestHeightVelocityCmMo} cm/mo`}
                </Badge>
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {summary.latestHeightVelocityCmMo !== null
                  ? `${summary.latestHeightVelocityCmMo >= 0 ? '+' : ''}${summary.latestHeightVelocityCmMo}`
                  : 'N/A'}{' '}
                <span className="text-xs font-semibold text-slate-500">cm/month</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {summary.currentBenchmark?.isSupported
                  ? summary.currentBenchmark.minLengthIncrementCm !== null
                    ? `Expected increment: ≥ +${summary.currentBenchmark.minLengthIncrementCm} cm over official ${summary.currentBenchmark.intervalLabel} (WHO 2009).`
                    : 'WHO 2009 does not publish 1-month length velocity standards (measurement noise).'
                  : summary.currentBenchmark?.reason
                  ? summary.currentBenchmark.reason
                  : 'WHO velocity standards apply to 0–24 months & official intervals only.'}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-600 flex justify-between items-center">
              <span>Net Linear Growth:</span>
              <strong className="text-sky-700">
                {summary.netHeightGainCm >= 0 ? `+${summary.netHeightGainCm}` : summary.netHeightGainCm} cm
              </strong>
            </div>
          </CardContent>
        </Card>

        {/* Card D: Early-Warning Signals Summary */}
        <Card className="border border-slate-200 shadow-xs" data-testid="trajectory-signal-summary-card">
          <CardContent className="p-4 sm:p-5 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Faltering Signals</span>
                </span>
                <Badge
                  variant={counts.critical > 0 ? 'danger' : counts.warning > 0 ? 'warning' : 'success'}
                  size="sm"
                >
                  {counts.total} Detected
                </Badge>
              </div>
              <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {counts.total}{' '}
                <span className="text-xs font-semibold text-slate-500">signals active</span>
              </p>
              <div className="flex items-center gap-2 mt-2">
                {counts.critical > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[10px] font-bold">
                    {counts.critical} Critical
                  </span>
                )}
                {counts.warning > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                    {counts.warning} Watch
                  </span>
                )}
                {counts.total === 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    All Normal
                  </span>
                )}
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
              {counts.critical > 0
                ? 'High priority Anganwadi review advised.'
                : counts.warning > 0
                ? 'Regular nutritional monitoring recommended.'
                : 'Growth increments tracking normally.'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* 3. Early-Warning Faltering Signals Panel                            */}
      {/* ------------------------------------------------------------------- */}
      <div data-testid="faltering-signals-section">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-slate-700" />
            <h3 className="text-sm font-bold text-slate-800 tracking-tight">
              Early-Warning Growth Faltering Signals ({signals.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Automated frontline surveillance criteria
          </span>
        </div>

        {signals.length > 0 ? (
          <div className="space-y-3">
            {signals.map((sig) => {
              const isCrit = sig.severity === 'CRITICAL';
              const isWarn = sig.severity === 'WARNING';
              const borderAccent = isCrit
                ? 'border-l-4 border-l-rose-500 bg-rose-50/40 border-slate-200'
                : isWarn
                ? 'border-l-4 border-l-amber-500 bg-amber-50/40 border-slate-200'
                : 'border-l-4 border-l-blue-500 bg-blue-50/40 border-slate-200';

              return (
                <Card
                  key={sig.id}
                  data-testid={`signal-card-${sig.code}`}
                  className={`border shadow-xs transition-all ${borderAccent}`}
                >
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={isCrit ? 'danger' : isWarn ? 'warning' : 'info'}
                            size="sm"
                            className="font-bold uppercase tracking-wider text-[10px]"
                          >
                            {sig.priorityLabel || (isCrit
                              ? 'Urgent Human Review'
                              : isWarn
                              ? 'Follow-up Attention'
                              : 'Informational')}
                          </Badge>
                          {sig.isProvisional && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-100/80 text-amber-900 border border-amber-200">
                              Provisional Screening Rule
                            </span>
                          )}
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                            Category: {sig.category}
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            {sig.title}
                          </span>
                        </div>

                        {/* Criteria detected */}
                        <div className="text-xs text-slate-700 mt-1">
                          <span className="font-semibold text-slate-900">What Was Detected: </span>
                          <span>{sig.criteriaText}</span>
                        </div>

                        {/* Exact context detail */}
                        {sig.context?.detail && (
                          <div className="text-xs font-mono bg-white/80 p-2 rounded-lg border border-slate-200 text-slate-800">
                            {sig.context.detail}
                          </div>
                        )}

                        {/* Clinical Importance */}
                        <div className="text-[11px] text-slate-600">
                          <span className="font-semibold text-slate-700">Why It Matters: </span>
                          <span>{sig.whyImportant}</span>
                        </div>
                      </div>

                      <div className="shrink-0 self-end sm:self-start">
                        <Button
                          variant="secondary"
                          size="sm"
                          data-testid={`btn-view-guidance-${sig.code}`}
                          onClick={() => setSelectedSignalForModal(sig)}
                          className="text-xs gap-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold"
                        >
                          <ListChecks className="w-3.5 h-3.5 text-slate-600" />
                          <span>Action Checklist</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="border border-emerald-200 bg-emerald-50/40 shadow-xs">
            <CardContent className="p-4 sm:p-5 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold text-emerald-900 text-sm">
                  No Early Growth-Faltering Signals Detected
                </p>
                <p className="text-emerald-800/90 leading-relaxed">
                  All interval weight velocities, linear progression, and WHO z-scores are tracking within expected
                  physiological channels. Continue routine monthly growth monitoring at the Anganwadi centre.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* 4. Longitudinal Trajectory Trend Visualizer                         */}
      {/* ------------------------------------------------------------------- */}
      <Card className="border border-slate-200 shadow-xs" data-testid="trajectory-chart">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Longitudinal Trajectory Visual Curve</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              Weight (kg, left axis) and Height (cm, right axis) progression across recorded checkup dates
            </CardDescription>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-emerald-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
              <span>Weight (kg)</span>
            </span>
            <span className="flex items-center gap-1.5 text-sky-700">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" />
              <span>Height (cm)</span>
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartPoints} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={{ stroke: '#CBD5E1' }}
                />
                <YAxis
                  yAxisId="weight"
                  orientation="left"
                  tick={{ fontSize: 11, fill: '#059669' }}
                  tickLine={false}
                  axisLine={{ stroke: '#A7F3D0' }}
                  unit="kg"
                  domain={['dataMin - 1', 'dataMax + 1']}
                />
                <YAxis
                  yAxisId="height"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#0284C7' }}
                  tickLine={false}
                  axisLine={{ stroke: '#BAE6FD' }}
                  unit="cm"
                  domain={['dataMin - 3', 'dataMax + 3']}
                />
                <Tooltip content={<CustomTrajectoryTooltip />} />
                <Line
                  yAxisId="weight"
                  type="monotone"
                  dataKey="weight"
                  name="Weight"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#059669', stroke: '#fff', strokeWidth: 1.5 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  yAxisId="height"
                  type="monotone"
                  dataKey="height"
                  name="Height"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  strokeDasharray="4 4"
                  dot={{ r: 4, fill: '#0284C7', stroke: '#fff', strokeWidth: 1.5 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* ------------------------------------------------------------------- */}
      {/* 5. Chronological Trajectory Table & Timeline                        */}
      {/* ------------------------------------------------------------------- */}
      <Card className="border border-slate-200 shadow-xs" data-testid="trajectory-table">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#167D52]" />
              <span>Chronological Trajectory & Velocity Log ({visits.length} Visits)</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              Sequential anthropometric deltas, calculated velocities, and WHO z-score shifts by visit date
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-600 tracking-wider">
                  <th className="py-3 px-3.5">Visit / Date</th>
                  <th className="py-3 px-3">Age at Visit</th>
                  <th className="py-3 px-3">Weight (kg)</th>
                  <th className="py-3 px-3">Height (cm)</th>
                  <th className="py-3 px-3">Interval</th>
                  <th className="py-3 px-3">Weight Velocity</th>
                  <th className="py-3 px-3">Height Velocity</th>
                  <th className="py-3 px-3">WAZ Shift</th>
                  <th className="py-3 px-3">HAZ Shift</th>
                  <th className="py-3 px-3 text-right">Audit Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {visits.map((v, idx) => {
                  const int = v.interval;
                  const isBaseline = !int.hasPrevious;

                  // Weight Velocity formatting
                  const weightVelText = isBaseline
                    ? 'Baseline'
                    : int.isIntervalValidForVelocity
                    ? `${int.weightVelocityKgMo >= 0 ? '+' : ''}${int.weightVelocityKgMo} kg/mo`
                    : 'Interval <14d';

                  const weightVelVariant = isBaseline
                    ? 'neutral'
                    : int.weightVelocityKgMo > 0.05
                    ? 'success'
                    : int.weightVelocityKgMo < 0
                    ? 'danger'
                    : 'warning';

                  return (
                    <tr
                      key={v.id || idx}
                      className="hover:bg-slate-50/70 transition-colors"
                      data-testid={`trajectory-row-${idx}`}
                    >
                      {/* Visit / Date */}
                      <td className="py-2.5 px-3.5 font-sans font-semibold text-slate-900 whitespace-nowrap">
                        <span className="text-slate-400 font-mono mr-1">#{v.visitIndex}</span>
                        {v.date}
                      </td>

                      {/* Age */}
                      <td className="py-2.5 px-3 font-sans text-slate-600 whitespace-nowrap">
                        {v.preciseAge?.ageDisplay || `${v.ageMonths} mo`}
                      </td>

                      {/* Weight & Delta */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-bold text-slate-900">{v.weightKg} kg</span>
                        {!isBaseline && int.deltaWeightKg !== null && (
                          <span
                            className={`ml-1.5 text-[10px] ${
                              int.deltaWeightKg > 0
                                ? 'text-emerald-700'
                                : int.deltaWeightKg < 0
                                ? 'text-rose-700'
                                : 'text-slate-400'
                            }`}
                          >
                            ({int.deltaWeightKg > 0 ? `+${int.deltaWeightKg}` : int.deltaWeightKg})
                          </span>
                        )}
                      </td>

                      {/* Height & Delta */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-bold text-slate-900">{v.heightCm} cm</span>
                        {!isBaseline && int.deltaHeightCm !== null && (
                          <span
                            className={`ml-1.5 text-[10px] ${
                              int.deltaHeightCm > 0
                                ? 'text-sky-700'
                                : int.deltaHeightCm < 0
                                ? 'text-rose-700'
                                : 'text-slate-400'
                            }`}
                          >
                            ({int.deltaHeightCm > 0 ? `+${int.deltaHeightCm}` : int.deltaHeightCm})
                          </span>
                        )}
                      </td>

                      {/* Interval Days */}
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap font-sans">
                        {isBaseline ? (
                          <span className="text-slate-400 italic">Enrollment</span>
                        ) : (
                          `${int.daysElapsed} days`
                        )}
                      </td>

                      {/* Weight Velocity */}
                      <td className="py-2.5 px-3 whitespace-nowrap font-sans">
                        <Badge variant={weightVelVariant} size="sm" className="font-mono text-[10px]">
                          {weightVelText}
                        </Badge>
                      </td>

                      {/* Height Velocity */}
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap font-sans text-[10px]">
                        {isBaseline ? (
                          <span className="text-slate-400 italic">Baseline</span>
                        ) : int.isIntervalValidForVelocity ? (
                          <span className={int.heightVelocityCmMo >= 0.5 ? 'text-sky-800' : 'text-amber-800'}>
                            {int.heightVelocityCmMo >= 0 ? `+${int.heightVelocityCmMo}` : int.heightVelocityCmMo} cm/mo
                          </span>
                        ) : (
                          <span className="text-slate-400">N/A</span>
                        )}
                      </td>

                      {/* WAZ Shift */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {v.whoAssessment?.indicators?.WFA?.zScore !== undefined ? (
                          <div>
                            <span className="text-slate-800">
                              {v.whoAssessment.indicators.WFA.zScore > 0
                                ? `+${v.whoAssessment.indicators.WFA.zScore}`
                                : v.whoAssessment.indicators.WFA.zScore}
                            </span>
                            {int.deltaWAZ !== null && (
                              <span
                                className={`ml-1 text-[10px] ${
                                  int.deltaWAZ > 0
                                    ? 'text-emerald-700'
                                    : int.deltaWAZ < 0
                                    ? 'text-rose-700'
                                    : 'text-slate-400'
                                }`}
                              >
                                ({int.deltaWAZ > 0 ? `+${int.deltaWAZ}` : int.deltaWAZ})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* HAZ Shift */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {v.whoAssessment?.indicators?.HAZ?.zScore !== undefined ? (
                          <div>
                            <span className="text-slate-800">
                              {v.whoAssessment.indicators.HAZ.zScore > 0
                                ? `+${v.whoAssessment.indicators.HAZ.zScore}`
                                : v.whoAssessment.indicators.HAZ.zScore}
                            </span>
                            {int.deltaHAZ !== null && (
                              <span
                                className={`ml-1 text-[10px] ${
                                  int.deltaHAZ > 0
                                    ? 'text-sky-700'
                                    : int.deltaHAZ < 0
                                    ? 'text-rose-700'
                                    : 'text-slate-400'
                                }`}
                              >
                                ({int.deltaHAZ > 0 ? `+${int.deltaHAZ}` : int.deltaHAZ})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Audit Status */}
                      <td className="py-2.5 px-3 text-right whitespace-nowrap font-sans">
                        {v.isCorrected ? (
                          <Badge variant="warning" size="sm" dot className="text-[10px]">
                            Corrected
                          </Badge>
                        ) : v.validationStatus === 'VALID' ? (
                          <Badge variant="success" size="sm" dot className="text-[10px]">
                            Valid
                          </Badge>
                        ) : (
                          <Badge variant="warning" size="sm" dot className="text-[10px]">
                            Flagged
                          </Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* ------------------------------------------------------------------- */}
      {/* 6. Interactive Signal Guidance & Action Checklist Modal             */}
      {/* ------------------------------------------------------------------- */}
      {selectedSignalForModal && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="signal-guidance-modal"
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
        >
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-slate-50 border-b border-slate-200 p-4 sm:p-5 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge
                    variant={selectedSignalForModal.severity === 'CRITICAL' ? 'danger' : 'warning'}
                    size="sm"
                    className="font-bold uppercase tracking-wider text-[10px]"
                  >
                    {selectedSignalForModal.severity}
                  </Badge>
                  <span className="text-xs text-slate-500 font-semibold">
                    Category: {selectedSignalForModal.category}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  {selectedSignalForModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSignalForModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs text-slate-700">
              {/* What was detected */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[11px] font-bold text-slate-900 uppercase tracking-wider block">
                  Observed Pattern & Criteria:
                </span>
                <p className="text-slate-800 leading-relaxed font-mono text-[11px]">
                  {selectedSignalForModal.context?.detail || selectedSignalForModal.criteriaText}
                </p>
              </div>

              {/* Why it matters */}
              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-1">
                <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-amber-600" />
                  <span>Clinical Significance (Early Warning):</span>
                </span>
                <p className="text-amber-950 leading-relaxed">
                  {selectedSignalForModal.whyImportant}
                </p>
              </div>

              {/* Scientific Provenance & Threshold Details */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 uppercase tracking-wider">
                    Threshold & Provenance Audit:
                  </span>
                  {selectedSignalForModal.isProvisional ? (
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                      Provisional Heuristic
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      Established Reference / Principle
                    </span>
                  )}
                </div>
                {selectedSignalForModal.exactThreshold && (
                  <p className="text-slate-700">
                    <strong>Exact Threshold:</strong> {selectedSignalForModal.exactThreshold}
                  </p>
                )}
                {selectedSignalForModal.applicableIndicator && (
                  <p className="text-slate-600">
                    <strong>Indicator:</strong> {selectedSignalForModal.applicableIndicator} |{' '}
                    <strong>Ages:</strong> {selectedSignalForModal.applicableAgeRange || '0–60 mo'}
                  </p>
                )}
                {selectedSignalForModal.source && (
                  <p className="text-slate-500 italic">
                    <strong>Source / Governance:</strong> {selectedSignalForModal.source}
                  </p>
                )}
              </div>

              {/* Frontline Worker Guidance Checklist */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-900 uppercase tracking-wider">
                    Recommended Anganwadi Worker Action Checklist:
                  </span>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    Interactive decision support
                  </span>
                </div>

                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-white divide-y divide-slate-100">
                  {selectedSignalForModal.workerGuidance.map((step, idx) => {
                    const isChecked = !!checkedGuidanceItems[`${selectedSignalForModal.code}_${idx}`];
                    return (
                      <label
                        key={idx}
                        className={`flex items-start gap-2.5 pt-2 first:pt-0 cursor-pointer select-none transition-colors ${
                          isChecked ? 'text-slate-400 line-through' : 'text-slate-800'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleChecklist(selectedSignalForModal.code, idx)}
                          className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 shrink-0"
                        />
                        <span className="text-xs leading-relaxed">{step}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-center justify-end">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedSignalForModal(null)}
                className="bg-[#167D52] hover:bg-[#126642] text-white px-5 text-xs font-semibold"
              >
                Done / Close Checklist
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GrowthTrajectorySection;
