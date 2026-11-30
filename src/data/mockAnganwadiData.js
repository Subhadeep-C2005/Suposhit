/**
 * ============================================================================
 * SUPOSHIT SYNTHETIC DEMO DATA – ANGANWADI WORKER DASHBOARD
 * ============================================================================
 * 
 * Notice: This is synthetic field demo data structured according to the
 * Poshan Tracker & ICDS operational framework. It is completely decoupled
 * and consumable via the dashboardService layer.
 */

export const MOCK_ANGANWADI_DASHBOARD_DATA = {
  // 1. Center & Facility Context
  centreInfo: {
    centreName: 'Anganwadi Centre 04 (AWC-04)',
    centreCode: 'AWC-UP-7821',
    sector: 'Rampur Rural Sector 02',
    block: 'Rampur Block',
    district: 'Varanasi Division',
    workerName: 'Sunita Devi (AWW)',
    helperName: 'Kamla Bai (AWH)',
    supervisorName: 'Anjali Deshmukh (CDPO)',
    lastSynced: '14 minutes ago',
    activeSessionDate: '29 November 2026',
  },

  // 2. High-Level Executive Key Metrics
  keyStats: [
    {
      id: 'stat-registered',
      title: 'Registered Children',
      value: 142,
      subtitle: '+4 enrolled this month',
      category: 'primary',
      trend: { direction: 'up', label: '98% Coverage' },
    },
    {
      id: 'stat-due',
      title: 'Measurements Due',
      value: 28,
      subtitle: 'Monthly anthropometry due',
      category: 'warning',
      trend: { direction: 'neutral', label: 'Due in 3 days' },
    },
    {
      id: 'stat-followup',
      title: 'Priority Follow-ups',
      value: 9,
      subtitle: 'Requiring home visits & THR',
      category: 'warning',
      trend: { direction: 'down', label: '-2 from last week' },
    },
    {
      id: 'stat-referrals',
      title: 'Pending Referrals',
      value: 4,
      subtitle: 'Under PHC / NRC review',
      category: 'danger',
      trend: { direction: 'neutral', label: '1 Critical SAM' },
    },
  ],

  // 3. WHO Growth Monitoring Status Distribution (for charts & summary)
  growthDistribution: [
    { name: 'Normal Growth', value: 108, percentage: 76.1, color: '#16A34A', variant: 'success' },
    { name: 'Moderate Underweight (MAM)', value: 25, percentage: 17.6, color: '#F59E0B', variant: 'warning' },
    { name: 'Severe Acute Malnutrition (SAM)', value: 9, percentage: 6.3, color: '#DC2626', variant: 'danger' },
  ],

  // 4. Monthly Progress Trend (Past 6 Months)
  monthlyProgress: [
    { month: 'Jun', target: 135, completed: 128 },
    { month: 'Jul', target: 136, completed: 132 },
    { month: 'Aug', target: 138, completed: 130 },
    { month: 'Sep', target: 140, completed: 138 },
    { month: 'Oct', target: 140, completed: 136 },
    { month: 'Nov', target: 142, completed: 114 },
  ],

  // 5. Priority Follow-Up List (Immediate field attention)
  priorityFollowUps: [
    {
      id: 'fu-01',
      childName: 'Aarav Kumar',
      age: '1 yr 4 mos',
      gender: 'Male',
      motherName: 'Savita Devi',
      category: 'SAM',
      categoryLabel: 'Severe Wasting (SAM)',
      categoryVariant: 'danger',
      lastCheckup: '24 Nov 2026',
      assignedAction: 'NRC Triage & Weight Check',
      status: 'Action Required',
      contact: '9876543201',
    },
    {
      id: 'fu-02',
      childName: 'Pari Sharma',
      age: '2 yrs 2 mos',
      gender: 'Female',
      motherName: 'Rekha Sharma',
      category: 'Anemia',
      categoryLabel: 'Severe Anemia (Hb 7.2)',
      categoryVariant: 'danger',
      lastCheckup: '22 Nov 2026',
      assignedAction: 'IFA Syrup Verification',
      status: 'Follow-up Due',
      contact: '9876543202',
    },
    {
      id: 'fu-03',
      childName: 'Devansh Yadav',
      age: '3 yrs 1 mo',
      gender: 'Male',
      motherName: 'Geeta Yadav',
      category: 'MAM',
      categoryLabel: 'Moderate Stunting (MAM)',
      categoryVariant: 'warning',
      lastCheckup: '19 Nov 2026',
      assignedAction: 'Double Ration Intake Audit',
      status: 'Home Visit Scheduled',
      contact: '9876543203',
    },
    {
      id: 'fu-04',
      childName: 'Ananya Patel',
      age: '11 months',
      gender: 'Female',
      motherName: 'Kiran Patel',
      category: 'MAM',
      categoryLabel: 'Underweight (MAM)',
      categoryVariant: 'warning',
      lastCheckup: '15 Nov 2026',
      assignedAction: 'Complementary Feeding Guidance',
      status: 'Monitoring',
      contact: '9876543204',
    },
  ],

  // 6. Upcoming Measurement Schedule (This Week)
  upcomingSchedule: [
    {
      id: 'sch-01',
      childName: 'Vihaan Gupta',
      age: '2 yrs 8 mos',
      metricDue: 'Weight & Height',
      dueLabel: 'Today',
      dueVariant: 'danger',
      guardian: 'Pooja Gupta',
      timeSlot: 'Morning (10:00 AM)',
    },
    {
      id: 'sch-02',
      childName: 'Khushi Kumari',
      age: '1 yr 9 mos',
      metricDue: 'MUAC & Weight',
      dueLabel: 'Today',
      dueVariant: 'danger',
      guardian: 'Manju Devi',
      timeSlot: 'Morning (11:30 AM)',
    },
    {
      id: 'sch-03',
      childName: 'Kabir Mishra',
      age: '3 yrs 5 mos',
      metricDue: 'Quarterly Anthropometry',
      dueLabel: 'Tomorrow',
      dueVariant: 'warning',
      guardian: 'Suman Mishra',
      timeSlot: 'Afternoon (02:00 PM)',
    },
    {
      id: 'sch-04',
      childName: 'Tanvi Rawat',
      age: '8 months',
      metricDue: 'Infantometer Length Check',
      dueLabel: 'In 2 Days',
      dueVariant: 'neutral',
      guardian: 'Kavita Rawat',
      timeSlot: 'Morning (10:30 AM)',
    },
  ],

  // 7. Recently Registered Children
  recentlyRegistered: [
    {
      id: 'reg-01',
      name: 'Advik Singh',
      age: '6 months',
      gender: 'Male',
      guardian: 'Sita Singh',
      regDate: '27 Nov 2026',
      baselineStatus: 'Normal (Baseline Logged)',
      statusVariant: 'success',
      abhaLinked: true,
    },
    {
      id: 'reg-02',
      name: 'Riddhi Joshi',
      age: '1 yr 1 mo',
      gender: 'Female',
      guardian: 'Meera Joshi',
      regDate: '25 Nov 2026',
      baselineStatus: 'MAM (Baseline Logged)',
      statusVariant: 'warning',
      abhaLinked: true,
    },
    {
      id: 'reg-03',
      name: 'Atharv Pandey',
      age: '3 months',
      gender: 'Male',
      guardian: 'Priya Pandey',
      regDate: '21 Nov 2026',
      baselineStatus: 'Normal (Birth Weight 2.9kg)',
      statusVariant: 'success',
      abhaLinked: false,
    },
  ],

  // 8. Recent Frontline Activities
  recentActivities: [
    {
      id: 'act-01',
      time: '18 min ago',
      title: 'Growth Entry Recorded',
      description: 'Logged weight (9.4kg) and length (74cm) for Riddhi Joshi.',
      actor: 'Sunita Devi (AWW)',
      type: 'measurement',
    },
    {
      id: 'act-02',
      time: '2 hours ago',
      title: 'THR Ration Distributed',
      description: 'Issued 2.5kg energy-dense fortified blend to 14 lactating mothers.',
      actor: 'Kamla Bai (AWH)',
      type: 'ration',
    },
    {
      id: 'act-03',
      time: 'Yesterday, 04:30 PM',
      title: 'PHC Referral Escalated',
      description: 'Referred Aarav Kumar to PHC Rampur for pediatric SAM assessment.',
      actor: 'Sunita Devi (AWW)',
      type: 'referral',
    },
    {
      id: 'act-04',
      time: '27 Nov, 11:15 AM',
      title: 'New Infant Enrolled',
      description: 'Digitally registered Advik Singh with linked ABHA ID.',
      actor: 'Sunita Devi (AWW)',
      type: 'registration',
    },
  ],
};

export default MOCK_ANGANWADI_DASHBOARD_DATA;
