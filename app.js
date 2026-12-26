import { PUBLIC_STATUS, buildEvidence, countCharacters, generateReviewState } from './review-rules.mjs';

const $ = (selector) => document.querySelector(selector);
const form = $('#review-form');
const placeNameInput = $('#place-name');
const addressInput = $('#address-branch');
const dateInput = $('#visit-date');
const phoneInput = $('#phone');
const openingHoursInput = $('#opening-hours');
const paymentMethodsInput = $('#payment-methods');
const itemsInput = $('#items-service');
const experienceInput = $('#user-experience');
const evidenceNotesInput = $('#evidence-notes');
const visualObservationInput = $('#visual-observation');
const temperatureFireInput = $('#temperature-fire');
const textureInput = $('#texture');
const seasoningInput = $('#seasoning');
const petFriendlyInput = $('#pet-friendly');
const parkingObservationInput = $('#parking-observation');
const threadPersonaInput = $('#thread-persona');
const threadHookInput = $('#thread-hook');
const threadHiddenInput = $('#thread-hidden');
const statusInput = $('#public-status');
const formError = $('#form-error');
const clearButton = $('#clear-button');
const experienceCount = $('#experience-count');
const toneOptions = [...document.querySelectorAll('.tone-option')];
const processSteps = [...document.querySelectorAll('.process-step')];
const resultState = $('#result-state');
const clarifyBanner = $('#clarify-banner');
const clarifyText = $('#clarify-text');
const commentPanel = $('#comment-panel');
const commentText = $('#comment-text');
const commentLabel = $('#comment-label');
const commentLocation = $('#comment-location');
const wordCount = $('#word-count');
const commentBoundary = $('#comment-boundary');
const copyButton = $('#copy-button');
const copyFeedback = $('#copy-feedback');
const evidenceSourceStatus = $('#evidence-source-status');
const evidenceVerificationStatus = $('#evidence-verification-status');
const evidenceList = $('#evidence-list');
const notePlace = $('#note-place');
const noteExperience = $('#note-experience');
const notePublic = $('#note-public');
const noteAccess = $('#note-access');
const noteUnknown = $('#note-unknown');
const noteVerification = $('#note-verification');

let currentComment = '';
let copyFeedbackTimer;

function setProgress(stage) {
  processSteps.forEach((step, index) => step.classList.toggle('active', index <= stage));
}

function showFormError(message = '') {
  formError.textContent = message;
  formError.hidden = !message;
}

function updateExperienceCount() {
  experienceCount.textContent = `${countCharacters(experienceInput.value)} 字`;
}

function updateToneSelection() {
  toneOptions.forEach((option) => {
    const input = option.querySelector('input');
    option.classList.toggle('selected', input.checked);
  });
}

function selectedTone() {
  return form.querySelector('input[name="tone"]:checked')?.value || 'natural';
}

function formData() {
  return {
    placeName: placeNameInput.value,
    addressOrBranch: addressInput.value,
    visitDate: dateInput.value,
    phone: phoneInput.value,
    openingHours: openingHoursInput.value,
    paymentMethods: paymentMethodsInput.value,
    itemsOrService: itemsInput.value,
    experience: experienceInput.value,
    evidenceNotes: evidenceNotesInput.value,
    visualObservation: visualObservationInput.value,
    temperatureFire: temperatureFireInput.value,
    texture: textureInput.value,
    seasoning: seasoningInput.value,
    petFriendly: petFriendlyInput.value,
    parkingObservation: parkingObservationInput.value,
    threadPersona: threadPersonaInput.value,
    threadHook: threadHookInput.value,
    threadHidden: threadHiddenInput.value,
    tone: selectedTone(),
    publicStatus: statusInput.value,
  };
}

function setResultState(label, variant = 'neutral') {
  resultState.textContent = label;
  resultState.className = `result-state ${variant}`;
}

function renderEvidence(evidence) {
  evidenceSourceStatus.textContent = evidence.access;
  evidenceVerificationStatus.textContent = evidence.verification;
  evidenceList.replaceChildren();
  evidence.items.forEach((item) => {
    const card = document.createElement('article');
    card.className = `evidence-card ${item.type}`;
    const heading = document.createElement('div');
    heading.className = 'evidence-card-heading';
    const label = document.createElement('b');
    label.textContent = item.label;
    heading.append(label);
    const text = document.createElement('p');
    text.textContent = item.text;
    const source = document.createElement('p');
    source.className = 'evidence-source';
    const mode = item.content_mode ? `｜${item.content_mode}` : '';
    const ref = item.evidence_id ? `｜${item.evidence_id}` : '';
    source.textContent = `來源狀態：${item.source}${mode}${ref}`;
    card.append(heading, text, source);
    evidenceList.append(card);
  });
}

