import { buildGoogleMapsLocalFixture, buildUnavailableTrace } from './source-traceability.mjs';

const MISSING_EXPERIENCE = '你這次實際感受如何？一句話也可以。';

export const PUBLIC_STATUS = Object.freeze({
  demo: {
    access: 'LOCAL_DEMO_ONLY',
    verification: 'PARTIAL',
    label: '本機示範資料',
    unknown: '本機示範資料不代表真實店家共識。',
  },
  notAccessible: {
    access: 'GOOGLE_REVIEWS_NOT_ACCESSIBLE',
    verification: 'PARTIAL',
    label: 'Google 評論無法讀取',
    unknown: 'Google 公開評論內容、評分與評論數未取得。',
  },
  summaryOnly: {
    access: 'SUMMARY_ONLY',
    verification: 'NOT_VERIFIED',
    label: '僅看見搜尋摘要',
    unknown: '只有搜尋摘要，沒有可核對的完整評論原文。',
  },
  notVerified: {
    access: 'NOT_VERIFIED',
    verification: 'NOT_VERIFIED',
    label: '尚未確認來源',
    unknown: 'UNKNOWN：公開資料來源、日期或店家身分尚未確認。',
  },
  expired: {
    access: 'EXPIRED',
    verification: 'NOT_VERIFIED',
    label: '來源已過期',
    unknown: '來源資料已過期，不使用外部內容。',
  },
  deleted: {
    access: 'DELETED',
    verification: 'NOT_VERIFIED',
    label: '來源已刪除',
    unknown: '來源資料已刪除，不使用外部內容。',
  },
  blocked: {
    access: 'BLOCKED',
    verification: 'NOT_VERIFIED',
    label: '政策閘門阻擋',
    unknown: '來源操作被政策閘門阻擋。',
  },
  unknown: {
    access: 'UNKNOWN',
    verification: 'NOT_VERIFIED',
    label: '來源狀態未知',
    unknown: '來源狀態未知，不使用外部內容。',
  },
  conflict: {
    access: 'ENTITY_CONFLICT',
    verification: 'NOT_VERIFIED',
    label: '同名店／分店衝突',
    unknown: '店家身分尚未確認，未混用任何公開評價。',
  },
});

const DEMO_TRACE = buildGoogleMapsLocalFixture();
const DEMO_EVIDENCE = Object.freeze(DEMO_TRACE.evidence);

function clean(value = '') {
  return String(value).replace(/\s+/g, ' ').trim();
}

export function countCharacters(value = '') {
  return [...String(value)].length;
}

export function hasEntityConflict({ placeName = '', addressOrBranch = '', publicStatus = 'demo' } = {}) {
  const nameHint = /同名|多家|分店不明|地址不明/.test(clean(placeName));
  return publicStatus === 'conflict' || (nameHint && !clean(addressOrBranch));
}

export function composeComment({ placeName, addressOrBranch, visitDate, itemsOrService, experience, visualObservation, temperatureFire, texture, seasoning, tone = 'natural' }) {
  const place = clean(placeName);
  const feeling = clean(experience);
  const service = clean(itemsOrService);
  const branch = clean(addressOrBranch);
  const date = clean(visitDate);
  const context = [service && `這次${service}`, branch && `地點是${branch}`, date && `造訪日期為${date}`].filter(Boolean).join('，');
  const observation = [visualObservation, temperatureFire, texture, seasoning].map(clean).filter(Boolean).join('；');
  const observationNote = observation ? `現場記錄：${observation}。` : '';
  const location = `「${place}」`;
  const detail = context ? `${location}，${context}` : location;

  if (tone === 'short') {
    return `這次到${detail}，我的實際感受是：${feeling}。${observationNote}以上是本次親身體驗，其他資訊請再自行確認。`;
  }
  if (tone === 'objective') {
    return `就這次在${detail}的體驗，我的感受是：${feeling}。${observationNote}以上僅整理本次親身經驗，不延伸推論其他情況。`;
  }
  if (tone === 'positive') {
    return `這次到${detail}，我想分享這次的感受：${feeling}。${observationNote}這是本次實際體驗，提供給大家參考；其他資訊仍建議自行確認。`;
  }
  if (tone === 'negative') {
    return `這次到${detail}，我想先記錄這次實際感受：${feeling}。${observationNote}以上是本次經驗，不代表其他時段或所有人的情況。`;
  }
  return `這次到${detail}，我的實際感受是：${feeling}。${observationNote}以上內容是我這次親身體驗，提供給其他人參考；未提及的店家資訊不代表我已確認。`;
}

