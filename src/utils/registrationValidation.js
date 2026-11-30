/**
 * ============================================================================
 * SUPOSHIT CHILD REGISTRATION VALIDATION & ANTHROPOMETRIC HELPERS
 * ============================================================================
 * 
 * Notice: Validation utilities for frontline Anganwadi child registration.
 * Handles automatic age derivation, Indian mobile validation, sensible
 * measurement boundary checks, and multi-step validation schemas.
 */

/**
 * Automatically calculate precise age and age display from date of birth.
 * Prevents future dates and provides appropriate age brackets.
 * 
 * @param {string} dobString - Date of birth in YYYY-MM-DD
 * @returns {{
 *   isValid: boolean,
 *   error?: string,
 *   warning?: string,
 *   years: number,
 *   months: number,
 *   totalMonths: number,
 *   days: number,
 *   ageDisplay: string,
 *   ageGroup: string
 * }}
 */
export function calculateAgeFromDob(dobString) {
  if (!dobString) {
    return {
      isValid: false,
      error: 'Date of birth is required.',
      years: 0,
      months: 0,
      totalMonths: 0,
      days: 0,
      ageDisplay: '',
      ageGroup: '',
    };
  }

  const dob = new Date(dobString);
  if (isNaN(dob.getTime())) {
    return {
      isValid: false,
      error: 'Invalid date format.',
      years: 0,
      months: 0,
      totalMonths: 0,
      days: 0,
      ageDisplay: '',
      ageGroup: '',
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dob.setHours(0, 0, 0, 0);

  if (dob > today) {
    return {
      isValid: false,
      error: 'Date of birth cannot be in the future.',
      years: 0,
      months: 0,
      totalMonths: 0,
      days: 0,
      ageDisplay: '',
      ageGroup: '',
    };
  }

  // Calculate difference
  let years = today.getFullYear() - dob.getFullYear();
  let months = today.getMonth() - dob.getMonth();
  let days = today.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    days += prevMonthDays;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalMonths = years * 12 + months;

  // Format display string
  let ageDisplay = '';
  if (years === 0 && months === 0) {
    ageDisplay = days === 1 ? '1 day old' : `${days} days old`;
  } else if (years === 0) {
    ageDisplay = months === 1 ? '1 month' : `${months} months`;
  } else if (months === 0) {
    ageDisplay = years === 1 ? '1 year' : `${years} years`;
  } else {
    ageDisplay = `${years} yr${years > 1 ? 's' : ''} ${months} mo${months > 1 ? 's' : ''}`;
  }

  // Bracket into Poshan Tracker age groups
  let ageGroup = '0-6_months';
  if (totalMonths < 6) {
    ageGroup = '0-6_months';
  } else if (totalMonths < 12) {
    ageGroup = '6-12_months';
  } else if (totalMonths < 24) {
    ageGroup = '1-2_years';
  } else if (totalMonths < 36) {
    ageGroup = '2-3_years';
  } else if (totalMonths <= 60) {
    ageGroup = '3-5_years';
  } else {
    ageGroup = '5-6_years';
  }

  let warning = undefined;
  if (totalMonths > 72) {
    warning = 'Child is older than the standard Anganwadi enrollment range (0–6 years). Please confirm eligibility.';
  }

  return {
    isValid: true,
    years,
    months,
    totalMonths,
    days,
    ageDisplay,
    ageGroup,
    warning,
  };
}

/**
 * Validates Indian 10-digit mobile number starting with 6, 7, 8, or 9.
 */
export function validateIndianMobile(number) {
  if (!number) return false;
  const clean = String(number).trim().replace(/[\s-]/g, '');
  return /^[6-9]\d{9}$/.test(clean);
}

/**
 * Step 1: Child Information Validation
 */
export function validateChildStep(data) {
  const errors = {};

  if (!data.name || !data.name.trim()) {
    errors.name = "Child's full name is required.";
  } else if (data.name.trim().length < 2) {
    errors.name = "Child's name must be at least 2 characters.";
  } else if (!/^[a-zA-Z\s.'-]+$/.test(data.name.trim())) {
    errors.name = "Child's name should only contain letters and standard punctuation.";
  }

  if (!data.dob) {
    errors.dob = 'Date of birth is required.';
  } else {
    const ageResult = calculateAgeFromDob(data.dob);
    if (!ageResult.isValid) {
      errors.dob = ageResult.error;
    }
  }

  if (!data.gender) {
    errors.gender = 'Please select the child’s gender.';
  }

  if (!data.registrationDate) {
    errors.registrationDate = 'Registration date is required.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Step 2: Parent / Guardian Information Validation
 */
export function validateParentStep(data) {
  const errors = {};

  if (!data.parentName || !data.parentName.trim()) {
    errors.parentName = 'Parent or guardian name is required.';
  } else if (data.parentName.trim().length < 2) {
    errors.parentName = 'Name must be at least 2 characters.';
  }

  if (!data.relationship) {
    errors.relationship = 'Please select relationship to the child.';
  }

  if (!data.mobileNumber || !data.mobileNumber.trim()) {
    errors.mobileNumber = 'Mobile number is required for follow-up reminders.';
  } else if (!validateIndianMobile(data.mobileNumber)) {
    errors.mobileNumber = 'Enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).';
  }

  if (data.alternateMobile && data.alternateMobile.trim()) {
    if (!validateIndianMobile(data.alternateMobile)) {
      errors.alternateMobile = 'Enter a valid 10-digit Indian mobile number or leave blank.';
    } else if (data.alternateMobile.trim() === data.mobileNumber.trim()) {
      errors.alternateMobile = 'Alternate contact cannot be identical to primary mobile number.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Step 3: Centre and Address Details Validation
 */
export function validateCentreStep(data) {
  const errors = {};

  if (!data.state) {
    errors.state = 'Please select a state.';
  }
  if (!data.district) {
    errors.district = 'Please select a district.';
  }
  if (!data.block) {
    errors.block = 'Please select a block.';
  }
  if (!data.village || !data.village.trim()) {
    errors.village = 'Village / Locality name is required.';
  }
  if (!data.centreId) {
    errors.centreId = 'Please select the assigned Anganwadi Centre.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Step 4: Initial Measurements Validation (Optional section with sensible bounds)
 */
export function validateMeasurementsStep(data, totalMonths = 12) {
  const errors = {};
  const warnings = {};

  // If user entered any measurement field, validate the whole measurement set
  const hasMeasurementData = Boolean(
    (data.weightKg && String(data.weightKg).trim()) ||
    (data.heightCm && String(data.heightCm).trim()) ||
    data.measurementDate
  );

  if (hasMeasurementData) {
    if (!data.measurementDate) {
      errors.measurementDate = 'Measurement date is required when entering metrics.';
    } else {
      const mDate = new Date(data.measurementDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (mDate > today) {
        errors.measurementDate = 'Measurement date cannot be in the future.';
      }
    }

    if (!data.weightKg || String(data.weightKg).trim() === '') {
      errors.weightKg = 'Weight in kg is required when recording measurements.';
    } else {
      const wt = Number(data.weightKg);
      if (isNaN(wt) || wt <= 0) {
        errors.weightKg = 'Please enter a valid weight in kilograms.';
      } else if (wt < 1.0) {
        errors.weightKg = 'Weight must be at least 1.0 kg for live baseline.';
      } else if (wt > 45.0) {
        errors.weightKg = 'Weight exceeds reasonable range for children under 6 (max 45 kg).';
      } else if (wt < 2.0 || wt > 30.0) {
        warnings.weightKg = `Weight (${wt} kg) is unusually ${wt < 2.0 ? 'low' : 'high'} for this age group. Please double check scale.`;
      }
    }

    if (!data.heightCm || String(data.heightCm).trim() === '') {
      errors.heightCm = 'Height or length in cm is required when recording measurements.';
    } else {
      const ht = Number(data.heightCm);
      if (isNaN(ht) || ht <= 0) {
        errors.heightCm = 'Please enter a valid height/length in centimetres.';
      } else if (ht < 35.0) {
        errors.heightCm = 'Length must be at least 35 cm.';
      } else if (ht > 135.0) {
        errors.heightCm = 'Height exceeds reasonable range for children under 6 (max 135 cm).';
      } else if (ht < 42.0 || ht > 125.0) {
        warnings.heightCm = `Height (${ht} cm) is outside typical range for this age group. Please verify infantometer/stadiometer reading.`;
      }
    }

    if (!data.method) {
      errors.method = 'Please select measurement method (recumbent or standing).';
    }

    // Contextual measurement check
    if (totalMonths < 24 && data.method === 'standing_height') {
      warnings.method = 'Children under 2 years are typically measured recumbent (lying down) for accuracy.';
    } else if (totalMonths >= 24 && data.method === 'recumbent_length') {
      warnings.method = 'Children 2 years and older are typically measured standing upright.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    warnings,
    hasMeasurementData,
  };
}

/**
 * Step 5: Consent Validation
 */
export function validateConsentStep(data) {
  const errors = {};

  if (!data.informationConsent) {
    errors.informationConsent = 'Consent for collection and health monitoring is required.';
  }

  if (!data.parentAcknowledged) {
    errors.parentAcknowledged = 'Parent / Guardian verbal acknowledgement must be confirmed.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
