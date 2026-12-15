export const SOURCE_RECORD_FIELDS = Object.freeze([
  'source_id',
  'platform',
  'source_url',
  'source_type',
  'retrieved_at',
  'published_at',
  'place_id',
  'acquisition_method',
  'acquisition_basis',
  'reuse_permission_status',
  'permission_evidence_ref',
  'policy_checked_at',
  'allowed_operations',
  'blocked_operations',
  'source_status',
  'attribution',
]);

export const SUMMARY_RECORD_FIELDS = Object.freeze([
  'summary_id',
  'evidence_refs',
  'summary_type',
  'generated_at',
  'coverage_period',
  'query_scope',
  'result_count',
  'sorting_method',
  'dataset_completeness',
  'representativeness_warning',
]);

export const SOURCE_STATUSES = Object.freeze([
  'LOCAL_FIXTURE',
  'UNKNOWN',
  'BLOCKED',
  'EXPIRED',
  'DELETED',
  'NOT_ACCESSIBLE',
  'NOT_VERIFIED',
]);

const POLICY_BLOCKED_STATUSES = new Set(['UNKNOWN', 'BLOCKED', 'EXPIRED', 'DELETED', 'NOT_ACCESSIBLE', 'NOT_VERIFIED']);

function cloneArray(value) {
  return Array.isArray(value) ? [...value] : [];
}

export function createSourceRecord(input = {}) {
  const record = {};
  SOURCE_RECORD_FIELDS.forEach((field) => {
    record[field] = input[field] ?? null;
  });
  record.allowed_operations = cloneArray(input.allowed_operations);
  record.blocked_operations = cloneArray(input.blocked_operations);
  return Object.freeze(record);
}

export function createSummaryRecord(input = {}) {
  const record = {};
  SUMMARY_RECORD_FIELDS.forEach((field) => {
    record[field] = input[field] ?? null;
  });
  record.evidence_refs = cloneArray(input.evidence_refs);
  return Object.freeze(record);
}

export function validateSourceRecord(record = {}) {
  return SOURCE_RECORD_FIELDS.filter((field) => record[field] === undefined);
}

export function validateSummaryRecord(record = {}) {
  return SUMMARY_RECORD_FIELDS.filter((field) => record[field] === undefined);
}

export function evaluatePolicyGate({
  platform = 'UNKNOWN',
  operation = 'UNKNOWN',
  sourceStatus = 'UNKNOWN',
  reusePermissionStatus = 'UNKNOWN',
  policyCheckedAt = null,
  allowedOperations = [],
  blockedOperations = [],
} = {}) {
  const status = SOURCE_STATUSES.includes(sourceStatus) ? sourceStatus : 'UNKNOWN';
  const explicitlyBlocked = blockedOperations.includes(operation);
  const explicitlyAllowed = allowedOperations.includes(operation);

  if (!policyCheckedAt) {
    return {
      status: 'UNKNOWN',
      allowed: false,
      platform,
      operation,
      reason: 'POLICY_NOT_CHECKED',
    };
  }
  if (explicitlyBlocked) {
    return {
      status: 'BLOCKED',
      allowed: false,
      platform,
      operation,
      reason: 'OPERATION_BLOCKED_BY_SOURCE_POLICY',
    };
  }
  if (status === 'DELETED' || status === 'EXPIRED' || status === 'NOT_ACCESSIBLE') {
    return {
      status,
      allowed: false,
      platform,
      operation,
      reason: `SOURCE_STATUS_${status}`,
    };
  }
  if (explicitlyAllowed && status === 'LOCAL_FIXTURE') {
    return {
      status: 'LOCAL_FIXTURE_ALLOWED',
      allowed: true,
      platform,
      operation,
      reason: 'LOCAL_FIXTURE_ONLY_NO_EXTERNAL_CONTENT_REUSE',
    };
  }
  if (POLICY_BLOCKED_STATUSES.has(status) || reusePermissionStatus === 'UNKNOWN' || reusePermissionStatus === 'NOT_VERIFIED') {
    return {
      status: reusePermissionStatus === 'BLOCKED' ? 'BLOCKED' : 'UNKNOWN',
      allowed: false,
      platform,
      operation,
      reason: 'REUSE_PERMISSION_NOT_VERIFIED',
    };
  }
  return {
    status: 'BLOCKED',
    allowed: false,
    platform,
    operation,
    reason: 'OPERATION_NOT_EXPLICITLY_ALLOWED',
  };
}

export function classifyAcquisitionFailure(error = '') {
  const value = String(error).toLowerCase();
  if (value.includes('401')) return { source_status: 'BLOCKED', failure_code: 'HTTP_401', retryable: false };
  if (value.includes('403')) return { source_status: 'BLOCKED', failure_code: 'HTTP_403', retryable: false };
  if (value.includes('429')) return { source_status: 'NOT_ACCESSIBLE', failure_code: 'HTTP_429', retryable: true };
  if (value.includes('timeout') || value.includes('timed out')) return { source_status: 'NOT_ACCESSIBLE', failure_code: 'TIMEOUT', retryable: true };
  return { source_status: 'UNKNOWN', failure_code: 'UNKNOWN_ACQUISITION_FAILURE', retryable: false };
}

