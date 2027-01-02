(function () {
    'use strict';

    const $ = id => document.getElementById(id);
    const ui = {
        studio: $('recorderStudio'),
        backToSpyBtn: $('recBackToSpyBtn'),
        accountBadge: $('recAccountBadge'),
        brandSub: document.querySelector('#recorderStudio .rec-brand-sub'),
        targetRow: document.querySelector('#recorderStudio .rec-target-row'),
        testName: $('recTestName'),
        projectSelect: $('recProjectSelect'),
        componentName: $('recComponentName'),
        pageInput: $('recPageInput'),
        featureInput: $('recFeatureInput'),
        pageSuggestions: $('recPageSuggestions'),
        featureSuggestions: $('recFeatureSuggestions'),
        existsBadge: $('recExistsBadge'),
        catalogHint: $('recCatalogHint'),
        warningBox: $('recWarningBox'),
        saveResult: $('recSaveResult'),
        saveDraftBtn: $('recSaveDraftBtn'),
        copyJsonBtn: $('recCopyJsonBtn'),
        saveComponentBtn: $('recSaveComponentBtn'),
        stateBadge: $('recStateBadge'),
        stateDot: $('recStateDot'),
        stateLabel: $('recStateLabel'),
        recordToggleBtn: $('recRecordToggleBtn'),
        pauseBtn: $('recPauseBtn'),
        reviewOnAddToggle: $('recReviewOnAddToggle'),
        showStepDetailsToggle: $('recShowStepDetailsToggle'),
        clearStepsBtn: $('recClearStepsBtn'),
        downloadBtn: $('recDownloadBtn'),
        replayAllBtn: $('recReplayAllBtn'),
        replayAllBanner: $('recReplayAllBanner'),
        replayAllBannerText: $('recReplayAllBannerText'),
        moveUpBtn: $('recMoveUpBtn'),
        moveDownBtn: $('recMoveDownBtn'),
        stepCount: $('recStepCount'),
        verifiedCount: $('recVerifiedCount'),
        needsReplayCount: $('recNeedsReplayCount'),
        avgScore: $('recAvgScore'),
        saveStateText: $('recSaveStateText'),
        saveDot: $('recSaveDot'),
        mainArea: $('recMainArea'),
        stepsPanel: document.querySelector('#recorderStudio .rec-steps-panel'),
        stepsScroll: $('recStepsScroll'),
        stepsEmpty: $('recStepsEmpty'),
        stepSearch: $('recStepSearch'),
        scanPageBtn: $('recScanPageBtn'),
        addStepBtn: $('recAddStepBtn'),
        inspector: $('recInspector'),
        inspBody: document.querySelector('#recInspector .rec-insp-body'),
        inspectorTitle: $('recInspectorTitle'),
        inspectorSubtitle: $('recInspectorSubtitle'),
        stepStatusBadge: $('recStepStatusBadge'),
        inspMoveUpBtn: $('recInspMoveUpBtn'),
        inspMoveDownBtn: $('recInspMoveDownBtn'),
        closeDrawerBtn: $('recCloseDrawerBtn'),
        stepValidationBox: $('recStepValidationBox'),
        stepDescInput: $('recStepDescInput'),
        actionTypeSelect: $('recActionTypeSelect'),
        keywordSelect: $('recKeywordSelect'),
        stepValueInput: $('recStepValueInput'),
        expectedOutputInput: $('recExpectedOutputInput'),
        beforeChips: $('recBeforeChips'),
        afterChips: $('recAfterChips'),
        beforeAddInput: $('recBeforeAddInput'),
        beforeAddBtn: $('recBeforeAddBtn'),
        afterAddInput: $('recAfterAddInput'),
        afterAddBtn: $('recAfterAddBtn'),
        helperPresets: $('recHelperPresets'),
        contextSummary: $('recContextSummary'),
        primaryScore: $('recPrimaryScore'),
        primaryType: $('recPrimaryType'),
        primaryMatch: $('recPrimaryMatch'),
        primaryReason: $('recPrimaryReason'),
        primaryLocatorBox: $('recPrimaryLocatorBox'),
        primaryLocatorInput: $('recPrimaryLocatorInput'),
        copyLocatorBtn: $('recCopyLocatorBtn'),
        verifyLocatorBtn: $('recVerifyLocatorBtn'),
        highlightLocatorBtn: $('recHighlightLocatorBtn'),
        replayLocatorBtn: $('recReplayLocatorBtn'),
        locatorFeedback: $('recLocatorFeedback'),
        alternativesCard: $('recAlternativesCard'),
        altCount: $('recAltCount'),
        altList: $('recAltList'),
        evidenceCard: $('recEvidenceCard'),
        evidenceTarget: $('recEvidenceTarget'),
        evidenceUrl: $('recEvidenceUrl'),
        evidenceTime: $('recEvidenceTime'),
        evidenceContext: $('recEvidenceContext'),
        replayBanner: $('recReplayBanner'),
        replayBannerText: $('recReplayBannerText'),
        reviewOverlay: $('recLocatorReview'),
        reviewDesc: $('recReviewDesc'),
        reviewList: $('recReviewList'),
        reviewCloseBtn: $('recReviewCloseBtn'),
        reviewCancelBtn: $('recReviewCancelBtn'),
        reviewAddBtn: $('recReviewAddBtn'),
        scanModal: $('recScanModal'),
        scanSummary: $('recScanSummary'),
        scanList: $('recScanList'),
        scanIncludeLinks: $('recScanIncludeLinks'),
        scanFormsOnly: $('recScanFormsOnly'),
        scanSkipExisting: $('recScanSkipExisting'),
        scanCloseBtn: $('recScanCloseBtn'),
        scanCancelBtn: $('recScanCancelBtn'),
        scanAddBtn: $('recScanAddBtn'),
        scanSelectAllBtn: $('recScanSelectAllBtn'),
        scanSelectNoneBtn: $('recScanSelectNoneBtn'),
        saveStepBtn: $('recSaveStepBtn'),
        replayStepBtn: $('recReplayStepBtn'),
        deleteStepBtn: $('recDeleteStepBtn'),
    };

    if (!ui.studio) return;

    const ACTION_TYPE_MAP = {
        click: { names: ['click'], action: 'click' },
        type: { names: ['sendKeys', 'type', 'input', 'fill'], action: 'type' },
        select: { names: ['select'], action: 'select' },
        hover: { names: ['hoverElement', 'hover', 'mouseOver'], action: 'hover' },
        navigate: { names: ['navigate', 'openUrl', 'goto'], action: 'navigate' },
        clear: { names: ['sendKey', 'clearInput', 'clear'], action: 'clear' },
        verify: { names: ['validateElement', 'verifyText', 'verifyUrl', 'exist', 'visible', 'verify'], action: 'verify' },
        wait: { names: ['wait'], action: 'wait' },
    };

    const COMMON_HELPER_NAMES = [
        'switchToIframe', 'switchToDom', 'sendKey', 'waitForElement', 'waitForText',
        'scrollToText', 'scrollToElement', 'focusOut', 'switchToContext',
        'switchToPath', 'defaultContext', 'wait',
    ];

    const LOCAL_KEYWORDS = [
        'click', 'doubleClick', 'rightClick', 'sendKeys', 'sendKey', 'clearInput',
        'select', 'hoverElement', 'navigate', 'scrollToText', 'scrollToElement',
        'wait', 'exist', 'validateElement',
    ].map((name, index) => ({ id: index + 1, name, source: 'global', ref: `g:${index + 1}` }));

    const rec = {
        account: null,
        accountKey: '',
        workspaceActive: false,
        bootedKey: '',
        bootToken: 0,
        bootPromise: null,
        metadataLoaded: false,
        metadataLoading: null,
        projects: [],
        projectId: null,
        catalog: { pages: [], features: [] },
        catalogProjectId: null,
        catalogSeq: 0,
        catalogError: '',
        keywords: [],
        helpers: [],
        steps: [],
        selectedId: null,
        ingestedIds: new Set(),
        active: false,
        paused: false,
        tabId: null,
        runId: 0,
        pollTimer: null,
        pollBusy: false,
        exists: { exists: null, checking: false, error: '', seq: 0 },
        existsTimer: null,
        draftTimer: null,
        dirty: false,
        componentId: null,
        saving: false,
        lastSaveResult: null,
        reviewOnAdd: false,
        showStepDetails: false,
        expandedSection: null,
        pendingSaveGate: null,
        replayAll: {
            running: false,
            cancel: false,
            index: 0,
            total: 0,
            currentId: null,
        },
        scanCandidates: [],
        scanSelection: new Set(),
        scanVisibleIndices: [],
    };

    const mapper = () => window.qaRecorderMapper || null;
    const saveModule = () => window.qaRecorderSave || null;
    const dropLib = () => window.qaDropStepBuilder || null;
    const qaApi = () => window.__qaFastTrackApi || null;
    const recApi = () => window.__qaRecorderApi || null;
    const sideBridge = () => window.__qaSidepanelBridge || {};
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const isReplayAllRunning = () => !!(rec.replayAll && rec.replayAll.running);

    const isQaAccount = account => !!(
        account
        && (account.kind === 'qafasttrack' || account.provider === 'qafasttrack' || account.integration === true)
    );

    const isBusinessLicenseExpired = account => {
        if (!account || isQaAccount(account)) return false;
        const license = account.license;
        if (!license) return false;
        return license.active === false && String(license.plan || '').startsWith('business');
    };

    const canUseRecorder = account => isQaAccount(account)
        || !!(account && account.plan === 'business' && account.verified && !isBusinessLicenseExpired(account));

    const accountKeyFor = account => `${(account && account.email) || ''}:${(account && account.token) || ''}`;

    const sendBg = message => new Promise(resolve => {
        try {
            chrome.runtime.sendMessage(message, response => {
                if (chrome.runtime.lastError) {
                    resolve({ ok: false, error: chrome.runtime.lastError.message });
                    return;
                }
                resolve(response || {});
            });
        } catch (error) {
            resolve({ ok: false, error: String(error && error.message || error) });
        }
    });

    const getActiveTab = async () => {
        const bridge = sideBridge();
        if (typeof bridge.activeTab === 'function') {
            const result = await bridge.activeTab();
            if (result && result.tabId) return result;
        }
        return sendBg({ type: 'spy:activeTab' });
    };

    const blockedUrl = url => /^(chrome|edge|about|devtools|chrome-extension|view-source):/i.test(url || '');

    const normalizeName = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const normalizeText = value => String(value == null ? '' : value).trim().replace(/\s+/g, ' ');

    const shortText = (value, max) => {
        const text = String(value == null ? '' : value);
        const limit = max || 44;
        return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
    };

    const formatTime = value => {
        if (!value) return '—';
        const date = new Date(Number(value) || value);
        if (Number.isNaN(date.getTime())) return '—';
        return date.toLocaleString();
    };

    const copyText = async text => {
        if (!text) return false;
        try {
            await navigator.clipboard.writeText(String(text));
            return true;
        } catch (_) {
            const ta = document.createElement('textarea');
            ta.value = String(text);
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch (_) {}
            ta.remove();
            return true;
        }
    };

    const catalogs = () => ({ keywords: rec.keywords, beforeAfterSteps: rec.helpers });

    const setSaveState = (text, kind) => {
        if (!ui.saveStateText) return;
        ui.saveStateText.textContent = text || '';
        const wrap = ui.saveStateText.parentElement;
        if (!wrap) return;
        wrap.classList.remove('rec-unsaved', 'rec-error');
        if (kind === 'unsaved') wrap.classList.add('rec-unsaved');
        if (kind === 'error') wrap.classList.add('rec-error');
    };

    const showSaveResult = (text, kind) => {
        if (!ui.saveResult) return;
        if (!text) {
            ui.saveResult.hidden = true;
            ui.saveResult.textContent = '';
            ui.saveResult.className = 'rec-save-result';
            return;
        }
        ui.saveResult.hidden = false;
        ui.saveResult.className = 'rec-save-result'
            + (kind === 'progress' ? ' rec-progress'
                : kind === 'error' ? ' rec-error'
                    : kind === 'warn' ? ' rec-warn' : '');
        ui.saveResult.textContent = text;
    };

    const clearSaveResult = () => showSaveResult('', 'ok');

    const updateAccountBadge = () => {
        const qa = isQaAccount(rec.account);
        const email = rec.account && rec.account.email ? rec.account.email : '';
        if (ui.accountBadge) {
            ui.accountBadge.textContent = qa ? 'QA FastTrack client' : 'Business · Local recorder';
            ui.accountBadge.title = email ? `Signed in as ${email}` : (qa ? 'QA FastTrack client' : 'Business · Local recorder');
        }
        if (ui.brandSub) ui.brandSub.textContent = qa ? 'QA FastTrack · Live session' : 'Local recording session';
        if (ui.targetRow) ui.targetRow.hidden = !qa;
        if (ui.saveComponentBtn) ui.saveComponentBtn.hidden = !qa;
    };

    const selectedStep = () => rec.steps.find(step => step.id === rec.selectedId) || null;

    const blurInspectorFocus = () => {
        if (!ui.inspector) return;
        const active = document.activeElement;
        if (active && ui.inspector.contains(active) && typeof active.blur === 'function') active.blur();
    };

    const selectedProject = () => rec.projects.find(project => Number(project.id) === Number(rec.projectId)) || null;

    // Matches the QA FastTrack app (Component form): name is never typed by the user,
    // it is always ProjectName_Page_Feature.
    const derivedComponentName = () => {
        const project = selectedProject();
        const projectName = String((project && project.name) || '').trim();
        const page = ui.pageInput.value.trim();
        const feature = ui.featureInput.value.trim();
        if (!projectName || !page || !feature) return '';
        return `${projectName}_${page}_${feature}`;
    };

    const syncComponentName = () => {
        if (!ui.componentName) return;
        const name = derivedComponentName();
        if (ui.componentName.value !== name) ui.componentName.value = name;
        ui.componentName.title = name
            ? `Auto-generated from Project + Page + Feature: ${name}`
            : 'Auto-generated from Project + Page + Feature';
    };

    const normalizeLoadedStep = step => {
        if (!step || typeof step !== 'object') return null;
        const out = { ...step };
        out.id = String(out.id || `rec-loaded-${Math.random().toString(36).slice(2, 8)}`);
        out.keywordName = String(out.keywordName || '');
        out.keyword_ref = String(out.keyword_ref || '');
        out.description = String(out.description || '');
        out.expected_output = String(out.expected_output || '');
        out.xpath = String(out.xpath || '');
        out.locatorKind = String(out.locatorKind || '');
        out.locatorScore = Number(out.locatorScore) || 0;
        out.locatorStability = String(out.locatorStability || '');
        out.locatorUnique = out.locatorUnique === true;
        out.locatorMatchCount = Number(out.locatorMatchCount) || 0;
        out.locatorType = String(out.locatorType || '');
        out.locatorReason = String(out.locatorReason || '');
        out.locatorFallback = out.locatorFallback === true || /fallback/i.test(out.locatorReason);
        out.locatorEdited = out.locatorEdited === true;
        out.locatorVerified = out.locatorVerified === true;
        out.value = out.value == null ? '' : String(out.value);
        out.alternatives = Array.isArray(out.alternatives) ? out.alternatives : [];
        out.before_step = Array.isArray(out.before_step) ? out.before_step.map(String) : [];
        out.after_step = Array.isArray(out.after_step) ? out.after_step.map(String) : [];
        out.iframeChain = Array.isArray(out.iframeChain) ? out.iframeChain : [];
        out.shadowChain = Array.isArray(out.shadowChain) ? out.shadowChain : [];
        out.exposureChain = Array.isArray(out.exposureChain) ? out.exposureChain : [];
        out.target = out.target && typeof out.target === 'object' ? out.target : {};
        out.recorderErrors = Array.isArray(out.recorderErrors) ? out.recorderErrors : [];
        if (!['ok', 'needs', 'ready'].includes(out.recorderStatus)) out.recorderStatus = out.recorderErrors.length ? 'needs' : 'ready';
        return out;
    };

    const findKeywordByNames = names => {
        const list = Array.isArray(names) ? names : [names];
        for (const name of list) {
            const normalized = normalizeName(name);
            const match = rec.keywords.find(keyword => normalizeName(keyword && keyword.name) === normalized);
            if (match) return match;
        }
        return null;
    };

    const actionTypeForStep = step => {
        const keyword = normalizeName(step && step.keywordName);
        const raw = normalizeName(step && step.rawAction);
        if (['click', 'rightclick', 'doubleclick'].includes(keyword)) return 'click';
        if (['sendkeys', 'type', 'input', 'fill'].includes(keyword)) return 'type';
        if (keyword === 'select') return 'select';
        if (['hoverelement', 'hover', 'mouseover'].includes(keyword)) return 'hover';
        if (['navigate', 'openurl', 'goto'].includes(keyword)) return 'navigate';
        if (['clearinput', 'clear'].includes(keyword)) return 'clear';
        if (keyword === 'sendkey' && normalizeName(step && step.value) === 'clear') return 'clear';
        if (['validateelement', 'verifytext', 'verifyurl', 'exist', 'visible', 'verify'].includes(keyword)) return 'verify';
        if (keyword === 'wait') return 'wait';
        if (['click', 'contextmenu', 'rightclick', 'doubleclick'].includes(raw)) return 'click';
        if (raw === 'type') return 'type';
        if (raw === 'select') return 'select';
        if (raw === 'hover') return 'hover';
        if (raw === 'navigate') return 'navigate';
        if (raw === 'clear') return 'clear';
        if (raw === 'wait') return 'wait';
        return 'click';
    };

    const keywordPlaceholder = step => {
        const keyword = normalizeName(step && step.keywordName);
        if (keyword === 'select') return 'text=Option label (or value= / index=)';
        if (keyword === 'navigate') return 'https://example.com/path';
        if (keyword === 'sendkeys') return 'Text to type';
        if (keyword === 'sendkey') return 'Action (e.g. clear, selectAll, enter)';
        if (String(step && step.xpath || '').includes('{{var}}')) return 'Value for {{var}}';
        return 'No value for this action';
    };

    const locatorKindFor = selector => {
        const text = String(selector || '').trim();
        if (!text) return '';
        return /^\/|^\(.*\/\/|^xpath=/i.test(text) ? 'xpath' : 'css';
    };

    const typeLabel = type => {
        const lower = String(type || '').toLowerCase();
        if (lower === 'xpath') return 'XPath';
        if (lower === 'css') return 'CSS';
        if (lower === 'id') return 'ID';
        if (lower === 'sel') return 'Selector';
        if (lower === 'semantic') return 'Semantic';
        return type ? String(type).toUpperCase() : '—';
    };

    const scoreLabel = score => {
        if (score >= 85) return 'CI-safe';
        if (score >= 65) return 'Good';
        if (score >= 45) return 'Risky';
        return score > 0 ? 'Brittle' : 'No score';
    };

    const stepScore = step => {
        const explicit = Number(step && step.locatorScore);
        if (Number.isFinite(explicit) && explicit > 0) return Math.round(explicit);
        const locator = String((step && step.xpath) || '').trim();
        if (!locator) return 0;
        if (/^\/html/i.test(locator)) return 25;
        if (/^(\/\/|\(\/\/)/.test(locator) || /^xpath=/i.test(locator)) return 78;
        if (/^(css=|#|\.|\[)/i.test(locator)) return 72;
        if (/^[a-z][\w-]*[.#\[]/i.test(locator)) return 68;
        return 60;
    };

    const locatorFallbackOf = step => !!(step && (step.locatorFallback === true || /fallback/i.test(String(step.locatorReason || ''))));

    const locatorGradeForStep = step => {
        const fallback = locatorFallbackOf(step);
        const score = fallback ? Math.max(0, Number(step && step.locatorScore) || 0) : stepScore(step);
        const editedUnverified = !!(step && step.locatorEdited === true && step.locatorVerified !== true);
        const matches = Number(step && step.locatorMatchCount) || 0;
        const weak = fallback || score < 65 || matches > 1 || editedUnverified;
        const level = fallback || score < 45 ? 'rec-bad' : weak ? 'rec-warn' : 'rec-good';
        return { score, grade: scoreLabel(score), fallback, editedUnverified, matches, weak, level };
    };

    const locatorSummaryText = step => {
        const grade = locatorGradeForStep(step);
        const bits = [`${grade.grade}${grade.score ? ' ' + grade.score : ''}`];
        if (grade.fallback) bits.push('fallback');
        else if (grade.matches > 1) bits.push(`${grade.matches} matches`);
        else if (step && step.locatorUnique === true) bits.push('unique');
        else bits.push('not verified');
        if (grade.editedUnverified) bits.push('edited · verify');
        const altCount = Array.isArray(step && step.alternatives)
            ? step.alternatives.filter(alt => alt && alt.selector).length
            : 0;
        if (altCount) bits.push(`${altCount} alt${altCount === 1 ? '' : 's'}`);
        return bits.join(' · ');
    };

    const locatorGateIssuesForStep = step => {
        const issues = [];
        if (!step || !String(step.xpath || '').trim()) return issues;
        const grade = locatorGradeForStep(step);
        if (grade.fallback) issues.push('fallback locator');
        if (!grade.fallback && grade.score < 65) issues.push(`${grade.grade}${grade.score ? ' (' + grade.score + ')' : ''}`);
        if (grade.matches > 1) issues.push(`${grade.matches} matches`);
        if (grade.editedUnverified) issues.push('edited locator not verified');
        return issues;
    };

    const collectLocatorGateIssues = () => {
        const out = [];
        rec.steps.forEach((step, index) => {
            const issues = locatorGateIssuesForStep(step);
            if (issues.length) out.push({ step, index, issues });
        });
        return out;
    };

    const valueForDisplay = step => {
        const value = String((step && step.value) || '');
        if (!value) return '';
        const target = (step && step.target) || {};
        const inputType = String(target.type || target.inputType || '').toLowerCase();
        if (inputType === 'password') return '••••••••';
        return shortText(value, 42);
    };

    const validateStep = step => {
        const map = mapper();
        if (!map || typeof map.validateMappedStep !== 'function') {
            return { ok: false, errors: ['Recorder mapper is unavailable.'] };
        }
        const result = map.validateMappedStep(step, catalogs());
        const errors = Array.isArray(result.errors) ? result.errors.slice() : [];
        const description = String(step && step.description || '').trim();
        if (!description) errors.push('Step description is required.');
        else if (description.length > 255) errors.push('Description must be 255 characters or fewer.');
        return { ok: errors.length === 0, errors };
    };

    const applyValidation = step => {
        const result = validateStep(step);
        step.recorderErrors = result.errors || [];
        return result;
    };

    const touchStep = (step, options) => {
        const opts = options || {};
        rec.pendingSaveGate = null;
        const validation = applyValidation(step);
        if (!validation.ok) {
            step.recorderStatus = 'needs';
        } else if (opts.needsReplay) {
            step.recorderStatus = 'needs';
        } else if (!step.recorderStatus) {
            step.recorderStatus = 'ready';
        }
    };

    const populateHelperPresets = () => {
        if (!ui.helperPresets) return;
        ui.helperPresets.innerHTML = '';
        const names = new Set(COMMON_HELPER_NAMES);
        rec.helpers.forEach(helper => {
            const name = String((helper && helper.name) || '').trim();
            if (name) names.add(name);
        });
        names.forEach(name => {
            const option = document.createElement('option');
            option.value = `${name}=:`;
            ui.helperPresets.appendChild(option);
        });
    };

    const normalizePages = pages => {
        const seen = new Set();
        const out = [];
        (Array.isArray(pages) ? pages : []).forEach(item => {
            const name = normalizeText(typeof item === 'string' ? item : item && item.name);
            if (!name) return;
            const key = name.toLowerCase();
            if (seen.has(key)) return;
            seen.add(key);
            out.push({ name, count: Number(item && item.count) || 0 });
        });
        return out;
    };

    const normalizeFeatures = features => {
        const seen = new Set();
        const out = [];
        (Array.isArray(features) ? features : []).forEach(item => {
            const name = normalizeText(typeof item === 'string' ? item : item && item.name);
            if (!name) return;
            const key = name.toLowerCase();
            if (seen.has(key)) return;
            seen.add(key);
            const rawPages = Array.isArray(item && item.pages) ? item.pages : [];
            const pageNames = rawPages.map(page => normalizeText(typeof page === 'string' ? page : page && page.name)).filter(Boolean);
            out.push({ name, count: Number(item && item.count) || 0, pages: pageNames });
        });
        return out;
    };

    const fillDatalist = (list, names) => {
        if (!list) return;
        list.innerHTML = '';
        names.forEach(name => {
            const option = document.createElement('option');
            option.value = name;
            list.appendChild(option);
        });
    };

    const updateCatalogUi = () => {
        if (!isQaAccount(rec.account)) {
            if (ui.catalogHint) ui.catalogHint.textContent = 'Local recorder session — no project catalog needed.';
            fillDatalist(ui.pageSuggestions, []);
            fillDatalist(ui.featureSuggestions, []);
            return;
        }
        if (!rec.projectId) {
            if (ui.catalogHint) ui.catalogHint.textContent = 'Select a project to load page / feature suggestions.';
            fillDatalist(ui.pageSuggestions, []);
            fillDatalist(ui.featureSuggestions, []);
            return;
        }
        if (ui.catalogHint) {
            if (rec.catalogError) {
                ui.catalogHint.textContent = rec.catalogError;
            } else if (rec.catalogProjectId !== rec.projectId) {
                ui.catalogHint.textContent = 'Loading page / feature suggestions…';
            } else {
                const pages = rec.catalog.pages.length;
                const features = rec.catalog.features.length;
                ui.catalogHint.textContent = `${pages} page${pages === 1 ? '' : 's'} · ${features} feature${features === 1 ? '' : 's'} in catalog`;
            }
        }
        fillDatalist(ui.pageSuggestions, rec.catalog.pages.map(page => page.name));
        fillDatalist(ui.featureSuggestions, rec.catalog.features.map(feature => feature.name));
    };

    const findCatalogEntry = (list, name) => {
        const key = String(name || '').trim().toLowerCase();
        if (!key) return null;
        return (list || []).find(item => String(item && item.name || '').trim().toLowerCase() === key) || null;
    };

    const evaluateTarget = () => {
        if (!isQaAccount(rec.account)) {
            return {
                errors: [],
                warnings: [],
                hardBlock: false,
                canSave: !rec.saving && rec.steps.length > 0,
            };
        }
        const projectId = Number(rec.projectId) || 0;
        const page = ui.pageInput.value.trim();
        const feature = ui.featureInput.value.trim();
        const errors = [];
        const warnings = [];
        let hardBlock = false;
        const addWarning = (level, text) => warnings.push({ level, text });

        if (!projectId) {
            errors.push('Select a project.');
            addWarning('info', 'Select a project before saving this component.');
        }
        if (!page) {
            errors.push('Page is required.');
            addWarning('info', 'Page is required before saving.');
        } else if (page.length > 255) {
            errors.push('Page must be 255 characters or fewer.');
            addWarning('hard', 'Page must be 255 characters or fewer.');
            hardBlock = true;
        }
        if (!feature) {
            errors.push('Feature is required.');
            addWarning('info', 'Feature is required before saving.');
        } else if (feature.length > 20) {
            errors.push('Feature must be 20 characters or fewer.');
            addWarning('hard', 'Feature must be 20 characters or fewer.');
            hardBlock = true;
        }

        let catalogDuplicate = false;
        if (projectId && page && feature && !rec.catalogError && rec.catalogProjectId === projectId) {
            const pageEntry = findCatalogEntry(rec.catalog.pages, page);
            const featureEntry = findCatalogEntry(rec.catalog.features, feature);
            if (pageEntry && featureEntry) {
                const pages = featureEntry.pages || [];
                if (pages.some(item => String(item).trim().toLowerCase() === page.toLowerCase())) {
                    if (rec.componentId) {
                        addWarning('info', `Page + feature matches the saved component #${rec.componentId}.`);
                    } else {
                        catalogDuplicate = true;
                        hardBlock = true;
                        addWarning('hard', `This page + feature combination already exists in the project catalog: "${page}" / "${feature}".`);
                        errors.push('A component with this page and feature already exists.');
                    }
                } else if (pages.length) {
                    addWarning('soft', `Feature "${feature}" already exists on ${pages.join(', ')}; this creates a new combination for "${page}".`);
                } else {
                    addWarning('soft', `Feature "${feature}" already exists in this project; confirm this new combination.`);
                }
            } else if (pageEntry && !featureEntry) {
                addWarning('info', `Page "${page}" exists; feature "${feature}" will be new.`);
            } else if (!pageEntry && featureEntry) {
                const pages = featureEntry.pages || [];
                addWarning('soft', `New page "${page}"; feature "${feature}" already exists${pages.length ? ` on ${pages.join(', ')}` : ''}.`);
            } else if (page && feature) {
                addWarning('info', `New page + feature combination: "${page}" / "${feature}".`);
            }
        } else if (projectId && rec.catalogError) {
            addWarning('soft', `Page / feature suggestions unavailable: ${rec.catalogError}`);
        }

        if (rec.exists.checking) {
            addWarning('info', 'Checking duplicate component…');
        } else if (rec.exists.error) {
            addWarning('soft', `Duplicate check failed: ${rec.exists.error}`);
        } else if (rec.exists.exists === true) {
            hardBlock = true;
            addWarning('hard', `Component already exists for page "${page}" and feature "${feature}". Choose a different combination.`);
            if (!catalogDuplicate) errors.push('A component with this page and feature already exists.');
        }

        return {
            errors,
            warnings,
            hardBlock,
            canSave: !errors.length
                && !hardBlock
                && !rec.saving
                && !rec.exists.checking
                && rec.exists.exists === false,
        };
    };

    const renderTargetState = target => {
        if (ui.warningBox) {
            ui.warningBox.innerHTML = '';
            if (!target.warnings.length) {
                ui.warningBox.hidden = true;
            } else {
                ui.warningBox.hidden = false;
                target.warnings.forEach(item => {
                    const row = document.createElement('div');
                    row.className = `rec-warning-item rec-${item.level === 'hard' ? 'hard' : item.level === 'soft' ? 'soft' : 'info'}`;
                    const dot = document.createElement('span');
                    dot.textContent = item.level === 'hard' ? '✕' : item.level === 'soft' ? '⚠' : 'i';
                    const text = document.createElement('span');
                    text.textContent = item.text;
                    row.append(dot, text);
                    ui.warningBox.appendChild(row);
                });
            }
        }
        if (ui.existsBadge) {
            let text = 'Duplicate check idle';
            let cls = 'rec-badge';
            if (!rec.projectId || !ui.pageInput.value.trim() || !ui.featureInput.value.trim()) {
                text = 'Duplicate check idle';
            } else if (ui.pageInput.value.trim().length > 255 || ui.featureInput.value.trim().length > 20) {
                text = 'Invalid page/feature';
                cls += ' rec-red';
            } else if (rec.exists.checking) {
                text = 'Checking duplicate…';
                cls += ' rec-warn';
            } else if (rec.exists.exists === true) {
                text = 'Already exists';
                cls += ' rec-red';
            } else if (rec.exists.exists === false) {
                text = 'Available';
                cls += ' rec-green';
            } else if (rec.exists.error) {
                text = 'Check failed';
                cls += ' rec-warn';
            } else {
                text = 'Duplicate check pending';
            }
            ui.existsBadge.className = cls;
            ui.existsBadge.textContent = text;
        }
        const canSave = target.canSave && rec.steps.length > 0;
        if (ui.saveComponentBtn) ui.saveComponentBtn.disabled = !canSave;
    };

    const updateTargetUi = () => {
        syncComponentName();
        renderTargetState(evaluateTarget());
    };

    const scheduleExistsCheck = (delay) => {
        clearTimeout(rec.existsTimer);
        const projectId = Number(rec.projectId) || 0;
        const page = ui.pageInput.value.trim();
        const feature = ui.featureInput.value.trim();
        rec.exists.seq += 1;
        const seq = rec.exists.seq;
        if (!isQaAccount(rec.account)) {
            rec.exists = { exists: null, checking: false, error: '', seq };
            updateTargetUi();
            return;
        }
        if (!projectId || !page || !feature || page.length > 255 || feature.length > 20) {
            rec.exists = { exists: null, checking: false, error: '', seq };
            updateTargetUi();
            return;
        }
        rec.exists = { exists: null, checking: true, error: '', seq };
        updateTargetUi();
        rec.existsTimer = setTimeout(async () => {
            const api = qaApi();
            if (!api || typeof api.componentExists !== 'function') {
                rec.exists = { exists: null, checking: false, error: 'QA FastTrack API unavailable.', seq };
                updateTargetUi();
                return;
            }
            try {
                const result = await api.componentExists({
                    project_id: projectId,
                    page,
                    feature,
                    exclude_id: rec.componentId || undefined,
                });
                if (seq !== rec.exists.seq) return;
                if (result && result.ok) {
                    rec.exists = { exists: !!result.exists, checking: false, error: '', seq };
                } else {
                    rec.exists = { exists: null, checking: false, error: (result && result.error) || 'Duplicate check failed.', seq };
                }
            } catch (error) {
                if (seq !== rec.exists.seq) return;
                rec.exists = { exists: null, checking: false, error: String(error && error.message || error), seq };
            }
            updateTargetUi();
        }, delay == null ? 320 : delay);
    };

    const loadCatalog = async projectId => {
        const id = Number(projectId) || 0;
        rec.catalogSeq += 1;
        const seq = rec.catalogSeq;
        rec.catalog = { pages: [], features: [] };
        rec.catalogProjectId = id || null;
        rec.catalogError = '';
        rec.exists.seq += 1;
        rec.exists = { exists: null, checking: false, error: '', seq: rec.exists.seq };
        updateCatalogUi();
        updateTargetUi();
        if (!isQaAccount(rec.account) || !id) return;
        const api = qaApi();
        if (!api || typeof api.componentCatalog !== 'function') {
            rec.catalogError = 'QA FastTrack API unavailable.';
            updateCatalogUi();
            updateTargetUi();
            return;
        }
        try {
            const result = await api.componentCatalog({
                project_id: id,
                exclude_id: rec.componentId || undefined,
            });
            if (seq !== rec.catalogSeq) return;
            if (result && result.ok) {
                rec.catalog = {
                    pages: normalizePages(result.pages),
                    features: normalizeFeatures(result.features),
                };
                rec.catalogProjectId = id;
                rec.catalogError = '';
                updateCatalogUi();
                scheduleExistsCheck(0);
            } else {
                rec.catalogError = (result && result.error) || 'Could not load page / feature suggestions.';
                updateCatalogUi();
                updateTargetUi();
            }
        } catch (error) {
            if (seq !== rec.catalogSeq) return;
            rec.catalogError = String(error && error.message || error);
            updateCatalogUi();
            updateTargetUi();
        }
    };

    const ensureMetadata = async () => {
        if (rec.metadataLoaded) return;
        if (rec.metadataLoading) return rec.metadataLoading;
        if (!isQaAccount(rec.account)) {
            rec.projects = [];
            rec.keywords = LOCAL_KEYWORDS.map(item => ({ ...item }));
            rec.helpers = COMMON_HELPER_NAMES.map((name, index) => ({ id: index + 1, name }));
            rec.metadataLoaded = true;
            populateHelperPresets();
            return;
        }
        const api = qaApi();
        if (!api) return;
        rec.metadataLoading = (async () => {
            try {
                const [projectsResult, keywordsResult, helpersResult] = await Promise.all([
                    api.listProjects(),
                    api.listKeywords(),
                    api.listBeforeAfterSteps(),
                ]);
                if (projectsResult && projectsResult.ok) rec.projects = Array.isArray(projectsResult.projects) ? projectsResult.projects : [];
                if (keywordsResult && keywordsResult.ok) rec.keywords = Array.isArray(keywordsResult.keywords) ? keywordsResult.keywords : [];
                if (helpersResult && helpersResult.ok) rec.helpers = Array.isArray(helpersResult.steps) ? helpersResult.steps : [];
                rec.metadataLoaded = true;
                populateHelperPresets();
            } finally {
                rec.metadataLoading = null;
            }
        })();
        return rec.metadataLoading;
    };

    const populateProjectSelect = () => {
        if (!ui.projectSelect) return;
        if (!isQaAccount(rec.account)) {
            ui.projectSelect.innerHTML = '<option value="">Local recorder</option>';
            rec.projectId = null;
            syncComponentName();
            return;
        }
        ui.projectSelect.innerHTML = '';
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = rec.projects.length ? 'Select project…' : 'No projects available';
        ui.projectSelect.appendChild(placeholder);
        rec.projects.forEach(project => {
            const option = document.createElement('option');
            option.value = String(project.id);
            option.textContent = project.name || `Project #${project.id}`;
            ui.projectSelect.appendChild(option);
        });
        if (!rec.projects.some(project => Number(project.id) === Number(rec.projectId))) {
            rec.projectId = rec.projects[0] ? Number(rec.projects[0].id) : null;
        }
        ui.projectSelect.value = rec.projectId ? String(rec.projectId) : '';
        syncComponentName();
    };

    const restoreDraft = async () => {
        let stored = {};
        try {
            stored = await chrome.storage.local.get(['recorderDrafts', 'qaSelectedProject']);
        } catch (_) {
            stored = {};
        }
        const draft = stored && stored.recorderDrafts;
        const savedProjectId = Number(stored && stored.qaSelectedProject) || null;
        const qa = isQaAccount(rec.account);
        let restored = false;
        if (draft && typeof draft === 'object' && (!draft.accountEmail || draft.accountEmail === (rec.account && rec.account.email))) {
            ui.testName.value = String(draft.testName || '');
            if (ui.testName.value === 'Recorded test') ui.testName.value = 'Recorded script';
            ui.pageInput.value = qa ? String(draft.page || '') : '';
            ui.featureInput.value = qa ? String(draft.feature || '') : '';
            rec.steps = Array.isArray(draft.steps)
                ? draft.steps.map(normalizeLoadedStep).filter(Boolean)
                : [];
            rec.ingestedIds = new Set(rec.steps.map(step => step.rawId || step.id).filter(Boolean));
            rec.projectId = qa ? (Number(draft.projectId) || savedProjectId || null) : null;
            rec.componentId = qa ? (Number(draft.componentId) || null) : null;
            rec.reviewOnAdd = draft.reviewOnAdd === true;
            rec.showStepDetails = draft.showStepDetails === true;
            restored = true;
            clearSaveResult();
        }
        if (!restored) {
            rec.steps = [];
            rec.ingestedIds = new Set();
            ui.testName.value = 'Recorded script';
            ui.pageInput.value = '';
            ui.featureInput.value = '';
            rec.projectId = qa ? (savedProjectId || null) : null;
            rec.componentId = null;
            rec.reviewOnAdd = false;
            rec.showStepDetails = false;
            clearSaveResult();
            setSaveState('Draft not saved', 'unsaved');
        }
        if (ui.reviewOnAddToggle) ui.reviewOnAddToggle.checked = rec.reviewOnAdd === true;
        if (ui.showStepDetailsToggle) ui.showStepDetailsToggle.checked = rec.showStepDetails === true;
        if (!qa) rec.projectId = null;
        else if (!rec.projects.some(project => Number(project.id) === Number(rec.projectId))) {
            rec.projectId = rec.projects[0] ? Number(rec.projects[0].id) : null;
        }
        syncComponentName();
        rec.selectedId = null;
        ui.mainArea.classList.remove('editing');
        blurInspectorFocus();
        ui.inspector.setAttribute('aria-hidden', 'true');
    };

    const persistDraft = (immediate) => {
        clearTimeout(rec.draftTimer);
        if (!rec.account || !canUseRecorder(rec.account)) return;
        setSaveState('Saving draft…', 'unsaved');
        const write = async () => {
            if (!rec.account || !canUseRecorder(rec.account)) return;
            const payload = {
                accountEmail: rec.account.email || '',
                testName: ui.testName.value.trim(),
                projectId: rec.projectId,
                componentId: rec.componentId || null,
                componentName: derivedComponentName(),
                page: ui.pageInput.value.trim(),
                feature: ui.featureInput.value.trim(),
                reviewOnAdd: rec.reviewOnAdd === true,
                showStepDetails: rec.showStepDetails === true,
                steps: rec.steps,
                updatedAt: Date.now(),
            };
            try {
                await chrome.storage.local.set({ recorderDrafts: payload });
                setSaveState('Draft autosaved locally');
            } catch (_) {
                setSaveState('Could not save draft', 'error');
            }
        };
        if (immediate) write();
        else rec.draftTimer = setTimeout(write, 350);
    };

    const bootAccount = async () => {
        if (!rec.account || !canUseRecorder(rec.account)) return;
        if (rec.bootedKey === rec.accountKey && rec.metadataLoaded) return;
        if (rec.bootPromise) return rec.bootPromise;
        const token = ++rec.bootToken;
        rec.bootPromise = (async () => {
            try {
                await ensureMetadata();
                if (token !== rec.bootToken || !rec.account) return;
                await restoreDraft();
                if (token !== rec.bootToken || !rec.account) return;
                rec.bootedKey = rec.accountKey;
                populateProjectSelect();
                updateCatalogUi();
                updateTargetUi();
                renderSteps();
                updateStats();
                updateRecordUi();
                if (isQaAccount(rec.account) && rec.projectId) {
                    loadCatalog(rec.projectId);
                    scheduleExistsCheck();
                }
            } finally {
                rec.bootPromise = null;
            }
        })();
        return rec.bootPromise;
    };

    const syncAccount = account => {
        const usable = canUseRecorder(account);
        if (!usable) {
            resetWorkspaceState();
            rec.account = null;
            rec.accountKey = '';
            rec.workspaceActive = false;
            updateAccountBadge();
            syncDragMode();
            return;
        }
        const key = accountKeyFor(account);
        const changed = rec.accountKey !== key;
        rec.account = account;
        rec.accountKey = key;
        updateAccountBadge();
        if (changed) {
            resetReplayAllState();
            rec.bootedKey = '';
            rec.bootToken += 1;
            rec.bootPromise = null;
            rec.metadataLoaded = false;
            rec.metadataLoading = null;
            rec.projects = [];
            rec.projectId = null;
            rec.catalog = { pages: [], features: [] };
            rec.catalogProjectId = null;
            rec.catalogError = '';
            rec.keywords = [];
            rec.helpers = [];
            rec.steps = [];
            rec.selectedId = null;
            rec.ingestedIds = new Set();
            rec.componentId = null;
            rec.saving = false;
            rec.lastSaveResult = null;
            clearTimeout(rec.existsTimer);
            rec.exists = { exists: null, checking: false, error: '', seq: rec.exists.seq + 1 };
            clearSaveResult();
            ui.stepsScroll.innerHTML = '';
            closeDrawer();
        }
        if (rec.workspaceActive) bootAccount();
        syncDragMode();
    };

    const activate = () => {
        rec.workspaceActive = true;
        const account = sideBridge().getAccount ? sideBridge().getAccount() : rec.account;
        if (account) syncAccount(account);
        else if (rec.account) bootAccount();
        if (rec.metadataLoaded) {
            populateProjectSelect();
            updateCatalogUi();
            updateTargetUi();
            renderSteps();
            updateStats();
            updateRecordUi();
        }
        syncDragMode();
    };

    const deactivate = () => {
        rec.workspaceActive = false;
        if (rec.replayAll && rec.replayAll.running) rec.replayAll.cancel = true;
        if (rec.active) stopRecording();
        else persistDraft(true);
        syncDragMode();
    };

    let dragModePort = null;

    const closeDragModePort = () => {
        const port = dragModePort;
        dragModePort = null;
        if (!port) return;
        try { port.disconnect(); } catch (_) {}
    };

    const ensureDragModePort = () => {
        if (dragModePort) return;
        try {
            if (!chrome.runtime || typeof chrome.runtime.connect !== 'function') return;
            const port = chrome.runtime.connect({ name: 'recorder-drag-mode' });
            dragModePort = port;
            if (port && port.onDisconnect && typeof port.onDisconnect.addListener === 'function') {
                port.onDisconnect.addListener(() => {
                    if (dragModePort !== port) return;
                    dragModePort = null;
                    // Service worker restarted while the side panel is still open: re-arm pick mode.
                    setTimeout(() => {
                        if (rec.workspaceActive && canUseRecorder(rec.account) && !rec.active) syncDragMode();
                    }, 250);
                });
            }
        } catch (_) {
            dragModePort = null;
        }
    };

    const syncDragMode = async () => {
        const desired = !!(rec.workspaceActive && canUseRecorder(rec.account) && !rec.active);
        let tabId = 0;
        if (desired) {
            try {
                const tab = await getActiveTab();
                if (tab && tab.tabId && !blockedUrl(tab.url)) tabId = Number(tab.tabId) || 0;
            } catch (_) {
                tabId = 0;
            }
        }
        if (desired && tabId) ensureDragModePort();
        else closeDragModePort();
        await sendBg({ type: 'recorder:dragMode', enabled: desired && !!tabId, tabId: tabId || undefined });
    };

    const resetWorkspaceState = () => {
        if (rec.active && rec.tabId && recApi()) {
            try { recApi().stop(rec.tabId); } catch (_) {}
        }
        if (rec.pollTimer) clearInterval(rec.pollTimer);
        rec.pollTimer = null;
        rec.active = false;
        rec.paused = false;
        rec.tabId = null;
        rec.runId = 0;
        resetReplayAllState();
        rec.steps = [];
        rec.selectedId = null;
        rec.ingestedIds = new Set();
        rec.projects = [];
        rec.projectId = null;
        rec.componentId = null;
        rec.saving = false;
        rec.lastSaveResult = null;
        rec.catalog = { pages: [], features: [] };
        rec.catalogProjectId = null;
        rec.catalogError = '';
        rec.keywords = [];
        rec.helpers = [];
        rec.metadataLoaded = false;
        rec.metadataLoading = null;
        rec.bootedKey = '';
        rec.bootToken += 1;
        rec.bootPromise = null;
        clearTimeout(rec.existsTimer);
        clearTimeout(rec.draftTimer);
        rec.exists = { exists: null, checking: false, error: '', seq: rec.exists.seq + 1 };
        if (ui.stepsScroll) ui.stepsScroll.innerHTML = '';
        if (ui.projectSelect) ui.projectSelect.innerHTML = '<option value="">No project selected</option>';
        if (ui.componentName) ui.componentName.value = '';
        if (ui.pageInput) ui.pageInput.value = '';
        if (ui.featureInput) ui.featureInput.value = '';
        if (ui.testName) ui.testName.value = '';
        if (ui.catalogHint) ui.catalogHint.textContent = 'Select a project to load page / feature suggestions.';
        fillDatalist(ui.pageSuggestions, []);
        fillDatalist(ui.featureSuggestions, []);
        if (ui.warningBox) {
            ui.warningBox.innerHTML = '';
            ui.warningBox.hidden = true;
        }
        if (ui.existsBadge) {
            ui.existsBadge.className = 'rec-badge';
            ui.existsBadge.textContent = 'Duplicate check idle';
        }
        clearSaveResult();
        if (ui.saveComponentBtn) ui.saveComponentBtn.disabled = true;
        closeDrawer();
        updateStats();
        updateRecordUi();
    };

    const updateRecordUi = () => {
        if (!ui.stateBadge) return;
        const replayAllRunning = isReplayAllRunning();
        let cls = 'rec-badge rec-idle';
        if (rec.active && rec.paused) cls = 'rec-badge rec-gold rec-paused';
        else if (rec.active) cls = 'rec-badge rec-red';
        ui.stateBadge.className = cls;
        ui.stateLabel.textContent = rec.active ? (rec.paused ? 'Paused' : 'Recording') : 'Idle';
        ui.recordToggleBtn.textContent = rec.active ? '■ Stop' : '● Start recording';
        ui.recordToggleBtn.disabled = replayAllRunning;
        if (ui.scanPageBtn) ui.scanPageBtn.disabled = !!rec.active || replayAllRunning;
        ui.pauseBtn.disabled = !rec.active || replayAllRunning;
        ui.pauseBtn.textContent = rec.paused ? '▶ Resume' : '⏸ Pause';
    };

    const updateStepMoveUi = () => {
        const index = rec.steps.findIndex(step => step.id === rec.selectedId);
        const locked = isReplayAllRunning() || index < 0;
        const upDisabled = locked || index <= 0;
        const downDisabled = locked || index >= rec.steps.length - 1;
        if (ui.moveUpBtn) ui.moveUpBtn.disabled = upDisabled;
        if (ui.moveDownBtn) ui.moveDownBtn.disabled = downDisabled;
        if (ui.inspMoveUpBtn) ui.inspMoveUpBtn.disabled = upDisabled;
        if (ui.inspMoveDownBtn) ui.inspMoveDownBtn.disabled = downDisabled;
    };

    const updateReplayAllUi = () => {
        if (ui.replayAllBtn) {
            const state = rec.replayAll || {};
            const running = state.running === true;
            ui.replayAllBtn.classList.toggle('rec-danger', running);
            ui.replayAllBtn.classList.toggle('rec-play', !running);
            ui.replayAllBtn.textContent = running
                ? (state.cancel ? 'Stopping…' : '■ Stop replay')
                : '▶ Replay all';
            ui.replayAllBtn.disabled = running ? state.cancel === true : rec.steps.length === 0;
        }
        if (ui.clearStepsBtn) ui.clearStepsBtn.disabled = isReplayAllRunning();
        if (ui.addStepBtn) ui.addStepBtn.disabled = isReplayAllRunning();
        updateStepMoveUi();
        updateRecordUi();
    };

    const buildChip = (className, text) => {
        const chip = document.createElement('span');
        chip.className = `rec-chip ${className}`;
        chip.title = String(text || '');
        chip.textContent = String(text || '');
        return chip;
    };

    const buildStepRow = (step, index) => {
        const showDetails = rec.showStepDetails === true;
        const replayAllRunning = isReplayAllRunning();
        const isReplayingStep = replayAllRunning && rec.replayAll && rec.replayAll.currentId === step.id;
        const row = document.createElement('div');
        row.className = `rec-step-row${rec.selectedId === step.id ? ' selected' : ''}${showDetails ? '' : ' rec-slim'}${isReplayingStep ? ' replaying' : ''}`;
        row.dataset.stepId = step.id;
        const grade = locatorGradeForStep(step);
        if (!showDetails && String(step.xpath || '').trim()) {
            if (grade.fallback || grade.score < 45) row.classList.add('rec-loc-bad');
            else if (grade.weak) row.classList.add('rec-loc-weak');
            row.title = `${step.description || 'Step'} · ${locatorSummaryText(step)}`;
        }

        const num = document.createElement('div');
        num.className = 'rec-step-num';
        num.textContent = String(index + 1);

        const main = document.createElement('div');
        main.className = 'rec-step-main';

        const desc = document.createElement('div');
        desc.className = 'rec-step-desc';
        desc.textContent = step.description || '(no description)';
        main.appendChild(desc);

        if (showDetails) {
            const meta = document.createElement('div');
            meta.className = 'rec-step-meta';
            meta.appendChild(buildChip('rec-key', step.keywordName || step.rawAction || 'step'));
            if (step.value) meta.appendChild(buildChip('rec-value', valueForDisplay(step)));
            if (Array.isArray(step.before_step) && step.before_step.length) {
                meta.appendChild(buildChip('rec-ctx', `before: ${shortText(step.before_step[0], 34)}`));
            }
            if (Array.isArray(step.after_step) && step.after_step.length) {
                meta.appendChild(buildChip('rec-ctx', `after: ${shortText(step.after_step[0], 34)}`));
            }
            if (step.xpath) meta.appendChild(buildChip('rec-loc', step.xpath));
            if (String(step.xpath || '').trim()) {
                let scoreText = grade.score ? `${grade.grade} ${grade.score}` : grade.grade;
                if (grade.fallback) scoreText = grade.score ? `${grade.grade} ${grade.score} · fallback` : 'No score · fallback';
                else if (grade.editedUnverified) scoreText += ' · verify';
                else if (grade.matches > 1) scoreText += ` · ${grade.matches} matches`;
                const scoreChip = buildChip(`rec-score-chip ${grade.level}`, scoreText);
                scoreChip.title = `${locatorSummaryText(step)} · ${typeLabel(step.locatorType || step.locatorKind || locatorKindFor(step.xpath))}`;
                meta.appendChild(scoreChip);
            }
            if (Array.isArray(step.recorderErrors) && step.recorderErrors.length) {
                meta.appendChild(buildChip('rec-err', `${step.recorderErrors.length} issue${step.recorderErrors.length === 1 ? '' : 's'}`));
            }
            main.appendChild(meta);
        }

        const right = document.createElement('div');
        right.className = 'rec-step-right';

        const status = step.recorderStatus || 'ready';
        const pill = document.createElement('span');
        pill.className = `rec-status-pill ${status === 'ok' ? 'rec-ok' : status === 'needs' ? 'rec-needs' : 'rec-ready'}`;
        pill.textContent = status === 'ok' ? '✓ Verified' : status === 'needs' ? 'Needs replay' : 'Ready';
        right.appendChild(pill);

        const thumb = document.createElement('div');
        thumb.className = `rec-thumb${status === 'ok' ? ' rec-thumb-ok' : ''}`;
        right.appendChild(thumb);

        const replay = document.createElement('button');
        replay.type = 'button';
        replay.className = 'rec-replay-btn';
        replay.title = 'Replay this step';
        replay.textContent = '▶';
        replay.disabled = replayAllRunning;
        replay.addEventListener('click', event => {
            event.stopPropagation();
            selectStep(step.id);
            replayStep(step);
        });
        right.appendChild(replay);

        const actions = document.createElement('div');
        actions.className = 'rec-row-actions';

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'rec-row-btn rec-row-remove';
        remove.title = 'Remove step';
        remove.setAttribute('aria-label', 'Remove step');
        remove.textContent = '✕';
        remove.disabled = replayAllRunning;
        remove.addEventListener('click', event => {
            event.stopPropagation();
            removeStep(step.id);
        });
        actions.appendChild(remove);

        right.appendChild(actions);

        row.append(num, main, right);
        row.addEventListener('click', () => selectStep(step.id));
        return row;
    };

    const moveStep = (id, delta) => {
        if (isReplayAllRunning()) return;
        const index = rec.steps.findIndex(step => step.id === id);
        if (index < 0) return;
        const next = index + delta;
        if (next < 0 || next >= rec.steps.length) return;
        const list = rec.steps.slice();
        const moved = list.splice(index, 1)[0];
        list.splice(next, 0, moved);
        rec.steps = list;
        renderSteps();
        updateStats();
        persistDraft();
        if (rec.selectedId) {
            const step = selectedStep();
            if (step) renderInspector(step);
        }
    };

    const moveSelectedStep = delta => {
        if (isReplayAllRunning() || !rec.selectedId) return;
        moveStep(rec.selectedId, delta);
    };

    const removeStep = id => {
        if (isReplayAllRunning()) return;
        const index = rec.steps.findIndex(step => step.id === id);
        if (index < 0) return;
        rec.steps.splice(index, 1);
        if (rec.selectedId === id) closeDrawer({ clearSelection: true });
        else renderSteps();
        updateTargetUi();
        updateStats();
        persistDraft(true);
    };

    const appendAddStepButton = () => {
        if (!ui.stepsScroll) return;
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'rec-add-step-block';
        add.textContent = '＋ Add step manually';
        add.addEventListener('click', () => addManualStep());
        ui.stepsScroll.appendChild(add);
    };

    // ---------- drag an element from the page to add a step ----------

    let dropInsertIndex = null;

    const clearDropMarks = () => {
        if (ui.stepsScroll) {
            ui.stepsScroll.classList.remove('rec-drop-over', 'rec-drop-end');
            Array.from(ui.stepsScroll.querySelectorAll('.rec-step-row.rec-drop-before')).forEach(row => row.classList.remove('rec-drop-before'));
        }
        dropInsertIndex = null;
    };

    const resolveDropIndex = clientY => {
        if (!ui.stepsScroll) return rec.steps.length;
        const rows = Array.from(ui.stepsScroll.querySelectorAll('.rec-step-row'));
        for (let i = 0; i < rows.length; i += 1) {
            const rect = rows[i].getBoundingClientRect();
            if (clientY < rect.top + rect.height / 2) {
                const index = rec.steps.findIndex(step => step.id === rows[i].dataset.stepId);
                return index >= 0 ? index : rec.steps.length;
            }
        }
        return rec.steps.length;
    };

    const paintDropTarget = clientY => {
        if (!ui.stepsScroll) return;
        clearDropMarks();
        const index = resolveDropIndex(clientY);
        ui.stepsScroll.classList.add('rec-drop-over');
        dropInsertIndex = index;
        if (index >= rec.steps.length) {
            ui.stepsScroll.classList.add('rec-drop-end');
            return;
        }
        const step = rec.steps[index];
        const row = step
            ? Array.from(ui.stepsScroll.querySelectorAll('.rec-step-row')).find(item => item.dataset.stepId === step.id)
            : null;
        if (row) row.classList.add('rec-drop-before');
    };

    const insertDroppedStep = async (raw, insertIndex, description, note) => {
        if (!canUseRecorder(rec.account)) return;
        await ensureMetadata().catch(() => {});
        const map = mapper();
        if (!map || typeof map.mapRawActionToStep !== 'function') {
            showReplayBanner(false, 'Recorder mapper is unavailable.');
            return;
        }
        const mapped = map.mapRawActionToStep(raw, catalogs());
        const step = mapped && mapped.step ? mapped.step : null;
        if (!step) {
            showReplayBanner(false, 'Could not build a step from the dropped element.');
            return;
        }
        if (description) step.description = String(description).slice(0, 255);
        step.rawId = raw.id;
        step.locatorFallback = raw.locatorFallback === true || locatorFallbackOf(step);
        applyValidation(step);
        step.recorderStatus = Array.isArray(step.recorderErrors) && step.recorderErrors.length
            ? 'needs'
            : step.locatorFallback ? 'needs' : 'ready';
        const index = Math.min(Math.max(0, Number.isInteger(insertIndex) ? insertIndex : rec.steps.length), rec.steps.length);
        rec.steps.splice(index, 0, step);
        rec.ingestedIds.add(step.id);
        renderSteps();
        updateTargetUi();
        updateStats();
        selectStep(step.id);
        persistDraft();
        const summary = locatorSummaryText(step);
        const weak = locatorGradeForStep(step).weak;
        if (step.locatorFallback) {
            showReplayBanner(false, `${note || 'Added step'} · ${step.description} · LOCATOR FALLBACK — ${summary}`);
        } else {
            showReplayBanner(true, `${note || 'Added step'} · ${step.description} · ${summary}`);
        }
        requestAnimationFrame(() => {
            // Keep the inspector at the top (description/action/keyword/value fields) for normal
            // steps; only scroll to the locator card when it actually needs attention.
            if (!weak) return;
            rec.expandedSection = 'locator';
            applyInspectorAccordion();
            if (ui.primaryLocatorBox) {
                try { ui.primaryLocatorBox.scrollIntoView({ block: 'nearest' }); } catch (_) {}
                ui.primaryLocatorBox.classList.remove('rec-attention');
                void ui.primaryLocatorBox.offsetWidth;
                ui.primaryLocatorBox.classList.add('rec-attention');
                setTimeout(() => {
                    try { ui.primaryLocatorBox.classList.remove('rec-attention'); } catch (_) {}
                }, 1600);
            }
            if (ui.primaryLocatorInput) {
                try { ui.primaryLocatorInput.focus({ preventScroll: true }); } catch (_) {}
            }
            if (step.locatorFallback) {
                setLocatorFeedback('Locator generator fallback — verify or edit the locator before saving.', 'bad');
            } else {
                setLocatorFeedback('Review this locator before saving.', 'bad');
            }
        });
    };

    let pendingLocatorReview = null;

    const closeLocatorReview = () => {
        pendingLocatorReview = null;
        if (ui.reviewOverlay) ui.reviewOverlay.hidden = true;
    };

    const reviewCandidatesForRaw = raw => {
        const source = raw || {};
        const list = [];
        const seen = new Set();
        const add = (selector, type, score, unique, matchCount, reason, fallback, stability) => {
            const text = String(selector || '').trim();
            if (!text || seen.has(text)) return;
            seen.add(text);
            const numericScore = Number(score) || 0;
            list.push({
                selector: text,
                type: String(type || locatorKindFor(text)),
                score: numericScore || stepScore({ xpath: text, locatorScore: 0 }),
                stability: String(stability || ''),
                unique: unique === true || Number(matchCount) === 1,
                matchCount: Number(matchCount) || 0,
                reason: String(reason || ''),
                fallback: fallback === true,
            });
        };
        add(source.locator, source.locatorType || source.locatorKind, source.locatorScore,
            source.locatorUnique, source.locatorMatchCount, source.locatorReason,
            source.locatorFallback === true || /fallback/i.test(String(source.locatorReason || '')),
            source.locatorStability);
        (source.alternatives || []).forEach(alt => {
            if (!alt || !alt.selector) return;
            add(alt.selector, alt.type, alt.score, alt.unique, alt.matchCount, alt.reason, alt.fallback === true, alt.stability);
        });
        return list;
    };

    const openLocatorReview = request => {
        const raw = request && request.raw;
        if (!raw) return;
        const candidates = reviewCandidatesForRaw(raw);
        if (!candidates.length) {
            insertDroppedStep(raw, request.insertIndex, request.description, request.note);
            return;
        }
        pendingLocatorReview = {
            raw,
            insertIndex: request.insertIndex,
            description: request.description,
            note: request.note,
            candidates,
        };
        if (ui.reviewDesc) {
            const fallback = candidates[0].fallback;
            const altNote = candidates.length > 1
                ? `${candidates.length} suggestions; top score is preselected.`
                : 'No alternatives found.';
            ui.reviewDesc.textContent = `${request.description || 'Step'} · ${fallback ? 'Locator generator fallback — review carefully.' : 'Pick the locator to attach.'} ${altNote}`;
        }
        if (ui.reviewList) {
            ui.reviewList.innerHTML = '';
            candidates.forEach((item, index) => {
                const label = document.createElement('label');
                label.className = `rec-review-option${index === 0 ? ' selected' : ''}`;
                const radio = document.createElement('input');
                radio.type = 'radio';
                radio.name = 'recLocatorReviewChoice';
                radio.value = String(index);
                radio.checked = index === 0;
                radio.addEventListener('change', () => {
                    Array.from(ui.reviewList.querySelectorAll('.rec-review-option')).forEach(el => {
                        el.classList.toggle('selected', el === label);
                    });
                });
                const body = document.createElement('div');
                const code = document.createElement('div');
                code.className = 'rec-alt-code';
                code.textContent = item.selector;
                const meta = document.createElement('div');
                meta.className = 'rec-alt-meta';
                const type = document.createElement('span');
                type.textContent = typeLabel(item.type);
                const score = document.createElement('span');
                score.textContent = item.score ? `${item.score}/100 · ${scoreLabel(item.score)}` : 'No score';
                const matches = document.createElement('span');
                matches.textContent = item.fallback
                    ? 'fallback'
                    : item.matchCount > 1 ? `${item.matchCount} matches` : (item.unique ? 'unique' : 'not verified');
                meta.append(type, score, matches);
                body.append(code, meta);
                label.append(radio, body);
                ui.reviewList.appendChild(label);
            });
        }
        if (ui.reviewOverlay) ui.reviewOverlay.hidden = false;
        if (ui.reviewAddBtn) {
            try { ui.reviewAddBtn.focus(); } catch (_) {}
        }
    };

    const confirmLocatorReview = () => {
        const pending = pendingLocatorReview;
        if (!pending) return;
        const selected = ui.reviewList
            ? ui.reviewList.querySelector('input[name="recLocatorReviewChoice"]:checked')
            : null;
        const idx = selected ? Number(selected.value) : 0;
        const chosen = pending.candidates[Math.max(0, Math.min(idx, pending.candidates.length - 1))];
        const raw = pending.raw;
        if (chosen && chosen.selector && chosen.selector !== String(raw.locator || '').trim()) {
            const old = {
                selector: String(raw.locator || '').trim(),
                type: raw.locatorType || raw.locatorKind || locatorKindFor(raw.locator),
                score: Number(raw.locatorScore) || 0,
                unique: raw.locatorUnique === true,
                matchCount: Number(raw.locatorMatchCount) || 0,
                reason: raw.locatorReason || 'previous locator',
                fallback: raw.locatorFallback === true,
                stability: raw.locatorStability || '',
            };
            raw.locator = chosen.selector;
            raw.locatorKind = locatorKindFor(chosen.selector);
            raw.locatorType = chosen.type;
            raw.locatorScore = chosen.score;
            raw.locatorStability = chosen.stability || '';
            raw.locatorUnique = chosen.unique;
            raw.locatorMatchCount = chosen.matchCount;
            raw.locatorReason = chosen.reason || 'selected before add';
            raw.locatorFallback = chosen.fallback === true;
            const alternatives = pending.candidates
                .filter((item, index) => index !== idx)
                .map(item => ({
                    selector: item.selector,
                    type: item.type,
                    score: item.score,
                    stability: item.stability,
                    unique: item.unique,
                    matchCount: item.matchCount,
                    reason: item.reason,
                    fallback: item.fallback,
                }));
            if (old.selector && !alternatives.some(item => item.selector === old.selector)) alternatives.unshift(old);
            raw.alternatives = alternatives;
        }
        const { insertIndex, description, note } = pending;
        closeLocatorReview();
        insertDroppedStep(raw, insertIndex, description, note);
    };

    const queueStepFromPage = async (raw, insertIndex, description, note) => {
        if (!raw) return;
        const fallback = raw.locatorFallback === true || /fallback/i.test(String(raw.locatorReason || ''));
        if (rec.reviewOnAdd || fallback) {
            openLocatorReview({ raw, insertIndex, description, note });
            return;
        }
        await insertDroppedStep(raw, insertIndex, description, note);
    };

    // ---------- page scanner auto-add ----------

    const scanOptionState = () => ({
        includeLinks: !!(ui.scanIncludeLinks && ui.scanIncludeLinks.checked),
        formsOnly: !!(ui.scanFormsOnly && ui.scanFormsOnly.checked),
        skipExisting: !ui.scanSkipExisting || ui.scanSkipExisting.checked,
    });

    const closeScanModal = () => {
        if (ui.scanModal) ui.scanModal.hidden = true;
    };

    const updateScanSummaryText = () => {
        if (!ui.scanSummary) return;
        const selectedCount = rec.scanVisibleIndices.filter(idx => rec.scanSelection.has(idx)).length;
        const skippedCount = rec.scanCandidates.length - rec.scanVisibleIndices.length;
        ui.scanSummary.textContent = rec.scanCandidates.length
            ? `Found ${rec.scanVisibleIndices.length} interactable${rec.scanVisibleIndices.length === 1 ? '' : 's'} · ${selectedCount} selected${skippedCount > 0 ? ` · ${skippedCount} skipped` : ''}.`
            : 'No interactable elements found. Try Include links or turn off Forms only.';
    };

    const updateScanAddButton = () => {
        if (!ui.scanAddBtn) return;
        const selectedCount = rec.scanVisibleIndices.filter(idx => rec.scanSelection.has(idx)).length;
        ui.scanAddBtn.disabled = selectedCount === 0;
        ui.scanAddBtn.textContent = selectedCount
            ? `Add ${selectedCount} step${selectedCount === 1 ? '' : 's'}`
            : 'Add selected';
    };

    const renderScanModal = () => {
        if (!ui.scanList) return;
        const opts = scanOptionState();
        const existing = new Set(rec.steps.map(step => String(step.xpath || '').trim()).filter(Boolean));
        const visible = [];
        rec.scanCandidates.forEach((candidate, index) => {
            if (!candidate || !candidate.metadata || !candidate.plan) return;
            const locator = String(candidate.metadata.locator || '').trim();
            if (!locator) return;
            if (opts.skipExisting && existing.has(locator)) return;
            visible.push({ candidate, index });
        });
        const clipped = visible.slice(0, 50);
        rec.scanVisibleIndices = clipped.map(item => item.index);
        updateScanSummaryText();
        ui.scanList.innerHTML = '';
        if (!clipped.length) {
            const empty = document.createElement('div');
            empty.className = 'rec-scan-empty';
            empty.textContent = rec.scanCandidates.length
                ? 'All detected elements are already added. Uncheck “Skip steps already added” to add duplicates.'
                : 'No interactable elements found on this page/frame.';
            ui.scanList.appendChild(empty);
            updateScanAddButton();
            return;
        }
        clipped.forEach(item => {
            const candidate = item.candidate;
            const plan = candidate.plan || {};
            const metadata = candidate.metadata || {};
            const row = document.createElement('label');
            row.className = `rec-review-option rec-scan-row${rec.scanSelection.has(item.index) ? ' selected' : ''}`;
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.checked = rec.scanSelection.has(item.index);
            check.addEventListener('change', () => {
                if (check.checked) rec.scanSelection.add(item.index);
                else rec.scanSelection.delete(item.index);
                row.classList.toggle('selected', check.checked);
                updateScanSummaryText();
                updateScanAddButton();
            });
            const main = document.createElement('div');
            main.className = 'rec-scan-main';
            const desc = document.createElement('div');
            desc.className = 'rec-scan-desc';
            desc.textContent = plan.description || plan.kind || 'Step';
            const loc = document.createElement('div');
            loc.className = 'rec-scan-loc';
            loc.textContent = String(metadata.locator || '');
            const meta = document.createElement('div');
            meta.className = 'rec-scan-meta';
            const score = Number(metadata.locatorScore) || 0;
            const fallback = metadata.locatorFallback === true || /fallback/i.test(String(metadata.locatorReason || ''));
            const scoreSpan = document.createElement('span');
            scoreSpan.textContent = [
                fallback ? 'Fallback' : '',
                score ? `${score} · ${scoreLabel(score)}` : 'No score',
            ].filter(Boolean).join(' · ');
            if (fallback) scoreSpan.style.color = 'var(--rec-red)';
            const unique = metadata.locatorUnique === true || Number(metadata.locatorMatchCount) === 1;
            const matchSpan = document.createElement('span');
            matchSpan.textContent = fallback
                ? 'fallback'
                : Number(metadata.locatorMatchCount) > 1
                    ? `${metadata.locatorMatchCount} matches`
                    : unique ? 'unique' : 'not verified';
            const kindSpan = document.createElement('span');
            kindSpan.textContent = plan.kind || plan.action || 'element';
            meta.append(kindSpan, scoreSpan, matchSpan);
            const altCount = Array.isArray(metadata.alternatives)
                ? metadata.alternatives.filter(alt => alt && alt.selector).length
                : 0;
            if (altCount) {
                const altSpan = document.createElement('span');
                altSpan.textContent = `${altCount} alt${altCount === 1 ? '' : 's'}`;
                meta.appendChild(altSpan);
            }
            const iframeDepth = Array.isArray(metadata.iframeChain) ? metadata.iframeChain.length : 0;
            const shadowDepth = Array.isArray(metadata.shadowChain) ? metadata.shadowChain.length : 0;
            if (iframeDepth) {
                const ctx = document.createElement('span');
                ctx.className = 'rec-scan-ctx';
                ctx.textContent = `iframe depth ${iframeDepth}`;
                meta.appendChild(ctx);
            }
            if (shadowDepth) {
                const ctx = document.createElement('span');
                ctx.className = 'rec-scan-ctx';
                ctx.textContent = `shadow depth ${shadowDepth}`;
                meta.appendChild(ctx);
            }
            main.append(desc, loc, meta);
            const valueBits = [];
            if (plan.kind === 'password') valueBits.push('value: (blank — password not captured)');
            else if (plan.action === 'select') valueBits.push(plan.selectText ? `option: ${shortText(plan.selectText, 60)}` : 'option: (not selected)');
            else if (plan.action === 'type' && plan.value) valueBits.push(`value: ${shortText(plan.value, 70)}`);
            else if (plan.checked === true && ['checkbox', 'radio', 'switch', 'toggle'].indexOf(plan.kind) >= 0) valueBits.push('currently checked');
            if (valueBits.length) {
                const val = document.createElement('div');
                val.className = 'rec-scan-value';
                val.textContent = valueBits.join(' · ');
                main.appendChild(val);
            }
            row.append(check, main);
            ui.scanList.appendChild(row);
        });
        updateScanAddButton();
    };

    const runPageScan = async () => {
        if (isReplayAllRunning()) return;
        if (!canUseRecorder(rec.account)) {
            showReplayBanner(false, 'Sign in with a Business or QA FastTrack client account to scan the page.');
            return;
        }
        if (rec.active) {
            showReplayBanner(false, 'Stop recording before scanning the page.');
            return;
        }
        const tab = await getActiveTab();
        if (!tab || !tab.tabId || blockedUrl(tab.url)) {
            showReplayBanner(false, 'Open a normal website tab first.');
            return;
        }
        const opts = scanOptionState();
        if (ui.scanPageBtn) {
            ui.scanPageBtn.disabled = true;
            ui.scanPageBtn.textContent = 'Scanning…';
        }
        try {
            const result = await sendBg({
                type: 'recorder:scanPage',
                tabId: Number(tab.tabId),
                options: { max: 100, includeLinks: opts.includeLinks, formsOnly: opts.formsOnly },
            });
            if (!result || !result.ok) {
                showReplayBanner(false, (result && result.error) || 'Page scan failed.');
                return;
            }
            const candidates = Array.isArray(result.candidates) ? result.candidates : [];
            rec.scanCandidates = candidates;
            rec.scanSelection = new Set(candidates.map((_, index) => index));
            renderScanModal();
            if (ui.scanModal) ui.scanModal.hidden = false;
            if (!candidates.length) showReplayBanner(false, 'No interactable elements found on the page.');
        } finally {
            if (ui.scanPageBtn) {
                ui.scanPageBtn.disabled = !!rec.active;
                ui.scanPageBtn.textContent = '▤ Scan page';
            }
        }
    };

    const insertScannedSteps = async (selectedCandidates, allowDuplicates) => {
        if (!canUseRecorder(rec.account) || !selectedCandidates.length) return;
        await ensureMetadata().catch(() => {});
        const map = mapper();
        const lib = dropLib();
        if (!map || !lib) {
            showReplayBanner(false, 'Recorder mapper is unavailable.');
            return;
        }
        const existing = new Set(rec.steps.map(step => String(step.xpath || '').trim()).filter(Boolean));
        let added = 0;
        let weakCount = 0;
        selectedCandidates.forEach(candidate => {
            if (!candidate || !candidate.metadata || !candidate.plan) return;
            const locator = String(candidate.metadata.locator || '').trim();
            if (!locator) return;
            if (!allowDuplicates && existing.has(locator)) return;
            let built = null;
            try { built = lib.buildElementDropRaw(candidate.metadata); } catch (_) { built = null; }
            if (!built || !built.raw) {
                const plan = candidate.plan || {};
                built = {
                    raw: {
                        id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                        action: plan.action || 'click',
                        locator,
                        locatorKind: candidate.metadata.locatorKind || '',
                        locatorScore: Number(candidate.metadata.locatorScore) || 0,
                        locatorUnique: candidate.metadata.locatorUnique === true,
                        locatorMatchCount: Number(candidate.metadata.locatorMatchCount) || 0,
                        locatorType: candidate.metadata.locatorType || '',
                        locatorReason: candidate.metadata.locatorReason || 'scanned from page',
                        locatorFallback: candidate.metadata.locatorFallback === true,
                        iframeChain: candidate.metadata.iframeChain || [],
                        shadowChain: candidate.metadata.shadowChain || [],
                        alternatives: candidate.metadata.alternatives || [],
                        target: candidate.metadata.target || {},
                        element: candidate.metadata.element || {},
                        url: candidate.metadata.url || '',
                        title: candidate.metadata.title || '',
                        timestamp: Date.now(),
                        source: 'scan',
                        description: plan.description || 'Step',
                    },
                    inferred: { description: plan.description || 'Step' },
                };
            }
            const raw = built.raw;
            const plan = candidate.plan || {};
            raw.action = plan.action || raw.action;
            raw.locatorFallback = candidate.metadata.locatorFallback === true;
            raw.source = 'scan';
            raw.description = plan.description || raw.description || '';
            if (raw.action === 'select') {
                raw.value = '';
                raw.selectText = plan.selectText || '';
            } else if (raw.action === 'type') {
                raw.value = plan.value == null ? '' : String(plan.value);
            } else {
                raw.value = '';
            }
            const mapped = map.mapRawActionToStep(raw, catalogs());
            const step = mapped && mapped.step ? mapped.step : null;
            if (!step) return;
            if (plan.description) step.description = String(plan.description).slice(0, 255);
            step.rawId = raw.id;
            step.locatorFallback = raw.locatorFallback === true || locatorFallbackOf(step);
            applyValidation(step);
            step.recorderStatus = Array.isArray(step.recorderErrors) && step.recorderErrors.length
                ? 'needs'
                : step.locatorFallback ? 'needs' : 'ready';
            rec.steps.push(step);
            rec.ingestedIds.add(step.id);
            existing.add(locator);
            added += 1;
            if (locatorGradeForStep(step).weak) weakCount += 1;
        });
        if (!added) {
            showReplayBanner(false, 'No new steps added from the page scan.');
            return;
        }
        renderSteps();
        updateTargetUi();
        updateStats();
        persistDraft();
        showReplayBanner(true, `Added ${added} step${added === 1 ? '' : 's'} from page scan${weakCount ? ` · ${weakCount} need locator review` : ''}. Click a row to edit.`);
    };

    const confirmScanAdd = async () => {
        const opts = scanOptionState();
        const selected = rec.scanVisibleIndices
            .filter(idx => rec.scanSelection.has(idx))
            .map(idx => rec.scanCandidates[idx])
            .filter(Boolean);
        if (!selected.length) return;
        closeScanModal();
        await insertScannedSteps(selected, !opts.skipExisting);
    };

    const selectAllScan = () => {
        rec.scanSelection = new Set(rec.scanCandidates.map((_, index) => index));
        renderScanModal();
    };

    const selectNoneScan = () => {
        rec.scanSelection = new Set();
        renderScanModal();
    };

    const pickedTokens = new Set();

    const handleElementPicked = async metadata => {
        if (!canUseRecorder(rec.account) || !metadata) return;
        const token = String(metadata.token || '').trim();
        if (token) {
            if (pickedTokens.has(token)) return;
            if (pickedTokens.size > 200) pickedTokens.clear();
            pickedTokens.add(token);
        }
        const lib = dropLib();
        if (!lib) return;
        let built = null;
        try { built = lib.buildElementDropRaw(metadata); } catch (_) { built = null; }
        if (!built || !built.raw) return;
        await queueStepFromPage(built.raw, rec.steps.length, built.inferred && built.inferred.description, 'Added from page');
    };

    const handleStepsDragOver = event => {
        if (!canUseRecorder(rec.account)) return;
        if (!event.dataTransfer) return;
        event.preventDefault();
        try { event.dataTransfer.dropEffect = 'copy'; } catch (_) {}
        paintDropTarget(event.clientY);
    };

    const handleStepsDragLeave = event => {
        if (!ui.stepsScroll) return;
        const rect = ui.stepsScroll.getBoundingClientRect();
        const outside = event.clientX <= rect.left || event.clientX >= rect.right || event.clientY <= rect.top || event.clientY >= rect.bottom;
        if (outside) clearDropMarks();
    };

    const handleStepsDrop = async event => {
        event.preventDefault();
        const insertIndex = dropInsertIndex == null ? rec.steps.length : dropInsertIndex;
        clearDropMarks();
        if (!canUseRecorder(rec.account)) return;
        const dt = event.dataTransfer;
        const lib = dropLib();
        if (!dt || !lib) return;
        let text = '';
        let html = '';
        let uriList = '';
        try {
            text = dt.getData('text/plain') || '';
            html = dt.getData('text/html') || '';
            uriList = dt.getData('text/uri-list') || '';
        } catch (_) {}
        const token = lib.parseDropToken(text);
        if (token) {
            let response = null;
            for (let attempt = 0; attempt < 5 && !(response && response.ok); attempt += 1) {
                response = await sendBg({ type: 'recorder:takeDragElement', token });
                if (!response || !response.ok) await sleep(140);
            }
            if (!response || !response.ok) {
                showReplayBanner(false, (response && response.error) || 'Could not read the dragged element. Try again.');
                return;
            }
            let built = null;
            try { built = lib.buildElementDropRaw(response.metadata); } catch (_) { built = null; }
            if (!built || !built.raw) {
                showReplayBanner(false, 'Dragged element has no usable locator.');
                return;
            }
            await queueStepFromPage(built.raw, insertIndex, built.inferred && built.inferred.description, 'Added from page');
            return;
        }
        let fallback = null;
        try { fallback = lib.buildFallbackDropRaw({ text, html, uriList }); } catch (_) { fallback = null; }
        if (!fallback || !fallback.raw) {
            showReplayBanner(false, 'Drop a page element using the cyan grip, or drop text, a link or an image.');
            return;
        }
        await queueStepFromPage(fallback.raw, insertIndex, fallback.inferred && fallback.inferred.description, 'Added from dropped text');
    };

    const renderSteps = () => {
        if (!ui.stepsScroll) return;
        ui.stepsScroll.classList.toggle('rec-slim-rows', rec.showStepDetails !== true);
        ui.stepsScroll.innerHTML = '';
        if (!rec.steps.length) {
            const empty = document.createElement('div');
            empty.className = 'rec-empty';
            const strong = document.createElement('strong');
            strong.textContent = 'No steps recorded yet.';
            const span = document.createElement('span');
            span.textContent = 'Start recording and interact with the page, add a manual step, or hover a page element and drag it here (or double-click it) to add a step.';
            empty.append(strong, span);
            ui.stepsScroll.appendChild(empty);
            appendAddStepButton();
            return;
        }
        const query = String(ui.stepSearch.value || '').trim().toLowerCase();
        const visible = rec.steps.filter(step => {
            if (!query) return true;
            const haystack = [
                step.description,
                step.keywordName,
                step.xpath,
                step.value,
                ...(step.before_step || []),
                ...(step.after_step || []),
            ].join(' ').toLowerCase();
            return haystack.includes(query);
        });
        if (!visible.length) {
            const empty = document.createElement('div');
            empty.className = 'rec-empty';
            const strong = document.createElement('strong');
            strong.textContent = 'No steps match this filter.';
            const span = document.createElement('span');
            span.textContent = 'Clear the filter to see all recorded steps.';
            empty.append(strong, span);
            ui.stepsScroll.appendChild(empty);
            return;
        }
        visible.forEach(step => {
            const index = rec.steps.findIndex(item => item.id === step.id);
            ui.stepsScroll.appendChild(buildStepRow(step, index >= 0 ? index : 0));
        });
        appendAddStepButton();
    };

    const refreshStepRow = step => {
        if (!ui.stepsScroll) return;
        const row = Array.from(ui.stepsScroll.querySelectorAll('.rec-step-row')).find(item => item.dataset.stepId === step.id);
        if (!row) {
            renderSteps();
            return;
        }
        const index = rec.steps.findIndex(item => item.id === step.id);
        row.replaceWith(buildStepRow(step, index >= 0 ? index : 0));
    };

    const updateStats = () => {
        const total = rec.steps.length;
        const verified = rec.steps.filter(step => step.recorderStatus === 'ok').length;
        const needs = rec.steps.filter(step => step.recorderStatus === 'needs').length;
        const scores = rec.steps.map(stepScore).filter(score => score > 0);
        const avg = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
        if (ui.stepCount) ui.stepCount.textContent = String(total);
        if (ui.verifiedCount) ui.verifiedCount.textContent = String(verified);
        if (ui.needsReplayCount) ui.needsReplayCount.textContent = String(needs);
        if (ui.avgScore) ui.avgScore.textContent = avg == null ? '—' : String(avg);
        updateReplayAllUi();
    };

    const renderStepErrors = step => {
        if (!ui.stepValidationBox) return;
        const errors = Array.isArray(step && step.recorderErrors) ? step.recorderErrors : [];
        if (!errors.length) {
            ui.stepValidationBox.hidden = true;
            ui.stepValidationBox.innerHTML = '';
            return;
        }
        ui.stepValidationBox.hidden = false;
        ui.stepValidationBox.innerHTML = '';
        errors.forEach(error => {
            const line = document.createElement('div');
            line.textContent = `• ${error}`;
            ui.stepValidationBox.appendChild(line);
        });
    };

    const updateStatusBadge = status => {
        if (!ui.stepStatusBadge) return;
        if (status === 'ok') {
            ui.stepStatusBadge.className = 'rec-badge rec-green';
            ui.stepStatusBadge.textContent = '✓ Verified';
        } else if (status === 'needs') {
            ui.stepStatusBadge.className = 'rec-badge rec-warn';
            ui.stepStatusBadge.textContent = 'Needs replay';
        } else {
            ui.stepStatusBadge.className = 'rec-badge rec-gold';
            ui.stepStatusBadge.textContent = 'Ready';
        }
    };

    const renderHelperChips = (container, list, target) => {
        if (!container) return;
        container.innerHTML = '';
        (list || []).forEach((token, index) => {
            const chip = document.createElement('span');
            chip.className = 'rec-helper-chip';
            chip.title = token;
            chip.textContent = token;
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.dataset.helperTarget = target;
            remove.dataset.helperIndex = String(index);
            remove.title = 'Remove helper';
            remove.setAttribute('aria-label', 'Remove helper');
            remove.textContent = '×';
            chip.appendChild(remove);
            container.appendChild(chip);
        });
    };

    const renderContextSummary = step => {
        if (!ui.contextSummary) return;
        ui.contextSummary.innerHTML = '';
        const lines = [];
        if (Array.isArray(step.iframeChain) && step.iframeChain.length) {
            const path = step.iframeChain
                .map(item => String((item && (item.selector || item.cssSelector)) || '').trim())
                .filter(Boolean)
                .join(' >> ');
            lines.push({ label: 'Iframe', value: path || `${step.iframeChain.length} frame(s)` });
        }
        if (Array.isArray(step.shadowChain) && step.shadowChain.length) {
            const path = step.shadowChain
                .map(item => String((item && item.selector) || '').trim())
                .filter(Boolean)
                .join(' >> ');
            lines.push({ label: 'Shadow', value: path || `${step.shadowChain.length} shadow root(s)` });
        }
        if (Array.isArray(step.exposureChain) && step.exposureChain.length) {
            const exposure = step.exposureChain
                .map(item => `${(item && item.action) || 'hover'}: ${(item && (item.locator || item.selector)) || ''}`)
                .join(' · ');
            lines.push({ label: 'Exposure', value: exposure });
        }
        if (!lines.length) lines.push({ label: 'Context', value: 'Top document — no iframe or shadow traversal needed.' });
        const map = mapper();
        if (map && typeof map.buildContextHelpers === 'function') {
            const auto = map.buildContextHelpers(step);
            const autoTokens = [...(auto.before || []), ...(auto.after || [])];
            if (autoTokens.length) lines.push({ label: 'Auto helpers', value: autoTokens.join(' ; ') });
        }
        lines.forEach(item => {
            const row = document.createElement('div');
            row.className = 'rec-ctx-line';
            const label = document.createElement('b');
            label.textContent = item.label;
            const value = document.createElement('code');
            value.textContent = item.value;
            row.append(label, value);
            ui.contextSummary.appendChild(row);
        });
    };

    const renderAlternatives = step => {
        if (!ui.altList) return;
        ui.altList.innerHTML = '';
        const altItems = (step.alternatives || []).filter(alt => alt && alt.selector);
        if (ui.altCount) {
            ui.altCount.textContent = altItems.length
                ? `· ${altItems.length} suggestion${altItems.length === 1 ? '' : 's'}`
                : '· none';
        }
        const items = [];
        if (step.xpath) {
            items.push({
                current: true,
                selector: step.xpath,
                type: step.locatorType || step.locatorKind || locatorKindFor(step.xpath),
                score: stepScore(step),
                stability: step.locatorStability || '',
                unique: step.locatorUnique === true,
                matchCount: Number(step.locatorMatchCount) || 0,
                reason: step.locatorReason || 'captured locator',
            });
        }
        altItems.forEach((alt) => {
            const index = (step.alternatives || []).indexOf(alt);
            items.push({
                altIndex: index,
                selector: alt.selector,
                type: alt.type || locatorKindFor(alt.selector),
                score: Number(alt.score) || 0,
                stability: alt.stability || '',
                unique: alt.unique === true,
                matchCount: Number(alt.matchCount) || 0,
                reason: alt.reason || '',
                fallback: alt.fallback === true,
            });
        });
        if (!items.length) {
            const note = document.createElement('div');
            note.className = 'rec-empty-note';
            note.textContent = locatorFallbackOf(step)
                ? 'No alternative locators available — the locator generator fell back. Verify or edit the locator above.'
                : 'No locator suggestions yet. Enter a locator above or capture an element again.';
            ui.altList.appendChild(note);
            return;
        }
        items.forEach((item, idx) => {
            const row = document.createElement('div');
            row.className = `rec-alt-row${idx === 0 ? ' selected' : ''}`;
            const left = document.createElement('div');
            const code = document.createElement('div');
            code.className = 'rec-alt-code';
            code.textContent = item.selector;
            const meta = document.createElement('div');
            meta.className = 'rec-alt-meta';
            const type = document.createElement('span');
            type.className = 'rec-badge';
            type.textContent = typeLabel(item.type);
            const score = document.createElement('span');
            score.textContent = item.score ? `${item.score}/100 · ${scoreLabel(item.score)}` : 'No score';
            const matches = document.createElement('span');
            if (item.fallback) matches.textContent = 'fallback';
            else if (item.matchCount > 1) matches.textContent = `${item.matchCount} matches`;
            else if (item.matchCount === 1 || item.unique) matches.textContent = '1 match';
            else matches.textContent = item.reason || 'not verified';
            meta.append(type, score);
            if (item.stability) {
                const stability = document.createElement('span');
                stability.textContent = item.stability;
                meta.append(stability);
            }
            meta.append(matches);
            left.append(code, meta);
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'rec-mini-btn rec-use';
            button.textContent = idx === 0 ? 'Current' : 'Use';
            button.disabled = idx === 0;
            if (idx > 0) {
                button.addEventListener('click', () => useAlternative(step, item.altIndex));
            }
            row.append(left, button);
            ui.altList.appendChild(row);
        });
        if (ui.alternativesCard) ui.alternativesCard.hidden = false;
    };

    const useAlternative = (step, altIndex) => {
        const alternatives = Array.isArray(step.alternatives) ? step.alternatives.slice() : [];
        const alt = alternatives[altIndex];
        if (!alt || !alt.selector) return;
        const old = {
            selector: step.xpath,
            type: step.locatorType || step.locatorKind || locatorKindFor(step.xpath),
            score: stepScore(step),
            stability: step.locatorStability || '',
            unique: step.locatorUnique === true,
            matchCount: Number(step.locatorMatchCount) || 0,
            reason: step.locatorReason || '',
            fallback: locatorFallbackOf(step),
        };
        alternatives.splice(altIndex, 1);
        if (old.selector && old.selector !== alt.selector) alternatives.unshift(old);
        step.alternatives = alternatives;
        step.xpath = String(alt.selector);
        step.locatorKind = locatorKindFor(alt.selector);
        step.locatorType = alt.type || step.locatorKind;
        step.locatorScore = Number(alt.score) || 0;
        step.locatorStability = alt.stability || '';
        step.locatorUnique = alt.unique === true;
        step.locatorMatchCount = Number(alt.matchCount) || (alt.unique === true ? 1 : 0);
        step.locatorReason = alt.reason || 'selected suggestion';
        step.locatorFallback = alt.fallback === true;
        step.locatorEdited = false;
        step.locatorVerified = false;
        touchStep(step, { needsReplay: true });
        renderInspector(step);
        refreshStepRow(step);
        updateStats();
        persistDraft();
    };

    const updatePrimaryLocatorUi = step => {
        const score = stepScore(step);
        const grade = locatorGradeForStep(step);
        if (ui.primaryScore) {
            ui.primaryScore.className = `rec-score ${grade.level}`;
            const parts = [];
            if (grade.fallback) parts.push('Fallback');
            parts.push(score ? `${score} · ${scoreLabel(score)}` : 'No score');
            if (grade.editedUnverified) parts.push('unverified');
            ui.primaryScore.textContent = parts.join(' · ');
        }
        if (ui.primaryType) ui.primaryType.textContent = typeLabel(step.locatorType || step.locatorKind || locatorKindFor(step.xpath));
        if (ui.primaryMatch) {
            const unique = step.locatorUnique === true || Number(step.locatorMatchCount) === 1;
            const count = Number(step.locatorMatchCount) || 0;
            const cls = grade.fallback ? 'rec-red' : count > 1 || !unique ? 'rec-warn' : 'rec-green';
            ui.primaryMatch.className = `rec-badge ${cls}`;
            ui.primaryMatch.textContent = grade.fallback
                ? 'Fallback'
                : count > 1 ? `${count} matches` : unique ? '1 match · unique' : 'Not verified';
        }
        if (ui.primaryReason) ui.primaryReason.textContent = step.locatorReason || 'captured locator';
        if (ui.primaryLocatorInput && document.activeElement !== ui.primaryLocatorInput) {
            ui.primaryLocatorInput.value = step.xpath || '';
        }
    };

    const setLocatorFeedback = (text, kind) => {
        if (!ui.locatorFeedback) return;
        ui.locatorFeedback.textContent = text || '';
        ui.locatorFeedback.className = `rec-locator-feedback${kind === 'ok' ? ' rec-ok' : kind === 'bad' ? ' rec-bad' : ''}`;
    };

    const applyInspectorAccordion = () => {
        if (!ui.inspector) return;
        Array.from(ui.inspector.querySelectorAll('details.rec-acc')).forEach(details => {
            const name = details.dataset.acc || '';
            const shouldOpen = !!name && rec.expandedSection === name;
            if (details.open !== shouldOpen) details.open = shouldOpen;
        });
    };

    const renderInspector = step => {
        if (!step) {
            closeDrawer();
            return;
        }
        const index = rec.steps.findIndex(item => item.id === step.id);
        if (ui.inspectorTitle) ui.inspectorTitle.textContent = `Edit step ${index >= 0 ? index + 1 : 1}`;
        if (ui.inspectorSubtitle) ui.inspectorSubtitle.textContent = step.description || '—';
        updateStatusBadge(step.recorderStatus || 'ready');
        renderStepErrors(step);

        if (ui.stepDescInput) ui.stepDescInput.value = step.description || '';
        if (ui.expectedOutputInput) ui.expectedOutputInput.value = step.expected_output || '';
        if (ui.actionTypeSelect) ui.actionTypeSelect.value = actionTypeForStep(step);
        if (ui.stepValueInput) {
            ui.stepValueInput.value = step.value == null ? '' : String(step.value);
            ui.stepValueInput.placeholder = keywordPlaceholder(step);
        }

        if (ui.keywordSelect) {
            ui.keywordSelect.innerHTML = '';
            const keywordRef = String(step.keyword_ref || '');
            let found = false;
            rec.keywords.forEach(keyword => {
                const option = document.createElement('option');
                option.value = String(keyword.ref || '');
                option.textContent = `${keyword.name}${keyword.source === 'custom' ? ' (custom)' : ''}`;
                if (option.value === keywordRef) found = true;
                ui.keywordSelect.appendChild(option);
            });
            if (!found) {
                const option = document.createElement('option');
                option.value = '';
                option.textContent = step.keywordName ? `${step.keywordName} (not in catalog)` : 'Select keyword';
                ui.keywordSelect.appendChild(option);
            }
            ui.keywordSelect.value = found ? keywordRef : '';
        }

        renderHelperChips(ui.beforeChips, step.before_step, 'before');
        renderHelperChips(ui.afterChips, step.after_step, 'after');
        renderContextSummary(step);
        updatePrimaryLocatorUi(step);
        if (ui.primaryLocatorInput && document.activeElement !== ui.primaryLocatorInput) {
            ui.primaryLocatorInput.value = step.xpath || '';
        }
        setLocatorFeedback('', '');
        renderAlternatives(step);

        if (ui.evidenceTarget) {
            const target = step.target || {};
            const attrs = target.attributes && typeof target.attributes === 'object' ? target.attributes : {};
            const label = target.label || target.text || target.placeholder || target.ariaLabel || attrs['aria-label'] || attrs.placeholder || target.name || target.id || '';
            const tag = target.tagName ? `<${String(target.tagName).toLowerCase()}>` : '';
            ui.evidenceTarget.textContent = [tag, shortText(label, 80)].filter(Boolean).join(' · ') || '—';
        }
        if (ui.evidenceUrl) ui.evidenceUrl.textContent = step.url || '—';
        if (ui.evidenceTime) ui.evidenceTime.textContent = formatTime(step.timestamp);
        if (ui.evidenceContext) {
            const parts = [];
            if (Array.isArray(step.iframeChain) && step.iframeChain.length) parts.push(`iframe ×${step.iframeChain.length}`);
            if (Array.isArray(step.shadowChain) && step.shadowChain.length) parts.push(`shadow ×${step.shadowChain.length}`);
            if (Array.isArray(step.exposureChain) && step.exposureChain.length) parts.push(`exposure ×${step.exposureChain.length}`);
            ui.evidenceContext.textContent = parts.length ? parts.join(' · ') : 'Top document';
        }
        applyInspectorAccordion();
        hideReplayBanner();
    };

    const selectStep = id => {
        const step = rec.steps.find(item => item.id === id);
        if (!step) return;
        const changed = rec.selectedId !== id;
        if (changed) rec.expandedSection = 'description';
        rec.selectedId = id;
        ui.mainArea.classList.add('editing');
        ui.inspector.setAttribute('aria-hidden', 'false');
        renderSteps();
        updateStepMoveUi();
        renderInspector(step);
        if (changed && ui.inspBody) {
            ui.inspBody.scrollTop = 0;
            requestAnimationFrame(() => {
                try { ui.inspBody.scrollTop = 0; } catch (_) {}
            });
        }
    };

    const closeDrawer = options => {
        const opts = options || {};
        if (opts.clearSelection === true) rec.selectedId = null;
        rec.expandedSection = null;
        if (ui.mainArea) ui.mainArea.classList.remove('editing');
        blurInspectorFocus();
        if (ui.inspector) ui.inspector.setAttribute('aria-hidden', 'true');
        renderSteps();
        updateStepMoveUi();
    };

    const hideReplayBanner = () => {
        if (ui.replayBanner) ui.replayBanner.classList.remove('show', 'rec-bad');
    };

    const showReplayBanner = (ok, text) => {
        if (!ui.replayBanner || !ui.replayBannerText) return;
        ui.replayBanner.classList.add('show');
        ui.replayBanner.classList.toggle('rec-bad', !ok);
        const first = ui.replayBanner.firstChild;
        if (first && first.nodeType === Node.TEXT_NODE) first.textContent = ok ? '✓ ' : '✗ ';
        ui.replayBannerText.textContent = text || '';
    };

    const hideReplayAllBanner = () => {
        if (!ui.replayAllBanner) return;
        ui.replayAllBanner.hidden = true;
        ui.replayAllBanner.classList.remove('rec-ok', 'rec-warn', 'rec-bad');
        if (ui.replayAllBannerText) ui.replayAllBannerText.textContent = '';
    };

    const showReplayAllBanner = (kind, text) => {
        if (!ui.replayAllBanner) return;
        ui.replayAllBanner.hidden = false;
        ui.replayAllBanner.classList.remove('rec-ok', 'rec-warn', 'rec-bad');
        if (kind === 'ok') ui.replayAllBanner.classList.add('rec-ok');
        else if (kind === 'warn') ui.replayAllBanner.classList.add('rec-warn');
        else if (kind === 'bad') ui.replayAllBanner.classList.add('rec-bad');
        if (ui.replayAllBannerText) ui.replayAllBannerText.textContent = text || '';
    };

    const resetReplayAllState = () => {
        if (rec.replayAll && rec.replayAll.running) rec.replayAll.cancel = true;
        rec.replayAll = { running: false, cancel: false, index: 0, total: 0, currentId: null };
        hideReplayAllBanner();
        updateReplayAllUi();
    };

    const addHelperToken = (target, token) => {
        const step = selectedStep();
        if (!step) return;
        const raw = String(token == null ? '' : token).trim();
        if (!raw) return;
        const list = target === 'before' ? step.before_step : step.after_step;
        const tokens = raw.split(/\r?\n+/).map(item => item.trim()).filter(Boolean);
        tokens.forEach(item => {
            if (!list.includes(item)) list.push(item);
        });
        touchStep(step, { needsReplay: true });
        renderInspector(step);
        refreshStepRow(step);
        updateStats();
        persistDraft();
    };

    const removeHelperToken = (target, index) => {
        const step = selectedStep();
        if (!step) return;
        const list = target === 'before' ? step.before_step : step.after_step;
        if (!Array.isArray(list) || index < 0 || index >= list.length) return;
        list.splice(index, 1);
        touchStep(step, { needsReplay: true });
        renderInspector(step);
        refreshStepRow(step);
        updateStats();
        persistDraft();
    };

    const applyActionType = (step, actionType) => {
        const profile = ACTION_TYPE_MAP[actionType] || ACTION_TYPE_MAP.click;
        const keyword = findKeywordByNames(profile.names);
        if (keyword) {
            step.keywordName = keyword.name;
            step.keyword_ref = keyword.ref || '';
        } else {
            step.keywordName = profile.names[0];
            step.keyword_ref = '';
        }
        delete step.keyword_id;
        delete step.keyword_source;
        step.rawAction = profile.action;
        if (profile.action === 'clear') {
            step.value = normalizeName(step.keywordName) === 'sendkey' ? 'clear' : '';
            step.hasValue = step.value !== '';
        }
        touchStep(step, { needsReplay: true });
        renderInspector(step);
        refreshStepRow(step);
        updateStats();
        persistDraft();
    };

    const applyKeywordRef = (step, ref) => {
        if (!ref) return;
        const keyword = rec.keywords.find(item => String(item.ref || '') === String(ref));
        if (!keyword) return;
        step.keywordName = keyword.name;
        step.keyword_ref = keyword.ref || '';
        delete step.keyword_id;
        delete step.keyword_source;
        touchStep(step, { needsReplay: true });
        renderInspector(step);
        refreshStepRow(step);
        updateStats();
        persistDraft();
    };

    const resolveLocatorVariables = step => {
        const map = mapper();
        if (!map || typeof map.resolveLocatorTemplate !== 'function') {
            return { ok: false, hasVar: false, locator: '', error: 'Recorder mapper is unavailable.' };
        }
        return map.resolveLocatorTemplate(step && step.xpath, step && step.value);
    };

    const stepReplayPayload = (step, resolvedLocator) => ({
        locator: resolvedLocator != null ? resolvedLocator : (step.xpath || ''),
        iframeChain: Array.isArray(step.iframeChain) ? step.iframeChain : [],
        shadowChain: Array.isArray(step.shadowChain) ? step.shadowChain : [],
        exposureChain: Array.isArray(step.exposureChain) ? step.exposureChain : [],
        depth: Array.isArray(step.iframeChain) ? step.iframeChain.length : 0,
        locatorKind: step.locatorKind || '',
    });

    const verifyStepLocator = async step => {
        if (!step || isReplayAllRunning()) return;
        if (!String(step.xpath || '').trim()) {
            setLocatorFeedback('Enter a locator to verify.', 'bad');
            return;
        }
        const resolved = resolveLocatorVariables(step);
        if (!resolved.ok) {
            setLocatorFeedback(resolved.error, 'bad');
            return;
        }
        const tab = await getActiveTab();
        if (!tab || !tab.tabId) {
            setLocatorFeedback('No active website tab found.', 'bad');
            return;
        }
        setLocatorFeedback('Verifying locator…', '');
        const payload = stepReplayPayload(step, resolved.locator);
        const result = await sendBg({ type: 'spy:verifyLocator', tabId: tab.tabId, payload });
        if (result && result.ok && result.valid) {
            step.locatorMatchCount = Number(result.matchCount) || 0;
            step.locatorUnique = step.locatorMatchCount === 1;
            step.locatorVerified = true;
            step.locatorEdited = false;
            step.locatorFallback = false;
            rec.pendingSaveGate = null;
            if (!step.locatorType && result.strategy) step.locatorType = result.strategy;
            step.locatorReason = result.strategy ? `verified ${result.strategy}` : 'verified';
            if (rec.selectedId === step.id) {
                renderInspector(step);
                setLocatorFeedback(`✓ ${step.locatorMatchCount} match${step.locatorMatchCount === 1 ? '' : 'es'} · ${Number(result.visibleCount) || 0} visible`, 'ok');
            }
        } else if (result && result.ok && !result.valid) {
            step.locatorMatchCount = 0;
            step.locatorUnique = false;
            step.locatorVerified = false;
            if (rec.selectedId === step.id) {
                renderInspector(step);
                setLocatorFeedback('✗ Locator matches 0 elements.', 'bad');
            }
        } else {
            step.locatorVerified = false;
            if (rec.selectedId === step.id) {
                renderInspector(step);
                setLocatorFeedback(`✗ ${(result && result.error) || 'Verification failed.'}`, 'bad');
            }
        }
        refreshStepRow(step);
        updateStats();
        persistDraft();
    };

    const highlightStep = async step => {
        if (!step || isReplayAllRunning()) return;
        if (!String(step.xpath || '').trim()) {
            setLocatorFeedback('Enter a locator to highlight.', 'bad');
            return;
        }
        const resolved = resolveLocatorVariables(step);
        if (!resolved.ok) {
            setLocatorFeedback(resolved.error, 'bad');
            return;
        }
        const tab = await getActiveTab();
        if (!tab || !tab.tabId) {
            setLocatorFeedback('No active website tab found.', 'bad');
            return;
        }
        const payload = { ...stepReplayPayload(step, resolved.locator), allMatches: false, matchIndex: 0 };
        const result = await sendBg({ type: 'spy:highlight', tabId: tab.tabId, payload });
        if (result && result.ok) {
            setLocatorFeedback(`Highlighted ${Number(result.count) || 1} match${Number(result.count) === 1 ? '' : 'es'} on the page.`, 'ok');
        } else {
            setLocatorFeedback(`✗ ${(result && result.error) || 'Could not highlight locator.'}`, 'bad');
        }
    };

    const executeReplayStep = async (step, payload, tabId) => {
        let ok = false;
        let message = '';
        try {
            const result = await sendBg({ type: 'spy:tryAction', tabId, payload });
            if (result && result.ok) {
                ok = true;
                step.recorderStatus = 'ok';
                step.locatorVerified = true;
                step.locatorEdited = false;
                step.locatorFallback = false;
                rec.pendingSaveGate = null;
                const count = Number(result.count) || 1;
                step.locatorMatchCount = step.locatorMatchCount || (count === 1 ? 1 : step.locatorMatchCount);
                if (count === 1) step.locatorUnique = true;
                step.locatorReason = 'replay succeeded';
                const index = rec.steps.findIndex(item => item.id === step.id);
                const stepLabel = index >= 0 ? index + 1 : 1;
                const warningCount = Array.isArray(result.warnings) ? result.warnings.length : 0;
                const warningsNote = warningCount ? ` · ${warningCount} helper note${warningCount === 1 ? '' : 's'}` : '';
                if (result.skipped) {
                    message = `Replayed step ${stepLabel} · ${result.note || 'step skipped'}`;
                } else if (result.note) {
                    message = `Replayed step ${stepLabel} · ${count} match${count === 1 ? '' : 'es'} · ${result.note}${warningsNote}`;
                } else {
                    message = `Replayed step ${stepLabel} · ${count} match${count === 1 ? '' : 'es'} · action succeeded${warningsNote}`;
                }
            } else {
                step.recorderStatus = 'needs';
                message = (result && result.error) || 'Replay failed.';
            }
        } catch (error) {
            step.recorderStatus = 'needs';
            message = String(error && error.message || error);
        }
        applyValidation(step);
        if (step.recorderErrors.length) step.recorderStatus = 'needs';
        refreshStepRow(step);
        updateStats();
        persistDraft();
        return { ok, message };
    };

    const replayStep = async step => {
        if (!step || isReplayAllRunning()) return;
        hideReplayAllBanner();
        const map = mapper();
        if (!map || typeof map.buildReplayPayload !== 'function') {
            showReplayBanner(false, 'Recorder mapper is unavailable.');
            return;
        }
        const built = map.buildReplayPayload(step);
        if (!built || !built.ok) {
            showReplayBanner(false, (built && built.error) || 'Replay is not available for this action.');
            return;
        }
        const tab = await getActiveTab();
        if (!tab || !tab.tabId) {
            showReplayBanner(false, 'No active website tab found.');
            return;
        }
        // Pick mode intercepts clicks to detect double-clicks; turn it off while replaying so
        // before/after helpers and the main action reach the page immediately.
        try {
            await sendBg({ type: 'recorder:dragMode', enabled: false });
        } catch (_) {}
        const wasPaused = rec.paused;
        let pausedForReplay = false;
        if (rec.active && !wasPaused && recApi()) {
            await recApi().pause(rec.tabId || tab.tabId);
            rec.paused = true;
            pausedForReplay = true;
            updateRecordUi();
        }
        let outcome = { ok: false, message: 'Replay failed.' };
        try {
            outcome = await executeReplayStep(step, built.payload, tab.tabId);
        } finally {
            if (pausedForReplay && recApi() && rec.active) {
                await recApi().resume(rec.tabId || tab.tabId);
                rec.paused = false;
                updateRecordUi();
            }
            await syncDragMode();
        }
        if (rec.selectedId === step.id) {
            renderInspector(step);
            updateStatusBadge(step.recorderStatus);
            showReplayBanner(outcome.ok, outcome.message);
        }
    };

    const prepareReplayAll = () => {
        const map = mapper();
        if (!map || typeof map.buildReplayPayload !== 'function') {
            return { ok: false, error: 'Recorder mapper is unavailable.' };
        }
        const items = [];
        for (let index = 0; index < rec.steps.length; index += 1) {
            const step = rec.steps[index];
            const label = `Step ${index + 1}${step.description ? ` (${step.description})` : ''}`;
            const validation = validateStep(step);
            if (!validation.ok) {
                return {
                    ok: false,
                    step,
                    error: `${label}: ${(validation.errors && validation.errors[0]) || 'Step is incomplete.'}`,
                };
            }
            const built = map.buildReplayPayload(step);
            if (!built || !built.ok) {
                return {
                    ok: false,
                    step,
                    error: `${label}: ${(built && built.error) || 'Replay is not available for this action.'}`,
                };
            }
            items.push({ step, payload: built.payload });
        }
        return { ok: true, items };
    };

    const replayAllSteps = async () => {
        if (isReplayAllRunning()) {
            rec.replayAll.cancel = true;
            updateReplayAllUi();
            return;
        }
        if (!canUseRecorder(rec.account)) {
            showReplayAllBanner('bad', 'Sign in with a Business or QA FastTrack client account to replay steps.');
            return;
        }
        if (!rec.steps.length) {
            showReplayAllBanner('bad', 'No steps to replay.');
            return;
        }
        const prepared = prepareReplayAll();
        if (!prepared.ok) {
            showReplayAllBanner('bad', prepared.error);
            if (prepared.step) {
                selectStep(prepared.step.id);
                showReplayBanner(false, prepared.error);
            }
            return;
        }
        const batch = {
            running: true,
            cancel: false,
            index: 0,
            total: prepared.items.length,
            currentId: null,
        };
        rec.replayAll = batch;
        updateReplayAllUi();
        hideReplayBanner();
        try {
            await sendBg({ type: 'recorder:dragMode', enabled: false });
        } catch (_) {}
        let pausedForReplay = false;
        let tabId = 0;
        try {
            const tab = await getActiveTab();
            if (!tab || !tab.tabId) {
                showReplayAllBanner('bad', 'No active website tab found.');
                return;
            }
            tabId = tab.tabId;
            const wasPaused = rec.paused;
            if (rec.active && !wasPaused && recApi()) {
                await recApi().pause(rec.tabId || tabId);
                rec.paused = true;
                pausedForReplay = true;
                updateRecordUi();
            }
            let completed = 0;
            let failure = null;
            for (let i = 0; i < prepared.items.length; i += 1) {
                if (batch !== rec.replayAll) return;
                if (batch.cancel) break;
                const item = prepared.items[i];
                batch.index = i;
                batch.currentId = item.step.id;
                updateReplayAllUi();
                showReplayAllBanner(
                    'running',
                    `Replaying step ${i + 1} of ${prepared.items.length} · ${item.step.description || item.step.keywordName || 'step'}…`,
                );
                renderSteps();
                const activeTab = await getActiveTab();
                if (!activeTab || !activeTab.tabId) {
                    failure = { step: item.step, index: i, message: 'No active website tab found.' };
                    break;
                }
                const outcome = await executeReplayStep(item.step, item.payload, activeTab.tabId);
                if (batch !== rec.replayAll) return;
                if (!outcome.ok) {
                    failure = { step: item.step, index: i, message: outcome.message || 'Replay failed.' };
                    break;
                }
                completed += 1;
                if (batch.cancel) break;
                if (i < prepared.items.length - 1) await sleep(250);
            }
            if (batch !== rec.replayAll) return;
            const total = prepared.items.length;
            if (failure) {
                const label = `step ${failure.index + 1}${failure.step.description ? ` (${failure.step.description})` : ''}`;
                const text = `Replay all stopped at ${label}: ${failure.message}`;
                showReplayAllBanner('bad', text);
                selectStep(failure.step.id);
                showReplayBanner(false, text);
            } else if (batch.cancel && completed < total) {
                showReplayAllBanner('warn', `Replay stopped after ${completed} of ${total} step${total === 1 ? '' : 's'}.`);
            } else {
                showReplayAllBanner('ok', `Replayed all ${total} step${total === 1 ? '' : 's'} successfully.`);
            }
        } finally {
            if (pausedForReplay && recApi() && rec.active) {
                await recApi().resume(rec.tabId || tabId);
                rec.paused = false;
                updateRecordUi();
            }
            await syncDragMode();
            if (batch === rec.replayAll) {
                batch.running = false;
                batch.cancel = false;
                batch.currentId = null;
                updateReplayAllUi();
                renderSteps();
                updateStats();
            }
        }
    };

    const addManualStep = async () => {
        if (isReplayAllRunning()) return;
        if (!canUseRecorder(rec.account)) return;
        await ensureMetadata().catch(() => {});
        const keyword = findKeywordByNames(['click']) || rec.keywords[0] || null;
        const id = `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const step = {
            id,
            rawId: id,
            rawAction: 'click',
            keywordName: keyword ? keyword.name : 'click',
            keyword_ref: keyword ? keyword.ref || '' : '',
            description: 'New step',
            expected_output: '',
            xpath: '',
            locatorKind: '',
            locatorScore: 0,
            locatorUnique: false,
            locatorMatchCount: 0,
            locatorType: '',
            locatorReason: '',
            value: '',
            hasValue: false,
            before_step: [],
            after_step: [],
            iframeChain: [],
            shadowChain: [],
            exposureChain: [],
            alternatives: [],
            target: {},
            url: '',
            title: '',
            timestamp: Date.now(),
            recorderErrors: [],
            recorderStatus: 'needs',
        };
        const tab = await getActiveTab();
        if (tab && tab.tabId) {
            step.url = tab.url || '';
            step.title = tab.title || '';
        }
        applyValidation(step);
        step.recorderStatus = 'needs';
        rec.steps.push(step);
        rec.ingestedIds.add(id);
        renderSteps();
        updateTargetUi();
        updateStats();
        selectStep(id);
        persistDraft();
    };

    const ingestActions = actions => {
        if (!Array.isArray(actions) || !actions.length) return false;
        const map = mapper();
        if (!map || typeof map.mapRawActionToStep !== 'function') return false;
        const sorted = actions.slice().sort((a, b) => (Number(a && a.timestamp) || 0) - (Number(b && b.timestamp) || 0));
        let added = false;
        sorted.forEach(raw => {
            if (!raw || !raw.id || rec.ingestedIds.has(raw.id)) return;
            rec.ingestedIds.add(raw.id);
            const mapped = map.mapRawActionToStep(raw, catalogs());
            const step = mapped && mapped.step ? mapped.step : null;
            if (!step) return;
            step.rawId = raw.id;
            step.recorderErrors = mapped.errors || [];
            step.recorderStatus = mapped.ok ? 'ready' : 'needs';
            rec.steps.push(step);
            added = true;
        });
        if (added) {
            renderSteps();
            updateTargetUi();
            updateStats();
            persistDraft();
            if (rec.selectedId) {
                const step = selectedStep();
                if (step) renderInspector(step);
            }
        }
        return added;
    };

    const pollRecorder = async () => {
        if (!rec.active || rec.pollBusy || !recApi()) return;
        rec.pollBusy = true;
        try {
            const result = await recApi().poll();
            if (!result || !result.ok) return;
            if (result.active === false && rec.active) {
                rec.active = false;
                rec.paused = false;
                if (rec.pollTimer) clearInterval(rec.pollTimer);
                rec.pollTimer = null;
                updateRecordUi();
            }
            if (typeof result.paused === 'boolean' && result.paused !== rec.paused) {
                rec.paused = result.paused;
                updateRecordUi();
            }
            if (Array.isArray(result.actions)) ingestActions(result.actions);
        } finally {
            rec.pollBusy = false;
        }
    };

    const startRecording = async () => {
        if (isReplayAllRunning()) return;
        if (!canUseRecorder(rec.account)) {
            setSaveState('Sign in with a Business or QA FastTrack client account to record.', 'error');
            return;
        }
        ui.recordToggleBtn.disabled = true;
        try {
            await ensureMetadata();
            const tab = await getActiveTab();
            if (!tab || !tab.tabId) {
                setSaveState('Open a normal website tab first.', 'error');
                return;
            }
            if (blockedUrl(tab.url)) {
                setSaveState('Chrome internal pages cannot be recorded.', 'error');
                return;
            }
            const result = await recApi().start(tab.tabId, {});
            if (!result || !result.ok) {
                setSaveState((result && result.error) || 'Could not start recording.', 'error');
                return;
            }
            rec.active = true;
            rec.paused = false;
            rec.tabId = tab.tabId;
            rec.runId = Number(result.runId) || Date.now();
            if (rec.pollTimer) clearInterval(rec.pollTimer);
            rec.pollTimer = setInterval(pollRecorder, 650);
            updateRecordUi();
            setSaveState('Recording — interact with the page');
            syncDragMode();
        } finally {
            ui.recordToggleBtn.disabled = false;
        }
    };

    const stopRecording = async () => {
        if (rec.pollTimer) clearInterval(rec.pollTimer);
        rec.pollTimer = null;
        if (rec.tabId && recApi()) {
            const result = await recApi().stop(rec.tabId);
            if (result && Array.isArray(result.actions)) ingestActions(result.actions);
        }
        rec.active = false;
        rec.paused = false;
        updateRecordUi();
        persistDraft(true);
        syncDragMode();
    };

    const togglePause = async () => {
        if (isReplayAllRunning() || !rec.active || !recApi()) return;
        const result = rec.paused
            ? await recApi().resume(rec.tabId)
            : await recApi().pause(rec.tabId);
        if (result && result.ok) {
            rec.paused = !!result.paused;
            updateRecordUi();
            if (rec.paused) await pollRecorder();
        }
    };

    const clearSteps = async () => {
        if (isReplayAllRunning()) return;
        if (rec.tabId && recApi()) await recApi().clear(rec.tabId);
        rec.steps = [];
        rec.ingestedIds = new Set();
        hideReplayAllBanner();
        closeDrawer({ clearSelection: true });
        renderSteps();
        updateTargetUi();
        updateStats();
        persistDraft(true);
        setSaveState('Cleared steps', 'unsaved');
    };

    const buildSavePreview = () => {
        const map = mapper();
        const localMode = !isQaAccount(rec.account);
        const target = evaluateTarget();
        const errors = target.errors.slice();
        const stepErrors = [];
        rec.steps.forEach((step, index) => {
            step.display_id = index + 1;
            const validation = validateStep(step);
            step.recorderErrors = validation.errors || [];
            if (step.recorderErrors.length) {
                step.recorderStatus = 'needs';
                stepErrors.push(`Step ${index + 1}: ${step.recorderErrors.join(' ')}`);
            }
        });
        errors.push(...stepErrors);
        if (!rec.steps.length) errors.push('Record at least one step.');
        const locatorWarnings = collectLocatorGateIssues().map(item => ({
            step: item.index + 1,
            stepId: item.step.id,
            issues: item.issues,
        }));
        const component = {
            name: localMode ? ((ui.testName.value.trim() || derivedComponentName() || 'Recorded component')) : derivedComponentName(),
            project_id: localMode ? null : (Number(rec.projectId) || null),
            page: localMode ? '' : ui.pageInput.value.trim(),
            feature: localMode ? '' : ui.featureInput.value.trim(),
            type_id: 2,
            steps: map && typeof map.toComponentSteps === 'function' ? map.toComponentSteps(rec.steps) : [],
        };
        return {
            ok: errors.length === 0 && target.canSave && !target.hardBlock,
            errors,
            warnings: target.warnings.concat(locatorWarnings.map(item => ({ level: 'soft', text: `Step ${item.step}: ${item.issues.join(', ')}` }))),
            locatorWarnings,
            mode: 'component',
            component,
            datasetSteps: rec.steps.map((step, index) => ({
                display_id: index + 1,
                value: step.value == null ? '' : String(step.value),
            })),
            standaloneTest: null,
            project: rec.projects.find(project => Number(project.id) === Number(rec.projectId)) || null,
            recordedSteps: rec.steps,
        };
    };

    const performSave = async mode => {
        if (rec.saving) return { ok: false, error: 'A save is already in progress.' };
        if (!isQaAccount(rec.account)) {
            showSaveResult('Saving to QA FastTrack requires a QA FastTrack client account. Use Copy JSON or Download JSON for local export.', 'warn');
            return { ok: false, error: 'QA FastTrack client account required.' };
        }
        const saveLib = saveModule();
        if (!saveLib || typeof saveLib.saveToQaFastTrack !== 'function') {
            showSaveResult('Save module is unavailable.', 'error');
            setSaveState('Save module unavailable.', 'error');
            return { ok: false, error: 'Save module is unavailable.' };
        }
        const preview = buildSavePreview();
        window.__qaRecorderLastSavePayload = preview;
        if (!preview.ok) {
            setSaveState('Fix validation issues before saving.', 'error');
            showSaveResult('Fix the validation issues highlighted above before saving.', 'error');
            renderTargetState(evaluateTarget());
            const firstErrorIndex = rec.steps.findIndex(step => Array.isArray(step.recorderErrors) && step.recorderErrors.length);
            if (firstErrorIndex >= 0) selectStep(rec.steps[firstErrorIndex].id);
            else {
                renderSteps();
                updateStats();
            }
            return preview;
        }

        const locatorWarnings = Array.isArray(preview.locatorWarnings) ? preview.locatorWarnings : [];
        if (locatorWarnings.length) {
            const alreadyAcked = rec.pendingSaveGate
                && rec.pendingSaveGate.mode === mode
                && Date.now() - rec.pendingSaveGate.at < 20000;
            if (!alreadyAcked) {
                rec.pendingSaveGate = { mode, at: Date.now() };
                const list = locatorWarnings.slice(0, 4)
                    .map(item => `Step ${item.step}: ${item.issues.join(', ')}`)
                    .join(' · ');
                const more = locatorWarnings.length > 4 ? ` · +${locatorWarnings.length - 4} more` : '';
                setSaveState('Locator review needed before save.', 'unsaved');
                showSaveResult(`Locator review needed — ${list}${more}. Fix or verify them, or click Save again to continue.`, 'warn');
                const firstStep = rec.steps.find(step => step.id === locatorWarnings[0].stepId);
                if (firstStep) selectStep(firstStep.id);
                return { ok: false, warnings: preview.warnings, locatorWarnings };
            }
            rec.pendingSaveGate = null;
        }

        renderSteps();
        updateStats();
        rec.saving = true;
        rec.lastSaveResult = null;
        renderTargetState(evaluateTarget());
        setSaveState('Saving to QA FastTrack…', 'unsaved');
        showSaveResult('Saving component…', 'progress');

        let result;
        try {
            result = await saveLib.saveToQaFastTrack({
                api: qaApi(),
                mapper: mapper(),
                preview,
                componentId: rec.componentId,
                steps: rec.steps,
                projectId: rec.projectId,
                onProgress: message => {
                    showSaveResult(message, 'progress');
                    setSaveState(message, 'unsaved');
                },
            });
        } catch (error) {
            result = { ok: false, error: String(error && error.message || error) };
        }
        rec.saving = false;
        rec.lastSaveResult = result || null;
        if (result && Number(result.componentId) > 0) rec.componentId = Number(result.componentId);
        persistDraft(true);

        if (result && result.ok) {
            const componentId = result.componentId || rec.componentId;
            const message = `Saved component #${componentId} · ${rec.steps.length} step${rec.steps.length === 1 ? '' : 's'}.`;
            showSaveResult(message, 'ok');
            setSaveState('Component saved');
        } else {
            const message = (result && result.error) || 'Save failed.';
            const componentSaved = !!(result && result.componentSaved);
            showSaveResult(message, componentSaved ? 'warn' : 'error');
            setSaveState(componentSaved ? 'Component saved; review warning' : 'Save failed', componentSaved ? 'unsaved' : 'error');
        }

        if (result && result.componentSaved) {
            updateTargetUi();
            if (rec.projectId) loadCatalog(rec.projectId);
            else scheduleExistsCheck(0);
            renderSteps();
            updateStats();
            if (rec.selectedId) {
                const step = selectedStep();
                if (step) {
                    renderInspector(step);
                    if (result.ok) {
                        showReplayBanner(true, `Saved step ${rec.steps.indexOf(step) + 1} with component #${result.componentId}.`);
                    }
                }
            }
        } else {
            updateTargetUi();
        }
        return result;
    };

    const handleSaveRequest = () => performSave('component');

    const downloadJson = () => {
        const preview = buildSavePreview();
        const blob = new Blob([JSON.stringify(preview, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const base = (derivedComponentName() || ui.testName.value.trim() || 'qa-fasttrack-recorder')
            .replace(/[^a-z0-9_-]+/gi, '-')
            .replace(/^-+|-+$/g, '')
            .toLowerCase();
        link.href = url;
        link.download = `${base || 'recorder'}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const copyJson = async () => {
        const preview = buildSavePreview();
        await copyText(JSON.stringify(preview, null, 2));
        setSaveState('JSON copied to clipboard.');
    };

    const bindEvents = () => {
        if (ui.reviewOnAddToggle) {
            ui.reviewOnAddToggle.addEventListener('change', () => {
                rec.reviewOnAdd = ui.reviewOnAddToggle.checked;
                persistDraft();
            });
        }
        if (ui.showStepDetailsToggle) {
            ui.showStepDetailsToggle.addEventListener('change', () => {
                rec.showStepDetails = ui.showStepDetailsToggle.checked;
                renderSteps();
                persistDraft();
            });
        }
        if (ui.reviewCloseBtn) ui.reviewCloseBtn.addEventListener('click', closeLocatorReview);
        if (ui.reviewCancelBtn) ui.reviewCancelBtn.addEventListener('click', closeLocatorReview);
        if (ui.reviewAddBtn) ui.reviewAddBtn.addEventListener('click', confirmLocatorReview);
        if (ui.reviewOverlay) {
            ui.reviewOverlay.addEventListener('click', event => {
                if (event.target === ui.reviewOverlay) closeLocatorReview();
            });
        }
        if (ui.moveUpBtn) ui.moveUpBtn.addEventListener('click', () => moveSelectedStep(-1));
        if (ui.moveDownBtn) ui.moveDownBtn.addEventListener('click', () => moveSelectedStep(1));
        if (ui.inspMoveUpBtn) ui.inspMoveUpBtn.addEventListener('click', () => moveSelectedStep(-1));
        if (ui.inspMoveDownBtn) ui.inspMoveDownBtn.addEventListener('click', () => moveSelectedStep(1));
        if (ui.replayAllBtn) ui.replayAllBtn.addEventListener('click', replayAllSteps);
        if (ui.scanPageBtn) ui.scanPageBtn.addEventListener('click', runPageScan);
        if (ui.scanCloseBtn) ui.scanCloseBtn.addEventListener('click', closeScanModal);
        if (ui.scanCancelBtn) ui.scanCancelBtn.addEventListener('click', closeScanModal);
        if (ui.scanAddBtn) ui.scanAddBtn.addEventListener('click', confirmScanAdd);
        if (ui.scanSelectAllBtn) ui.scanSelectAllBtn.addEventListener('click', selectAllScan);
        if (ui.scanSelectNoneBtn) ui.scanSelectNoneBtn.addEventListener('click', selectNoneScan);
        if (ui.scanIncludeLinks) {
            ui.scanIncludeLinks.addEventListener('change', () => {
                if (ui.scanModal && !ui.scanModal.hidden) runPageScan();
            });
        }
        if (ui.scanFormsOnly) {
            ui.scanFormsOnly.addEventListener('change', () => {
                if (ui.scanModal && !ui.scanModal.hidden) runPageScan();
            });
        }
        if (ui.scanSkipExisting) {
            ui.scanSkipExisting.addEventListener('change', () => {
                if (ui.scanModal && !ui.scanModal.hidden) renderScanModal();
            });
        }
        if (ui.scanModal) {
            ui.scanModal.addEventListener('click', event => {
                if (event.target === ui.scanModal) closeScanModal();
            });
        }
        if (ui.inspector) {
            Array.from(ui.inspector.querySelectorAll('details.rec-acc')).forEach(details => {
                const summary = details.querySelector('summary');
                if (!summary) return;
                summary.addEventListener('click', event => {
                    event.preventDefault();
                    const name = details.dataset.acc || '';
                    rec.expandedSection = rec.expandedSection === name ? null : name;
                    applyInspectorAccordion();
                });
            });
        }
        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;
            if (pendingLocatorReview) {
                event.preventDefault();
                closeLocatorReview();
                return;
            }
            if (ui.scanModal && !ui.scanModal.hidden) {
                event.preventDefault();
                closeScanModal();
            }
        });
        ui.backToSpyBtn.addEventListener('click', () => {
            const bridge = sideBridge();
            if (typeof bridge.switchToSpy === 'function') bridge.switchToSpy();
        });
        ui.accountBadge.addEventListener('click', () => {
            const bridge = sideBridge();
            if (typeof bridge.openAccount === 'function') bridge.openAccount();
        });

        ui.projectSelect.addEventListener('change', () => {
            rec.projectId = Number(ui.projectSelect.value) || null;
            try { chrome.storage.local.set({ qaSelectedProject: rec.projectId }); } catch (_) {}
            rec.catalogError = '';
            updateCatalogUi();
            updateTargetUi();
            scheduleExistsCheck();
            persistDraft();
            if (rec.projectId) loadCatalog(rec.projectId);
        });

        const onTargetInput = () => {
            updateTargetUi();
            scheduleExistsCheck();
            persistDraft();
        };
        ui.pageInput.addEventListener('input', onTargetInput);
        ui.featureInput.addEventListener('input', onTargetInput);
        ui.testName.addEventListener('input', () => {
            updateTargetUi();
            persistDraft();
        });

        ui.recordToggleBtn.addEventListener('click', () => {
            if (rec.active) stopRecording();
            else startRecording();
        });
        ui.pauseBtn.addEventListener('click', togglePause);
        ui.clearStepsBtn.addEventListener('click', clearSteps);
        ui.addStepBtn.addEventListener('click', addManualStep);
        if (ui.stepsScroll) {
            ui.stepsScroll.addEventListener('dragover', handleStepsDragOver);
            ui.stepsScroll.addEventListener('dragleave', handleStepsDragLeave);
            ui.stepsScroll.addEventListener('drop', handleStepsDrop);
        }
        try {
            if (chrome.runtime && chrome.runtime.onMessage && typeof chrome.runtime.onMessage.addListener === 'function') {
                chrome.runtime.onMessage.addListener(message => {
                    if (!message || message.type !== 'recorder:elementPicked') return;
                    handleElementPicked(message.metadata);
                });
            }
        } catch (_) {}
        try {
            if (chrome.storage && chrome.storage.onChanged && typeof chrome.storage.onChanged.addListener === 'function') {
                chrome.storage.onChanged.addListener((changes, areaName) => {
                    if (areaName !== 'session' || !changes || !changes.pickedElement) return;
                    const entry = changes.pickedElement.newValue;
                    if (!entry || !entry.metadata) return;
                    if (entry.at && Date.now() - Number(entry.at) > 30000) return;
                    handleElementPicked(entry.metadata);
                });
            }
        } catch (_) {}
        window.addEventListener('pagehide', () => {
            closeDragModePort();
            sendBg({ type: 'recorder:dragMode', enabled: false });
        });
        window.addEventListener('beforeunload', () => {
            closeDragModePort();
            sendBg({ type: 'recorder:dragMode', enabled: false });
        });
        ui.stepSearch.addEventListener('input', renderSteps);
        ui.saveDraftBtn.addEventListener('click', () => {
            persistDraft(true);
        });
        ui.copyJsonBtn.addEventListener('click', copyJson);
        ui.downloadBtn.addEventListener('click', downloadJson);
        ui.saveComponentBtn.addEventListener('click', () => handleSaveRequest('component'));

        ui.closeDrawerBtn.addEventListener('click', closeDrawer);
        ui.saveStepBtn.addEventListener('click', () => {
            const step = selectedStep();
            if (step) {
                step.description = ui.stepDescInput.value.trim() || 'Untitled step';
                step.expected_output = ui.expectedOutputInput.value.trim();
                applyValidation(step);
                if (!step.recorderErrors.length && step.recorderStatus === 'needs') {
                    // Keep "Needs replay" until the step is actually replayed.
                }
                refreshStepRow(step);
                updateStats();
                persistDraft(true);
            }
            closeDrawer();
        });
        ui.replayStepBtn.addEventListener('click', () => {
            const step = selectedStep();
            if (step) replayStep(step);
        });
        ui.replayLocatorBtn.addEventListener('click', () => {
            const step = selectedStep();
            if (step) replayStep(step);
        });
        if (ui.deleteStepBtn) {
            ui.deleteStepBtn.addEventListener('click', () => {
                if (rec.selectedId) removeStep(rec.selectedId);
            });
        }
        ui.copyLocatorBtn.addEventListener('click', async () => {
            const step = selectedStep();
            if (!step) return;
            await copyText(step.xpath || '');
            setLocatorFeedback('Locator copied.', 'ok');
        });
        ui.verifyLocatorBtn.addEventListener('click', () => {
            const step = selectedStep();
            if (step) verifyStepLocator(step);
        });
        ui.highlightLocatorBtn.addEventListener('click', () => {
            const step = selectedStep();
            if (step) highlightStep(step);
        });

        ui.stepDescInput.addEventListener('input', () => {
            const step = selectedStep();
            if (!step) return;
            step.description = ui.stepDescInput.value;
            if (ui.inspectorSubtitle) ui.inspectorSubtitle.textContent = step.description || '—';
            refreshStepRow(step);
            persistDraft();
        });
        ui.expectedOutputInput.addEventListener('input', () => {
            const step = selectedStep();
            if (!step) return;
            step.expected_output = ui.expectedOutputInput.value;
            persistDraft();
        });
        ui.actionTypeSelect.addEventListener('change', () => {
            const step = selectedStep();
            if (!step) return;
            applyActionType(step, ui.actionTypeSelect.value);
        });
        ui.keywordSelect.addEventListener('change', () => {
            const step = selectedStep();
            if (!step) return;
            applyKeywordRef(step, ui.keywordSelect.value);
        });
        ui.stepValueInput.addEventListener('input', () => {
            const step = selectedStep();
            if (!step) return;
            step.value = ui.stepValueInput.value;
            step.hasValue = step.value !== '';
            if (String(step.xpath || '').includes('{{var}}')) {
                step.locatorVerified = false;
                step.locatorUnique = false;
                step.locatorMatchCount = 0;
                step.locatorReason = 'value changed — replay or verify locator';
                updatePrimaryLocatorUi(step);
            }
            touchStep(step, { needsReplay: true });
            renderStepErrors(step);
            updateStatusBadge(step.recorderStatus);
            refreshStepRow(step);
            updateStats();
            persistDraft();
        });
        ui.primaryLocatorInput.addEventListener('input', () => {
            const step = selectedStep();
            if (!step) return;
            step.xpath = ui.primaryLocatorInput.value;
            step.locatorKind = locatorKindFor(step.xpath);
            step.locatorScore = 0;
            step.locatorUnique = false;
            step.locatorMatchCount = 0;
            step.locatorType = '';
            step.locatorReason = 'manually edited — verify locator';
            step.locatorFallback = false;
            step.locatorEdited = true;
            step.locatorVerified = false;
            if (ui.stepValueInput) ui.stepValueInput.placeholder = keywordPlaceholder(step);
            touchStep(step, { needsReplay: true });
            updatePrimaryLocatorUi(step);
            renderStepErrors(step);
            updateStatusBadge(step.recorderStatus);
            refreshStepRow(step);
            updateStats();
            renderAlternatives(step);
            persistDraft();
        });

        const addFromInput = target => {
            const input = target === 'before' ? ui.beforeAddInput : ui.afterAddInput;
            const token = input.value.trim();
            if (!token) return;
            addHelperToken(target, token);
            input.value = '';
        };
        ui.beforeAddBtn.addEventListener('click', () => addFromInput('before'));
        ui.afterAddBtn.addEventListener('click', () => addFromInput('after'));
        ui.beforeAddInput.addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                addFromInput('before');
            }
        });
        ui.afterAddInput.addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                addFromInput('after');
            }
        });
        const handleChipRemove = event => {
            const button = event.target && event.target.closest ? event.target.closest('[data-helper-target]') : null;
            if (!button) return;
            removeHelperToken(button.dataset.helperTarget, Number(button.dataset.helperIndex));
        };
        ui.beforeChips.addEventListener('click', handleChipRemove);
        ui.afterChips.addEventListener('click', handleChipRemove);
        ui.studio.querySelectorAll('.rec-preset-btn').forEach(button => {
            button.addEventListener('click', () => {
                const target = button.dataset.target === 'after' ? 'after' : 'before';
                const input = target === 'after' ? ui.afterAddInput : ui.beforeAddInput;
                input.value = button.dataset.preset || '';
                input.focus();
                try { input.setSelectionRange(input.value.length, input.value.length); } catch (_) {}
            });
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && ui.mainArea.classList.contains('editing')) closeDrawer();
        });
    };

    const init = () => {
        bindEvents();
        updateRecordUi();
        updateStats();
        populateHelperPresets();
        window.addEventListener('qa-account-changed', event => {
            syncAccount(event && event.detail ? event.detail.account : null);
        });
        const account = sideBridge().getAccount ? sideBridge().getAccount() : null;
        if (account) syncAccount(account);
    };

    window.__qaRecorderStudio = {
        syncAccount,
        activate,
        deactivate,
        getSavePreview: () => buildSavePreview(),
        requestSave: () => handleSaveRequest(),
        getState: () => ({
            active: rec.active,
            paused: rec.paused,
            projectId: rec.projectId,
            steps: rec.steps.length,
            selectedId: rec.selectedId,
            replayingAll: isReplayAllRunning(),
        }),
    };

    init();
})();
