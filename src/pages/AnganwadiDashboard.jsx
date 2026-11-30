import React, { useState, useEffect } from 'react';
import {
  Users,
  Calendar,
  AlertTriangle,
  Share2,
  PlusCircle,
  LineChart as LineChartIcon,
  Apple,
  Clock,
  Sparkles,
  Building2,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Phone,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  Button,
  SkeletonCard,
  EmptyState,
} from '../components/ui';
import {
  StatCard,
  QuickAction,
  DashboardSection,
  ChartCard,
  PriorityList,
  ActivityList,
} from '../components/dashboard';
import { FadeIn, PageTransition } from '../components/motion';
import { dashboardService } from '../services/dashboardService';
import { useAuthStore } from '../store/useAuthStore';

export const AnganwadiDashboard = () => {
  const { user } = useAuthStore();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeModalAction, setActiveModalAction] = useState(null);

  const loadDashboard = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await dashboardService.getAnganwadiDashboardData();
      setData(res);
    } catch (err) {
      setError(err?.message || 'Failed to load Anganwadi dashboard metrics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonCard hasHeader rows={2} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
          <SkeletonCard rows={2} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonCard rows={4} />
          <SkeletonCard rows={4} />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center space-y-4 max-w-md mx-auto my-12 bg-white rounded-2xl border border-[#FECACA]">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-[#132A1E]">Unable to load dashboard</h3>
        <p className="text-xs text-[#64748B]">{error}</p>
        <Button variant="primary" onClick={loadDashboard}>
          Retry Query
        </Button>
      </div>
    );
  }

  const {
    centreInfo,
    keyStats,
    growthDistribution,
    monthlyProgress,
    priorityFollowUps,
    upcomingSchedule,
    recentlyRegistered,
    recentActivities,
  } = data;

  const statIcons = {
    'stat-registered': Users,
    'stat-due': Calendar,
    'stat-followup': AlertTriangle,
    'stat-referrals': Share2,
  };

  return (
    <PageTransition className="space-y-8 pb-12">
      {/* 1. Personalized Welcome Header & Centre Banner */}
      <FadeIn direction="down" className="space-y-4">
        {/* Synthetic Demo Data Notice Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-[#EAF6F0] rounded-xl border border-[#9DD2BC]/60 text-xs text-[#167D52]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
            <span className="font-semibold">Synthetic Demo Clinical Records</span>
            <span className="text-[#334A3E] hidden md:inline">
              &bull; Prepared for frontline ICDS &amp; Poshan Tracker workflow simulations
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#167D52] bg-white px-2 py-0.5 rounded border border-[#9DD2BC]/40">
            Center ID: {centreInfo.centreCode}
          </span>
        </div>

        {/* Welcome Headline & Center Details */}
        <div className="bg-white rounded-2xl border border-[#E8EEE6] p-5 sm:p-7 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#132A1E]">
                Namaste, {user?.name || centreInfo.workerName.split(' ')[0]}!
              </h1>
              <Badge variant="primary" icon={ShieldCheck} dot>
                {centreInfo.sector}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-2xl">
              Daily frontline nutrition station overview for{' '}
              <strong className="text-[#132A1E] font-semibold">{centreInfo.centreName}</strong>. You have{' '}
              <span className="text-[#DC2626] font-bold">28 measurements due</span> and{' '}
              <span className="text-[#B45309] font-bold">4 high-priority referrals</span> requiring attention today.
            </p>
          </div>

          {/* Quick Centre Context Details */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3 text-xs bg-[#F9FAF7] p-3.5 rounded-xl border border-[#E8EEE6] shrink-0">
            <div>
              <span className="text-[#64748B] block text-[10px]">Poshan Centre:</span>
              <span className="font-semibold text-[#132A1E]">{centreInfo.centreCode}</span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px]">Supervisor:</span>
              <span className="font-semibold text-[#132A1E]">{centreInfo.supervisorName.split(' ')[0]} (CDPO)</span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px]">Field Helper:</span>
              <span className="font-semibold text-[#132A1E]">{centreInfo.helperName.split(' ')[0]} (AWH)</span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px]">Data Sync:</span>
              <span className="font-medium text-[#16A34A] flex items-center gap-1">
                <RefreshCw className="w-2.5 h-2.5" />
                {centreInfo.lastSynced}
              </span>
            </div>
          </div>
        </div>
      </FadeIn>

      {/* 2. Key Statistics Cards Grid */}
      <FadeIn delay={75} direction="up">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {keyStats.map((stat) => (
            <StatCard
              key={stat.id}
              title={stat.title}
              value={stat.value}
              subtitle={stat.subtitle}
              category={stat.category}
              trend={stat.trend}
              icon={statIcons[stat.id] || Users}
            />
          ))}
        </div>
      </FadeIn>

      {/* 3. Quick Action Field Shortcuts (Mobile & Desktop) */}
      <FadeIn delay={120} direction="up">
        <DashboardSection
          title="Daily Frontline Actions"
          subtitle="Quick access shortcuts for routine measurement and referral workflows"
          icon={PlusCircle}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <QuickAction
              title="Record Measurement"
              description="Weight, height &amp; MUAC tape log"
              icon={LineChartIcon}
              to="/growth-entry"
              variant="primary"
              badge="Daily Task"
            />
            <QuickAction
              title="Register Child"
              description="Enroll infant or migrant child"
              icon={Users}
              to="/children"
            />
            <QuickAction
              title="Take-Home Ration"
              description="Issue weekly THR fortified packets"
              icon={Apple}
              to="/nutrition"
            />
            <QuickAction
              title="PHC / NRC Referrals"
              description="Escalate SAM &amp; severe anemia"
              icon={Share2}
              to="/referrals"
              badge="4 Alert"
            />
          </div>
        </DashboardSection>
      </FadeIn>

      {/* 4. Growth Monitoring Overview Visualizations */}
      <FadeIn delay={160} direction="up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Monthly Measurement Progress Chart */}
          <ChartCard
            title="Monthly Anthropometry Completion"
            description="Recorded vs Target children (Past 6 Months)"
            badge={<Badge variant="primary">Target: 142</Badge>}
            className="lg:col-span-7"
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyProgress} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8EEE6" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #E8EEE6',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="completed" fill="#167D52" radius={[6, 6, 0, 0]} name="Recorded" />
                  <Bar dataKey="target" fill="#CBD5E1" radius={[6, 6, 0, 0]} name="Target Enrolled" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 pt-3 border-t border-[#F0F4EE] flex items-center justify-between text-xs text-[#64748B]">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-[#167D52]" /> Recorded Completion
                <span className="w-3 h-3 rounded-sm bg-[#CBD5E1] ml-2" /> Target Enrolled
              </span>
              <span className="font-semibold text-[#167D52]">80.2% Current Month</span>
            </div>
          </ChartCard>

          {/* WHO Growth Status Distribution Donut Chart */}
          <ChartCard
            title="Growth Status Distribution"
            description="WHO Child Growth Standards (0–5 Years)"
            badge={<Badge variant="neutral">WHO Z-Score</Badge>}
            className="lg:col-span-5"
          >
            <div className="h-52 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={growthDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {growthDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #E8EEE6',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Custom accessible legend with count badges */}
            <div className="space-y-2 pt-2 border-t border-[#F0F4EE] text-xs">
              {growthDistribution.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[#334A3E]">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-bold text-[#132A1E]">{item.value}</span>
                    <span className="text-[#64748B] text-[11px]">({item.percentage}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      </FadeIn>

      {/* 5. Priority Follow-Up List Section */}
      <FadeIn delay={200} direction="up">
        <DashboardSection
          title="Priority Follow-up Attention"
          subtitle="Children identified with Severe Wasting (SAM) or Severe Anemia requiring field visits"
          icon={AlertTriangle}
          action={
            <Button
              variant="outline"
              size="sm"
              icon={ArrowRight}
              onClick={() => setActiveModalAction('Viewing all 9 follow-up records in Phase 5')}
            >
              View All (9)
            </Button>
          }
        >
          <Card className="border border-[#E8EEE6] bg-white shadow-card overflow-hidden">
            <PriorityList
              items={priorityFollowUps}
              onTakeAction={(item) =>
                setActiveModalAction(
                  `Action protocol initiated for ${item.childName} (${item.categoryLabel}): ${item.assignedAction}.`
                )
              }
            />
          </Card>
        </DashboardSection>
      </FadeIn>

      {/* 6. Two-Column Grid: Upcoming Measurement Schedule & Recent Activities */}
      <FadeIn delay={240} direction="up">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upcoming Schedule */}
          <div className="lg:col-span-7 space-y-3.5">
            <DashboardSection
              title="Upcoming Measurement Schedule"
              subtitle="Planned anthropometry for today and this week"
              icon={Calendar}
            >
              <Card className="border border-[#E8EEE6] bg-white shadow-card divide-y divide-[#F0F4EE]">
                {upcomingSchedule.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-[#F9FAF7] transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#132A1E] truncate">
                          {item.childName}
                        </span>
                        <span className="text-xs text-[#64748B]">({item.age})</span>
                        <Badge variant={item.dueVariant} size="sm">
                          {item.dueLabel}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#64748B]">
                        Due: <span className="font-medium text-[#334A3E]">{item.metricDue}</span> &bull; Guardian: {item.guardian}
                      </p>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setActiveModalAction(`Measurement session started for ${item.childName} (${item.metricDue}).`)
                      }
                      className="shrink-0"
                    >
                      Record Now
                    </Button>
                  </div>
                ))}
              </Card>
            </DashboardSection>
          </div>

          {/* Frontline Activity Audit Log */}
          <div className="lg:col-span-5 space-y-3.5">
            <DashboardSection
              title="Recent Activity"
              subtitle="Latest field logs and center events"
              icon={Clock}
            >
              <Card className="border border-[#E8EEE6] bg-white shadow-card p-4 sm:p-5">
                <ActivityList items={recentActivities} />
              </Card>
            </DashboardSection>
          </div>
        </div>
      </FadeIn>

      {/* 7. Recently Registered Children Table */}
      <FadeIn delay={280} direction="up">
        <DashboardSection
          title="Recently Enrolled Children"
          subtitle="New infants and migrant children added to AWC-04 register"
          icon={Users}
        >
          <Card className="border border-[#E8EEE6] bg-white shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F9FAF7] border-b border-[#E8EEE6] text-[#64748B] font-semibold">
                    <th className="py-3 px-4">Child Name</th>
                    <th className="py-3 px-4">Age &amp; Gender</th>
                    <th className="py-3 px-4">Guardian / Mother</th>
                    <th className="py-3 px-4">Enrollment Date</th>
                    <th className="py-3 px-4">Baseline Nutrition Status</th>
                    <th className="py-3 px-4 text-right">ABHA Linked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F4EE] text-[#132A1E]">
                  {recentlyRegistered.map((child) => (
                    <tr key={child.id} className="hover:bg-[#F9FAF7] transition-colors">
                      <td className="py-3 px-4 font-semibold text-[#167D52]">
                        {child.name}
                      </td>
                      <td className="py-3 px-4">
                        {child.age} &bull; {child.gender}
                      </td>
                      <td className="py-3 px-4">{child.guardian}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{child.regDate}</td>
                      <td className="py-3 px-4">
                        <Badge variant={child.statusVariant} size="sm" dot>
                          {child.baselineStatus}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {child.abhaLinked ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] bg-[#DCFCE7] px-2 py-0.5 rounded-full border border-[#86EFAC]">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">Pending</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </DashboardSection>
      </FadeIn>

      {/* Interactive Action Confirmation Feedback Toast / Modal */}
      {activeModalAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-[#E8EEE6] animate-scale-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EAF6F0] text-[#167D52] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-[#132A1E]">Frontline Action Triggered</h4>
                <p className="text-xs text-[#64748B]">Phase 4 Interactive Feedback Demonstration</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#334A3E] bg-[#F9FAF7] p-3 rounded-xl border border-[#E8EEE6] leading-relaxed">
              {activeModalAction}
            </p>

            <div className="flex justify-end pt-2">
              <Button variant="primary" size="sm" onClick={() => setActiveModalAction(null)}>
                Dismiss Notice
              </Button>
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
};

export default AnganwadiDashboard;