export function buildGoogleMapsLocalFixture({ retrievedAt = '2026-12-15T00:00:00+08:00' } = {}) {
  const source = createSourceRecord({
    source_id: 'src-google-maps-local-fixture-001',
    platform: 'Google Maps',
    source_url: 'https://example.invalid/local-fixture/google-maps-reviews',
    source_type: 'LOCAL_FIXTURE',
    retrieved_at: retrievedAt,
    published_at: null,
    place_id: 'LOCAL_FIXTURE_PLACE_ID',
    acquisition_method: 'LOCAL_FIXTURE',
    acquisition_basis: 'NOT_REAL_API；合成測試資料，不是 Google 評論原文',
    reuse_permission_status: 'NOT_VERIFIED',
    permission_evidence_ref: 'policy-gate:google-maps-content-reuse-not-verified',
    policy_checked_at: retrievedAt,
    allowed_operations: ['display_fixture_metadata', 'display_fixture_summary', 'trace_fixture_evidence'],
    blocked_operations: ['call_real_google_api', 'copy_or_save_google_user_reviews', 'cross_source_aggregation', 'public_republication'],
    source_status: 'LOCAL_FIXTURE',
    attribution: '本機合成示範；不代表 Google Maps 內容、評論、評分或店家共識',
  });

  const evidence = [
    {
      evidence_id: 'ev-google-maps-local-fixture-001',
      type: 'positive',
      label: 'LOCAL_FIXTURE 正向示範',
      text: '本機合成示範：服務速度快。',
      content_mode: '摘要示範（非原文）',
      source: 'LOCAL_FIXTURE／NOT_REAL_API',
      source_id: source.source_id,
    },
    {
      evidence_id: 'ev-google-maps-local-fixture-002',
      type: 'negative',
      label: 'LOCAL_FIXTURE 負向示範',
      text: '本機合成示範：尖峰時段可能等待較久。',
      content_mode: '摘要示範（非原文）',
      source: 'LOCAL_FIXTURE／NOT_REAL_API',
      source_id: source.source_id,
    },
    {
      evidence_id: 'ev-google-maps-local-fixture-003',
      type: 'divergent',
      label: 'LOCAL_FIXTURE 分歧示範',
      text: '本機合成示範：不同情境存在差異，不能寫成單一普遍結論。',
      content_mode: '摘要示範（非原文）',
      source: 'LOCAL_FIXTURE／NOT_REAL_API',
      source_id: source.source_id,
    },
  ];

  const summary = createSummaryRecord({
    summary_id: 'sum-google-maps-local-fixture-001',
    evidence_refs: evidence.map((item) => item.evidence_id),
    summary_type: 'LOCAL_FIXTURE_SUMMARY',
    generated_at: retrievedAt,
    coverage_period: 'LOCAL_FIXTURE_ONLY',
    query_scope: '本機合成案例；未查詢 Google Maps',
    result_count: evidence.length,
    sorting_method: 'fixture_order_only',
    dataset_completeness: 'NOT_APPLICABLE',
    representativeness_warning: '不可代表真實評論、評分、評論數或店家整體評價',
  });

  const policy = evaluatePolicyGate({
    platform: source.platform,
    operation: 'display_fixture_metadata',
    sourceStatus: source.source_status,
    reusePermissionStatus: source.reuse_permission_status,
    policyCheckedAt: source.policy_checked_at,
    allowedOperations: source.allowed_operations,
    blockedOperations: source.blocked_operations,
  });

  return Object.freeze({ source, summary, evidence, policy });
}

export function buildUnavailableTrace({
  sourceStatus = 'UNKNOWN',
  reusePermissionStatus = 'UNKNOWN',
  retrievedAt = null,
  platform = 'Google Maps',
  reason = '來源尚未取得或尚未確認',
} = {}) {
  const normalizedStatus = SOURCE_STATUSES.includes(sourceStatus) ? sourceStatus : 'UNKNOWN';
  const source = createSourceRecord({
    source_id: `src-${platform.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-unavailable`,
    platform,
    source_url: null,
    source_type: 'UNAVAILABLE',
    retrieved_at: retrievedAt,
    published_at: null,
    place_id: null,
    acquisition_method: 'NOT_RUN',
    acquisition_basis: reason,
    reuse_permission_status: reusePermissionStatus,
    permission_evidence_ref: null,
    policy_checked_at: retrievedAt,
    allowed_operations: [],
    blocked_operations: ['all_external_content_operations'],
    source_status: normalizedStatus,
    attribution: '未取得外部內容；不可視為真實平台資料',
  });
  const summary = createSummaryRecord({
    summary_id: `sum-${source.source_id}`,
    evidence_refs: [],
    summary_type: 'NOT_AVAILABLE',
    generated_at: retrievedAt,
    coverage_period: 'NONE',
    query_scope: 'NONE',
    result_count: 0,
    sorting_method: 'NOT_RUN',
    dataset_completeness: 'NONE',
    representativeness_warning: reason,
  });
  const policy = evaluatePolicyGate({
    platform,
    operation: 'display_external_content',
    sourceStatus: source.source_status,
    reusePermissionStatus: source.reuse_permission_status,
    policyCheckedAt: source.policy_checked_at,
    allowedOperations: source.allowed_operations,
    blockedOperations: source.blocked_operations,
  });
  return Object.freeze({ source, summary, evidence: [], policy });
}

export function findEvidenceById(trace = {}, evidenceRef = '') {
  return (trace.evidence || []).find((item) => item.evidence_id === evidenceRef) || null;
}
