import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Baby,
  GraduationCap,
  Stethoscope,
  Shield,
  User,
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  FileText,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  Building2,
  Sparkles,
  Clock,
  X,
  RefreshCw,
  Info,
  ChevronRight,
  ShieldCheck,
  Calendar,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { Button, Card, CardContent, Input, Label, Badge } from '../components/ui';
import { ROLES, ROLE_LABELS } from '../constants/roles';
import { APP_CONFIG } from '../constants';
import { useAuthStore } from '../store/useAuthStore';
import {
  documentVerificationService,
  ACCEPTED_DOCUMENT_TYPES,
  FILE_CONSTRAINTS,
  formatFileSize,
  validateDocumentFile,
  createDocumentPreviewUrl,
  revokeDocumentPreviewUrl,
  simulateOcrExtraction,
} from '../services/documentVerificationService';

export const REGISTRATION_ROLES = [
  {
    id: ROLES.ANGANWADI_WORKER,
    title: 'Anganwadi Worker (AWW)',
    badge: 'Frontline Nutrition',
    icon: Baby,
    description:
      'Frontline healthcare and nutrition worker operating an Anganwadi Center (AWC). Monitors child growth, immunization records, and supplementary nutrition.',
    verificationNotice:
      'Requires Sector Supervisor or ICDS CDPO institutional approval before confidential child records can be accessed.',
    institutionLabel: 'Anganwadi Center (AWC) Details',
    codePlaceholder: 'e.g. AWC-04-RAMPUR',
    codeLabel: 'AWC Code / Center Name',
    privileged: true,
  },
  {
    id: ROLES.SCHOOL_STAFF,
    title: 'School Health Staff / Teacher',
    badge: 'Primary Education',
    icon: GraduationCap,
    description:
      'School health coordinator, physical educator, or primary teacher tracking mid-day meal nutrition and longitudinal growth in primary schools.',
    verificationNotice:
      'Requires Headmaster / School U-DISE institutional credential verification before activation.',
    institutionLabel: 'School Affiliation Details',
    codePlaceholder: 'e.g. U-DISE-09140201',
    codeLabel: 'School U-DISE Code / School Name',
    privileged: true,
  },
  {
    id: ROLES.HEALTHCARE_PROFESSIONAL,
    title: 'Healthcare Professional / Doctor',
    badge: 'Clinical Referral',
    icon: Stethoscope,
    description:
      'Medical officer, pediatrician, nurse, or NRC clinician conducting clinical nutritional faltering evaluations and managing hospital referrals.',
    verificationNotice:
      'Requires State Medical / Nursing Council registration verification by PHC/CHC Medical Officer in Charge.',
    institutionLabel: 'Medical Facility & Registration Details',
    codePlaceholder: 'e.g. SMC-REG-88412 or PHC-RAMPUR',
    codeLabel: 'Medical Council Reg No / PHC Name',
    privileged: true,
  },
  {
    id: ROLES.SUPERVISOR,
    title: 'Supervisor / CDPO',
    badge: 'District Administration',
    icon: Shield,
    description:
      'Child Development Project Officer (CDPO) or Sector Supervisor overseeing multiple Anganwadi Centers, reviewing faltering flags, and managing transfers.',
    verificationNotice:
      'Requires District Social Welfare / Women & Child Development official designation order validation.',
    institutionLabel: 'Administrative Block & Employee Details',
    codePlaceholder: 'e.g. CDPO-EMP-5520',
    codeLabel: 'Government Employee Code / Block',
    privileged: true,
  },
  {
    id: ROLES.PARENT,
    title: 'Parent / Primary Guardian',
    badge: 'Family Access',
    icon: User,
    description:
      'Parent or primary caregiver tracking the growth trajectory, immunization milestones, and nutritional dietary guidance for their child.',
    verificationNotice:
      'Immediate family account with contact verification. Child profile linking requires Anganwadi worker pairing.',
    institutionLabel: 'Child Linkage (Optional)',
    codePlaceholder: 'e.g. Aarav Verma',
    codeLabel: 'Child Name or AWC Registration ID',
    privileged: false,
  },
];

