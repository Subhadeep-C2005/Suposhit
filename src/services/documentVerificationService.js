/**
 * ============================================================================
 * SUPOSHIT – Secure Document Verification & Mock OCR Service Interface
 * ============================================================================
 *
 * Provides a replaceable client-side interface for:
 * 1. Document file validation (type, size, format)
 * 2. In-memory temporary preview management (zero localStorage/IndexedDB storage)
 * 3. Synthetic OCR information extraction simulation for demonstration
 * 4. Clear audit notices that mock OCR does not verify document authenticity
 *
 * IMPORTANT SECURITY AND PRIVACY RULES:
 * - Aadhaar is NEVER mandatory. Multiple institutional/government IDs are supported.
 * - Files are NEVER stored in localStorage, sessionStorage, or plaintext IndexedDB.
 * - In-memory Blob/ObjectURLs are revoked upon replacement or component unmount.
 * - Document content and numbers are never logged to console or telemetry.
 */

export const ACCEPTED_DOCUMENT_TYPES = [
  {
    id: 'INSTITUTIONAL_ID',
    label: 'Institutional / Staff ID Card',
    description: 'Official employee or staff card issued by department, school, or hospital',
    applicableRoles: ['anganwadi_worker', 'school_staff', 'healthcare_professional', 'supervisor'],
  },
  {
    id: 'GOVT_SERVICE_CERT',
    label: 'Government Appointment / Service Certificate',
    description: 'Official joining letter, posting order, or service verification document',
    applicableRoles: ['anganwadi_worker', 'school_staff', 'healthcare_professional', 'supervisor'],
  },
  {
    id: 'DRIVING_LICENCE',
    label: 'Driving Licence',
    description: 'State Transport Department issued motor driving licence',
    applicableRoles: ['anganwadi_worker', 'school_staff', 'healthcare_professional', 'parent', 'supervisor'],
  },
  {
    id: 'VOTER_ID',
    label: 'Voter ID Card (EPIC)',
    description: 'Election Commission of India electoral photo identity card',
    applicableRoles: ['anganwadi_worker', 'school_staff', 'healthcare_professional', 'parent', 'supervisor'],
  },
  {
    id: 'PAN_CARD',
    label: 'Permanent Account Number (PAN) Card',
    description: 'Income Tax Department issued photo PAN card',
    applicableRoles: ['anganwadi_worker', 'school_staff', 'healthcare_professional', 'parent', 'supervisor'],
  },
  {
    id: 'PARENT_GUARDIAN_PROOF',
    label: 'Child Relationship / Birth Certificate',
    description: 'Hospital birth discharge, municipal birth certificate, or guardianship proof',
    applicableRoles: ['parent'],
  },
  {
    id: 'OTHER_GOVT_ID',
    label: 'Other Official Government Photo ID',
    description: 'Recognized Central or State Government issued credential',
    applicableRoles: ['anganwadi_worker', 'school_staff', 'healthcare_professional', 'parent', 'supervisor'],
  },
];

export const FILE_CONSTRAINTS = {
  ACCEPTED_MIME_TYPES: ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'],
  ACCEPTED_EXTENSIONS: ['.pdf', '.jpg', '.jpeg', '.png'],
  MAX_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB
  MAX_SIZE_LABEL: '5 MB',
};

/**
 * Format raw bytes into human readable KB or MB
 */
export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validate a candidate document file against format and size constraints
 */
export function validateDocumentFile(file) {
  if (!file) {
    return {
      isValid: false,
      error: 'Please select a document to upload.',
    };
  }

  // File size validation
  if (file.size > FILE_CONSTRAINTS.MAX_SIZE_BYTES) {
    return {
      isValid: false,
      error: `File size (${formatFileSize(file.size)}) exceeds the maximum allowed limit of ${FILE_CONSTRAINTS.MAX_SIZE_LABEL}.`,
      fileDetails: {
        name: file.name,
        size: file.size,
        readableSize: formatFileSize(file.size),
        type: file.type,
      },
    };
  }

  // File extension and MIME validation
  const ext = `.${file.name.split('.').pop()?.toLowerCase() || ''}`;
  const isMimeValid = FILE_CONSTRAINTS.ACCEPTED_MIME_TYPES.includes(file.type);
  const isExtValid = FILE_CONSTRAINTS.ACCEPTED_EXTENSIONS.includes(ext);

  if (!isMimeValid && !isExtValid) {
    return {
      isValid: false,
      error: `Unsupported file format (${ext || file.type || 'unknown'}). Accepted formats: PDF, JPG, JPEG, PNG.`,
      fileDetails: {
        name: file.name,
        size: file.size,
        readableSize: formatFileSize(file.size),
        type: file.type,
      },
    };
  }

  return {
    isValid: true,
    fileDetails: {
      name: file.name,
      size: file.size,
      readableSize: formatFileSize(file.size),
      type: file.type || (ext === '.pdf' ? 'application/pdf' : 'image/jpeg'),
      extension: ext,
      isPdf: ext === '.pdf' || file.type === 'application/pdf',
      isImage: ext !== '.pdf' && file.type !== 'application/pdf',
    },
  };
}