export function buildEvidence(publicStatus = 'demo') {
  const config = PUBLIC_STATUS[publicStatus] ?? PUBLIC_STATUS.demo;
  if (publicStatus === 'demo') {
    return {
      ...config,
      items: DEMO_EVIDENCE,
      sampleLimit: '本機示範，不能推論店家整體評價。',
      trace: DEMO_TRACE,
      sourceRecord: DEMO_TRACE.source,
      summaryRecord: DEMO_TRACE.summary,
      policyGate: DEMO_TRACE.policy,
    };
  }
  if (publicStatus === 'summaryOnly') {
    const trace = buildUnavailableTrace({ sourceStatus: 'NOT_VERIFIED', reason: '目前只有搜尋摘要，未取得完整評論原文。' });
    const items = [{ type: 'unknown', label: '摘要限制', text: '目前只有搜尋摘要，未取得完整評論原文。', content_mode: '搜尋摘要（非原文）', source: '摘要不可當原文引用', source_id: trace.source.source_id }];
    return { ...config, items, sampleLimit: '樣本限制：沒有完整原文，未呈現評分或評論數。', trace, sourceRecord: trace.source, summaryRecord: trace.summary, policyGate: trace.policy };
  }
  const statusMap = {
    notAccessible: { sourceStatus: 'NOT_ACCESSIBLE', reason: 'Google 公開評論內容、評分與評論數未取得。' },
    notVerified: { sourceStatus: 'NOT_VERIFIED', reason: '公開資料來源、日期或店家身分尚未確認。' },
    expired: { sourceStatus: 'EXPIRED', reason: '來源資料已過期，不使用外部內容。' },
    deleted: { sourceStatus: 'DELETED', reason: '來源資料已刪除，不使用外部內容。' },
    blocked: { sourceStatus: 'BLOCKED', reusePermissionStatus: 'BLOCKED', reason: '來源操作被政策閘門阻擋。' },
    unknown: { sourceStatus: 'UNKNOWN', reason: '來源狀態未知，不使用外部內容。' },
  };
  const unavailable = statusMap[publicStatus] || statusMap.notVerified;
  const trace = buildUnavailableTrace(unavailable);
  const items = [{ type: 'unknown', label: config.label, text: config.unknown, content_mode: '未取得原文', source: '未查證；不補造外部事實', source_id: trace.source.source_id }];
  return { ...config, items, sampleLimit: '資料不足：不做店家整體結論。', trace, sourceRecord: trace.source, summaryRecord: trace.summary, policyGate: trace.policy };
}

export function generateReviewState(input = {}) {
  const placeName = clean(input.placeName);
  const experience = clean(input.experience);
  const publicStatus = input.publicStatus || 'demo';
  const evidence = buildEvidence(publicStatus);

  if (!placeName) {
    return { kind: 'error', code: 'MISSING_PLACE_NAME', question: '請先填寫店家／地點名稱。', evidence };
  }
  if (!experience) {
    return { kind: 'clarify', code: 'MISSING_USER_EXPERIENCE', question: MISSING_EXPERIENCE, placeName, evidence };
  }
  if (hasEntityConflict({ placeName, addressOrBranch: input.addressOrBranch, publicStatus })) {
    return { kind: 'clarify', code: 'ENTITY_CONFLICT', question: '請補充分店或地址，避免把不同地點的公開資料混在一起。', placeName, evidence: buildEvidence('conflict') };
  }

  const comment = composeComment({ ...input, placeName, experience });
  const isLocalFixture = publicStatus === 'demo';
  return {
    kind: 'success',
    code: isLocalFixture ? 'READY_LOCAL_DEMO' : 'READY_WITH_LIMITS',
    placeName,
    experience,
    comment,
    characterCount: countCharacters(comment),
    evidence,
    verification: isLocalFixture ? 'PARTIAL' : evidence.verification,
    notePublic: evidence.items.map((item) => `${item.label}：${item.text}`).join('；'),
    unknown: [evidence.unknown, evidence.sampleLimit],
    trace: evidence.trace,
  };
}

export { MISSING_EXPERIENCE };
