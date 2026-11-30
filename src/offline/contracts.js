/**
 * SUPOSHIT – Phase 8 Offline Architecture Extension Contracts
 * 
 * Formal interface specifications, error hierarchies, and schema definitions
 * for IndexedDB persistence, offline drafts, and storage governance.
 */

/**
 * IndexedDB Database Schema Configuration
 */
export const OFFLINE_DB_SCHEMA = {
  DB_NAME: 'SUPOSHIT_OFFLINE_DB',
  DB_VERSION: 1,
  STORES: {
    MEASUREMENT_DRAFTS: 'offline_measurement_drafts',
    FOLLOW_UP_DRAFTS: 'offline_followup_drafts',
    STORAGE_METADATA: 'storage_metadata',
    SYNC_QUEUE: 'offline_sync_queue',
    SYNC_AUDIT: 'offline_sync_audit_log',
  },
  INDICES: {
    BY_USER: 'by_user',
    BY_CHILD: 'by_child',
    BY_FOLLOWUP: 'by_followup',
    BY_STATUS: 'by_status',
    BY_CREATED: 'by_created',
    BY_USER_AND_STATUS: 'by_user_and_status',
  },
};

/**
 * Synchronization Lifecycle Status for Offline Entities
 */
export const SYNC_STATUS = {
  PENDING: 'PENDING',       // Stored locally, waiting for network connectivity
  IN_FLIGHT: 'IN_FLIGHT',   // Transmitting payload to backend
  SYNCED: 'SYNCED',         // Acknowledged and committed by server
  FAILED: 'FAILED',         // Network error or server 5xx; eligible for retry
  CONFLICT: 'CONFLICT',     // Version mismatch or concurrent edit; requires resolution
  NEEDS_REVIEW: 'NEEDS_REVIEW', // Server or local validation review required before sync
};

/**
 * Conflict Resolution Strategies for Frontline Synchronization
 */
export const CONFLICT_RESOLUTION_STRATEGY = {
  SERVER_AUTHORITATIVE: 'SERVER_AUTHORITATIVE',   // Server copy wins; client updated
  LAST_WRITE_WINS: 'LAST_WRITE_WINS',             // Latest timestamp takes precedence
  SUPERVISOR_ESCALATION: 'SUPERVISOR_ESCALATION', // Flagged for supervisor review
  CLIENT_DRAFT_PRESERVE: 'CLIENT_DRAFT_PRESERVE', // Keep client draft as duplicate for review
};

/**
 * Standard Retry Policy with Exponential Backoff and Jitter
 */
export const DEFAULT_RETRY_POLICY = {
  maxRetries: 5,
  initialDelayMs: 1500,
  maxDelayMs: 30000,
  backoffFactor: 2,
  useJitter: true,
};

/**
 * Default Draft Retention Configuration
 */
export const DEFAULT_DRAFT_RETENTION_POLICY = {
  retentionDays: 30, // Retain synced or completed drafts for 30 days before purge
  cleanupIntervalMs: 24 * 60 * 60 * 1000, // Daily background sweep check
};

/**
 * Calculate next backoff delay with exponential factor and random jitter
 * @param {number} attempt - Current retry count (1-based)
 * @param {typeof DEFAULT_RETRY_POLICY} [policy]
 * @returns {number} Delay in milliseconds
 */
export function calculateBackoffDelay(attempt, policy = DEFAULT_RETRY_POLICY) {
  const exponential = Math.min(
    policy.maxDelayMs,
    policy.initialDelayMs * Math.pow(policy.backoffFactor, attempt - 1)
  );
  if (!policy.useJitter) return exponential;

  // Full jitter: uniformly distributed between 0.5 * delay and 1.5 * delay
  const jitterFactor = 0.5 + Math.random();
  return Math.round(exponential * jitterFactor);
}

// ============================================================================
// STORAGE ERROR HIERARCHY
// ============================================================================

export class StorageError extends Error {
  constructor(message, code = 'STORAGE_ERROR', details = null) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.details = details;
  }
}

export class DatabaseUnavailableError extends StorageError {
  constructor(message = 'IndexedDB is unavailable or restricted in this environment.') {
    super(message, 'DATABASE_UNAVAILABLE');
    this.name = 'DatabaseUnavailableError';
  }
}

export class UnauthorizedScopeError extends StorageError {
  constructor(message = 'Unauthorized: User scope missing or does not match draft owner.') {
    super(message, 'UNAUTHORIZED_SCOPE');
    this.name = 'UnauthorizedScopeError';
  }
}

