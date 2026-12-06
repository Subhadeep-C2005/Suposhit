module.exports = {
  ROLES: {
    SUPER_ADMIN: 'super_admin',
    CENTRE_WORKER: 'centre_worker',
    HEALTH_PROFESSIONAL: 'health_professional',
    SUPERVISOR: 'supervisor',
    PARENT: 'parent'
  },
  GENDER: {
    MALE: 'male',
    FEMALE: 'female',
    OTHER: 'other'
  },
  CENTRE_TYPE: {
    ANGANWADI: 'anganwadi',
    SCHOOL: 'school'
  },
  MEASUREMENT_METHOD: {
    STANDING: 'standing',
    RECUMBENT: 'recumbent'
  },
  REFERRAL_STATUS: {
    PENDING: 'pending',
    ACKNOWLEDGED: 'acknowledged',
    IN_PROGRESS: 'in_progress',
    CLOSED: 'closed',
    CANCELLED: 'cancelled'
  },
  FOLLOWUP_STATUS: {
    SCHEDULED: 'scheduled',
    COMPLETED: 'completed',
    OVERDUE: 'overdue',
    CANCELLED: 'cancelled'
  },
  NUTRITION_STATUS: {
    NORMAL: 'normal',
    MAM: 'moderate_acute_malnutrition',
    SAM: 'severe_acute_malnutrition',
    OVERWEIGHT: 'overweight',
    OBESE: 'obese'
  },
  ANEMIA_STATUS: {
    NORMAL: 'normal',
    MILD: 'mild',
    MODERATE: 'moderate',
    SEVERE: 'severe'
  }
};