function traceValue(value, fallback = 'NONE') {
  if (Array.isArray(value)) return value.length ? value.join('；') : fallback;
  return value === null || value === undefined || value === '' ? fallback : String(value);
}

function renderTrace(trace) {
  const source = trace?.source;
  const summary = trace?.summary;
  const policy = trace?.policy;
  const sourceValues = {
    'trace-source-id': source?.source_id,
    'trace-platform': source?.platform,
    'trace-url': source?.source_url,
    'trace-type': source?.source_type,
    'trace-retrieved-at': source?.retrieved_at,
    'trace-published-at': source?.published_at,
    'trace-place-id': source?.place_id,
    'trace-acquisition': source?.acquisition_method,
    'trace-acquisition-basis': source?.acquisition_basis,
    'trace-permission': source?.reuse_permission_status,
    'trace-permission-ref': source?.permission_evidence_ref,
    'trace-policy-checked': source?.policy_checked_at,
    'trace-allowed': source?.allowed_operations,
    'trace-blocked': source?.blocked_operations,
    'trace-status': source?.source_status,
    'trace-attribution': source?.attribution,
  };
  Object.entries(sourceValues).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = traceValue(value);
  });
  const summaryValues = {
    'trace-summary-id': summary?.summary_id,
    'trace-evidence-refs': summary?.evidence_refs,
    'trace-summary-type': summary?.summary_type,
    'trace-generated-at': summary?.generated_at,
    'trace-coverage': summary?.coverage_period,
    'trace-query-scope': summary?.query_scope,
    'trace-result-count': summary?.result_count,
    'trace-sorting': summary?.sorting_method,
    'trace-completeness': summary?.dataset_completeness,
    'trace-warning': summary?.representativeness_warning,
  };
  Object.entries(summaryValues).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = traceValue(value);
  });
  const policyValues = {
    'trace-policy-status': policy?.status,
    'trace-policy-operation': policy?.operation,
    'trace-policy-decision': policy ? (policy.allowed ? 'ALLOWED（僅本機 fixture 操作）' : 'BLOCKED／不可操作') : 'UNKNOWN',
    'trace-policy-reason': policy?.reason,
  };
  Object.entries(policyValues).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = traceValue(value);
  });
}

function renderInitialEvidence() {
  renderEvidence({
    ...PUBLIC_STATUS.demo,
    items: [{ type: 'unknown', label: '等待生成', text: '請先輸入本次實際感受，再查看分層後的公開參考。', source: '尚未執行' }],
  });
  evidenceSourceStatus.textContent = 'NOT_RUN';
  evidenceVerificationStatus.textContent = '待生成';
  renderTrace(buildEvidence('demo').trace);
}

function renderSuccess(state) {
  currentComment = state.comment;
  commentPanel.classList.remove('empty');
  commentText.textContent = state.comment;
  commentLabel.textContent = 'COMMENT / READY TO COPY';
  commentLocation.textContent = state.placeName;
  wordCount.textContent = `${state.characterCount} 字`;
  commentBoundary.textContent = '第一人稱內容僅來自你的實際感受';
  copyButton.disabled = false;
  clarifyBanner.hidden = true;
  notePlace.textContent = `${state.placeName}｜已取得名稱與本次輸入`;
  noteExperience.textContent = state.experience;
  notePublic.textContent = state.notePublic;
  noteAccess.textContent = state.evidence.access;
  noteUnknown.textContent = state.unknown.join('；');
  noteVerification.textContent = state.verification;
  noteVerification.className = `status-text ${state.verification === 'PARTIAL' ? 'partial-text' : ''}`;
  setResultState(state.verification === 'PARTIAL' ? 'PARTIAL｜本機示範／部分查證' : state.verification, 'partial');
  renderEvidence(state.evidence);
  renderTrace(state.trace);
  setProgress(2);
}