export class NotFoundError extends StorageError {
  constructor(message = 'Draft not found in offline storage.') {
    super(message, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class ValidationError extends StorageError {
  constructor(message = 'Invalid draft payload.') {
    super(message, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class QuotaExceededError extends StorageError {
  constructor(message = 'IndexedDB storage quota exceeded.') {
    super(message, 'QUOTA_EXCEEDED');
    this.name = 'QuotaExceededError';
  }
}

export class TransactionError extends StorageError {
  constructor(message = 'IndexedDB transaction failed or was aborted.') {
    super(message, 'TRANSACTION_ERROR');
    this.name = 'TransactionError';
  }
}

// ============================================================================
// PRIVACY & SECURITY SANITIZATION & SYNTHETIC DATA SAFEGUARD
// ============================================================================

/**
 * Expected synthetic provenance signature matching authorized demonstration datasets
 */
export const REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE = 'SYNTHETIC_DEMO_VERIFIED_ICDS_2026';

/**
 * Validates child provenance metadata before draft creation.
 * Rejects real child data, missing metadata, ambiguous flags, or unverified sources.
 * 
 * Multi-factor verification:
 * 1. Must be a valid object.
 * 2. Cannot have flags indicating real child data (isRealRecord, isProductionRecord, isLiveChild).
 * 3. Must have explicit boolean isSynthetic === true or synthetic === true.
 * 4. Must specify dataEnvironment === 'synthetic_demo'.
 * 5. Must carry an exact cryptographic/provenance signature: REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE.
 * 
 * @param {Object} child - Child record to verify
 * @throws {ValidationError} If child record fails synthetic provenance verification
 */
export function assertSyntheticChildProvenance(child) {
  if (!child || typeof child !== 'object') {
    throw new ValidationError(
      'Persistence rejected: Child record must be a non-null object with verified synthetic provenance.'
    );
  }

  // Factor 1: Explicit rejection of live / real clinical data indicators
  if (child.isRealRecord === true || child.isProductionRecord === true || child.isLiveChild === true) {
    throw new ValidationError(
      'SECURITY VIOLATION: Attempted to persist real child record to client IndexedDB. Client offline storage is strictly restricted to verified synthetic demo data.'
    );
  }

  // Factor 2: Presence of synthetic data boolean
  const hasSyntheticFlag = child.isSynthetic === true || child.synthetic === true;
  if (!hasSyntheticFlag) {
    throw new ValidationError(
      'Persistence rejected: Missing or ambiguous demo-data metadata. Child record lacks explicit synthetic declaration.'
    );
  }

  // Factor 3: Data environment check (cannot be 'production', 'live', or missing)
  if (child.dataEnvironment !== 'synthetic_demo') {
    throw new ValidationError(
      'Persistence rejected: Ambiguous data environment. Child record dataEnvironment must be strictly "synthetic_demo".'
    );
  }

  // Factor 4: Verified Provenance Signature
  if (child.syntheticProvenanceSignature !== REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE) {
    throw new ValidationError(
      'Persistence rejected: Invalid, missing, or unauthorized synthetic provenance signature. Record cannot be verified against official demonstration fixtures.'
    );
  }
}

/**
 * Forbidden security keys that must NEVER be written to client IndexedDB drafts
 */
export const FORBIDDEN_SECURITY_KEYS = [
  'password',
  'token',
  'jwt',
  'accessToken',
  'refreshToken',
  'secret',
  'credentials',
  'authHeader',
  'auth_token',
];

/**
 * Validates draft payload against data governance rules and security barriers.
 * @param {Object} draft - Payload to inspect
 * @throws {ValidationError} If payload violates security or integrity rules
 */
export function validateDraftPayload(draft) {
  if (!draft || typeof draft !== 'object') {
    throw new ValidationError('Draft payload must be a non-null object.');
  }

  // 1. Scan keys recursively for credentials/tokens FIRST (Security Barrier)
  function scanForForbiddenKeys(obj, path = '') {
    if (!obj || typeof obj !== 'object') return;
    for (const key of Object.keys(obj)) {
      const lowerKey = key.toLowerCase();
      for (const forbidden of FORBIDDEN_SECURITY_KEYS) {
        if (lowerKey === forbidden.toLowerCase() || lowerKey.includes(forbidden.toLowerCase())) {
          throw new ValidationError(
            `Security violation: Draft contains forbidden credential key "${path ? path + '.' : ''}${key}". Authentication credentials must never be stored in IndexedDB.`
          );
        }
      }
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        scanForForbiddenKeys(obj[key], path ? `${path}.${key}` : key);
      }
    }
  }

  scanForForbiddenKeys(draft);

  // 2. Enforce synthetic draft integrity
  if (draft.isSynthetic !== true || draft.syntheticProvenanceSignature !== REQUIRED_SYNTHETIC_PROVENANCE_SIGNATURE) {
    throw new ValidationError(
      'Persistence rejected: Draft payload lacks verified synthetic provenance. Storing non-synthetic or unverified records to IndexedDB is prohibited.'
    );
  }
}