const WIZARD_STEPS = [
  { id: 1, title: 'Account Type', shortTitle: 'Role' },
  { id: 2, title: 'Personal Info', shortTitle: 'Details' },
  { id: 3, title: 'Document Upload', shortTitle: 'Document' },
  { id: 4, title: 'OCR Extraction', shortTitle: 'Verification' },
  { id: 5, title: 'Credentials', shortTitle: 'Security' },
  { id: 6, title: 'Review & Submit', shortTitle: 'Review' },
];

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { register: registerAccount, isLoading: isSubmittingStore } = useAuthStore();

  // Wizard Navigation
  const [currentStep, setCurrentStep] = useState(1);

  // Form State
  const [selectedRole, setSelectedRole] = useState(ROLES.ANGANWADI_WORKER);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    mobile: '',
    dateOfBirth: '',
    gender: 'Female',
    institutionalCode: '',
    jurisdiction: '',
    relationship: 'Mother',
  });

  // Document Upload State (Zero permanent storage in localStorage/IndexedDB)
  const [documentType, setDocumentType] = useState('INSTITUTIONAL_ID');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  // OCR Extraction State
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  const [ocrCompleted, setOcrCompleted] = useState(false);
  const [ocrResults, setOcrResults] = useState(null);
  const [extractedValues, setExtractedValues] = useState({
    extractedName: '',
    extractedDocType: '',
    extractedDocNumber: '',
    extractedAuthority: '',
    extractedDob: '',
  });

  // Credentials and Consent State
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [consentDocumentProcessing, setConsentDocumentProcessing] = useState(false);
  const [consentTerms, setConsentTerms] = useState(false);

  // Form Validation & Errors
  const [stepErrors, setStepErrors] = useState({});
  const [submissionError, setSubmissionError] = useState(null);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);

  // Clean up Object URL on unmount or file change
  useEffect(() => {
    return () => {
      if (filePreviewUrl) {
        revokeDocumentPreviewUrl(filePreviewUrl);
      }
    };
  }, [filePreviewUrl]);

  // Adjust default document type when role changes
  useEffect(() => {
    if (selectedRole === ROLES.PARENT) {
      setDocumentType('PARENT_GUARDIAN_PROOF');
    } else {
      setDocumentType('INSTITUTIONAL_ID');
    }
  }, [selectedRole]);

  const activeRoleConfig =
    REGISTRATION_ROLES.find((r) => r.id === selectedRole) || REGISTRATION_ROLES[0];

  // Helper: File selection & validation
  const handleFileChange = (file) => {
    setFileError(null);
    if (!file) return;

    const validation = validateDocumentFile(file);
    if (!validation.isValid) {
      setFileError(validation.error);
      return;
    }

    // Revoke previous preview URL if any
    if (filePreviewUrl) {
      revokeDocumentPreviewUrl(filePreviewUrl);
    }

    setSelectedFile(file);
    const newPreviewUrl = createDocumentPreviewUrl(file);
    setFilePreviewUrl(newPreviewUrl);
    setOcrCompleted(false);
    setOcrResults(null);
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleRemoveFile = () => {
    if (filePreviewUrl) {
      revokeDocumentPreviewUrl(filePreviewUrl);
    }
    setSelectedFile(null);
    setFilePreviewUrl(null);
    setFileError(null);
    setOcrCompleted(false);
    setOcrResults(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Helper: Run synthetic OCR extraction
  const handleRunOcr = async () => {
    if (!selectedFile) {
      setFileError('Please upload a document before running verification extraction.');
      return;
    }

    setIsOcrProcessing(true);
    setFileError(null);

    try {
      const result = await simulateOcrExtraction({
        file: selectedFile,
        documentType,
        role: selectedRole,
        applicantName: formData.fullName,
        institutionalCode: formData.institutionalCode,
      });

      setOcrResults(result);
      setExtractedValues({
        extractedName: result.extractedFields.fullName,
        extractedDocType: result.extractedFields.documentType,
        extractedDocNumber: result.extractedFields.documentNumber,
        extractedAuthority: result.extractedFields.issuingAuthority,
        extractedDob: result.extractedFields.dateOfBirth,
      });
      setOcrCompleted(true);
    } catch {
      setFileError('OCR processing encountered a simulated timeout. Please try again.');
    } finally {
      setIsOcrProcessing(false);
    }
  };

  // Step 2 Validation (Personal & Institutional Details)
  const validateStep2 = () => {
    const errors = {};
    if (!formData.fullName.trim()) {
      errors.fullName = 'Full legal name is required as per official records.';
    } else if (formData.fullName.trim().length < 3) {
      errors.fullName = 'Full name must be at least 3 characters.';
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      errors.email = 'Official or registered email address is required.';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Please provide a valid email format (e.g., name@domain.gov.in).';
    }

    if (!formData.mobile.trim()) {
      errors.mobile = 'Mobile number is required for verification alerts.';
    } else if (!/^[6-9]\d{9}$/.test(formData.mobile.trim())) {
      errors.mobile = 'Please enter a valid 10-digit Indian mobile number starting with 6-9.';
    }

    if (activeRoleConfig.privileged && !formData.institutionalCode.trim()) {
      errors.institutionalCode = `${activeRoleConfig.codeLabel} is required for institutional verification.`;
    }

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Step 3 Validation (Document Upload)
  const validateStep3 = () => {
    const errors = {};
    if (!selectedFile) {
      errors.document = 'Please upload a valid identity or institutional verification document.';
      setFileError(errors.document);
    }
    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Step 4 Validation (OCR Review)
  const validateStep4 = () => {
    const errors = {};
    if (!ocrCompleted) {
      errors.ocr = 'Please execute and review the document information extraction.';
    }
    if (!extractedValues.extractedName.trim()) {
      errors.extractedName = 'Extracted or corrected name is required.';
    }
    if (!extractedValues.extractedDocNumber.trim()) {
      errors.extractedDocNumber = 'Document reference number is required.';
    }
    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Step 5 Validation (Password & Consent)
  const validateStep5 = () => {
    const errors = {};
    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    } else if (!/[A-Z]/.test(password)) {
      errors.password = 'Password must include at least one uppercase letter (A-Z).';
    } else if (!/[a-z]/.test(password)) {
      errors.password = 'Password must include at least one lowercase letter (a-z).';
    } else if (!/\d/.test(password)) {
      errors.password = 'Password must include at least one number (0-9).';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (!consentDocumentProcessing) {
      errors.consentDocument =
        'Explicit consent for document verification processing is required to proceed.';
    }
    if (!consentTerms) {
      errors.consentTerms = 'You must agree to the SUPOSHIT Platform Confidentiality Standards.';
    }

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Wizard Step Advance
  const handleNextStep = async () => {
    setSubmissionError(null);
    if (currentStep === 1) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (validateStep2()) setCurrentStep(3);
    } else if (currentStep === 3) {
      if (validateStep3()) {
        setCurrentStep(4);
        // Automatically trigger mock OCR extraction on entering Step 4 if not yet run
        if (!ocrCompleted && selectedFile && !isOcrProcessing) {
          handleRunOcr();
        }
      }
    } else if (currentStep === 4) {
      if (validateStep4()) setCurrentStep(5);
    } else if (currentStep === 5) {
      if (validateStep5()) setCurrentStep(6);
    }
  };

  const handlePrevStep = () => {
    setSubmissionError(null);
    setStepErrors({});
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Final Registration Submission
  const handleSubmitRegistration = async () => {
    setSubmissionError(null);
    setIsSubmitting(true);

    try {
      const payload = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        mobile: formData.mobile.trim(),
        role: selectedRole,
        password: password,
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth || extractedValues.extractedDob,
        institutionalCode: formData.institutionalCode.trim(),
        facilityName: formData.institutionalCode.trim(),
        jurisdiction: formData.jurisdiction.trim(),
        documentType: documentType,
        extractedDocNumber: extractedValues.extractedDocNumber.trim(),
        consents: {
          documentProcessing: consentDocumentProcessing,
          termsAccepted: consentTerms,
          timestamp: new Date().toISOString(),
        },
      };

      const result = await registerAccount(payload);
      setSubmissionResult(result);
    } catch (err) {
      setSubmissionError(
        err?.data?.message ||
          err?.message ||
          'Failed to submit registration. Please verify your connection or try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Password strength score calculation
  const getPasswordStrength = (pass) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/\d/.test(pass)) score++;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pass)) score++;
    return score;
  };

  const passwordScore = getPasswordStrength(password);

  // ==========================================================================
  // Render: Post-Submission Success / Pending Verification Screen
  // ==========================================================================
  if (submissionResult) {
    const isPendingApproval = submissionResult.requiresInstitutionalApproval;

    return (
      <div className="min-h-screen bg-[#F5F7F2] text-[#132A1E] flex flex-col justify-between p-4 sm:p-6 lg:p-8 antialiased selection:bg-[#167D52] selection:text-white">
        <header className="max-w-2xl w-full mx-auto flex items-center justify-between pb-4">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="SUPOSHIT Logo"
              className="w-10 h-10 object-contain rounded-xl bg-white border border-[#E8EEE6] p-0.5 shadow-xs"
            />
            <span className="font-bold text-lg text-[#167D52] tracking-tight">SUPOSHIT</span>
          </Link>
          <Link
            to="/login"
            className="text-xs font-semibold text-[#167D52] hover:text-[#126642] px-3 py-1.5 rounded-lg hover:bg-[#EAF6F0] transition-colors"
          >
            Sign In Portal
          </Link>
        </header>

        <main className="w-full max-w-2xl mx-auto my-auto py-4">
          <Card className="border border-[#E8EEE6] shadow-md bg-white rounded-2xl overflow-hidden">
            <CardContent className="p-6 sm:p-10 text-center space-y-6">
              {isPendingApproval ? (
                <>
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto border-2 border-amber-200">
                    <Clock className="w-8 h-8 sm:w-10 sm:h-10 text-amber-600 animate-pulse" />
                  </div>
                  <div className="space-y-2">
                    <Badge variant="warning" size="md">
                      Pending Institutional Verification
                    </Badge>
                    <h1 className="text-2xl sm:text-3xl font-bold text-[#132A1E]">
                      Registration Application Submitted
                    </h1>
                    <p className="text-sm text-[#64748B] max-w-lg mx-auto leading-relaxed">
                      Your application for <strong>{activeRoleConfig.title}</strong> has been
                      registered and submitted to your Sector Supervisor and Institutional Administrator
                      for credentials verification.
                    </p>
                  </div>

                  {/* Reference Card */}
                  <div className="p-4 rounded-xl bg-[#F9FAF7] border border-[#E8EEE6] text-left max-w-md mx-auto space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#64748B]">Application Reference:</span>
                      <span className="text-xs font-mono font-bold text-[#167D52] bg-white px-2.5 py-0.5 rounded border border-[#9DD2BC]/40">
                        {submissionResult.referenceNumber}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#64748B]">Registered Role:</span>
                      <span className="text-xs font-semibold text-[#132A1E]">
                        {activeRoleConfig.title}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#64748B]">Applicant:</span>
                      <span className="text-xs font-medium text-[#132A1E]">
                        {submissionResult.name} ({submissionResult.email})
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#64748B]">Estimated Review:</span>
                      <span className="text-xs font-medium text-amber-700">1 – 2 Business Days</span>
                    </div>
                  </div>

                  {/* Protocol Assurance */}
                  <div className="p-4 rounded-xl bg-[#EAF6F0] border border-[#9DD2BC]/40 text-xs text-[#132A1E] text-left space-y-1.5 max-w-md mx-auto">
                    <div className="flex items-center gap-2 font-semibold text-[#167D52]">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Security & Healthcare Privacy Safeguard</span>
                    </div>
                    <p className="text-[11px] text-[#334A3E] leading-relaxed">
                      To safeguard sensitive child growth trajectories and health information,
                      privileged healthcare roles cannot access dashboard data until identity
                      documents and institutional affiliations are independently validated.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <Link
                      to="/login"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm bg-[#167D52] text-white hover:bg-[#126642] shadow-sm transition-all"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Return to Sign In</span>
                    </Link>
                    <Link
                      to="/"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm bg-[#F5F7F2] text-[#334A3E] hover:bg-[#E8EEE6] transition-all"
                    >
                      <span>Explore Public Portal</span>
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto border-2 border-emerald-200">
                    <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-600" />
                  </div>
                  <div className="space-y-2">
                    <Badge variant="success" size="md">
                      Registration Complete
                    </Badge>
                    <h1 className="text-2xl sm:text-3xl font-bold text-[#132A1E]">
                      Account Created Successfully
                    </h1>
                    <p className="text-sm text-[#64748B] max-w-lg mx-auto leading-relaxed">
                      Your Parent / Guardian account is ready. You can now sign in to track child growth
                      charts, immunization reminders, and supplementary nutrition milestones.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F9FAF7] border border-[#E8EEE6] text-left max-w-md mx-auto space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#64748B]">Account Identifier:</span>
                      <span className="text-xs font-semibold text-[#132A1E]">
                        {submissionResult.email}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#64748B]">Mobile Number:</span>
                      <span className="text-xs font-mono text-[#132A1E]">
                        {submissionResult.mobile}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Link
                      to="/login"
                      className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl font-semibold text-sm bg-[#167D52] text-white hover:bg-[#126642] shadow-sm transition-all"
                    >
                      <span>Proceed to Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </main>

        <footer className="max-w-2xl w-full mx-auto text-center pt-4 text-[11px] text-[#64748B]">
          <p>&copy; {new Date().getFullYear()} {APP_CONFIG.NAME} &bull; Protected Health Information Platform</p>
        </footer>
      </div>
    );
  }

  // ==========================================================================
  // Render: Multi-Step Registration Wizard
  // ==========================================================================
  return (
    <div className="min-h-screen bg-[#F5F7F2] text-[#132A1E] flex flex-col justify-between p-4 sm:p-6 lg:p-8 antialiased selection:bg-[#167D52] selection:text-white">
      {/* Top Header */}
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between gap-2 pb-4 sm:pb-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167D52] rounded-lg p-0.5"
          aria-label="SUPOSHIT Home"
        >
          <img
            src="/logo.png"
            alt="SUPOSHIT Logo"
            className="w-9 h-9 sm:w-10 sm:h-10 object-contain rounded-xl bg-white border border-[#E8EEE6] p-0.5 shadow-xs shadow-[#167D52]/20 transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col">
            <span className="font-bold text-base sm:text-lg text-[#167D52] tracking-tight leading-none">
              SUPOSHIT
            </span>
            <span className="text-[10px] text-[#64748B] font-medium leading-tight">
              Registration Portal
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#167D52] hover:text-[#126642] px-3 py-1.5 rounded-lg hover:bg-[#EAF6F0] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Already have an account? Sign In</span>
          </Link>
        </div>
      </header>

      {/* Main Wizard Container */}
      <main className="w-full max-w-3xl mx-auto my-auto py-2">
        <Card className="border border-[#E8EEE6] shadow-[0_10px_25px_-5px_rgba(19,42,30,0.06),0_8px_10px_-6px_rgba(19,42,30,0.04)] bg-white rounded-2xl overflow-hidden">
          {/* Wizard Progress Stepper Header */}
          <div className="bg-[#F9FAF7] border-b border-[#E8EEE6] px-4 py-3 sm:px-6">
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="text-xs font-semibold text-[#167D52] uppercase tracking-wider">
                  Step {currentStep} of {WIZARD_STEPS.length}
                </span>
                <h2 className="text-base sm:text-lg font-bold text-[#132A1E]">
                  {WIZARD_STEPS[currentStep - 1].title}
                </h2>
              </div>
              <Badge variant="outline" size="sm">
                Role: {activeRoleConfig.title.split(' ')[0]}
              </Badge>
            </div>

            {/* Step Progress Pills */}
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2 pt-1">
              {WIZARD_STEPS.map((step) => {
                const isCompleted = step.id < currentStep;
                const isCurrent = step.id === currentStep;

                return (
                  <div key={step.id} className="flex flex-col gap-1">
                    <div
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        isCompleted
                          ? 'bg-[#167D52]'
                          : isCurrent
                          ? 'bg-[#167D52] ring-2 ring-[#9DD2BC]/60'
                          : 'bg-[#E8EEE6]'
                      }`}
                    />
                    <span
                      className={`hidden sm:block text-[10px] truncate text-center ${
                        isCurrent
                          ? 'font-bold text-[#167D52]'
                          : isCompleted
                          ? 'font-medium text-[#334A3E]'
                          : 'text-[#94A3B8]'
                      }`}
                    >
                      {step.shortTitle}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <CardContent className="p-5 sm:p-8 space-y-6">
            {/* Global Error Banner */}
            {submissionError && (
              <div
                className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] text-xs flex items-start gap-2.5"
                role="alert"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                <div className="flex-1 space-y-1">
                  <p className="font-semibold">Registration Submission Notice</p>
                  <p className="text-[11px] leading-relaxed text-[#7F1D1D]">{submissionError}</p>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* STEP 1: Account Type (Role Selection)                          */}
            {/* ============================================================== */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[#132A1E]">
                    Select Your Professional or Family Account Type
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Choose the role that matches your official designation. Privileged institutional
                    roles require verified credentials before access is granted.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {REGISTRATION_ROLES.map((role) => {
                    const RoleIcon = role.icon;
                    const isSelected = selectedRole === role.id;

                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => setSelectedRole(role.id)}
                        className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#167D52] ${
                          isSelected
                            ? 'bg-[#EAF6F0] border-[#167D52] shadow-xs'
                            : 'bg-white border-[#E8EEE6] hover:bg-[#F9FAF7] hover:border-[#167D52]/40'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#167D52] text-white shadow-xs'
                              : 'bg-[#F5F7F2] text-[#167D52]'
                          }`}
                        >
                          <RoleIcon className="w-5 h-5" />
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#132A1E]">
                              {role.title}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                role.privileged
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                            >
                              {role.badge}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B] leading-relaxed">
                            {role.description}
                          </p>
                          <p className="text-[11px] text-[#334A3E] font-medium pt-0.5 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#167D52] shrink-0" />
                            <span>{role.verificationNotice}</span>
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3 rounded-xl bg-[#F9FAF7] border border-[#E8EEE6] text-[11px] text-[#64748B] flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#167D52] shrink-0" />
                  <span>
                    Self-granting of privileged roles without institutional verification is strictly
                    blocked by platform governance standards.
                  </span>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* STEP 2: Personal & Institutional Information                   */}
            {/* ============================================================== */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[#132A1E]">
                    Personal &amp; Institutional Information
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Provide your official contact details and institutional affiliation for role
                    verification.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="fullName" required>
                      Full Legal Name
                    </Label>
                    <Input
                      id="fullName"
                      placeholder="e.g. Sunita Devi or Dr. Priya Nair"
                      icon={User}
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                      error={stepErrors.fullName}
                    />
                    {stepErrors.fullName && (
                      <p className="text-[11px] text-red-600 font-medium">
                        {stepErrors.fullName}
                      </p>
                    )}
                  </div>

                  {/* Email */}
                  <div className="space-y-1">
                    <Label htmlFor="email" required>
                      Official / Registered Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="name@suposhit.gov.in"
                      icon={Mail}
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      error={stepErrors.email}
                    />
                    {stepErrors.email && (
                      <p className="text-[11px] text-red-600 font-medium">{stepErrors.email}</p>
                    )}
                  </div>

                  {/* Mobile Number */}
                  <div className="space-y-1">
                    <Label htmlFor="mobile" required>
                      Registered Mobile Number (10 Digits)
                    </Label>
                    <Input
                      id="mobile"
                      type="tel"
                      placeholder="9876543210"
                      icon={Phone}
                      value={formData.mobile}
                      onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                      error={stepErrors.mobile}
                    />
                    {stepErrors.mobile && (
                      <p className="text-[11px] text-red-600 font-medium">
                        {stepErrors.mobile}
                      </p>
                    )}
                  </div>

                  {/* Role Specific: Institutional Code / ID */}
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="institutionalCode" required={activeRoleConfig.privileged}>
                      {activeRoleConfig.codeLabel}
                    </Label>
                    <Input
                      id="institutionalCode"
                      placeholder={activeRoleConfig.codePlaceholder}
                      icon={Building2}
                      value={formData.institutionalCode}
                      onChange={(e) =>
                        setFormData({ ...formData, institutionalCode: e.target.value })
                      }
                      error={stepErrors.institutionalCode}
                    />
                    {stepErrors.institutionalCode && (
                      <p className="text-[11px] text-red-600 font-medium">
                        {stepErrors.institutionalCode}
                      </p>
                    )}
                    <p className="text-[10px] text-[#64748B]">
                      Used by supervisors and administrators to verify institutional jurisdiction.
                    </p>
                  </div>

                  {/* Block / Jurisdiction */}
                  <div className="space-y-1">
                    <Label htmlFor="jurisdiction">Block / Sector / District (Optional)</Label>
                    <Input
                      id="jurisdiction"
                      placeholder="e.g. Rampur Block, Sector 02"
                      value={formData.jurisdiction}
                      onChange={(e) =>
                        setFormData({ ...formData, jurisdiction: e.target.value })
                      }
                    />
                  </div>

                  {/* Gender (where necessary) */}
                  <div className="space-y-1">
                    <Label htmlFor="gender">Gender</Label>
                    <select
                      id="gender"
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium text-[#132A1E] focus:outline-none focus:ring-2 focus:ring-[#167D52] focus:border-transparent"
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* STEP 3: Identity & Professional Document Upload                */}
            {/* ============================================================== */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[#132A1E]">
                    Identity &amp; Institutional Document Upload
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Upload a clear scan or photo of your official credential to enable automated OCR
                    extraction and administrative credential review.
                  </p>
                </div>

                {/* Important Privacy Guard: Aadhaar is NOT mandatory */}
                <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-[#132A1E] flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#167D52] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-[#167D52]">Privacy &amp; Identity Policy</p>
                    <p className="text-[11px] text-[#24523B] leading-relaxed">
                      <strong>Aadhaar is NOT mandatory.</strong> You may upload an Institutional Staff ID,
                      Government Service Order, Driving Licence, Voter ID, or PAN Card. All documents are
                      processed securely and never stored in insecure client storage.
                    </p>
                  </div>
                </div>

                {/* Document Type Selector */}
                <div className="space-y-1.5">
                  <Label htmlFor="documentType" required>
                    Document Credential Type
                  </Label>
                  <select
                    id="documentType"
                    value={documentType}
                    onChange={(e) => setDocumentType(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium text-[#132A1E] focus:outline-none focus:ring-2 focus:ring-[#167D52]"
                  >
                    {ACCEPTED_DOCUMENT_TYPES.filter((dt) =>
                      dt.applicableRoles.includes(selectedRole)
                    ).map((dt) => (
                      <option key={dt.id} value={dt.id}>
                        {dt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Drag-and-Drop Upload Area */}
                {!selectedFile ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOver(true);
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={handleFileDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all ${
                      isDragOver
                        ? 'border-[#167D52] bg-[#EAF6F0]'
                        : 'border-[#CBD5E1] hover:border-[#167D52] bg-[#F9FAF7]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileChange(e.target.files[0]);
                        }
                      }}
                    />
                    <div className="w-12 h-12 bg-white rounded-2xl shadow-xs border border-[#E8EEE6] flex items-center justify-center mx-auto text-[#167D52] mb-3">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-semibold text-[#132A1E]">
                      Click to upload or drag &amp; drop document
                    </p>
                    <p className="text-xs text-[#64748B] mt-1">
                      Accepted formats: <strong>PDF, JPG, JPEG, PNG</strong> &bull; Max file size: <strong>{FILE_CONSTRAINTS.MAX_SIZE_LABEL}</strong>
                    </p>
                    <span className="inline-block mt-3 px-3 py-1 bg-white text-[10px] font-semibold text-[#167D52] rounded-lg border border-[#9DD2BC]/60 shadow-2xs">
                      Select Document from Device
                    </span>
                  </div>
                ) : (
                  /* File Selected & Preview Card */
                  <div className="p-4 rounded-2xl border border-[#9DD2BC] bg-[#EAF6F0]/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#167D52] text-white flex items-center justify-center shrink-0">
                          {selectedFile.type === 'application/pdf' ? (
                            <FileText className="w-5 h-5" />
                          ) : (
                            <FileCheck className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#132A1E] truncate">
                            {selectedFile.name}
                          </p>
                          <p className="text-[10px] text-[#64748B]">
                            {formatFileSize(selectedFile.size)} &bull; Ready for OCR extraction
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs font-semibold text-[#167D52] hover:underline px-2 py-1"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveFile}
                          className="p-1 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                          title="Remove file"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Image Preview Thumbnail if Image */}
                    {filePreviewUrl && selectedFile.type.startsWith('image/') && (
                      <div className="relative rounded-xl overflow-hidden border border-[#E8EEE6] max-h-48 bg-white flex items-center justify-center p-2">
                        <img
                          src={filePreviewUrl}
                          alt="Document Preview"
                          className="max-h-44 object-contain rounded-lg"
                        />
                      </div>
                    )}

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileChange(e.target.files[0]);
                        }
                      }}
                    />
                  </div>
                )}

                {fileError && (
                  <p className="text-xs text-red-600 font-medium flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{fileError}</span>
                  </p>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* STEP 4: OCR Information Extraction & Verification             */}
            {/* ============================================================== */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-[#132A1E]">
                      OCR Information Extraction &amp; Field Verification
                    </h3>
                    <Badge variant="warning" size="sm">
                      Simulation Mode
                    </Badge>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Review the extracted fields below. You can manually correct any values that were
                    imperfectly scanned.
                  </p>
                </div>

                {/* Clear Simulation Notice (Mandatory Requirement) */}
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-[#78350F] flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-[#92400E]">
                      Demonstration Notice: Replaceable Mock OCR Service
                    </p>
                    <p className="text-[11px] leading-relaxed text-[#78350F]">
                      Extracted fields are simulated from synthetic demonstration records.
                      <strong> Mock OCR does NOT verify document legal validity or tampering.</strong> Real
                      institutional verification is completed asynchronously by Sector Supervisors
                      and health administrators.
                    </p>
                  </div>
                </div>

                {/* Extraction In-Progress Animation */}
                {isOcrProcessing && (
                  <div className="p-6 rounded-2xl border border-[#9DD2BC] bg-[#EAF6F0] text-center space-y-3">
                    <RefreshCw className="w-8 h-8 text-[#167D52] animate-spin mx-auto" />
                    <div>
                      <p className="text-sm font-bold text-[#132A1E]">
                        Scanning Document Layout &amp; Recognizing Text...
                      </p>
                      <p className="text-xs text-[#64748B]">
                        Simulating secure OCR extraction pipeline for {selectedFile?.name || 'document'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Extracted Editable Fields */}
                {ocrCompleted && !isOcrProcessing && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#64748B] pb-1 border-b border-[#E8EEE6]">
                      <span>Extracted Document Attributes (Editable)</span>
                      <button
                        type="button"
                        onClick={handleRunOcr}
                        className="inline-flex items-center gap-1 text-[#167D52] font-semibold hover:underline"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Re-Scan</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Full Name */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="extName" required>
                            Verified Legal Name
                          </Label>
                          <span className="text-[10px] font-semibold text-[#167D52] bg-[#EAF6F0] px-1.5 py-0.2 rounded">
                            OCR Extracted
                          </span>
                        </div>
                        <Input
                          id="extName"
                          value={extractedValues.extractedName}
                          onChange={(e) =>
                            setExtractedValues({
                              ...extractedValues,
                              extractedName: e.target.value,
                            })
                          }
                          error={stepErrors.extractedName}
                        />
                      </div>

                      {/* Document Type */}
                      <div className="space-y-1">
                        <Label htmlFor="extDocType">Document Credential</Label>
                        <Input
                          id="extDocType"
                          value={extractedValues.extractedDocType}
                          onChange={(e) =>
                            setExtractedValues({
                              ...extractedValues,
                              extractedDocType: e.target.value,
                            })
                          }
                        />
                      </div>

                      {/* Document ID Number */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="extDocNum" required>
                            Credential Reference / ID No.
                          </Label>
                          <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded">
                            Masked
                          </span>
                        </div>
                        <Input
                          id="extDocNum"
                          value={extractedValues.extractedDocNumber}
                          onChange={(e) =>
                            setExtractedValues({
                              ...extractedValues,
                              extractedDocNumber: e.target.value,
                            })
                          }
                          error={stepErrors.extractedDocNumber}
                        />
                      </div>

                      {/* Issuing Authority / Center */}
                      <div className="space-y-1">
                        <Label htmlFor="extAuth">Issuing Authority / Facility</Label>
                        <Input
                          id="extAuth"
                          value={extractedValues.extractedAuthority}
                          onChange={(e) =>
                            setExtractedValues({
                              ...extractedValues,
                              extractedAuthority: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <p className="text-[11px] text-[#64748B] italic">
                      Tip: If the automated extraction has typos or misspelled abbreviations, edit the
                      fields directly before proceeding.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* STEP 5: Credentials & Consent                                  */}
            {/* ============================================================== */}
            {currentStep === 5 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[#132A1E]">
                    Security Credentials &amp; Explicit Consent
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Establish your authentication credentials and provide mandatory health data
                    confidentiality consents.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Password */}
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="regPassword" required>
                      Create Account Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="regPassword"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min. 8 characters with upper, lower, &amp; number"
                        icon={Lock}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        error={stepErrors.password}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#132A1E] p-1"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Password Strength Indicator */}
                    {password && (
                      <div className="pt-1.5 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#64748B]">Password Strength:</span>
                          <span
                            className={`font-semibold ${
                              passwordScore <= 2
                                ? 'text-red-600'
                                : passwordScore <= 4
                                ? 'text-amber-600'
                                : 'text-emerald-600'
                            }`}
                          >
                            {passwordScore <= 2
                              ? 'Weak'
                              : passwordScore <= 4
                              ? 'Moderate'
                              : 'Strong'}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((lvl) => (
                            <div
                              key={lvl}
                              className={`h-full flex-1 transition-all ${
                                lvl <= passwordScore
                                  ? passwordScore <= 2
                                    ? 'bg-red-500'
                                    : passwordScore <= 4
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                  : 'bg-transparent'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    {stepErrors.password && (
                      <p className="text-[11px] text-red-600 font-medium">{stepErrors.password}</p>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="regConfirmPassword" required>
                      Confirm Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="regConfirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Re-enter password to confirm"
                        icon={Lock}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        error={stepErrors.confirmPassword}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#132A1E] p-1"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {stepErrors.confirmPassword && (
                      <p className="text-[11px] text-red-600 font-medium">
                        {stepErrors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>

                {/* Privacy & Health Data Confidentiality Protocol Box */}
                <div className="p-3.5 rounded-xl bg-[#F9FAF7] border border-[#E8EEE6] text-xs text-[#334A3E] space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-[#167D52]">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Health Data Protection &amp; Confidentiality Notice</span>
                  </div>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">
                    SUPOSHIT enforces strict role-based access to protect minor growth records.
                    Uploaded identity documents are retained solely for credential verification
                    and are protected under institutional data retention and deletion policies.
                  </p>
                </div>

                {/* Consent Checkboxes */}
                <div className="space-y-3 pt-2">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentDocumentProcessing}
                      onChange={(e) => setConsentDocumentProcessing(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#167D52] focus:ring-[#167D52] accent-[#167D52]"
                    />
                    <span className="text-xs text-[#132A1E] leading-relaxed">
                      <strong>Explicit Consent:</strong> I authorize SUPOSHIT to process the uploaded
                      document strictly for identity and role authorization purposes.
                    </span>
                  </label>
                  {stepErrors.consentDocument && (
                    <p className="text-[11px] text-red-600 font-medium pl-6">
                      {stepErrors.consentDocument}
                    </p>
                  )}

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentTerms}
                      onChange={(e) => setConsentTerms(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#167D52] focus:ring-[#167D52] accent-[#167D52]"
                    />
                    <span className="text-xs text-[#132A1E] leading-relaxed">
                      I agree to the <strong>SUPOSHIT Platform Terms of Use</strong> and certify that all
                      institutional and personal details provided are truthful and accurate.
                    </span>
                  </label>
                  {stepErrors.consentTerms && (
                    <p className="text-[11px] text-red-600 font-medium pl-6">
                      {stepErrors.consentTerms}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* STEP 6: Review & Final Submission                              */}
            {/* ============================================================== */}
            {currentStep === 6 && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[#132A1E]">
                    Review Registration Application
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Please verify all information prior to submission. You can click Edit to amend
                    any section.
                  </p>
                </div>

                <div className="space-y-3">
                  {/* Account & Role Summary */}
                  <div className="p-4 rounded-xl border border-[#E8EEE6] bg-[#F9FAF7] space-y-2">
                    <div className="flex items-center justify-between pb-1 border-b border-[#E8EEE6]">
                      <span className="text-xs font-bold text-[#132A1E] flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#167D52]" />
                        <span>Account Role &amp; Verification Tier</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="text-xs font-semibold text-[#167D52] hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Requested Role:</span>
                        <span className="font-semibold text-[#132A1E]">{activeRoleConfig.title}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Verification Tier:</span>
                        <span className="font-semibold text-amber-700">
                          {activeRoleConfig.privileged
                            ? 'Requires Supervisor Approval'
                            : 'Immediate Parent Access'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Personal & Institutional Summary */}
                  <div className="p-4 rounded-xl border border-[#E8EEE6] bg-[#F9FAF7] space-y-2">
                    <div className="flex items-center justify-between pb-1 border-b border-[#E8EEE6]">
                      <span className="text-xs font-bold text-[#132A1E] flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#167D52]" />
                        <span>Personal &amp; Institutional Affiliation</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="text-xs font-semibold text-[#167D52] hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Full Name:</span>
                        <span className="font-medium text-[#132A1E]">{formData.fullName}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Email Address:</span>
                        <span className="font-medium text-[#132A1E]">{formData.email}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Mobile Number:</span>
                        <span className="font-medium text-[#132A1E]">{formData.mobile}</span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">
                          {activeRoleConfig.codeLabel}:
                        </span>
                        <span className="font-medium text-[#132A1E]">
                          {formData.institutionalCode || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Document & OCR Summary */}
                  <div className="p-4 rounded-xl border border-[#E8EEE6] bg-[#F9FAF7] space-y-2">
                    <div className="flex items-center justify-between pb-1 border-b border-[#E8EEE6]">
                      <span className="text-xs font-bold text-[#132A1E] flex items-center gap-1.5">
                        <FileCheck className="w-3.5 h-3.5 text-[#167D52]" />
                        <span>Document &amp; Verified Credential</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(3)}
                        className="text-xs font-semibold text-[#167D52] hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Document Type:</span>
                        <span className="font-medium text-[#132A1E]">
                          {extractedValues.extractedDocType || documentType}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Uploaded File:</span>
                        <span className="font-medium text-[#132A1E] truncate block">
                          {selectedFile?.name || 'Attached'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Credential Number:</span>
                        <span className="font-mono font-medium text-[#132A1E]">
                          {extractedValues.extractedDocNumber || 'Pending'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#64748B] block text-[10px]">Issuing Authority:</span>
                        <span className="font-medium text-[#132A1E]">
                          {extractedValues.extractedAuthority || 'ICDS / Health Directorate'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#EAF6F0] border border-[#9DD2BC]/40 text-xs text-[#132A1E] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#167D52] shrink-0" />
                  <span>
                    Consents recorded. Upon submission, an application reference number will be
                    issued.
                  </span>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* Wizard Navigation Action Controls                              */}
            {/* ============================================================== */}
            <div className="pt-4 border-t border-[#E8EEE6] flex items-center justify-between gap-3">
              {currentStep > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrevStep}
                  disabled={isSubmitting || isSubmittingStore}
                  className="text-xs font-semibold"
                >
                  <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                  <span>Back</span>
                </Button>
              ) : (
                <Link
                  to="/login"
                  className="text-xs font-semibold text-[#64748B] hover:text-[#132A1E] transition-colors"
                >
                  Cancel Registration
                </Link>
              )}

              {currentStep < 6 ? (
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleNextStep}
                  className="text-xs font-semibold shadow-xs"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleSubmitRegistration}
                  isLoading={isSubmitting || isSubmittingStore}
                  disabled={isSubmitting || isSubmittingStore}
                  className="text-xs font-semibold shadow-sm px-6"
                >
                  {isSubmitting || isSubmittingStore
                    ? 'Submitting Application...'
                    : 'Submit Registration'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Phase Architecture Note */}
        <div className="mt-4 p-3 rounded-xl bg-white/70 border border-[#E8EEE6] text-center text-[11px] text-[#64748B]">
          <span className="font-semibold text-[#132A1E]">Phase 8 Architectural Boundary: </span>
          Registration workflow connects to replaceable service interfaces (`authService` and
          `documentVerificationService`). No raw document binaries are stored in persistent browser
          storage.
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-3xl w-full mx-auto text-center pt-4 text-[11px] text-[#64748B]">
        <p>
          &copy; {new Date().getFullYear()} {APP_CONFIG.NAME} &bull; {APP_CONFIG.TAGLINE}
        </p>
      </footer>
    </div>
  );
};

export default RegisterPage;
