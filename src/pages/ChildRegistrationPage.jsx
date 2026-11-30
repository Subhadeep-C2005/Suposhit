/**
 * ============================================================================
 * SUPOSHIT – CHILD REGISTRATION WORKFLOW (PHASE 5B)
 * ============================================================================
 * 
 * Professional frontline Child Registration multi-step wizard:
 * - 5 clear steps with visible progress indicator and breadcrumbs
 * - Automatic age derivation from DOB (prevents future dates)
 * - Indian mobile number validation
 * - Dynamic data-driven centre and jurisdiction selection
 * - Sensible boundary checks on optional initial measurements
 * - Consent verification and comprehensive pre-submission review screen
 * - Individual section editing directly from the review step
 * - Shared service integration: updates Child Registry and counters immediately
 * - Unsaved changes confirmation dialog
 * - Synthetic reference ID generation and success screen
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User,
  Users,
  Building2,
  Scale,
  FileCheck,
  Check,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  AlertCircle,
  AlertTriangle,
  Info,
  CheckCircle2,
  Copy,
  Calendar,
  Phone,
  MapPin,
  Camera,
  RotateCcw,
  Sparkles,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Badge,
  Input,
  Label,
} from '../components/ui';
import { PageTransition, FadeIn } from '../components/motion';
import {
  MOCK_STATES,
  MOCK_DISTRICTS,
  MOCK_BLOCKS,
  MOCK_CENTRES,
  GUARDIAN_RELATIONSHIPS,
  MEASUREMENT_METHODS,
} from '../data/mockCentresData';
import {
  calculateAgeFromDob,
  validateChildStep,
  validateParentStep,
  validateCentreStep,
  validateMeasurementsStep,
  validateConsentStep,
} from '../utils/registrationValidation';
import { registerChild } from '../services/childService';

// Multi-step Wizard Steps Configuration
const STEPS = [
  { id: 1, key: 'child', title: 'Child Info', description: 'Name, DOB & Gender', icon: User },
  { id: 2, key: 'parent', title: 'Parent / Guardian', description: 'Contact & Relationship', icon: Users },
  { id: 3, key: 'centre', title: 'Centre & Location', description: 'Jurisdiction & Anganwadi', icon: Building2 },
  { id: 4, key: 'measurements', title: 'Measurements', description: 'Optional Anthropometrics', icon: Scale },
  { id: 5, key: 'review', title: 'Review & Consent', description: 'Verify & Confirm', icon: FileCheck },
];

export const ChildRegistrationPage = () => {
  const navigate = useNavigate();

  // Wizard state
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(null);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
  const [copiedRefId, setCopiedRefId] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Child
    child: {
      name: '',
      dob: '',
      gender: 'Male',
      registrationDate: new Date().toISOString().split('T')[0],
      avatarColor: 'emerald',
    },
    // Step 2: Parent / Guardian
    parent: {
      parentName: '',
      relationship: 'Mother',
      mobileNumber: '',
      alternateMobile: '',
    },
    // Step 3: Centre & Address
    centre: {
      state: 'UP',
      district: 'VAR',
      block: 'KVP',
      village: 'Rampur',
      centreId: 'awc-04',
    },
    // Step 4: Initial Measurements (Optional)
    measurements: {
      recordNow: true,
      measurementDate: new Date().toISOString().split('T')[0],
      weightKg: '',
      heightCm: '',
      method: 'standing_height',
      recordedBy: 'Anganwadi Worker (Suman Devi)',
    },
    // Step 5: Consent
    consent: {
      informationConsent: false,
      parentAcknowledged: false,
      photoConsent: false,
    },
  });

  // Validation Errors state per step
  const [stepErrors, setStepErrors] = useState({});
  const [stepWarnings, setStepWarnings] = useState({});

  // Real-time Age Calculation from DOB
  const calculatedAge = useMemo(() => {
    return calculateAgeFromDob(formData.child.dob);
  }, [formData.child.dob]);

  // Adjust measurement method recommendation when age changes
  useEffect(() => {
    if (calculatedAge.isValid) {
      if (calculatedAge.totalMonths < 24) {
        setFormData((prev) => ({
          ...prev,
          measurements: {
            ...prev.measurements,
            method: 'recumbent_length',
          },
        }));
      } else {
        setFormData((prev) => ({
          ...prev,
          measurements: {
            ...prev.measurements,
            method: 'standing_height',
          },
        }));
      }
    }
  }, [calculatedAge.isValid, calculatedAge.totalMonths]);

  // Centre Cascading Options
  const availableDistricts = useMemo(() => {
    return MOCK_DISTRICTS[formData.centre.state] || [];
  }, [formData.centre.state]);

  const availableBlocks = useMemo(() => {
    return MOCK_BLOCKS[formData.centre.district] || [];
  }, [formData.centre.district]);

  const availableCentres = useMemo(() => {
    return MOCK_CENTRES.filter(
      (c) => c.stateId === formData.centre.state && c.districtId === formData.centre.district
    );
  }, [formData.centre.state, formData.centre.district]);

  // Check if form has unsaved modifications
  const isFormDirty = useMemo(() => {
    return Boolean(
      formData.child.name.trim() ||
      formData.child.dob ||
      formData.parent.parentName.trim() ||
      formData.parent.mobileNumber.trim()
    );
  }, [formData]);

  // Field change handlers
  const updateChildField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      child: { ...prev.child, [field]: value },
    }));
    if (stepErrors[field]) {
      setStepErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const updateParentField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      parent: { ...prev.parent, [field]: value },
    }));
    if (stepErrors[field]) {
      setStepErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const updateCentreField = (field, value) => {
    setFormData((prev) => {
      const nextCentre = { ...prev.centre, [field]: value };
      // Cascade resets
      if (field === 'state') {
        const firstDist = MOCK_DISTRICTS[value]?.[0]?.id || '';
        nextCentre.district = firstDist;
        nextCentre.block = MOCK_BLOCKS[firstDist]?.[0]?.id || '';
        const matchingCentres = MOCK_CENTRES.filter((c) => c.stateId === value && c.districtId === firstDist);
        nextCentre.centreId = matchingCentres[0]?.id || '';
      } else if (field === 'district') {
        nextCentre.block = MOCK_BLOCKS[value]?.[0]?.id || '';
        const matchingCentres = MOCK_CENTRES.filter((c) => c.stateId === prev.centre.state && c.districtId === value);
        nextCentre.centreId = matchingCentres[0]?.id || '';
      }
      return { ...prev, centre: nextCentre };
    });
    if (stepErrors[field]) {
      setStepErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const updateMeasurementField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      measurements: { ...prev.measurements, [field]: value },
    }));
    if (stepErrors[field]) {
      setStepErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const updateConsentField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      consent: { ...prev.consent, [field]: value },
    }));
    if (stepErrors[field]) {
      setStepErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  // Validate current step before advancing
  const validateCurrentStep = (stepNumber) => {
    setSubmitError(null);
    let result = { isValid: true, errors: {}, warnings: {} };

    switch (stepNumber) {
      case 1:
        result = validateChildStep(formData.child);
        break;
      case 2:
        result = validateParentStep(formData.parent);
        break;
      case 3:
        result = validateCentreStep(formData.centre);
        break;
      case 4:
        if (formData.measurements.recordNow) {
          result = validateMeasurementsStep(formData.measurements, calculatedAge.totalMonths);
        }
        break;
      case 5:
        result = validateConsentStep(formData.consent);
        break;
      default:
        break;
    }

    setStepErrors(result.errors || {});
    setStepWarnings(result.warnings || {});
    return result.isValid;
  };

  // Step advancement
  const handleNextStep = () => {
    const isValid = validateCurrentStep(currentStep);
    if (isValid) {
      setCurrentStep((prev) => Math.min(STEPS.length, prev + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevStep = () => {
    setStepErrors({});
    setStepWarnings({});
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToStep = (targetStep) => {
    if (targetStep < currentStep) {
      setStepErrors({});
      setStepWarnings({});
      setCurrentStep(targetStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (targetStep > currentStep) {
      // Validate all intermediary steps
      for (let s = currentStep; s < targetStep; s++) {
        const valid = validateCurrentStep(s);
        if (!valid) {
          setCurrentStep(s);
          return;
        }
      }
      setCurrentStep(targetStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Final Form Submission
  const handleSubmitRegistration = async (allowDuplicate = false) => {
    const isConsentValid = validateCurrentStep(5);
    if (!isConsentValid) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await registerChild(
        {
          child: formData.child,
          calculatedAge,
          parent: formData.parent,
          centre: formData.centre,
          measurements: formData.measurements.recordNow ? formData.measurements : null,
          consent: formData.consent,
        },
        { allowDuplicate }
      );

      setRegistrationSuccess(response);
    } catch (err) {
      console.error('Registration failed:', err);
      setSubmitError({
        message: err.message || 'Registration failed. Please check details and try again.',
        code: err.code,
        existingRecord: err.existingRecord,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form for registering another child
  const handleResetForAnother = () => {
    setFormData({
      child: {
        name: '',
        dob: '',
        gender: 'Male',
        registrationDate: new Date().toISOString().split('T')[0],
        avatarColor: 'emerald',
      },
      parent: {
        parentName: '',
        relationship: 'Mother',
        mobileNumber: '',
        alternateMobile: '',
      },
      centre: {
        state: 'UP',
        district: 'VAR',
        block: 'KVP',
        village: 'Rampur',
        centreId: 'awc-04',
      },
      measurements: {
        recordNow: true,
        measurementDate: new Date().toISOString().split('T')[0],
        weightKg: '',
        heightCm: '',
        method: 'standing_height',
        recordedBy: 'Anganwadi Worker (Suman Devi)',
      },
      consent: {
        informationConsent: false,
        parentAcknowledged: false,
        photoConsent: false,
      },
    });
    setStepErrors({});
    setStepWarnings({});
    setRegistrationSuccess(null);
    setCurrentStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Copy Reference ID
  const handleCopyRefId = (id) => {
    navigator.clipboard?.writeText(id);
    setCopiedRefId(true);
    setTimeout(() => setCopiedRefId(false), 2000);
  };

  // Selected centre metadata
  const selectedCentreMeta = useMemo(() => {
    return MOCK_CENTRES.find((c) => c.id === formData.centre.centreId) || MOCK_CENTRES[0];
  }, [formData.centre.centreId]);

  // =========================================================================
  // SUCCESS SCREEN
  // =========================================================================
  if (registrationSuccess) {
    const record = registrationSuccess.record;

    return (
      <PageTransition>
        <div className="max-w-2xl mx-auto py-8 px-4 sm:px-6">
          <Card className="bg-white border-[#BDE0D0] shadow-sm overflow-hidden text-center">
            {/* Top Success Banner */}
            <div className="bg-[#EAF6F0] p-6 sm:p-8 border-b border-[#BDE0D0]">
              <div className="w-16 h-16 rounded-full bg-[#167D52] text-white flex items-center justify-center mx-auto mb-4 shadow-sm animate-in zoom-in-75 duration-300">
                <Check className="w-9 h-9 stroke-[3]" />
              </div>

              <Badge variant="success" size="md" className="mb-2 font-medium">
                Registration Successful
              </Badge>

              <h2 className="text-2xl sm:text-3xl font-bold text-[#163828]">
                Child Enrolled in Poshan Tracker
              </h2>
              <p className="text-sm text-[#4A6356] max-w-md mx-auto mt-1.5">
                Synthetic child registration confirmed. The child record is now live in the Anganwadi Child Registry.
              </p>
            </div>

            <CardContent className="p-6 sm:p-8 space-y-6 text-left">
              {/* Synthetic Reference ID Banner */}
              <div className="bg-[#F8FAF8] rounded-xl border border-[#CBD5E1] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-[#64748B] block font-medium">
                    Unique Child Reference ID (Synthetic)
                  </span>
                  <span className="text-xl font-mono font-bold text-[#167D52] tracking-wide">
                    {registrationSuccess.refId}
                  </span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyRefId(registrationSuccess.refId)}
                  className="gap-1.5 text-xs border-[#CBD5E1] hover:bg-white text-[#334155] self-start sm:self-auto"
                >
                  {copiedRefId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRefId ? 'Copied' : 'Copy ID'}</span>
                </Button>
              </div>

              {/* Record Summary Details */}
              <div className="grid grid-cols-2 gap-3 text-xs bg-white rounded-xl border border-[#E2E8F0] p-4">
                <div>
                  <span className="text-[#64748B] block text-[11px]">Child Name</span>
                  <span className="font-semibold text-sm text-[#163828]">{record.name}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block text-[11px]">Age & Gender</span>
                  <span className="font-medium text-[#1E293B]">{record.ageDisplay} • {record.gender}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block text-[11px]">Parent / Guardian</span>
                  <span className="font-medium text-[#1E293B]">{record.motherName} ({record.guardianRelationship})</span>
                </div>
                <div>
                  <span className="text-[#64748B] block text-[11px]">Registered Mobile</span>
                  <span className="font-mono text-[#1E293B]">{record.mobileNumber}</span>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Centre</span>
                    <span className="font-medium text-[#1E293B]">{record.centreName}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block text-[11px]">Initial Metrics</span>
                    <span className="font-medium text-[#1E293B]">
                      {record.weightKg ? `${record.weightKg} kg • ${record.heightCm} cm` : 'Not recorded'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notice */}
              <div className="p-3.5 rounded-lg bg-[#EAF6F0] border border-[#BDE0D0] text-xs text-[#167D52] flex items-start gap-2.5">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  <strong>Frontline Session Synchronization:</strong> The registry counts and search indices at <code>/children</code> have been refreshed with this synthetic record.
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => navigate('/children')}
                  className="w-full bg-[#167D52] hover:bg-[#126642] text-white gap-2 font-medium"
                >
                  <Users className="w-4 h-4" />
                  <span>View in Child Registry</span>
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleResetForAnother}
                  className="w-full border-[#D4E2D9] text-[#167D52] hover:bg-[#EAF6F0] gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Register Another Child</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </PageTransition>
    );
  }

  // =========================================================================
  // MAIN WIZARD INTERFACE
  // =========================================================================
  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto pb-16 space-y-6">
        {/* Top Back Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <button
              onClick={() => {
                if (isFormDirty) {
                  setIsDiscardModalOpen(true);
                } else {
                  navigate('/children');
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A6356] hover:text-[#167D52] mb-1.5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Child Registry</span>
            </button>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#163828]">
              Child Registration
            </h1>
            <p className="text-xs sm:text-sm text-[#4A6356] mt-0.5">
              Poshan Tracker standardized enrollment workflow for frontline Anganwadi workers.
            </p>
          </div>

          <Badge variant="neutral" size="sm" className="hidden sm:inline-flex text-[11px] font-mono self-start">
            Step {currentStep} of {STEPS.length}
          </Badge>
        </div>

        {/* Progress Stepper Bar */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-3 sm:p-4 shadow-xs">
          {/* Mobile Step Bar */}
          <div className="block sm:hidden">
            <div className="flex items-center justify-between text-xs font-semibold text-[#163828] mb-2">
              <span>Step {currentStep}: {STEPS[currentStep - 1].title}</span>
              <span className="text-[#64748B] text-[11px]">{currentStep} of {STEPS.length}</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#167D52] h-full transition-all duration-300 rounded-full"
                style={{ width: `${(currentStep / STEPS.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Desktop Stepper */}
          <div className="hidden sm:grid grid-cols-5 gap-2 relative">
            {STEPS.map((step) => {
              const StepIcon = step.icon;
              const isCompleted = step.id < currentStep;
              const isCurrent = step.id === currentStep;

              return (
                <button
                  key={step.id}
                  onClick={() => handleJumpToStep(step.id)}
                  className={`flex flex-col items-center text-center p-2 rounded-lg transition-all ${
                    isCurrent
                      ? 'bg-[#EAF6F0] text-[#167D52] ring-1 ring-[#167D52]/30'
                      : isCompleted
                      ? 'text-[#2D5A43] hover:bg-slate-50'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold mb-1 transition-all ${
                      isCompleted
                        ? 'bg-[#167D52] text-white'
                        : isCurrent
                        ? 'bg-[#167D52] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <Check className="w-4 h-4 stroke-[2.5]" /> : step.id}
                  </div>
                  <span className="text-xs font-semibold leading-tight line-clamp-1">
                    {step.title}
                  </span>
                  <span className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                    {step.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Global Error Banner */}
        {submitError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-sm text-red-900">
                  {submitError.code === 'DUPLICATE_RECORD' ? 'Duplicate Child Record Detected' : 'Registration Submission Error'}
                </h4>
                <p className="mt-0.5 text-red-700">{submitError.message}</p>
              </div>
            </div>

            {submitError.code === 'DUPLICATE_RECORD' && (
              <div className="pt-2 flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSubmitRegistration(true)}
                  className="bg-white border-red-300 text-red-800 hover:bg-red-100 text-xs"
                >
                  Override & Register Anyway (Twin / Same Name)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/children')}
                  className="bg-white border-slate-300 text-slate-700 text-xs"
                >
                  View Existing Records
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Main Step Content Card */}
        <Card className="bg-white border-[#E2E8F0] shadow-sm overflow-hidden">
          <CardHeader className="border-b border-[#F1F5F9] bg-[#F8FAF8]/60 p-4 sm:p-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#EAF6F0] text-[#167D52] flex items-center justify-center font-bold text-sm">
                {currentStep}
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-[#163828]">
                  {STEPS[currentStep - 1].title}
                </CardTitle>
                <CardDescription className="text-xs text-[#64748B]">
                  {currentStep === 1 && 'Enter the child’s identity, birth details, and gender. Age is derived automatically.'}
                  {currentStep === 2 && 'Primary contact and guardian relationship for home visits and growth alerts.'}
                  {currentStep === 3 && 'Assigned administrative jurisdiction and Anganwadi Centre catchment area.'}
                  {currentStep === 4 && 'Initial weight and height recordings. You can skip this step if equipment is not currently available.'}
                  {currentStep === 5 && 'Verify all entered information and confirm parental consent prior to registration.'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-5 sm:p-7 space-y-6">
            {/* =============================================================== */}
            {/* STEP 1: CHILD INFORMATION                                       */}
            {/* =============================================================== */}
            {currentStep === 1 && (
              <div className="space-y-5">
                {/* Child Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                    Child's Full Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="child-name"
                    type="text"
                    placeholder="e.g. Aarav Sharma"
                    value={formData.child.name}
                    onChange={(e) => updateChildField('name', e.target.value)}
                    error={stepErrors.name}
                    className="max-w-xl"
                  />
                  <p className="text-[11px] text-[#64748B] mt-1">
                    Enter the name as stated by parent or birth certificate / vaccination card.
                  </p>
                </div>

                {/* Date of Birth & Live Age Calculation */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl">
                  <div>
                    <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                      Date of Birth <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="child-dob"
                      type="date"
                      max={new Date().toISOString().split('T')[0]}
                      value={formData.child.dob}
                      onChange={(e) => updateChildField('dob', e.target.value)}
                      error={stepErrors.dob}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                      Registration Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="child-reg-date"
                      type="date"
                      max={new Date().toISOString().split('T')[0]}
                      value={formData.child.registrationDate}
                      onChange={(e) => updateChildField('registrationDate', e.target.value)}
                      error={stepErrors.registrationDate}
                    />
                  </div>
                </div>

                {/* Derived Age Box (Mandatory Requirement: No manual age entry) */}
                {formData.child.dob && (
                  <div className={`p-4 rounded-xl border max-w-xl transition-all ${
                    calculatedAge.isValid
                      ? 'bg-[#EAF6F0]/60 border-[#BDE0D0]'
                      : 'bg-red-50 border-red-200'
                  }`}>
                    {calculatedAge.isValid ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#167D52] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            Derived Age (Automatic)
                          </span>
                          <Badge variant="primary" size="sm">
                            {calculatedAge.ageGroup.replace('_', ' ')}
                          </Badge>
                        </div>
                        <div className="text-xl font-bold text-[#163828]">
                          {calculatedAge.ageDisplay}
                        </div>
                        <div className="text-xs text-[#4A6356]">
                          Total: <strong>{calculatedAge.totalMonths} months</strong> ({calculatedAge.years} yrs, {calculatedAge.months} mos)
                        </div>
                        {calculatedAge.warning && (
                          <div className="mt-2 text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-200 flex items-start gap-1.5">
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{calculatedAge.warning}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-red-700 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{calculatedAge.error}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Gender Selection */}
                <div className="max-w-xl">
                  <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => updateChildField('gender', 'Male')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                        formData.child.gender === 'Male'
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-800 ring-1 ring-emerald-600/30'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                      <span>Male</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateChildField('gender', 'Female')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                        formData.child.gender === 'Female'
                          ? 'bg-rose-50 border-rose-500 text-rose-800 ring-1 ring-rose-500/30'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      <span>Female</span>
                    </button>
                  </div>
                  {stepErrors.gender && (
                    <p className="text-xs text-red-600 mt-1">{stepErrors.gender}</p>
                  )}
                </div>

                {/* Profile Photo Placeholder (Optional) */}
                <div className="p-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAF8] max-w-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#334155] flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-[#64748B]" />
                      Profile Photograph (Optional)
                    </span>
                    <Badge variant="neutral" size="sm">Consented Only</Badge>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Frontline workers may capture a photo only with explicit parental consent. An automatic initials avatar is assigned if skipped.
                  </p>
                </div>
              </div>
            )}

            {/* =============================================================== */}
            {/* STEP 2: PARENT / GUARDIAN INFORMATION                           */}
            {/* =============================================================== */}
            {currentStep === 2 && (
              <div className="space-y-5 max-w-xl">
                {/* Privacy & Purpose Notice */}
                <div className="p-3.5 rounded-lg bg-[#EAF6F0] border border-[#BDE0D0] text-xs text-[#167D52] flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    <strong>Purpose-Bound Data Collection:</strong> Only essential contact details are collected to send nutrition counselling reminders and schedule growth assessments. Aadhaar card or identity proofs are not mandatory.
                  </p>
                </div>

                {/* Parent / Guardian Name */}
                <div>
                  <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                    Parent or Guardian Full Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    id="parent-name"
                    type="text"
                    placeholder="e.g. Savita Devi"
                    value={formData.parent.parentName}
                    onChange={(e) => updateParentField('parentName', e.target.value)}
                    error={stepErrors.parentName}
                  />
                </div>

                {/* Relationship */}
                <div>
                  <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                    Relationship to Child <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.parent.relationship}
                    onChange={(e) => updateParentField('relationship', e.target.value)}
                    className="w-full py-2.5 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#167D52] text-[#1E293B]"
                  >
                    {GUARDIAN_RELATIONSHIPS.map((rel) => (
                      <option key={rel.value} value={rel.value}>
                        {rel.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Primary Mobile Number (Indian Format Validation) */}
                <div>
                  <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                    Primary Mobile Number (SMS Reminders) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B] text-xs font-medium">
                      +91
                    </div>
                    <input
                      id="mobile-number"
                      type="tel"
                      maxLength={10}
                      placeholder="9876543210"
                      value={formData.parent.mobileNumber}
                      onChange={(e) => updateParentField('mobileNumber', e.target.value.replace(/\D/g, ''))}
                      className={`w-full pl-11 pr-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 transition-all ${
                        stepErrors.mobileNumber
                          ? 'border-red-400 focus:ring-red-400'
                          : 'border-[#CBD5E1] focus:ring-[#167D52]'
                      }`}
                    />
                  </div>
                  {stepErrors.mobileNumber ? (
                    <p className="text-xs text-red-600 mt-1">{stepErrors.mobileNumber}</p>
                  ) : (
                    <p className="text-[11px] text-[#64748B] mt-1">
                      10-digit Indian mobile number starting with 6, 7, 8, or 9.
                    </p>
                  )}
                </div>

                {/* Alternate Mobile (Optional) */}
                <div>
                  <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                    Alternate Mobile Number (Optional)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B] text-xs font-medium">
                      +91
                    </div>
                    <input
                      id="alt-mobile"
                      type="tel"
                      maxLength={10}
                      placeholder="9876500000"
                      value={formData.parent.alternateMobile}
                      onChange={(e) => updateParentField('alternateMobile', e.target.value.replace(/\D/g, ''))}
                      className={`w-full pl-11 pr-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 transition-all ${
                        stepErrors.alternateMobile
                          ? 'border-red-400 focus:ring-red-400'
                          : 'border-[#CBD5E1] focus:ring-[#167D52]'
                      }`}
                    />
                  </div>
                  {stepErrors.alternateMobile && (
                    <p className="text-xs text-red-600 mt-1">{stepErrors.alternateMobile}</p>
                  )}
                </div>
              </div>
            )}

            {/* =============================================================== */}
            {/* STEP 3: CENTRE AND ADDRESS INFORMATION                          */}
            {/* =============================================================== */}
            {currentStep === 3 && (
              <div className="space-y-5 max-w-xl">
                {/* State & District Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                      State <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.centre.state}
                      onChange={(e) => updateCentreField('state', e.target.value)}
                      className="w-full py-2.5 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#167D52] text-[#1E293B]"
                    >
                      {MOCK_STATES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                      District <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.centre.district}
                      onChange={(e) => updateCentreField('district', e.target.value)}
                      className="w-full py-2.5 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#167D52] text-[#1E293B]"
                    >
                      {availableDistricts.map((dist) => (
                        <option key={dist.id} value={dist.id}>
                          {dist.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Block & Village */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                      Block <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.centre.block}
                      onChange={(e) => updateCentreField('block', e.target.value)}
                      className="w-full py-2.5 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#167D52] text-[#1E293B]"
                    >
                      {availableBlocks.map((blk) => (
                        <option key={blk.id} value={blk.id}>
                          {blk.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                      Village / Locality <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="village"
                      type="text"
                      placeholder="e.g. Rampur"
                      value={formData.centre.village}
                      onChange={(e) => updateCentreField('village', e.target.value)}
                      error={stepErrors.village}
                    />
                  </div>
                </div>

                {/* Anganwadi Centre Selector */}
                <div>
                  <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                    Anganwadi Centre <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.centre.centreId}
                    onChange={(e) => updateCentreField('centreId', e.target.value)}
                    className="w-full py-2.5 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#167D52] text-[#1E293B]"
                  >
                    {availableCentres.map((cntr) => (
                      <option key={cntr.id} value={cntr.id}>
                        {cntr.name} ({cntr.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Centre Details Card */}
                {selectedCentreMeta && (
                  <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-[#CBD5E1] text-xs space-y-1">
                    <div className="flex items-center justify-between text-[#163828] font-semibold">
                      <span>{selectedCentreMeta.name}</span>
                      <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-slate-200">
                        {selectedCentreMeta.code}
                      </span>
                    </div>
                    <p className="text-[#64748B]">
                      Assigned Worker: <strong>{selectedCentreMeta.workerName}</strong> • Village: {selectedCentreMeta.village}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* =============================================================== */}
            {/* STEP 4: INITIAL MEASUREMENTS (OPTIONAL)                         */}
            {/* =============================================================== */}
            {currentStep === 4 && (
              <div className="space-y-5 max-w-xl">
                {/* Optional Toggle */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-[#163828]">
                      Record Initial Anthropometrics Now?
                    </h4>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Recommended if weighing scale and stadiometer are available. You may skip this and record measurements later from the Growth Entry module.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    id="recordNow"
                    checked={formData.measurements.recordNow}
                    onChange={(e) => updateMeasurementField('recordNow', e.target.checked)}
                    className="w-4 h-4 text-[#167D52] rounded focus:ring-[#167D52] mt-1 cursor-pointer"
                  />
                </div>

                {formData.measurements.recordNow ? (
                  <div className="space-y-4 pt-2">
                    {/* Measurement Date */}
                    <div>
                      <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                        Measurement Date <span className="text-red-500">*</span>
                      </label>
                      <Input
                        id="measurement-date"
                        type="date"
                        max={new Date().toISOString().split('T')[0]}
                        value={formData.measurements.measurementDate}
                        onChange={(e) => updateMeasurementField('measurementDate', e.target.value)}
                        error={stepErrors.measurementDate}
                      />
                    </div>

                    {/* Weight & Height Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Weight */}
                      <div>
                        <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                          Weight (Kilograms) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="weight-kg"
                            type="number"
                            step="0.05"
                            placeholder="e.g. 8.4"
                            value={formData.measurements.weightKg}
                            onChange={(e) => updateMeasurementField('weightKg', e.target.value)}
                            className={`w-full pr-10 pl-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 ${
                              stepErrors.weightKg
                                ? 'border-red-400 focus:ring-red-400'
                                : 'border-[#CBD5E1] focus:ring-[#167D52]'
                            }`}
                          />
                          <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#64748B] text-xs font-medium">
                            kg
                          </span>
                        </div>
                        {stepErrors.weightKg && (
                          <p className="text-xs text-red-600 mt-1">{stepErrors.weightKg}</p>
                        )}
                        {stepWarnings.weightKg && (
                          <p className="text-xs text-amber-700 mt-1 flex items-start gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{stepWarnings.weightKg}</span>
                          </p>
                        )}
                      </div>

                      {/* Height / Length */}
                      <div>
                        <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                          Height / Length (Centimetres) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="height-cm"
                            type="number"
                            step="0.1"
                            placeholder="e.g. 74.2"
                            value={formData.measurements.heightCm}
                            onChange={(e) => updateMeasurementField('heightCm', e.target.value)}
                            className={`w-full pr-10 pl-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:ring-2 ${
                              stepErrors.heightCm
                                ? 'border-red-400 focus:ring-red-400'
                                : 'border-[#CBD5E1] focus:ring-[#167D52]'
                            }`}
                          />
                          <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#64748B] text-xs font-medium">
                            cm
                          </span>
                        </div>
                        {stepErrors.heightCm && (
                          <p className="text-xs text-red-600 mt-1">{stepErrors.heightCm}</p>
                        )}
                        {stepWarnings.heightCm && (
                          <p className="text-xs text-amber-700 mt-1 flex items-start gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{stepWarnings.heightCm}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Measurement Method */}
                    <div>
                      <label className="block text-xs font-semibold text-[#163828] mb-1.5">
                        Measurement Method
                      </label>
                      <select
                        value={formData.measurements.method}
                        onChange={(e) => updateMeasurementField('method', e.target.value)}
                        className="w-full py-2 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#167D52] text-[#1E293B]"
                      >
                        {MEASUREMENT_METHODS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      {stepWarnings.method && (
                        <p className="text-xs text-amber-700 mt-1 flex items-start gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{stepWarnings.method}</span>
                        </p>
                      )}
                    </div>

                    {/* Guidelines Callout */}
                    <div className="p-3.5 rounded-lg bg-[#EAF6F0] border border-[#BDE0D0] text-xs text-[#167D52] space-y-1">
                      <p className="font-semibold flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5" />
                        Measurement Best Practices
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#2A5C43]">
                        <li>Ensure infantometer or stadiometer is firmly placed on a flat surface.</li>
                        <li>Tare the baby scale to 0.00 kg before laying the child.</li>
                        <li>Remove heavy outerwear, shoes, and bulky diapers.</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 rounded-xl border border-dashed border-slate-300 text-center text-slate-500 text-xs">
                    Initial measurements skipped for this enrollment. You can proceed directly to Review.
                  </div>
                )}
              </div>
            )}

            {/* =============================================================== */}
            {/* STEP 5: CONSENT AND REVIEW                                      */}
            {/* =============================================================== */}
            {currentStep === 5 && (
              <div className="space-y-6">
                {/* Section Review Summaries */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-[#163828] uppercase tracking-wider">
                    Summary Review – Click Edit to Modify
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Card 1: Child Info */}
                    <div className="p-3.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAF8] relative">
                      <button
                        onClick={() => handleJumpToStep(1)}
                        className="absolute top-3 right-3 text-xs font-semibold text-[#167D52] hover:underline"
                      >
                        Edit
                      </button>
                      <span className="text-[11px] font-semibold text-[#64748B] block mb-1">
                        1. Child Information
                      </span>
                      <div className="space-y-0.5 text-xs text-[#1E293B]">
                        <p className="font-bold text-sm text-[#163828]">{formData.child.name}</p>
                        <p>DOB: {formData.child.dob} ({calculatedAge.ageDisplay || 'Derived'})</p>
                        <p>Gender: {formData.child.gender} • Reg Date: {formData.child.registrationDate}</p>
                      </div>
                    </div>

                    {/* Card 2: Parent Info */}
                    <div className="p-3.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAF8] relative">
                      <button
                        onClick={() => handleJumpToStep(2)}
                        className="absolute top-3 right-3 text-xs font-semibold text-[#167D52] hover:underline"
                      >
                        Edit
                      </button>
                      <span className="text-[11px] font-semibold text-[#64748B] block mb-1">
                        2. Parent / Guardian
                      </span>
                      <div className="space-y-0.5 text-xs text-[#1E293B]">
                        <p className="font-bold text-sm text-[#163828]">
                          {formData.parent.parentName} ({formData.parent.relationship})
                        </p>
                        <p className="font-mono">Mobile: +91 {formData.parent.mobileNumber}</p>
                        {formData.parent.alternateMobile && (
                          <p className="font-mono text-slate-500">Alt: +91 {formData.parent.alternateMobile}</p>
                        )}
                      </div>
                    </div>

                    {/* Card 3: Centre Info */}
                    <div className="p-3.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAF8] relative">
                      <button
                        onClick={() => handleJumpToStep(3)}
                        className="absolute top-3 right-3 text-xs font-semibold text-[#167D52] hover:underline"
                      >
                        Edit
                      </button>
                      <span className="text-[11px] font-semibold text-[#64748B] block mb-1">
                        3. Centre & Address
                      </span>
                      <div className="space-y-0.5 text-xs text-[#1E293B]">
                        <p className="font-bold text-[#163828]">{selectedCentreMeta.name}</p>
                        <p>Village: {formData.centre.village} • Block: {formData.centre.block}</p>
                        <p className="font-mono text-[11px] text-slate-500">{selectedCentreMeta.code}</p>
                      </div>
                    </div>

                    {/* Card 4: Measurements Info */}
                    <div className="p-3.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAF8] relative">
                      <button
                        onClick={() => handleJumpToStep(4)}
                        className="absolute top-3 right-3 text-xs font-semibold text-[#167D52] hover:underline"
                      >
                        Edit
                      </button>
                      <span className="text-[11px] font-semibold text-[#64748B] block mb-1">
                        4. Initial Measurements
                      </span>
                      {formData.measurements.recordNow && formData.measurements.weightKg ? (
                        <div className="space-y-0.5 text-xs text-[#1E293B]">
                          <p className="font-bold text-[#163828]">
                            {formData.measurements.weightKg} kg • {formData.measurements.heightCm} cm
                          </p>
                          <p>Measured: {formData.measurements.measurementDate}</p>
                          <p className="text-slate-500 text-[11px]">Method: {formData.measurements.method}</p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic">No initial metrics recorded (deferred to follow-up)</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Consent Checkboxes */}
                <div className="p-4 rounded-xl border border-[#BDE0D0] bg-[#EAF6F0]/50 space-y-3">
                  <h4 className="text-xs font-bold text-[#163828]">
                    Parental Consent & Frontline Acknowledgements
                  </h4>

                  {/* Consent 1 */}
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.consent.informationConsent}
                      onChange={(e) => updateConsentField('informationConsent', e.target.checked)}
                      className="w-4 h-4 text-[#167D52] rounded focus:ring-[#167D52] mt-0.5 shrink-0"
                    />
                    <div className="text-xs text-[#334A3E]">
                      <span className="font-semibold">Health & Nutrition Record Consent:</span> I verify that the child’s parent/guardian has been informed of registration and consented to nutritional growth monitoring. <span className="text-red-500">*</span>
                      {stepErrors.informationConsent && (
                        <p className="text-xs text-red-600 mt-0.5 font-medium">{stepErrors.informationConsent}</p>
                      )}
                    </div>
                  </label>

                  {/* Consent 2 */}
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.consent.parentAcknowledged}
                      onChange={(e) => updateConsentField('parentAcknowledged', e.target.checked)}
                      className="w-4 h-4 text-[#167D52] rounded focus:ring-[#167D52] mt-0.5 shrink-0"
                    />
                    <div className="text-xs text-[#334A3E]">
                      <span className="font-semibold">Follow-up Communication Acknowledgement:</span> The parent/guardian has acknowledged that regular SMS reminders and home visits will be scheduled. <span className="text-red-500">*</span>
                      {stepErrors.parentAcknowledged && (
                        <p className="text-xs text-red-600 mt-0.5 font-medium">{stepErrors.parentAcknowledged}</p>
                      )}
                    </div>
                  </label>

                  {/* Consent 3 */}
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.consent.photoConsent}
                      onChange={(e) => updateConsentField('photoConsent', e.target.checked)}
                      className="w-4 h-4 text-[#167D52] rounded focus:ring-[#167D52] mt-0.5 shrink-0"
                    />
                    <div className="text-xs text-[#334A3E]">
                      <span className="font-semibold">Optional Profile Media Consent:</span> Parent/guardian consents to retaining a profile photo for identification where applicable. (Optional)
                    </div>
                  </label>

                  <p className="text-[11px] text-[#4A6356] pt-1 border-t border-[#BDE0D0]">
                    Notice: This frontend registration creates a structured synthetic demonstration record with Poshan-compliant parameters.
                  </p>
                </div>
              </div>
            )}

            {/* =============================================================== */}
            {/* WIZARD BOTTOM CONTROLS & NAVIGATION                             */}
            {/* =============================================================== */}
            <div className="pt-4 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
              {currentStep > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={handlePrevStep}
                  disabled={isSubmitting}
                  className="gap-1.5 text-xs text-[#334155] border-[#CBD5E1]"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </Button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                {currentStep < 5 ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={handleNextStep}
                    className="gap-1.5 text-xs bg-[#167D52] hover:bg-[#126642] text-white font-medium"
                  >
                    <span>Continue to Step {currentStep + 1}</span>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={() => handleSubmitRegistration(false)}
                    disabled={isSubmitting}
                    className="gap-2 text-xs bg-[#167D52] hover:bg-[#126642] text-white font-semibold min-w-[160px]"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Confirm & Register</span>
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Discard Modal Warning */}
        {isDiscardModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#163828]">
                    Discard Registration?
                  </h3>
                  <p className="text-xs text-[#64748B] mt-1">
                    You have entered information that has not been submitted yet. Leaving this page will discard the current form data.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDiscardModalOpen(false)}
                  className="text-xs border-[#CBD5E1]"
                >
                  Keep Editing
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/children')}
                  className="text-xs bg-red-600 hover:bg-red-700 text-white"
                >
                  Discard & Exit
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
};

export default ChildRegistrationPage;