function renderClarify(state) {
  currentComment = '';
  commentPanel.classList.add('empty');
  commentText.textContent = state.question;
  commentLabel.textContent = `COMMENT / ${state.code}`;
  commentLocation.textContent = state.placeName || '—';
  wordCount.textContent = '0 字';
  commentBoundary.textContent = '尚未產生第一人稱評論';
  copyButton.disabled = true;
  clarifyBanner.hidden = false;
  clarifyText.textContent = state.question;
  notePlace.textContent = state.placeName ? `${state.placeName}｜待澄清` : '尚未輸入';
  noteExperience.textContent = state.code === 'MISSING_USER_EXPERIENCE' ? '未提供' : experienceInput.value.trim() || '未提供';
  notePublic.textContent = state.code === 'ENTITY_CONFLICT' ? '未混用公開資料' : '尚未生成';
  noteAccess.textContent = state.evidence.access;
  noteUnknown.textContent = state.evidence.unknown;
  noteVerification.textContent = state.evidence.verification;
  noteVerification.className = 'status-text';
  setResultState(state.code, 'blocked');
  renderEvidence(state.evidence);
  renderTrace(state.evidence.trace);
  setProgress(0);
}

function renderMissingPlace(state) {
  currentComment = '';
  commentPanel.classList.add('empty');
  commentText.textContent = state.question;
  commentLabel.textContent = 'COMMENT / MISSING PLACE';
  commentLocation.textContent = '—';
  wordCount.textContent = '0 字';
  commentBoundary.textContent = '需要先指定地點';
  copyButton.disabled = true;
  clarifyBanner.hidden = false;
  clarifyText.textContent = state.question;
  notePlace.textContent = '未輸入';
  noteExperience.textContent = experienceInput.value.trim() || '尚未輸入';
  notePublic.textContent = '尚未生成';
  noteAccess.textContent = 'NOT_RUN';
  noteUnknown.textContent = 'NONE';
  noteVerification.textContent = 'NOT_RUN';
  setResultState(state.code, 'blocked');
  renderInitialEvidence();
  setProgress(0);
}

function generateDraft(event) {
  event?.preventDefault();
  showFormError('');
  const state = generateReviewState(formData());
  if (state.kind === 'error') {
    if (state.code === 'MISSING_PLACE_NAME') {
      showFormError('請先填寫店家／地點名稱。');
      placeNameInput.focus();
      renderMissingPlace(state);
    }
    return;
  }
  if (state.kind === 'clarify') {
    if (state.code === 'MISSING_USER_EXPERIENCE') showFormError('還差最後一張票根：請寫下你這次實際感受到的事。');
    if (state.code === 'ENTITY_CONFLICT') showFormError('偵測到地點可能重複，請補充分店或地址後再生成。');
    renderClarify(state);
    return;
  }
  renderSuccess(state);
  document.querySelector('#output-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function copyComment() {
  if (!currentComment) return;
  try {
    await navigator.clipboard.writeText(currentComment);
  } catch {
    const helper = document.createElement('textarea');
    helper.value = currentComment;
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.append(helper);
    helper.select();
    document.execCommand('copy');
    helper.remove();
  }
  clearTimeout(copyFeedbackTimer);
  copyFeedback.hidden = false;
  copyFeedback.textContent = '已複製到剪貼簿，可再自行修改後發布。';
  copyFeedbackTimer = setTimeout(() => { copyFeedback.hidden = true; }, 3200);
}

function clearForm() {
  form.reset();
  updateExperienceCount();
  updateToneSelection();
  showFormError('');
  currentComment = '';
  commentPanel.classList.add('empty');
  commentText.textContent = '填入你的店家與實際感受，這裡會出現一段可以直接複製的評論。';
  commentLabel.textContent = 'COMMENT / NOT READY';
  commentLocation.textContent = '—';
  wordCount.textContent = '0 字';
  commentBoundary.textContent = '第一人稱事實待輸入';
  copyButton.disabled = true;
  clarifyBanner.hidden = true;
  notePlace.textContent = '尚未輸入';
  noteExperience.textContent = '尚未輸入';
  notePublic.textContent = '尚未生成';
  noteAccess.textContent = 'NOT_RUN';
  noteUnknown.textContent = 'NONE';
  noteVerification.textContent = 'NOT_RUN';
  setResultState('等待輸入', 'neutral');
  renderInitialEvidence();
  setProgress(0);
}

form.addEventListener('submit', generateDraft);
clearButton.addEventListener('click', clearForm);
copyButton.addEventListener('click', copyComment);
experienceInput.addEventListener('input', updateExperienceCount);
statusInput.addEventListener('change', () => {
  const evidence = buildEvidence(statusInput.value);
  evidenceSourceStatus.textContent = evidence.access;
  evidenceVerificationStatus.textContent = evidence.verification;
  renderTrace(evidence.trace);
});
toneOptions.forEach((option) => option.addEventListener('click', updateToneSelection));

updateExperienceCount();
updateToneSelection();
renderInitialEvidence();