/**
 * Safely create an in-memory Object URL for UI preview
 */
export function createDocumentPreviewUrl(file) {
  if (!file || typeof window === 'undefined' || !window.URL) return null;
  try {
    return window.URL.createObjectURL(file);
  } catch {
    return null;
  }
}

/**
 * Revoke an in-memory Object URL to prevent memory leaks
 */
export function revokeDocumentPreviewUrl(previewUrl) {
  if (!previewUrl || typeof window === 'undefined' || !window.URL) return;
  try {
    window.URL.revokeObjectURL(previewUrl);
  } catch {
    // Ignore revoke errors
  }
}

/**
 * Generate synthetic OCR extraction result for demo purposes
 * Note: Replaceable service method. In production, this calls a secure backend OCR endpoint.
 */
export async function simulateOcrExtraction({
  file,
  documentType = 'INSTITUTIONAL_ID',
  role = 'anganwadi_worker',
  applicantName = '',
  institutionalCode = '',
}) {
  // Realistic asynchronous latency simulation (1.2 seconds)
  await new Promise((resolve) => setTimeout(resolve, 1200));

  const docConfig = ACCEPTED_DOCUMENT_TYPES.find((d) => d.id === documentType) || ACCEPTED_DOCUMENT_TYPES[0];

  // Derive synthetic ID number pattern (masked for privacy)
  const syntheticDocIdPrefix = {
    INSTITUTIONAL_ID: 'EMP',
    GOVT_SERVICE_CERT: 'GOV-ORD',
    DRIVING_LICENCE: 'DL-04',
    VOTER_ID: 'EPIC-WB',
    PAN_CARD: 'ABCDE',
    PARENT_GUARDIAN_PROOF: 'MC-REG',
    OTHER_GOVT_ID: 'ID',
  }[documentType] || 'DOC';

  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const syntheticDocNumber = `${syntheticDocIdPrefix}-${randomDigits}-X`;

  // Synthetic issuing authority depending on role
  let syntheticAuthority = 'National Health & Nutrition Mission';
  let syntheticFacilityName = institutionalCode || 'Block Anganwadi Sector 04';

  if (role === 'anganwadi_worker') {
    syntheticAuthority = 'Dept. of Women & Child Development (WCD)';
    syntheticFacilityName = institutionalCode ? `AWC ${institutionalCode}` : 'Anganwadi Center 04 (Rampur)';
  } else if (role === 'school_staff') {
    syntheticAuthority = 'Department of Primary & Secondary Education';
    syntheticFacilityName = institutionalCode ? `School U-DISE ${institutionalCode}` : 'Govt Model Primary School';
  } else if (role === 'healthcare_professional') {
    syntheticAuthority = 'State Medical Council / Health Services Directorate';
    syntheticFacilityName = institutionalCode ? `Facility Reg ${institutionalCode}` : 'Primary Health Centre (PHC) Rampur';
  } else if (role === 'supervisor') {
    syntheticAuthority = 'Directorate of Social Welfare & ICDS';
    syntheticFacilityName = 'District ICDS Project Office';
  } else if (role === 'parent') {
    syntheticAuthority = 'Municipal Registrar of Births & Deaths';
    syntheticFacilityName = 'Rampur Municipal Corporation';
  }

  return {
    isSimulation: true,
    simulationNotice:
      'Mock OCR Engine: Extracted values are generated from synthetic demo templates for evaluation. In production, documents are verified by a secure backend OCR & identity service.',
    disclaimer:
      'Information extracted via OCR provides automated data entry assistance only. It does not verify the legal validity, authenticity, or tampering status of the uploaded credential. Formal approval requires institutional review.',
    confidenceScore: 97.4,
    extractedAt: new Date().toISOString(),
    extractedFields: {
      fullName: applicantName || 'Sunita Devi',
      documentType: docConfig.label,
      documentNumber: syntheticDocNumber,
      dateOfBirth: '1992-06-15',
      issuingAuthority: syntheticAuthority,
      institutionalFacility: syntheticFacilityName,
      validUntil: '2029-12-31',
    },
    metadata: {
      fileName: file?.name || 'document.pdf',
      fileSize: file?.size || 0,
      readableSize: formatFileSize(file?.size || 0),
    },
  };
}

export const documentVerificationService = {
  ACCEPTED_DOCUMENT_TYPES,
  FILE_CONSTRAINTS,
  formatFileSize,
  validateDocumentFile,
  createDocumentPreviewUrl,
  revokeDocumentPreviewUrl,
  simulateOcrExtraction,
};

export default documentVerificationService;
