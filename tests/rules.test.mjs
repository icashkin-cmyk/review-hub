import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildEvidence, composeComment, generateReviewState } from '../review-rules.mjs';
import {
  buildGoogleMapsLocalFixture,
  buildUnavailableTrace,
  classifyAcquisitionFailure,
  evaluatePolicyGate,
  validateSourceRecord,
  validateSummaryRecord,
} from '../source-traceability.mjs';

const base = { placeName: '測試店', tone: 'natural', publicStatus: 'demo' };

const t01 = generateReviewState({ ...base, experience: '服務很快、價格可以接受' });
assert.equal(t01.kind, 'success');
assert.match(t01.comment, /服務很快、價格可以接受/);
assert.match(t01.comment, /「測試店」/);

const t02 = generateReviewState({ ...base, experience: '' });
assert.equal(t02.kind, 'clarify');
assert.equal(t02.code, 'MISSING_USER_EXPERIENCE');
assert.equal(t02.question, '你這次實際感受如何？一句話也可以。');
assert.doesNotMatch(t02.question, /我覺得很好吃/);

const t03 = generateReviewState({ ...base, experience: '服務很快', publicStatus: 'conflict' });
assert.equal(t03.code, 'ENTITY_CONFLICT');
assert.equal(t03.evidence.access, 'ENTITY_CONFLICT');
assert.equal(t03.evidence.items[0].type, 'unknown');
const t03b = generateReviewState({ ...base, placeName: '同名店', experience: '服務很快' });
assert.equal(t03b.code, 'ENTITY_CONFLICT');
assert.equal(t03b.evidence.access, 'ENTITY_CONFLICT');

const t04 = generateReviewState({ ...base, experience: '服務很快', publicStatus: 'notAccessible' });
assert.equal(t04.evidence.access, 'GOOGLE_REVIEWS_NOT_ACCESSIBLE');
assert.doesNotMatch(t04.notePublic, /評分：|評論數：/);

const t05 = generateReviewState({ ...base, experience: '服務流程清楚', publicStatus: 'demo' });
assert.doesNotMatch(t05.comment, /好吃/);
assert.match(t05.evidence.items[0].text, /服務速度快/);

const t06 = generateReviewState({ ...base, experience: '等待很久，而且不滿意' });
assert.match(t06.comment, /等待很久，而且不滿意/);

const t07 = buildEvidence('summaryOnly');
assert.equal(t07.verification, 'NOT_VERIFIED');
assert.doesNotMatch(t07.items[0].text, /「.*」/);
assert.match(t07.items[0].text, /搜尋摘要/);

const t08 = buildEvidence('demo');
assert.deepEqual(t08.items.map((item) => item.type), ['positive', 'negative', 'divergent']);
assert.match(t08.items[2].text, /差異/);

const t09 = buildEvidence('notVerified');
assert.match(t09.unknown, /UNKNOWN/);
assert.match(t09.unknown, /尚未確認/);
assert.equal(t09.items[0].type, 'unknown');

const t10 = composeComment({ placeName: '測試店', experience: '服務很快' });
assert.match(t10, /服務很快/);
assert.doesNotMatch(t10, /自動發布|已發布/);

console.log('PASS: T01–T10 core review rules');

// T11：未確認／未授權來源不得進行外部內容操作，但可展示本機 fixture 的追溯中繼資料。
const fixture = buildGoogleMapsLocalFixture();
assert.deepEqual(validateSourceRecord(fixture.source), []);
assert.deepEqual(validateSummaryRecord(fixture.summary), []);
assert.equal(fixture.source.source_type, 'LOCAL_FIXTURE');
assert.equal(fixture.policy.allowed, true);
const blockedReviewReuse = evaluatePolicyGate({
  platform: 'Google Maps',
  operation: 'copy_or_save_google_user_reviews',
  sourceStatus: fixture.source.source_status,
  reusePermissionStatus: fixture.source.reuse_permission_status,
  policyCheckedAt: fixture.source.policy_checked_at,
  allowedOperations: fixture.source.allowed_operations,
  blockedOperations: fixture.source.blocked_operations,
});
assert.equal(blockedReviewReuse.status, 'BLOCKED');
assert.equal(blockedReviewReuse.allowed, false);

// T12：401／403／429／Timeout 只分類狀態，不呼叫真實外部服務。
assert.deepEqual(classifyAcquisitionFailure('HTTP 401'), { source_status: 'BLOCKED', failure_code: 'HTTP_401', retryable: false });
assert.deepEqual(classifyAcquisitionFailure('HTTP 403'), { source_status: 'BLOCKED', failure_code: 'HTTP_403', retryable: false });
assert.deepEqual(classifyAcquisitionFailure('HTTP 429'), { source_status: 'NOT_ACCESSIBLE', failure_code: 'HTTP_429', retryable: true });
assert.deepEqual(classifyAcquisitionFailure('request timeout'), { source_status: 'NOT_ACCESSIBLE', failure_code: 'TIMEOUT', retryable: true });

// T13：沒有來源資料時，摘要數量為 0，不能產生外部結論。
const noSource = buildUnavailableTrace({ sourceStatus: 'UNKNOWN', reason: '沒有可用來源資料' });
assert.equal(noSource.summary.result_count, 0);
assert.equal(noSource.summary.dataset_completeness, 'NONE');
assert.equal(noSource.policy.allowed, false);

// T14：評分與評論草稿隔離；生成內容只包含使用者輸入，不補造評分或評論數。
const ratingIsolation = generateReviewState({ ...base, experience: '服務很快、價格可以接受' });
assert.doesNotMatch(ratingIsolation.comment, /評分|評論數|5分|星級/);
assert.doesNotMatch(ratingIsolation.notePublic, /評分：|評論數：/);

// T15：基本安全檢查；前端以 textContent 渲染，不引入 HTML 注入或外部 fetch。
const appSource = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
assert.doesNotMatch(appSource, /innerHTML|document\.write|eval\s*\(/);
assert.doesNotMatch(appSource, /fetch\s*\(/);
assert.match(fixture.source.source_url, /^https:\/\/example\.invalid\//);

// T16：手機操作基線；viewport、手機 breakpoint 與可操作表單仍存在。
const indexSource = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const stylesSource = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
assert.match(indexSource, /name="viewport"/);
assert.match(stylesSource, /@media \(max-width: 680px\)/);
assert.match(indexSource, /id="copy-button"/);

console.log('PASS: T11–T16 traceability, policy, failure, isolation, security, mobile checks');
