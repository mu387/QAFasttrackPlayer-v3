(function () {
    'use strict';

    const el = id => document.getElementById(id);
    const ui = {
        settingsBtn: el('settingsBtn'),
        workspaceSwitch: el('workspaceSwitch'),
        spyWorkspaceBtn: el('spyWorkspaceBtn'),
        recorderWorkspaceBtn: el('recorderWorkspaceBtn'),
        recorderStudio: el('recorderStudio'),
        signup: el('signup'),
        signupEmailView: el('signupEmailView'),
        signupVerifyView: el('signupVerifyView'),
        signupPersonalView: el('signupPersonalView'),
        signupSignInView: el('signupSignInView'),
        signupQaFastTrackView: el('signupQaFastTrackView'),
        signupAccountView: el('signupAccountView'),
        accountPanelStatus: el('accountPanelStatus'),
        accountManageBtn: el('accountManageBtn'),
        accountRefreshBtn: el('accountRefreshBtn'),
        accountSignOutBtn: el('accountSignOutBtn'),
        accountCloseBtn: el('accountCloseBtn'),
        signupEmail: el('signupEmail'),
        signupPassword: el('signupPassword'),
        signupContinue: el('signupContinue'),
        signupError: el('signupError'),
        signInLink: el('signInLink'),
        signInEmail: el('signInEmail'),
        signInPassword: el('signInPassword'),
        signInBtn: el('signInBtn'),
        signUpBackBtn: el('signUpBackBtn'),
        signInError: el('signInError'),
        qaLoginLink: el('qaLoginLink'),
        qaFromSignInLink: el('qaFromSignInLink'),
        qaFromVerifyLink: el('qaFromVerifyLink'),
        qaSignInHint: el('qaSignInHint'),
        qaSignInEmail: el('qaSignInEmail'),
        qaSignInPassword: el('qaSignInPassword'),
        qaSignInBtn: el('qaSignInBtn'),
        qaBackToSpyLiteBtn: el('qaBackToSpyLiteBtn'),
        qaSignInError: el('qaSignInError'),
        verifyEmailLabel: el('verifyEmailLabel'),
        verifyCode: el('verifyCode'),
        verifyDevHint: el('verifyDevHint'),
        verifyBtn: el('verifyBtn'),
        resendBtn: el('resendBtn'),
        changeEmailBtn: el('changeEmailBtn'),
        verifyError: el('verifyError'),
        personalDomainLabel: el('personalDomainLabel'),
        useWorkEmailBtn: el('useWorkEmailBtn'),
        continueBasicBtn: el('continueBasicBtn'),
        personalError: el('personalError'),
        tools: el('tools'),
        statusDot: el('statusDot'),
        statusText: el('statusText'),
        tabInfo: el('tabInfo'),
        planBadge: el('planBadge'),
        accountEmail: el('accountEmail'),
        trialRow: el('trialRow'),
        trialBadge: el('trialBadge'),
        trialUpgradeBtn: el('trialUpgradeBtn'),
        trialExpired: el('trialExpired'),
        trialExpiredText: el('trialExpiredText'),
        trialExpiredPlansBtn: el('trialExpiredPlansBtn'),
        trialExpiredBasicBtn: el('trialExpiredBasicBtn'),
        plansCard: el('plansCard'),
        planStatus: el('planStatus'),
        planMessage: el('planMessage'),
        manageBillingBtn: el('manageBillingBtn'),
        refreshLicenseBtn: el('refreshLicenseBtn'),
        upgradeModal: el('upgradeModal'),
        upgradeClose: el('upgradeClose'),
        upgradeMessage: el('upgradeMessage'),
        startBtn: el('startBtn'),
        stopBtn: el('stopBtn'),
        clearBtn: el('clearBtn'),
        errorText: el('errorText'),
        liveTip: el('liveTip'),
        liveBody: el('liveBody'),
        liveLocator: el('liveLocator'),
        livePathRow: el('livePathRow'),
        livePathLabel: el('livePathLabel'),
        livePath: el('livePath'),
        copyLiveLocator: el('copyLiveLocator'),
        copyLivePath: el('copyLivePath'),
        liveLocked: el('liveLocked'),
        liveLockedText: el('liveLockedText'),
        unlockBtn: el('unlockBtn'),
        captures: el('captures'),
        captureCount: el('captureCount'),
        highlightResult: el('highlightResult'),
        closedHint: el('closedHint'),
        closedBtn: el('closedBtn'),
        closedResult: el('closedResult'),
        closedConsent: el('closedConsent'),
        closedRevokeBtn: el('closedRevokeBtn'),
        closedPermissionState: el('closedPermissionState'),
        filterAll: el('filterAll'),
        filterCss: el('filterCss'),
        filterXpath: el('filterXpath'),
        labType: el('labType'),
        labInput: el('labInput'),
        labVerifyBtn: el('labVerifyBtn'),
        labMeta: el('labMeta'),
        labCopyBtn: el('labCopyBtn'),
        labHighlightBtn: el('labHighlightBtn'),
        labMatches: el('labMatches'),
        labTryToggle: el('labTryToggle'),
        labTryMount: el('labTryMount'),
        copyRunner: el('copyRunner'),
        copyPlaywright: el('copyPlaywright'),
        copyPlaywrightJs: el('copyPlaywrightJs'),
        copySelenium: el('copySelenium'),
        copyCypress: el('copyCypress'),
        copyRawXpath: el('copyRawXpath'),
        copyBundle: el('copyBundle'),
        pomFramework: el('pomFramework'),
        pomLanguage: el('pomLanguage'),
        pomClassName: el('pomClassName'),
        pomCopyBtn: el('pomCopyBtn'),
        pomDownloadBtn: el('pomDownloadBtn'),
        pomPreview: el('pomPreview'),
        pomMessage: el('pomMessage'),
        plansCard: el('plansCard'),
        plansBody: el('plansBody'),
        togglePlans: el('togglePlans'),
        planSummary: el('planSummary'),
        recorderCard: el('recorderCard'),
        recorderBody: el('recorderBody'),
        toggleRecorder: el('toggleRecorder'),
        recSummary: el('recSummary'),
        liveCard: el('liveCard'),
        liveCardBody: el('liveCardBody'),
        toggleLive: el('toggleLive'),
        liveSummary: el('liveSummary'),
        capturesCard: el('capturesCard'),
        capturesBody: el('capturesBody'),
        toggleCaptures: el('toggleCaptures'),
        labCard: el('labCard'),
        labBody: el('labBody'),
        toggleLab: el('toggleLab'),
        labSummary: el('labSummary'),
        pomCard: el('pomCard'),
        pomBody: el('pomBody'),
        togglePom: el('togglePom'),
        pomSummary: el('pomSummary'),
        closedCard: el('closedCard'),
        closedBody: el('closedBody'),
        toggleClosed: el('toggleClosed'),
        closedSummary: el('closedSummary'),
        privacyCard: el('privacyCard'),
        privacyBody: el('privacyBody'),
        togglePrivacy: el('togglePrivacy'),
        privacySummary: el('privacySummary'),
        recSource: el('recSource'),
        recFormat: el('recFormat'),
        recResolution: el('recResolution'),
        recFps: el('recFps'),
        recQuality: el('recQuality'),
        recPointer: el('recPointer'),
        recRipple: el('recRipple'),
        recMic: el('recMic'),
        recSystemAudio: el('recSystemAudio'),
        recFileName: el('recFileName'),
        recStartBtn: el('recStartBtn'),
        recPauseBtn: el('recPauseBtn'),
        recStopBtn: el('recStopBtn'),
        recDot: el('recDot'),
        recStatus: el('recStatus'),
        recTimer: el('recTimer'),
        recMessage: el('recMessage'),
    };

    const PERSONAL_DOMAINS = new Set([
        'gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'rocketmail.com',
        'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'icloud.com', 'me.com',
        'mac.com', 'aol.com', 'protonmail.com', 'proton.me', 'pm.me', 'gmx.com',
        'gmx.net', 'mail.com', 'email.com', 'yandex.com', 'yandex.ru', 'web.de',
        'fastmail.com', 'tutanota.com', 'hey.com', 'zoho.com',
    ]);
    const PERSONAL_PATTERN = /^(yahoo|hotmail|outlook|live|gmx|yandex|protonmail|proton)\.[a-z.]+$/i;
    const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const QA_STAFF_DOMAIN_PATTERN = /(^|\.)qafasttrack\.com$/i;
    // Local testing shortcut for unpacked/dev builds only (store builds carry update_url).
    const DEV_VERIFY_CODE = '000000';
    const isDevBuild = () => {
        try {
            const manifest = chrome.runtime.getManifest();
            return !!manifest && !manifest.update_url;
        } catch (_) {
            return false;
        }
    };
    const hasDebuggerCapability = () => {
        try {
            const manifest = chrome.runtime.getManifest();
            const permissions = manifest && Array.isArray(manifest.permissions) ? manifest.permissions : [];
            return permissions.includes('debugger');
        } catch (_) {
            return false;
        }
    };

    const state = {
        account: null,
        workspace: 'spy',
        pendingEmail: '',
        pendingDomain: '',
        pendingPlan: 'business',
        pendingPassword: '',
        signupStep: 'email',
        tabId: null,
        tabUrl: '',
        pageTabId: null,
        runId: 0,
        active: false,
        pollTimer: null,
        captures: [],
        live: null,
        lockedShown: false,
        locatorFilter: 'all',
        labContext: null,
        labResult: null,
        qaProjects: [],
        qaSelectedProject: null,
        qaDrafts: null,
        qaKeywords: [],
        qaBeforeAfterSteps: [],
        qaCatalog: { pages: [], features: [] },
        closedConsentAccepted: false,
        closedScanning: false,
    };
    const ACCOUNT_SCOPED_STORAGE_KEYS = ['qaProjects', 'qaSelectedProject', 'recorderDrafts'];
    const CLOSED_CONSENT_STORAGE_KEY = 'closedShadowConsent';
    const CLOSED_CONSENT_VERSION = 1;

    const COLLAPSE_STORAGE_KEY = 'sectionCollapse';
    const sectionDefs = [
        { key: 'plans', card: ui.plansCard, body: ui.plansBody, toggle: ui.togglePlans, defaultCollapsed: true },
        { key: 'recorder', card: ui.recorderCard, body: ui.recorderBody, toggle: ui.toggleRecorder, defaultCollapsed: true },
        { key: 'live', card: ui.liveCard, body: ui.liveCardBody, toggle: ui.toggleLive, defaultCollapsed: false },
        { key: 'captures', card: ui.capturesCard, body: ui.capturesBody, toggle: ui.toggleCaptures, defaultCollapsed: false },
        { key: 'lab', card: ui.labCard, body: ui.labBody, toggle: ui.toggleLab, defaultCollapsed: true },
        { key: 'pom', card: ui.pomCard, body: ui.pomBody, toggle: ui.togglePom, defaultCollapsed: true },
        { key: 'closed', card: ui.closedCard, body: ui.closedBody, toggle: ui.toggleClosed, defaultCollapsed: true },
        { key: 'privacy', card: ui.privacyCard, body: ui.privacyBody, toggle: ui.togglePrivacy, defaultCollapsed: true },
    ];

    const applyCollapse = (def, collapsed) => {
        if (!def || !def.body || !def.toggle) return;
        def.collapsed = !!collapsed;
        def.body.hidden = def.collapsed;
        def.toggle.setAttribute('aria-expanded', String(!def.collapsed));
        def.toggle.title = def.collapsed ? 'Expand section' : 'Collapse section';
        if (def.card) def.card.classList.toggle('collapsed', def.collapsed);
    };

    const persistCollapseState = () => {
        const payload = {};
        sectionDefs.forEach(def => { if (def) payload[def.key] = !!def.collapsed; });
        try { chrome.storage.local.set({ [COLLAPSE_STORAGE_KEY]: payload }); } catch (_) {}
    };

    const toggleSection = key => {
        const def = sectionDefs.find(entry => entry && entry.key === key);
        if (!def) return;
        applyCollapse(def, !def.collapsed);
        persistCollapseState();
    };

    const ensureSectionExpanded = key => {
        const def = sectionDefs.find(entry => entry && entry.key === key);
        if (!def || !def.collapsed) return;
        applyCollapse(def, false);
        persistCollapseState();
    };

    const loadCollapseState = async () => {
        let stored = {};
        try {
            const result = await chrome.storage.local.get(COLLAPSE_STORAGE_KEY);
            stored = (result && result[COLLAPSE_STORAGE_KEY]) || {};
        } catch (_) {
            stored = {};
        }
        sectionDefs.forEach(def => {
            if (!def) return;
            const collapsed = typeof stored[def.key] === 'boolean' ? stored[def.key] : def.defaultCollapsed;
            applyCollapse(def, collapsed);
        });
    };

    const initCollapsibleSections = () => {
        sectionDefs.forEach(def => {
            if (!def || !def.body || !def.toggle) return;
            applyCollapse(def, def.defaultCollapsed);
            def.toggle.addEventListener('click', event => {
                event.stopPropagation();
                toggleSection(def.key);
            });
            const head = def.card && def.card.querySelector('.collapse-head');
            if (head) {
                head.addEventListener('click', event => {
                    if (event.target && event.target.closest && event.target.closest('button, input, select, a, .filters')) return;
                    toggleSection(def.key);
                });
            }
        });
        loadCollapseState();
    };

    const send = message => new Promise(resolve => {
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

    const copyText = async text => {
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
        } catch (_) {
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch (_) {}
            ta.remove();
        }
    };

    const setError = (node, message) => {
        if (!node) return;
        node.hidden = !message;
        node.textContent = message || '';
    };

    const isQaFastTrackAccount = () => !!(state.account
        && (state.account.kind === 'qafasttrack'
            || state.account.provider === 'qafasttrack'
            || state.account.integration === true));

    const isBusinessAccount = () => !!(state.account
        && (isQaFastTrackAccount() || (state.account.plan === 'business' && state.account.verified)));

    const isBusinessLicenseExpired = () => {
        if (isQaFastTrackAccount()) return false;
        const license = state.account && state.account.license;
        if (!license) return false;
        const planKey = String(license.plan || '');
        return license.active === false && planKey.startsWith('business');
    };

    const canUseRecorder = () => isQaFastTrackAccount()
        || !!(state.account && state.account.plan === 'business' && state.account.verified && !isBusinessLicenseExpired());

    const updateClosedUi = () => {
        if (!hasDebuggerCapability()) {
            if (ui.closedCard) ui.closedCard.hidden = true;
            if (ui.closedConsent) {
                ui.closedConsent.disabled = true;
                ui.closedConsent.checked = false;
            }
            if (ui.closedBtn) {
                ui.closedBtn.disabled = true;
                ui.closedBtn.textContent = 'Closed-shadow capture not available in Lite build';
            }
            if (ui.closedRevokeBtn) ui.closedRevokeBtn.hidden = true;
            if (ui.closedSummary) ui.closedSummary.textContent = 'Unavailable';
            if (ui.closedPermissionState) ui.closedPermissionState.textContent = 'Closed-shadow capture is available in the Advanced/Enterprise build.';
            return;
        }
        if (ui.closedCard) ui.closedCard.hidden = false;
        const business = isBusinessAccount();
        const consented = !!(ui.closedConsent && ui.closedConsent.checked);
        if (ui.closedConsent) ui.closedConsent.disabled = !business || state.closedScanning;
        if (ui.closedBtn) {
            ui.closedBtn.disabled = !business || !consented || state.closedScanning;
            ui.closedBtn.textContent = state.closedConsentAccepted
                ? 'Scan for closed shadow roots'
                : 'Enable closed-shadow capture';
        }
        if (ui.closedRevokeBtn) {
            ui.closedRevokeBtn.hidden = !state.closedConsentAccepted;
            ui.closedRevokeBtn.disabled = state.closedScanning;
        }
        if (ui.closedPermissionState) {
            ui.closedPermissionState.textContent = state.closedConsentAccepted
                ? 'Closed-shadow capture: enabled by your consent. Chrome debugger attaches only when you click Scan and detaches automatically.'
                : 'Closed-shadow capture: off. Accept the terms and click Enable to opt in.';
        }
        if (ui.closedHint) {
            ui.closedHint.innerHTML = business
                ? 'Closed roots cannot be read through <code>element.shadowRoot</code>. Chrome requires debugger support in the extension manifest; QA FastTrack does not attach the debugger until you accept the terms below and click Enable.'
                : 'Available on the Business plan.';
        }
    };

    const loadClosedConsent = async () => {
        if (!hasDebuggerCapability()) {
            state.closedConsentAccepted = false;
            try { await chrome.storage.local.remove(CLOSED_CONSENT_STORAGE_KEY); } catch (_) {}
            updateClosedUi();
            return;
        }
        let accepted = false;
        try {
            const stored = await chrome.storage.local.get(CLOSED_CONSENT_STORAGE_KEY);
            const consent = stored && stored[CLOSED_CONSENT_STORAGE_KEY];
            accepted = !!(consent && consent.accepted === true && Number(consent.version) === CLOSED_CONSENT_VERSION);
        } catch (_) {}
        state.closedConsentAccepted = accepted;
        if (ui.closedConsent) ui.closedConsent.checked = accepted;
        if (ui.closedSummary) ui.closedSummary.textContent = accepted ? 'Enabled' : 'Off';
        updateClosedUi();
    };

    const clearClosedConsent = async () => {
        try { await chrome.storage.local.remove(CLOSED_CONSENT_STORAGE_KEY); } catch (_) {}
        state.closedConsentAccepted = false;
        if (ui.closedConsent) ui.closedConsent.checked = false;
        if (ui.closedResult) ui.closedResult.textContent = 'Closed-shadow capture disabled and consent cleared.';
        if (ui.closedSummary) ui.closedSummary.textContent = 'Off';
        updateClosedUi();
    };

    const handleClosedConsentChange = () => {
        if (ui.closedConsent && !ui.closedConsent.checked && state.closedConsentAccepted) {
            clearClosedConsent();
            return;
        }
        updateClosedUi();
    };

    const disableClosedAccess = async () => {
        if (state.closedScanning) return;
        await clearClosedConsent();
    };

    const TRIAL_DAYS = 14;
    const getTrialState = account => {
        if (!account || account.kind === 'qafasttrack' || account.provider === 'qafasttrack') return null;
        const license = account.license || {};
        const planKey = String(license.plan || account.planLabel || '');
        if (planKey !== 'business_trial') return null;
        const end = new Date(license.trial_ends_at || '');
        if (Number.isNaN(end.getTime())) return null;
        const msLeft = end.getTime() - Date.now();
        const expired = license.active === false || license.license_status === 'expired' || msLeft <= 0;
        if (expired) return { expired: true, day: TRIAL_DAYS, daysLeft: 0, endsAt: end };
        const daysLeft = Math.min(TRIAL_DAYS, Math.max(1, Math.ceil(msLeft / 86400000)));
        const day = Math.min(TRIAL_DAYS, Math.max(1, TRIAL_DAYS - daysLeft + 1));
        return { expired: false, day, daysLeft, endsAt: end };
    };

    const setStatus = (text, active) => {
        ui.statusText.textContent = text;
        ui.statusDot.classList.toggle('on', !!active);
        ui.startBtn.disabled = !!active || isBusinessLicenseExpired();
        ui.stopBtn.disabled = !active;
    };

    const defaultStatus = () => {
        if (isBusinessLicenseExpired()) return 'Trial ended — choose a plan or switch to free Basic';
        if (!state.active) return 'Idle';
        return state.account && state.account.plan === 'basic'
            ? 'Spying — regular DOM only'
            : 'Spying — hover an element, click to capture';
    };

    const blockedUrl = url => /^(chrome|edge|about|devtools|chrome-extension|view-source):/i.test(url || '');

    const isAdvancedPayload = payload => {
        if (!payload) return false;
        if (Number(payload.depth || 0) > 0) return true;
        if (Array.isArray(payload.shadowChain) && payload.shadowChain.length) return true;
        if (Array.isArray(payload.iframeChain) && payload.iframeChain.length) return true;
        return String(payload.value || '').trim() !== '';
    };

    const setWorkspaceMode = mode => {
        const canRecorder = mode === 'recorder' && canUseRecorder();
        state.workspace = canRecorder ? 'recorder' : 'spy';
        const recorderMode = state.workspace === 'recorder';
        document.body.classList.toggle('recorder-mode', recorderMode);
        if (ui.recorderStudio) ui.recorderStudio.hidden = !recorderMode;
        if (ui.spyWorkspaceBtn) ui.spyWorkspaceBtn.classList.toggle('active', !recorderMode);
        if (ui.recorderWorkspaceBtn) ui.recorderWorkspaceBtn.classList.toggle('active', recorderMode);
        if (recorderMode) {
            if (ui.tools) ui.tools.hidden = false;
            try { window.__qaRecorderStudio?.activate?.(); } catch (_) {}
        } else {
            if (ui.tools) ui.tools.hidden = !state.account;
            try { window.__qaRecorderStudio?.deactivate?.(); } catch (_) {}
        }
    };

    const updateAccountPanel = () => {
        if (!ui.accountPanelStatus) return;
        const account = state.account;
        if (!account) {
            ui.accountPanelStatus.textContent = '';
            return;
        }
        const trial = getTrialState(account);
        let label = account.email || '';
        if (isQaFastTrackAccount()) {
            const client = account.clientId ? ` · Client #${account.clientId}` : '';
            label += ` · QA FastTrack client${client} · Full Lite + Integration`;
            ui.accountPanelStatus.textContent = label;
            return;
        }
        if (isBusinessLicenseExpired()) label += ' · Business trial ended';
        else if (trial) label += ` · Business trial (day ${trial.day} of ${TRIAL_DAYS})`;
        else if (isBusinessAccount()) label += ' · Business';
        else label += ' · Basic (free)';
        if (!account.verified) label += ' · email not verified';
        ui.accountPanelStatus.textContent = label;
    };

    const updateTrialUi = () => {
        const account = state.account;
        const trial = getTrialState(account);
        const expired = isBusinessLicenseExpired();
        if (ui.trialRow) {
            if (trial) {
                ui.trialRow.hidden = false;
                ui.trialRow.classList.toggle('expired', trial.expired);
                const endLabel = formatPlanDate((account.license || {}).trial_ends_at);
                ui.trialBadge.textContent = trial.expired
                    ? `Trial ended${endLabel ? ` ${endLabel}` : ''}`
                    : `Trial Day ${trial.day} of ${TRIAL_DAYS} · ${trial.daysLeft} day${trial.daysLeft === 1 ? '' : 's'} left${endLabel ? ` · ends ${endLabel}` : ''}`;
                ui.trialUpgradeBtn.hidden = false;
            } else {
                ui.trialRow.hidden = true;
                ui.trialUpgradeBtn.hidden = true;
            }
        }
        if (ui.trialExpired) {
            ui.trialExpired.hidden = !expired;
            if (expired) {
                const lic = (account && account.license) || {};
                const endLabel = formatPlanDate(lic.trial_ends_at || lic.license_expires_at);
                ui.trialExpiredText.textContent = `Your ${lic.plan === 'business_trial' ? '14-day Business trial' : 'Business license'} has ended${endLabel ? ` on ${endLabel}` : ''}. Pick a plan to keep Business features, or continue with a free Basic account using a personal email.`;
            }
        }
        if (ui.startBtn) ui.startBtn.disabled = !!state.active || expired;
        updateAccountPanel();
    };

    const updateAccountUi = () => {
        const account = state.account;
        if (!account) {
            ui.planBadge.textContent = '';
            ui.planBadge.className = 'badge';
            ui.accountEmail.textContent = '';
            if (ui.trialRow) ui.trialRow.hidden = true;
            if (ui.trialExpired) ui.trialExpired.hidden = true;
            if (ui.planSummary) ui.planSummary.textContent = '';
            if (ui.plansCard) ui.plansCard.hidden = false;
            if (ui.accountManageBtn) ui.accountManageBtn.hidden = false;
            if (ui.accountRefreshBtn) ui.accountRefreshBtn.hidden = false;
            if (ui.workspaceSwitch) ui.workspaceSwitch.hidden = true;
            try { window.__qaRecorderStudio?.syncAccount?.(null); } catch (_) {}
            if (state.workspace === 'recorder') setWorkspaceMode('spy');
            updateAccountPanel();
            updateClosedUi();
            return;
        }
        const qaFastTrack = isQaFastTrackAccount();
        const business = isBusinessAccount();
        const trial = getTrialState(account);
        const expired = isBusinessLicenseExpired();
        if (qaFastTrack) {
            ui.planBadge.textContent = 'QA FastTrack · Full + Integration';
            ui.planBadge.className = 'badge business';
        } else if (expired) {
            ui.planBadge.textContent = 'Trial ended';
            ui.planBadge.className = 'badge basic';
        } else if (trial) {
            ui.planBadge.textContent = 'Business · Trial';
            ui.planBadge.className = 'badge business';
        } else {
            ui.planBadge.textContent = business ? 'Business · Full Lite' : 'Basic · Personal email';
            ui.planBadge.className = 'badge ' + (business ? 'business' : 'basic');
        }
        ui.accountEmail.textContent = account.email || '';
        if (ui.plansCard) ui.plansCard.hidden = qaFastTrack;
        if (ui.accountManageBtn) ui.accountManageBtn.hidden = qaFastTrack;
        if (ui.accountRefreshBtn) ui.accountRefreshBtn.hidden = qaFastTrack;
        updateClosedUi();
        if (business) {
            clearLocked();
        }
        const recorderUnlocked = canUseRecorder();
        if (ui.workspaceSwitch) ui.workspaceSwitch.hidden = !recorderUnlocked;
        if (!recorderUnlocked && state.workspace === 'recorder') setWorkspaceMode('spy');
        if (recorderUnlocked) {
            if (ui.spyWorkspaceBtn) ui.spyWorkspaceBtn.classList.toggle('active', state.workspace !== 'recorder');
            if (ui.recorderWorkspaceBtn) ui.recorderWorkspaceBtn.classList.toggle('active', state.workspace === 'recorder');
        }
        renderCaptures();
        updatePlanUi();
        updateTrialUi();
        try { window.__qaRecorderStudio?.syncAccount?.(account); } catch (_) {}
    };

    const clearLocked = () => {
        state.lockedShown = false;
        ui.liveLocked.hidden = true;
        ui.liveBody.hidden = false;
    };

    const showLocked = () => {
        if (isBusinessAccount()) return;
        state.lockedShown = true;
        state.live = null;
        ui.liveBody.hidden = true;
        ui.liveLocked.hidden = false;
        ui.liveTip.textContent = 'Locked';
        ui.liveLocator.textContent = '—';
        ui.livePathRow.hidden = true;
        ui.livePath.textContent = '—';
        ui.copyLiveLocator.disabled = true;
        ui.copyLivePath.disabled = true;
        if (ui.liveSummary) ui.liveSummary.textContent = 'Locked';
    };

    const refreshTab = async () => {
        const tab = await send({ type: 'spy:activeTab' });
        state.tabId = tab.tabId || null;
        state.tabUrl = tab.url || '';
        if (state.tabId && !blockedUrl(state.tabUrl)) state.pageTabId = state.tabId;
        let label = '';
        try {
            label = state.tabUrl ? new URL(state.tabUrl).hostname : '';
        } catch (_) {
            label = '';
        }
        ui.tabInfo.textContent = label || (tab.title || '');
        if (!state.tabId) {
            setError(ui.errorText, 'No active tab found.');
        } else if (blockedUrl(state.tabUrl)) {
            setError(ui.errorText, 'Chrome internal pages cannot be inspected. Open a normal website first.');
        } else {
            setError(ui.errorText, '');
        }
    };

    const renderLive = payload => {
        state.live = payload || null;
        clearLocked();
        const locator = payload && payload.locator ? payload.locator : '';
        const path = payload && payload.value ? payload.value : '';
        const iframeChain = payload && Array.isArray(payload.iframeChain) ? payload.iframeChain : [];
        const shadowChain = payload && Array.isArray(payload.shadowChain) ? payload.shadowChain : [];
        const hasContext = !!path || iframeChain.length > 0 || shadowChain.length > 0;
        ui.liveLocator.textContent = locator || '—';
        ui.livePathRow.hidden = !hasContext;
        if (ui.livePathLabel) {
            if (iframeChain.length && shadowChain.length) ui.livePathLabel.textContent = 'Frame + Shadow';
            else if (iframeChain.length) ui.livePathLabel.textContent = 'Iframe';
            else if (shadowChain.length) ui.livePathLabel.textContent = 'Shadow DOM';
            else ui.livePathLabel.textContent = 'Path';
        }
        ui.livePath.textContent = path || '—';
        ui.liveTip.textContent = payload && payload.tip ? payload.tip : '';
        ui.copyLiveLocator.disabled = !locator;
        ui.copyLivePath.disabled = !path;
        if (ui.liveSummary) {
            if (locator) ui.liveSummary.textContent = locator.length > 28 ? locator.slice(0, 26) + '…' : locator;
            else ui.liveSummary.textContent = 'Hover an element';
        }
    };

    const make = (tagName, className, text) => {
        const node = document.createElement(tagName);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = String(text);
        return node;
    };

    const captureItemList = capture => {
        const all = capture && capture.allLocators;
        if (!all || !Array.isArray(all.groups)) return [];
        const out = [];
        all.groups.forEach(group => (group.items || []).forEach(item => out.push(item)));
        return out;
    };

    const captureRecommended = capture => {
        const items = captureItemList(capture);
        return items.find(item => item.recommended) || items[0] || null;
    };

    const scoreClassFor = score => {
        if (score >= 85) return 'safe';
        if (score >= 65) return 'good';
        if (score >= 45) return 'risk';
        return 'brittle';
    };

    const itemScoreValue = item => {
        if (!item) return 0;
        if (typeof item.score === 'number' && Number.isFinite(item.score)) {
            return Math.max(0, Math.min(100, Math.round(item.score)));
        }
        let score = 0;
        const matches = Number(item.matchCount || 0);
        if (matches === 1) score += 45;
        else if (matches > 1) score += 10;
        if (item.stability === 'stable') score += 30;
        else if (item.stability === 'ok') score += 15;
        if (item.type === 'semantic') {
            const selector = String(item.selector || '').toLowerCase();
            if (/^getbytestid\(/.test(selector)) score += 24;
            else if (/^getby(?:role|label)\(/.test(selector)) score += 22;
            else if (/^getby(?:placeholder|alttext|title)\(/.test(selector)) score += 18;
            else if (/^getbytext\(/.test(selector)) score += 14;
            else score += 12;
        } else if (item.type === 'id') score += 18;
        else if (item.type === 'sel') score += 8;
        else if (item.type === 'xpath') score += 6;
        else score += 4;
        if (/absolute|index-based/i.test(item.reason || '')) score -= 25;
        if (/dynamic|hashed|volatile/i.test(item.reason || '')) score -= 12;
        if (matches > 1) score -= 15;
        return Math.max(0, Math.min(100, Math.round(score)));
    };

    const itemScoreLabel = item => {
        if (item && item.scoreLabel) return item.scoreLabel;
        const score = itemScoreValue(item);
        if (score >= 85) return 'CI-safe';
        if (score >= 65) return 'Good';
        if (score >= 45) return 'Risky';
        return 'Brittle';
    };

    const chainForBundle = chain => (Array.isArray(chain) ? chain : []).map(item => ({
        kind: item && item.kind ? String(item.kind) : '',
        selector: String(item && (item.selector || item.cssSelector) || ''),
        cssSelector: String(item && item.cssSelector || ''),
        label: String(item && item.label || ''),
        shadowHosts: Array.isArray(item && item.shadowHosts) ? item.shadowHosts : [],
    })).filter(item => item.selector || item.cssSelector);

    const exposureForBundle = chain => (Array.isArray(chain) ? chain : []).map(item => ({
        kind: String(item && item.kind || 'menuTrigger'),
        action: String(item && item.action || 'hover'),
        fallbackAction: String(item && item.fallbackAction || 'click'),
        locator: String(item && item.locator || ''),
        label: String(item && item.label || ''),
        tag: String(item && item.tag || ''),
    })).filter(item => item.locator);

    const exposureSummary = chain => {
        const list = exposureForBundle(chain);
        if (!list.length) return '';
        return list.map(item => `${item.action} ${item.label || item.locator}`).join(' › ');
    };

    const exposureFromContext = context => exposureForBundle(context && context.exposureChain);

    const bundleItemView = item => ({
        selector: item.selector || '',
        type: item.type || '',
        group: item.group || '',
        score: itemScoreValue(item),
        scoreLabel: itemScoreLabel(item),
        stability: item.stability || '',
        matchCount: Number(item.matchCount || 0),
        reason: item.reason || '',
        highlightLocator: item.highlightLocator || item.selector || '',
    });

    const buildCaptureBundle = capture => {
        const all = (capture && capture.allLocators) || {};
        const rec = captureRecommended(capture);
        let alternatives = [];
        if (all.bundle && Array.isArray(all.bundle.alternatives)) {
            alternatives = all.bundle.alternatives.slice(0, 5).map(item => bundleItemView(item));
        } else {
            const seen = new Set();
            alternatives = captureItemList(capture)
                .slice()
                .sort((a, b) => itemScoreValue(b) - itemScoreValue(a))
                .filter(item => {
                    if (!item || !item.selector) return false;
                    if (rec && item.selector === rec.selector) return false;
                    if (seen.has(item.selector)) return false;
                    seen.add(item.selector);
                    return true;
                })
                .slice(0, 5)
                .map(item => bundleItemView(item));
        }
        return {
            version: 1,
            generatedAt: new Date().toISOString(),
            pageUrl: state.tabUrl || '',
            tag: all.tag || '',
            label: all.label || '',
            score: rec ? itemScoreValue(rec) : null,
            scoreLabel: rec ? itemScoreLabel(rec) : '',
            primary: rec ? bundleItemView(rec) : null,
            alternatives: alternatives,
            context: {
                depth: Number(capture && capture.depth != null ? capture.depth : 0),
                traversal: String(capture && capture.value || ''),
                iframeChain: chainForBundle(capture && capture.iframeChain),
                shadowChain: chainForBundle(capture && capture.shadowChain),
                exposureChain: exposureForBundle(capture && capture.exposureChain),
            },
        };
    };

    const itemTypeLabel = item => ({ id: 'ID', css: 'CSS', xpath: 'XPATH', sel: 'SEL', semantic: 'SEM' }[item && item.type] || 'CSS');

    const itemStabilityLabel = item => {
        if (!item) return '';
        if (!item.unique) return 'Multiple';
        if (item.stability === 'stable') return 'Stable';
        if (item.stability === 'ok') return 'Fragile-ish';
        return 'Fragile';
    };

    const itemStabilityClass = item => {
        if (!item) return 'stable';
        if (!item.unique) return 'ok';
        return item.stability === 'stable' ? 'stable' : item.stability === 'ok' ? 'ok' : 'fragile';
    };

    const buildContextChip = capture => {
        const parts = [];
        const iframes = Array.isArray(capture.iframeChain) ? capture.iframeChain : [];
        const shadows = Array.isArray(capture.shadowChain) ? capture.shadowChain : [];
        if (iframes.length) parts.push('iframe ' + iframes.map(item => String(item.selector || '')).filter(Boolean).join(' › '));
        if (shadows.length) parts.push('shadow ' + shadows.map(item => String(item.selector || '')).filter(Boolean).join(' › '));
        const exposure = exposureSummary(capture && capture.exposureChain);
        if (exposure) parts.push('expose ' + exposure);
        if (!parts.length) return '';
        return parts.join(' › ');
    };

    const visibleLocatorGroups = groups => {
        const list = Array.isArray(groups) ? groups : [];
        if (state.locatorFilter === 'css') return list.filter(group => group.key === 'id' || group.key === 'css');
        if (state.locatorFilter === 'xpath') return list.filter(group => group.key === 'xpath');
        return list;
    };

    const contextFromCapture = capture => ({
        tabId: (capture && capture.tabId) || state.pageTabId || state.tabId,
        depth: capture && capture.depth != null ? capture.depth : 0,
        shadowChain: Array.isArray(capture && capture.shadowChain) ? capture.shadowChain : [],
        iframeChain: Array.isArray(capture && capture.iframeChain) ? capture.iframeChain : [],
        exposureChain: exposureForBundle(capture && capture.exposureChain),
    });

    const contextFromLab = () => {
        const context = state.labContext || {};
        return {
            tabId: context.tabId || state.pageTabId || state.tabId,
            depth: context.depth != null ? context.depth : 0,
            shadowChain: Array.isArray(context.shadowChain) ? context.shadowChain : [],
            iframeChain: Array.isArray(context.iframeChain) ? context.iframeChain : [],
            exposureChain: exposureForBundle(context.exposureChain),
        };
    };

    const toggleTryPanel = panel => {
        if (!panel) return;
        const willOpen = panel.hidden;
        document.querySelectorAll('.try-panel').forEach(node => { node.hidden = true; });
        panel.hidden = !willOpen;
    };

    const runTryAction = async (getContext, getLocator, action, text, pressEnter, resultNode, buttons) => {
        if (!isBusinessAccount()) {
            openUpgradeModal();
            return;
        }
        const locator = typeof getLocator === 'function' ? getLocator() : getLocator;
        if (!locator) {
            resultNode.className = 'try-result bad';
            resultNode.textContent = 'Enter a locator first.';
            return;
        }
        const context = (typeof getContext === 'function' ? getContext() : getContext) || {};
        const tabId = context.tabId || state.pageTabId || state.tabId;
        if (!tabId) {
            resultNode.className = 'try-result bad';
            resultNode.textContent = 'Open the captured page first.';
            return;
        }
        buttons.forEach(button => { button.disabled = true; });
        resultNode.className = 'try-result why';
        resultNode.textContent = 'Running…';
        try {
            const result = await send({
                type: 'spy:tryAction',
                tabId,
                payload: {
                    locator,
                    action,
                    text: text || '',
                    pressEnter: !!pressEnter,
                    depth: context.depth == null ? 0 : context.depth,
                    shadowChain: context.shadowChain || [],
                    iframeChain: context.iframeChain || [],
                    exposureChain: context.exposureChain || [],
                    matchIndex: 0,
                },
            });
            if (result && result.ok) {
                let label = 'Done';
                if (action === 'click') label = 'Clicked';
                else if (action === 'type') label = pressEnter ? 'Typed + Enter' : 'Typed';
                else if (action === 'clear') label = 'Cleared';
                else if (action === 'hover') label = 'Hovered';
                resultNode.className = 'try-result ok';
                resultNode.textContent = `${label} ✓`;
            } else {
                resultNode.className = 'try-result bad';
                resultNode.textContent = (result && result.error) || 'Action failed.';
            }
        } catch (error) {
            resultNode.className = 'try-result bad';
            resultNode.textContent = String(error && error.message || error || 'Action failed.');
        } finally {
            buttons.forEach(button => { button.disabled = false; });
        }
    };

    const buildTryPanel = (getContext, getLocator) => {
        const panel = make('div', 'try-panel');
        panel.hidden = true;
        const row = make('div', 'try-row');
        const clickBtn = make('button', 'mini primary', 'Click');
        clickBtn.type = 'button';
        clickBtn.title = 'Click the element on the live page';
        const typeInput = make('input', 'try-input');
        typeInput.type = 'text';
        typeInput.placeholder = 'Text to type…';
        typeInput.spellcheck = false;
        const typeBtn = make('button', 'mini', 'Type');
        typeBtn.type = 'button';
        typeBtn.title = 'Append text to input / textarea / contenteditable';
        const enterLabel = make('label', 'try-enter');
        const enterCheck = document.createElement('input');
        enterCheck.type = 'checkbox';
        enterLabel.appendChild(enterCheck);
        enterLabel.appendChild(document.createTextNode(' Enter'));
        const clearBtn = make('button', 'mini', 'Clear');
        clearBtn.type = 'button';
        clearBtn.title = 'Clear the field value';
        const hoverBtn = make('button', 'mini', 'Hover');
        hoverBtn.type = 'button';
        hoverBtn.title = 'Dispatch hover events on the element';
        const resultNode = make('span', 'try-result why', '');
        const buttons = [clickBtn, typeBtn, clearBtn, hoverBtn];
        const run = (action, pressEnter) => runTryAction(getContext, getLocator, action, typeInput.value, pressEnter, resultNode, buttons);
        clickBtn.addEventListener('click', () => run('click', false));
        typeBtn.addEventListener('click', () => run('type', enterCheck.checked));
        typeInput.addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                run('type', enterCheck.checked);
            }
        });
        clearBtn.addEventListener('click', () => run('clear', false));
        hoverBtn.addEventListener('click', () => run('hover', false));
        [clickBtn, typeInput, enterLabel, typeBtn, clearBtn, hoverBtn].forEach(node => row.appendChild(node));
        panel.appendChild(row);
        panel.appendChild(resultNode);
        return panel;
    };

    const makeTryButton = panel => {
        const button = make('button', 'mini play', '▶ Try');
        button.type = 'button';
        button.title = 'Try this locator on the live page: click, type, clear or hover (frame/shadow context auto-handled)';
        button.addEventListener('click', () => {
            if (!isBusinessAccount()) {
                openUpgradeModal();
                return;
            }
            toggleTryPanel(panel);
        });
        return button;
    };

    const renderLocatorItem = (capture, item) => {
        const row = make('div', 'loc' + (item.recommended ? ' pick' : ''));
        const top = make('div', 'loc-top');
        top.appendChild(make('span', 'type ' + (item.type || 'css'), itemTypeLabel(item)));
        const code = make('code', '', item.selector || '');
        code.title = 'Click to load in Locator lab';
        code.addEventListener('click', () => loadLabForCapture(capture, item.selector, true));
        top.appendChild(code);
        const matchClass = item.unique ? 'one' : (Number(item.matchCount) > 1 ? 'many' : 'zero');
        top.appendChild(make('span', 'match ' + matchClass, String(item.matchCount == null ? 0 : item.matchCount)));
        row.appendChild(top);
        const sub = make('div', 'loc-sub');
        sub.appendChild(make('span', 'stab ' + itemStabilityClass(item), itemStabilityLabel(item)));
        const score = itemScoreValue(item);
        const scoreBadge = make('span', 'score ' + scoreClassFor(score), `${score}/100 · ${itemScoreLabel(item)}`);
        scoreBadge.title = 'Stability score: uniqueness, attribute quality, volatility and selector depth';
        sub.appendChild(scoreBadge);
        if (item.reason) sub.appendChild(make('span', 'why', item.reason));
        sub.appendChild(make('span', 'grow'));
        const copy = make('button', 'mini', 'Copy');
        copy.addEventListener('click', () => copyText(item.selector));
        sub.appendChild(copy);
        const test = make('button', 'mini', 'Test');
        test.title = 'Highlight this locator on the page';
        test.addEventListener('click', () => {
            loadLabForCapture(capture, item.selector, true);
            highlightCapture(capture, item.highlightLocator || item.selector);
        });
        sub.appendChild(test);
        const tryPanel = buildTryPanel(() => contextFromCapture(capture), () => item.selector);
        sub.appendChild(makeTryButton(tryPanel));
        row.appendChild(sub);
        row.appendChild(tryPanel);
        return row;
    };

    const renderLegacyCapture = capture => {
        const card = make('div', 'capture');
        const meta = make('div', 'meta');
        meta.appendChild(make('span', 'when', new Date(capture.capturedAt || Date.now()).toLocaleTimeString()));
        const buttons = make('span', 'row');
        const highlight = make('button', 'btn small', 'Highlight');
        highlight.addEventListener('click', () => highlightCapture(capture));
        buttons.appendChild(highlight);
        const copyLoc = make('button', 'btn small', 'Copy locator');
        copyLoc.addEventListener('click', () => copyText(capture.locator));
        buttons.appendChild(copyLoc);
        const copyPath = make('button', 'btn small', 'Copy path');
        copyPath.disabled = !capture.value;
        copyPath.addEventListener('click', () => copyText(capture.value));
        buttons.appendChild(copyPath);
        meta.appendChild(buttons);
        card.appendChild(meta);
        const locLine = make('div', 'line');
        locLine.appendChild(make('code', '', capture.locator || '—'));
        card.appendChild(locLine);
        if (capture.value) {
            const pathLine = make('div', 'line');
            pathLine.appendChild(make('code', '', capture.value));
            card.appendChild(pathLine);
        }
        if (capture.tip) card.appendChild(make('div', 'tag', capture.tip));
        return card;
    };

    const buildCaptureCard = capture => {
        const all = capture.allLocators;
        const card = make('div', 'capture' + (capture.expanded ? ' open' : ''));
        const head = make('div', 'cap-head');
        const headLeft = document.createElement('div');
        const title = make('div', 'cap-title');
        title.appendChild(make('span', 'elchip', all.tag || 'element'));
        title.appendChild(make('span', 'cap-name', all.label || capture.locator || 'Element'));
        headLeft.appendChild(title);
        const sub = make('div', 'cap-sub');
        sub.appendChild(make('span', '', new Date(capture.capturedAt || Date.now()).toLocaleTimeString()));
        sub.appendChild(make('span', '', '·'));
        const contextChip = buildContextChip(capture);
        if (contextChip) {
            const chip = make('span', 'pathchip', contextChip);
            chip.title = capture.value || contextChip;
            sub.appendChild(chip);
        }
        headLeft.appendChild(sub);
        head.appendChild(headLeft);
        const rec = captureRecommended(capture);
        if (rec) {
            const score = itemScoreValue(rec);
            const qClass = score >= 85 ? '' : score >= 65 ? ' ok' : ' warn';
            const qText = `${score}/100 · ${itemScoreLabel(rec)}`;
            const quality = make('span', 'quality' + qClass, qText);
            quality.title = `${rec.matchCount} match${Number(rec.matchCount) === 1 ? '' : 'es'}${rec.unique ? ' · unique' : ''}${rec.reason ? ' · ' + rec.reason : ''}`;
            head.appendChild(quality);
        }
        card.appendChild(head);

        const hasPath = !!String(capture.value || '').trim();
        const bestValue = hasPath ? String(capture.value) : String(capture.locator || (rec && rec.selector) || '');
        const best = make('div', 'best-row');
        const bestLabel = make('div', 'best-label');
        bestLabel.appendChild(make('span', '', hasPath ? 'Recommended path' : 'Recommended locator'));
        if (rec) {
            bestLabel.appendChild(make('span', 'best-match', `${itemScoreValue(rec)}/100 · ${itemScoreLabel(rec)} · ${rec.matchCount} match${Number(rec.matchCount) === 1 ? '' : 'es'}${rec.unique ? ' · unique' : ''}`));
        }
        best.appendChild(bestLabel);
        const bestCode = make('div', 'best-code');
        bestCode.appendChild(make('code', '', hasPath ? bestValue.replace(/\s*\|\|\s*/g, '\n') : bestValue));
        const bestCopy = make('button', 'mini primary', hasPath ? 'Copy path' : 'Copy');
        bestCopy.addEventListener('click', () => copyText(bestValue));
        bestCode.appendChild(bestCopy);
        const bestHl = make('button', 'mini', 'Highlight');
        bestHl.addEventListener('click', () => highlightCapture(capture));
        bestCode.appendChild(bestHl);
        if (isBusinessAccount()) {
            const bestBundle = make('button', 'mini', 'Bundle');
            bestBundle.title = 'Copy locator bundle (primary + ranked alternatives + context) as JSON';
            bestBundle.addEventListener('click', () => copyText(JSON.stringify(buildCaptureBundle(capture), null, 2)));
            bestCode.appendChild(bestBundle);
        }
        const bestTryPanel = buildTryPanel(
            () => contextFromCapture(capture),
            () => (rec ? rec.selector : (capture.locator || capture.value || ''))
        );
        bestCode.appendChild(makeTryButton(bestTryPanel));
        best.appendChild(bestCode);
        best.appendChild(bestTryPanel);
        if (isBusinessAccount()) {
            const bundlePreview = buildCaptureBundle(capture);
            best.appendChild(make('div', 'why', `Bundle: primary + ${bundlePreview.alternatives.length} ranked alternative${bundlePreview.alternatives.length === 1 ? '' : 's'} · context-aware`));
        }
        card.appendChild(best);

        const actions = make('div', 'cap-actions');
        const copyScoped = make('button', 'mini', hasPath ? 'Copy scoped locator' : 'Copy locator');
        copyScoped.addEventListener('click', () => copyText(capture.locator || ''));
        actions.appendChild(copyScoped);
        actions.appendChild(make('span', 'grow'));
        const items = captureItemList(capture);
        const toggle = make('button', 'toggle', `All locators (${all.total || items.length}) `);
        toggle.appendChild(make('span', 'caret', '▾'));
        actions.appendChild(toggle);
        card.appendChild(actions);

        const groups = visibleLocatorGroups(all.groups);
        const allDiv = make('div', 'all');
        const legend = make('div', 'legend');
        [['lg-one', 'Unique (1)'], ['lg-many', 'Multiple'], ['lg-zero', 'Not found']].forEach(entry => {
            const sample = make('span');
            sample.appendChild(make('i', entry[0]));
            sample.appendChild(document.createTextNode(entry[1]));
            legend.appendChild(sample);
        });
        allDiv.appendChild(legend);
        if (!groups.length) {
            allDiv.appendChild(make('p', 'muted small', 'No locators in this filter.'));
        }
        groups.forEach(group => {
            const groupNode = make('div', 'group');
            const groupHead = make('div', 'group-h');
            groupHead.appendChild(make('span', '', group.title || ''));
            if (group.note) groupHead.appendChild(make('em', '', group.note));
            groupNode.appendChild(groupHead);
            (group.items || []).forEach(item => groupNode.appendChild(renderLocatorItem(capture, item)));
            allDiv.appendChild(groupNode);
        });
        allDiv.hidden = !capture.expanded;

        let overlay = null;
        if (!isBusinessAccount()) {
            const wrap = make('div', 'locked-wrap');
            wrap.appendChild(allDiv);
            overlay = make('div', 'unlock-overlay');
            const box = make('div', 'unlock-box');
            box.appendChild(make('strong', '', `Unlock all ${all.total || items.length} locators`));
            box.appendChild(make('p', '', 'Every CSS, XPath, index & Selenium variant — plus shadow DOM, iframes and closed roots. 14-day free trial · $4.99/mo · $39/yr · $99 lifetime (reg. $129) · 30-day money-back guarantee.'));
            const unlock = make('button', 'btn small primary', 'Upgrade to Business');
            unlock.addEventListener('click', () => {
                if (!state.account) {
                    openSignup();
                    return;
                }
                openUpgradeModal();
            });
            box.appendChild(unlock);
            overlay.appendChild(box);
            overlay.hidden = !capture.expanded;
            wrap.appendChild(overlay);
            card.appendChild(wrap);
        } else {
            card.appendChild(allDiv);
        }

        toggle.addEventListener('click', () => {
            capture.expanded = !capture.expanded;
            card.classList.toggle('open', capture.expanded);
            allDiv.hidden = !capture.expanded;
            if (overlay) overlay.hidden = !capture.expanded;
        });
        return card;
    };

    const renderCaptures = () => {
        const count = state.captures.length;
        ui.captureCount.textContent = count ? `${count} captured` : 'None yet';
        if (!count) {
            ui.captures.innerHTML = '<p class="muted small">Click an element while the spy is running to capture it.</p>';
            updatePomPreview();
            return;
        }
        ui.captures.innerHTML = '';
        state.captures.slice().reverse().forEach(capture => {
            const card = capture.allLocators && Array.isArray(capture.allLocators.groups)
                ? buildCaptureCard(capture)
                : renderLegacyCapture(capture);
            ui.captures.appendChild(card);
        });
        updatePomPreview();
    };

    const addCapture = payload => {
        const key = `${payload.locator}|${payload.value}|${payload.capturedAt || 0}`;
        if (state.captures.some(item => item._key === key)) return;
        state.captures.forEach(item => { item.expanded = false; });
        const capture = { ...payload, _key: key, expanded: true };
        state.captures.push(capture);
        if (state.captures.length > 50) state.captures.shift();
        renderCaptures();
        loadLabForCapture(capture, capture.locator, true);
    };
    const stopPolling = () => {
        if (state.pollTimer) {
            clearInterval(state.pollTimer);
            state.pollTimer = null;
        }
    };

    const highlightCapture = async (capture, locatorOverride, extra) => {
        ui.highlightResult.textContent = '';
        const tabId = capture.tabId || state.pageTabId || state.tabId;
        if (!tabId) {
            ui.highlightResult.textContent = 'Open the captured page first.';
            return;
        }
        const result = await send({
            type: 'spy:highlight',
            tabId,
            payload: {
                locator: locatorOverride || capture.locator || '',
                value: capture.value || '',
                depth: capture.depth,
                shadowChain: capture.shadowChain || [],
                iframeChain: capture.iframeChain || [],
                exposureChain: exposureForBundle(capture.exposureChain),
                ...(extra || {}),
            },
        });
        if (result && result.ok) {
            ui.highlightResult.textContent = 'Highlighted on the page for a few seconds.';
        } else {
            ui.highlightResult.textContent = (result && result.error) || 'Could not highlight that element (page changed or closed root not enabled).';
        }
    };

    const parseLocatorClient = rawInput => {
        const raw = String(rawInput || '').trim();
        if (!raw) return { strategy: '', type: 'css', selector: '' };
        if (/^getBy(?:TestId|Role|Label|Placeholder|Text|AltText|Title)\s*\(/i.test(raw)) {
            return { strategy: 'semantic', type: 'sem', selector: raw };
        }
        let match = /^css=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'css', type: 'css', selector: match[1].trim() };
        match = /^xpath=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'xpath', type: 'xpath', selector: match[1].trim() };
        match = /^id=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'id', type: 'id', selector: match[1].trim().replace(/^["']|["']$/g, '') };
        match = /^name=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'name', type: 'sel', selector: match[1].trim().replace(/^["']|["']$/g, '') };
        match = /^className=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'className', type: 'sel', selector: match[1].trim() };
        match = /^linkText=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'linkText', type: 'sel', selector: match[1].trim() };
        match = /^partialLinkText=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'partialLinkText', type: 'sel', selector: match[1].trim() };
        match = /^tagName=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'tagName', type: 'sel', selector: match[1].trim() };
        if (/^(\/\/|\/|\(|\.\.?\/)/.test(raw)) return { strategy: 'xpath', type: 'xpath', selector: raw };
        return { strategy: 'css', type: 'css', selector: raw };
    };

    const parseJsStringClient = (text, start) => {
        const source = String(text || '');
        const quote = source.charAt(start);
        if (quote !== "'" && quote !== '"') return null;
        let value = '';
        let i = start + 1;
        while (i < source.length) {
            const ch = source.charAt(i);
            if (ch === '\\') {
                const next = source.charAt(i + 1);
                if (next === 'n') value += '\n';
                else if (next === 't') value += '\t';
                else if (next === 'r') value += '\r';
                else value += next;
                i += 2;
                continue;
            }
            if (ch === quote) return { value, end: i + 1 };
            value += ch;
            i += 1;
        }
        return null;
    };

    const parseSemanticClient = rawInput => {
        const raw = String(rawInput || '').trim();
        const match = /^getBy(TestId|Role|Label|Placeholder|Text|AltText|Title)\s*\(([\s\S]*)\)\s*$/i.exec(raw);
        if (!match) return null;
        const body = match[2].trim();
        const first = parseJsStringClient(body, 0);
        if (!first) return null;
        const rest = body.slice(first.end).trim();
        let name = '';
        let exact = false;
        if (rest.charAt(0) === ',') {
            const opts = rest.slice(1).trim();
            const nameMatch = /\bname\s*:\s*/.exec(opts);
            if (nameMatch) {
                const parsedName = parseJsStringClient(opts, nameMatch.index + nameMatch[0].length);
                if (parsedName) name = parsedName.value;
            }
            if (/\bexact\s*:\s*true\b/.test(opts)) exact = true;
        }
        return { method: match[1].toLowerCase(), value: first.value, name, exact };
    };

    const cssAttrValue = value => String(value == null ? '' : value).replace(/["\\]/g, '\\$&');

    const semanticToSimpleLocator = rawInput => {
        const semantic = parseSemanticClient(rawInput);
        if (!semantic) return null;
        const method = semantic.method;
        if (method === 'testid') return { strategy: 'css', selector: `[data-testid="${cssAttrValue(semantic.value)}"]` };
        if (method === 'placeholder') return { strategy: 'css', selector: `[placeholder="${cssAttrValue(semantic.value)}"]` };
        if (method === 'alttext') return { strategy: 'css', selector: `[alt="${cssAttrValue(semantic.value)}"]` };
        if (method === 'title') return { strategy: 'css', selector: `[title="${cssAttrValue(semantic.value)}"]` };
        if (method === 'text') return { strategy: 'xpath', selector: `//*[normalize-space(.)=${xpathLiteral(semantic.value)}]` };
        if (method === 'label') return { strategy: 'xpath', selector: `//*[@aria-label=${xpathLiteral(semantic.value)}]` };
        if (method === 'role') {
            const role = semantic.value.toLowerCase();
            const roleBase = {
                button: 'button',
                link: 'a[@href]',
                textbox: '*[self::input or self::textarea]',
                checkbox: 'input[@type="checkbox"]',
                radio: 'input[@type="radio"]',
            }[role];
            if (!roleBase) return null;
            if (semantic.name) {
                const nameLit = xpathLiteral(semantic.name);
                return {
                    strategy: 'xpath',
                    selector: `//${roleBase}[normalize-space(.)=${nameLit} or @aria-label=${nameLit} or @title=${nameLit} or @placeholder=${nameLit}]`,
                };
            }
            return { strategy: 'xpath', selector: `//${roleBase}` };
        }
        return null;
    };

    const resolveSeleniumTarget = (parsed, raw) => {
        let strategy = parsed.strategy;
        let sel = parsed.selector || raw;
        if (strategy === 'semantic') {
            const simple = semanticToSimpleLocator(sel);
            if (simple) {
                strategy = simple.strategy;
                sel = simple.selector;
            }
        }
        return { strategy, sel };
    };

    const semanticToPythonCall = rawInput => {
        const semantic = parseSemanticClient(rawInput);
        if (!semantic) return rawInput;
        const map = {
            testid: 'get_by_test_id',
            role: 'get_by_role',
            label: 'get_by_label',
            placeholder: 'get_by_placeholder',
            text: 'get_by_text',
            alttext: 'get_by_alt_text',
            title: 'get_by_title',
        };
        const fn = map[semantic.method];
        if (!fn) return rawInput;
        const args = [JSON.stringify(semantic.value)];
        if (semantic.method === 'role' && semantic.name) args.push(`name=${JSON.stringify(semantic.name)}`);
        if (semantic.exact) args.push('exact=True');
        return `${fn}(${args.join(', ')})`;
    };

    const updateLabType = () => {
        const parsed = parseLocatorClient(ui.labInput.value);
        const type = parsed.type || 'css';
        ui.labType.className = 'type ' + type;
        ui.labType.textContent = ({ css: 'CSS', xpath: 'XPATH', id: 'ID', sel: 'SEL', sem: 'SEM' })[type] || 'CSS';
        if (ui.labSummary) {
            ui.labSummary.textContent = parsed.selector ? `${ui.labType.textContent} · ready` : 'Verify · copy · try';
        }
    };

    const clearLabResult = () => {
        state.labResult = null;
        ui.labMeta.textContent = '';
        ui.labMatches.textContent = '';
    };

    const showLabProblem = text => {
        ui.labMeta.textContent = '';
        ui.labMeta.appendChild(make('span', 'verify-bad', text));
    };

    const loadLabForCapture = (capture, locator, verify) => {
        if (!capture) return;
        state.labContext = {
            capture,
            tabId: capture.tabId || state.pageTabId || state.tabId,
            depth: capture.depth,
            shadowChain: capture.shadowChain || [],
            iframeChain: capture.iframeChain || [],
            exposureChain: exposureForBundle(capture.exposureChain),
        };
        ui.labInput.value = locator || capture.locator || '';
        updateLabType();
        clearLabResult();
        if (verify) verifyLab();
    };

    const verifyLab = async () => {
        const locator = ui.labInput.value.trim();
        updateLabType();
        clearLabResult();
        if (!locator) {
            showLabProblem('Enter a locator first.');
            return;
        }
        const context = state.labContext || {};
        const tabId = context.tabId || state.pageTabId || state.tabId;
        if (!tabId) {
            showLabProblem('Open a captured page tab first.');
            return;
        }
        const runContext = state.labContext;
        ui.labVerifyBtn.disabled = true;
        ui.labMeta.textContent = 'Verifying…';
        let result = null;
        try {
            result = await send({
                type: 'spy:verifyLocator',
                tabId,
                payload: {
                    locator,
                    depth: context.depth == null ? 0 : context.depth,
                    shadowChain: context.shadowChain || [],
                    iframeChain: context.iframeChain || [],
                    exposureChain: exposureFromContext(context),
                },
            });
        } finally {
            ui.labVerifyBtn.disabled = false;
        }
        if (state.labContext !== runContext) return;
        if (!result || result.ok === false) {
            showLabProblem((result && result.error) || 'Could not verify that locator.');
            return;
        }
        if (!result.valid) {
            ui.labMeta.textContent = '';
            ui.labMeta.appendChild(make('span', 'verify-bad', 'No matches'));
            ui.labMeta.appendChild(make('span', '', '·'));
            ui.labMeta.appendChild(make('span', '', '0 elements'));
            if (ui.labSummary) ui.labSummary.textContent = 'No matches';
            return;
        }
        state.labResult = result;
        if (ui.labSummary) ui.labSummary.textContent = `Valid · ${result.matchCount} match${result.matchCount === 1 ? '' : 'es'}`;
        ui.labMeta.textContent = '';
        const okSpan = make('span', 'verified');
        okSpan.appendChild(make('i', 'dot-ok'));
        okSpan.appendChild(document.createTextNode(`Valid · ${result.matchCount} of ${result.matchCount} match${result.matchCount === 1 ? '' : 'es'}`));
        ui.labMeta.appendChild(okSpan);
        ui.labMeta.appendChild(make('span', '', '·'));
        ui.labMeta.appendChild(make('span', '', `${result.visibleCount} visible`));
        (result.matches || []).forEach(entry => {
            const row = make('div', 'match-item');
            row.appendChild(make('span', 'idx', `#${Number(entry.index || 0) + 1}`));
            let descriptor = `<${entry.tag || 'element'}`;
            if (entry.id) descriptor += ` id="${entry.id}"`;
            if (entry.name) descriptor += ` name="${entry.name}"`;
            if (entry.type) descriptor += ` type="${entry.type}"`;
            descriptor += '>';
            const tagline = make('span', 'tagline', descriptor);
            if (entry.text) tagline.title = entry.text;
            row.appendChild(tagline);
            if (!entry.visible) row.appendChild(make('span', 'why', 'hidden'));
            row.appendChild(make('span', 'grow'));
            const hl = make('button', 'mini', 'Highlight');
            hl.addEventListener('click', () => highlightLabAt(entry.index, false));
            row.appendChild(hl);
            ui.labMatches.appendChild(row);
        });
        if (Number(result.matchCount) > (result.matches || []).length) {
            ui.labMatches.appendChild(make('p', 'why', `Showing first ${(result.matches || []).length} of ${result.matchCount} matches.`));
        }
    };

    const highlightLabAt = async (matchIndex, allMatches) => {
        const locator = ui.labInput.value.trim();
        if (!locator) {
            showLabProblem('Enter a locator first.');
            return;
        }
        const context = state.labContext || {};
        const tabId = context.tabId || state.pageTabId || state.tabId;
        if (!tabId) {
            ui.highlightResult.textContent = 'Open the captured page first.';
            return;
        }
        ui.highlightResult.textContent = '';
        const result = await send({
            type: 'spy:highlight',
            tabId,
            payload: {
                locator,
                value: '',
                depth: context.depth == null ? 0 : context.depth,
                shadowChain: context.shadowChain || [],
                iframeChain: context.iframeChain || [],
                exposureChain: exposureFromContext(context),
                matchIndex: matchIndex == null ? 0 : matchIndex,
                allMatches: !!allMatches,
            },
        });
        if (result && result.ok) {
            ui.highlightResult.textContent = allMatches && Number(result.count) > 1
                ? `Highlighted ${Math.min(Number(result.count), 40)} matches on the page for a few seconds.`
                : 'Highlighted on the page for a few seconds.';
        } else {
            ui.highlightResult.textContent = (result && result.error) || 'Could not highlight that locator.';
        }
    };

    const xpathLiteral = value => {
        const text = String(value == null ? '' : value);
        if (!text.includes("'")) return `'${text}'`;
        if (!text.includes('"')) return `"${text}"`;
        return `concat('${text.split("'").join(`', "'", '`)}')`;
    };

    const jsSingle = value => `'${String(value == null ? '' : value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

    const cssToXpath = selector => {
        const sel = String(selector || '').trim();
        let match = /^#([^\s.#\[]+)$/.exec(sel);
        if (match) return `//*[@id=${xpathLiteral(match[1])}]`;
        match = /^\.([^\s.#\[]+)$/.exec(sel);
        if (match) return `//*[contains(concat(' ', normalize-space(@class), ' '), ${xpathLiteral(' ' + match[1] + ' ')})]`;
        match = /^([a-z][\w-]*)$/i.exec(sel);
        if (match) return `//${match[1]}`;
        match = /^([a-z][\w-]*)?\[([\w:-]+)=["']([^"']*)["']\]$/i.exec(sel);
        if (match) return `//${match[1] || '*'} [@${match[2]}=${xpathLiteral(match[3])}]`.replace(' [', '[');
        return sel;
    };

    const chainText = chain => (Array.isArray(chain) ? chain : [])
        .map(item => String(item && (item.selector || item.cssSelector) || '').trim())
        .filter(Boolean)
        .join(' › ');

    const frameSelectorForCode = item => {
        const css = String(item && item.cssSelector || '').trim();
        if (css) return css;
        const raw = String(item && (item.selector || item.cssSelector) || '').trim();
        if (!raw) return '';
        if (/^(css|id|name|xpath|tagName|linkText|partialLinkText)=/i.test(raw)) return raw;
        const kind = String(item && item.kind || '').toLowerCase();
        if (kind === 'xpath' || /^(\/\/|\/|\(|\.\.?\/)/.test(raw)) return `xpath=${raw}`;
        return raw;
    };

    const cssFrameSelector = item => {
        const css = String(item && item.cssSelector || '').trim();
        if (css) return css;
        const raw = String(item && item.selector || '').trim();
        const explicit = /^css=([\s\S]*)$/i.exec(raw);
        if (explicit) return explicit[1].trim();
        const kind = String(item && item.kind || '').toLowerCase();
        if (kind === 'css' && raw && !/^xpath=/i.test(raw)) return raw;
        return '';
    };

    const contextCommentLines = context => {
        const lines = [];
        const iframe = chainText(context && context.iframeChain);
        const shadow = chainText(context && context.shadowChain);
        const exposure = exposureSummary(context && context.exposureChain);
        if (iframe) lines.push(`IFrame path: ${iframe}`);
        if (shadow) lines.push(`Shadow path: ${shadow}`);
        if (exposure) lines.push(`Exposure dependency: ${exposure}`);
        return lines;
    };

    const cssTargetForJs = (strategy, sel) => {
        if (strategy === 'id') return '#' + sel;
        if (strategy === 'name') return `[name="${String(sel).replace(/"/g, '\\"')}"]`;
        if (strategy === 'className') return '.' + String(sel).split(/\s+/).filter(Boolean).join('.');
        if (strategy === 'tagName') return sel;
        return sel;
    };

    const playwrightTargetExpr = (raw, context, pageExpr, flavor) => {
        const parsed = parseLocatorClient(raw);
        const strategy = parsed.strategy;
        const sel = parsed.selector || raw;
        const iframes = Array.isArray(context && context.iframeChain) ? context.iframeChain : [];
        const shadows = Array.isArray(context && context.shadowChain) ? context.shadowChain : [];
        const frameMethod = flavor === 'python' ? 'frame_locator' : 'frameLocator';
        const stringFn = flavor === 'java' ? value => JSON.stringify(String(value)) : jsSingle;
        let expr = pageExpr;
        iframes.forEach(item => {
            const frameSel = frameSelectorForCode(item);
            if (frameSel) expr += `.${frameMethod}(${stringFn(frameSel)})`;
        });
        shadows.forEach(item => {
            const hostSel = cssFrameSelector(item) || String(item && item.selector || '').trim();
            if (hostSel) expr += `.locator(${stringFn(hostSel)})`;
        });
        if (strategy === 'semantic') {
            const call = flavor === 'python' ? semanticToPythonCall(sel) : sel;
            return `${expr}.${call}`;
        }
        if (flavor === 'python') {
            if (strategy === 'linkText') return `${expr}.get_by_role("link", name=${pyString(sel)})`;
            if (strategy === 'partialLinkText') return `${expr}.locator("a", has_text=${pyString(sel)})`;
        } else if (flavor === 'java') {
            if (strategy === 'linkText') return `${expr}.locator(${stringFn('text=' + sel)})`;
            if (strategy === 'partialLinkText') return `${expr}.locator(${stringFn('text=' + sel)})`;
        } else {
            if (strategy === 'linkText') return `${expr}.getByRole('link', { name: ${jsSingle(sel)} })`;
            if (strategy === 'partialLinkText') return `${expr}.locator('a', { hasText: ${jsSingle(sel)} })`;
        }
        let locatorSel;
        if (strategy === 'xpath') locatorSel = 'xpath=' + sel;
        else if (strategy === 'id') locatorSel = '#' + sel;
        else if (strategy === 'name') locatorSel = `[name="${String(sel).replace(/"/g, '\\"')}"]`;
        else if (strategy === 'className') locatorSel = '.' + String(sel).split(/\s+/).filter(Boolean).join('.');
        else locatorSel = sel;
        return `${expr}.locator(${stringFn(locatorSel)})`;
    };

    const pyString = value => JSON.stringify(String(value == null ? '' : value));

    const buildPlaywrightSnippet = (raw, context, variant) => {
        const lines = contextCommentLines(context).map(line => `// ${line}`);
        const shadow = chainText(context && context.shadowChain);
        if (shadow) lines.push('// Shadow hosts are chained with locator(); open roots only — closed roots need QA FastTrack closed-shadow capture.');
        const expr = playwrightTargetExpr(raw, context, 'page', variant);
        if (variant === 'ts') lines.push(`const target: Locator = ${expr};`);
        else lines.push(`const target = ${expr};`);
        lines.push('await expect(target).toBeVisible();');
        return lines.join('\n');
    };

    const SELENIUM_BY = {
        python: {
            xpath: 'By.XPATH', css: 'By.CSS_SELECTOR', id: 'By.ID', name: 'By.NAME',
            className: 'By.CLASS_NAME', tagName: 'By.TAG_NAME', linkText: 'By.LINK_TEXT',
            partialLinkText: 'By.PARTIAL_LINK_TEXT',
        },
        java: {
            xpath: 'By.xpath', css: 'By.cssSelector', id: 'By.id', name: 'By.name',
            className: 'By.className', tagName: 'By.tagName', linkText: 'By.linkText',
            partialLinkText: 'By.partialLinkText',
        },
    };

    const seleniumByFor = (strategy, dialect) => {
        const map = SELENIUM_BY[dialect] || SELENIUM_BY.python;
        return map[strategy] || map.css;
    };

    const seleniumFrameSelector = item => {
        const css = cssFrameSelector(item);
        if (css) return { strategy: 'css', value: css };
        const raw = String(item && item.selector || '').trim();
        const parsed = parseLocatorClient(raw);
        if (parsed.strategy && parsed.strategy !== 'css') return { strategy: parsed.strategy, value: parsed.selector || raw };
        return { strategy: 'css', value: raw.replace(/^css=/i, '') };
    };

    const seleniumShadowSelector = item => {
        const css = cssFrameSelector(item);
        if (css) return { strategy: 'css', value: css };
        const raw = String(item && item.selector || '').trim();
        return { strategy: 'css', value: raw.replace(/^css=/i, '') };
    };

    const buildSeleniumPythonSnippet = (raw, context) => {
        const parsed = parseLocatorClient(raw);
        const resolved = resolveSeleniumTarget(parsed, raw);
        const strategy = resolved.strategy;
        const sel = resolved.sel;
        const iframes = Array.isArray(context && context.iframeChain) ? context.iframeChain : [];
        const shadows = Array.isArray(context && context.shadowChain) ? context.shadowChain : [];
        const lines = ['from selenium.webdriver.common.by import By', ''];
        contextCommentLines(context).forEach(line => lines.push(`# ${line}`));
        if (iframes.length) {
            lines.push('driver.switch_to.default_content()');
            iframes.forEach(item => {
                const frame = seleniumFrameSelector(item);
                lines.push(`driver.switch_to.frame(driver.find_element(${seleniumByFor(frame.strategy, 'python')}, ${pyString(frame.value)}))`);
            });
        }
        let rootVar = 'driver';
        shadows.forEach(item => {
            const host = seleniumShadowSelector(item);
            lines.push(`host = ${rootVar}.find_element(${seleniumByFor(host.strategy, 'python')}, ${pyString(host.value)})`);
            lines.push('root = host.shadow_root');
            rootVar = 'root';
        });
        if (shadows.length) lines.push('# Shadow hosts must be open shadow roots; closed roots need JS/CDP.');
        lines.push(`target = ${rootVar}.find_element(${seleniumByFor(strategy, 'python')}, ${pyString(sel)})`);
        return lines.join('\n');
    };

    const buildCypressSnippet = (raw, context) => {
        const parsed = parseLocatorClient(raw);
        const resolved = resolveSeleniumTarget(parsed, raw);
        const strategy = resolved.strategy;
        const sel = resolved.sel;
        const iframes = Array.isArray(context && context.iframeChain) ? context.iframeChain : [];
        const shadows = Array.isArray(context && context.shadowChain) ? context.shadowChain : [];
        const lines = contextCommentLines(context).map(line => `// ${line}`);
        if (shadows.length) lines.push('// Open shadow roots: cy.get pierces shadow DOM automatically; closed roots need a custom command.');
        if (iframes.length) {
            lines.push('// Requires cypress-iframe (and cypress-xpath for XPath inside frames).');
            const lastFrame = iframes[iframes.length - 1];
            const frameCss = cssFrameSelector(lastFrame) || frameSelectorForCode(lastFrame);
            if (frameCss) lines.push(`cy.frameLoaded(${jsSingle(frameCss)});`);
            if (strategy === 'xpath') lines.push(`cy.iframe().xpath(${jsSingle(sel)});`);
            else if (strategy === 'linkText' || strategy === 'partialLinkText') lines.push(`cy.iframe().contains('a', ${jsSingle(sel)});`);
            else lines.push(`cy.iframe().find(${jsSingle(cssTargetForJs(strategy, sel))});`);
        } else if (strategy === 'xpath') {
            lines.push(`cy.xpath(${jsSingle(sel)});`);
        } else if (strategy === 'linkText' || strategy === 'partialLinkText') {
            lines.push(`cy.contains('a', ${jsSingle(sel)});`);
        } else {
            lines.push(`cy.get(${jsSingle(cssTargetForJs(strategy, sel))});`);
        }
        return lines.join('\n');
    };

    const buildLabBundle = raw => {
        const capture = state.labContext && state.labContext.capture;
        if (capture) {
            const bundle = buildCaptureBundle(capture);
            const match = captureItemList(capture).find(item => item.selector === raw || item.highlightLocator === raw
                || item.selector === `css=${raw}` || item.selector === `xpath=${raw}`);
            if (match) bundle.selected = bundleItemView(match);
            return bundle;
        }
        const parsed = parseLocatorClient(raw);
        const context = state.labContext || {};
        return {
            version: 1,
            generatedAt: new Date().toISOString(),
            pageUrl: state.tabUrl || '',
            primary: {
                selector: raw,
                type: parsed.type,
                strategy: parsed.strategy,
                score: null,
                scoreLabel: '',
                stability: '',
                matchCount: null,
                reason: '',
                highlightLocator: raw,
            },
            alternatives: [],
            context: {
                depth: Number(context.depth != null ? context.depth : 0),
                traversal: '',
                iframeChain: chainForBundle(context.iframeChain),
                shadowChain: chainForBundle(context.shadowChain),
                exposureChain: exposureForBundle(context.exposureChain),
            },
        };
    };

    const buildCopyAs = (raw, kind, context) => {
        const parsed = parseLocatorClient(raw);
        const strategy = parsed.strategy;
        const sel = parsed.selector || raw;
        if (strategy === 'semantic') {
            if (kind === 'playwright' || kind === 'playwrightJs') {
                let prefix = 'page';
                const iframes = Array.isArray(context && context.iframeChain) ? context.iframeChain : [];
                iframes.forEach(item => {
                    const frameSel = frameSelectorForCode(item);
                    if (frameSel) prefix += `.frameLocator(${jsSingle(frameSel)})`;
                });
                const shadows = Array.isArray(context && context.shadowChain) ? context.shadowChain : [];
                shadows.forEach(item => {
                    const hostSel = cssFrameSelector(item) || String(item && item.selector || '').trim();
                    if (hostSel) prefix += `.locator(${jsSingle(hostSel)})`;
                });
                return `${prefix}.${raw}`;
            }
            if (kind === 'selenium') return buildSeleniumPythonSnippet(raw, context);
            if (kind === 'cypress') return buildCypressSnippet(raw, context);
            if (kind === 'bundle') return JSON.stringify(buildLabBundle(raw), null, 2);
            if (kind === 'rawXpath') {
                const simple = semanticToSimpleLocator(raw);
                if (simple) return simple.strategy === 'xpath' ? simple.selector : cssToXpath(simple.selector);
                return raw;
            }
            return raw;
        }
        if (kind === 'runner') {
            if (strategy === 'css') return /^css=/i.test(raw) ? raw : `css=${raw}`;
            if (strategy === 'xpath') return sel;
            if (strategy === 'id') return /^id=/i.test(raw) ? raw : `id=${sel}`;
            if (strategy === 'name') return /^name=/i.test(raw) ? raw : `name=${sel}`;
            if (strategy === 'className') return /^className=/i.test(raw) ? raw : `className=${sel}`;
            if (strategy === 'linkText') return /^linkText=/i.test(raw) ? raw : `linkText=${sel}`;
            if (strategy === 'partialLinkText') return /^partialLinkText=/i.test(raw) ? raw : `partialLinkText=${sel}`;
            if (strategy === 'tagName') return /^tagName=/i.test(raw) ? raw : `tagName=${sel}`;
            return raw;
        }
        if (kind === 'playwright') return buildPlaywrightSnippet(raw, context, 'ts');
        if (kind === 'playwrightJs') return buildPlaywrightSnippet(raw, context, 'js');
        if (kind === 'selenium') return buildSeleniumPythonSnippet(raw, context);
        if (kind === 'cypress') return buildCypressSnippet(raw, context);
        if (kind === 'bundle') return JSON.stringify(buildLabBundle(raw), null, 2);
        if (kind === 'rawXpath') {
            if (strategy === 'xpath') return sel;
            if (strategy === 'id') return `//*[@id=${xpathLiteral(sel)}]`;
            if (strategy === 'name') return `//*[@name=${xpathLiteral(sel)}]`;
            if (strategy === 'tagName') return `//${sel}`;
            if (strategy === 'className') return `//*[contains(@class, ${xpathLiteral(sel)})]`;
            if (strategy === 'linkText') return `//a[normalize-space(.)=${xpathLiteral(sel)}]`;
            if (strategy === 'partialLinkText') return `//a[contains(normalize-space(.), ${xpathLiteral(sel)})]`;
            return cssToXpath(sel);
        }
        return raw;
    };

    const copyAs = kind => {
        const raw = ui.labInput.value.trim();
        if (!raw) return;
        if (kind === 'bundle' && !isBusinessAccount()) {
            openUpgradeModal();
            return;
        }
        copyText(buildCopyAs(raw, kind, state.labContext || {}));
    };

    const pomWords = value => String(value || '')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[^A-Za-z0-9]+/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    const toPascal = value => {
        const words = pomWords(value);
        const name = words.map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join('');
        return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? name : 'CapturedPage';
    };

    const pomReserved = new Set(['class', 'constructor', 'return', 'default', 'function', 'page', 'driver', 'new', 'type']);

    const pomIdentifier = (capture, used, style) => {
        const all = capture.allLocators || {};
        const tag = String(all.tag || '').trim().toLowerCase();
        let words = pomWords(all.label || capture.locator || '').slice(0, 4);
        if (!words.length) words = [tag || 'element'];
        const lower = words.map(word => word.toLowerCase());
        if (tag && !lower.includes(tag)) words.unshift(tag);
        let name;
        if (style === 'snake') {
            name = words.map(word => word.toLowerCase()).join('_');
        } else {
            name = words.map((word, index) => index === 0
                ? word.toLowerCase()
                : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join('');
        }
        if (!/^[A-Za-z_]/.test(name)) name = (style === 'snake' ? 'el_' : 'el') + name;
        if (pomReserved.has(name)) name += 'El';
        let unique = name;
        let counter = 2;
        while (used.has(unique)) {
            unique = `${name}${counter}`;
            counter += 1;
        }
        used.add(unique);
        return unique;
    };

    const pomComment = value => String(value || '').replace(/\*\//g, '* /').replace(/\s+/g, ' ').trim();

    const pomDocLines = (capture, rec) => {
        const all = capture.allLocators || {};
        const lines = [];
        const label = pomComment(all.label || '');
        lines.push(`Captured element: <${all.tag || 'element'}>${label ? ' — ' + label : ''}`);
        lines.push(`Stability: ${itemScoreValue(rec)}/100 (${itemScoreLabel(rec)})`);
        const iframe = chainText(capture.iframeChain);
        if (iframe) lines.push(`IFrame path: ${pomComment(iframe)}`);
        const shadow = chainText(capture.shadowChain);
        if (shadow) lines.push(`Shadow path: ${pomComment(shadow)}`);
        const bundle = buildCaptureBundle(capture);
        if (bundle.alternatives.length) {
            lines.push(`Alternatives: ${pomComment(bundle.alternatives.slice(0, 3).map(item => item.selector).join(' | '))}`);
        }
        return lines;
    };

    const pomCaptures = () => state.captures.filter(capture => capture && capture.allLocators && captureRecommended(capture));

    const buildPlaywrightTsPom = (className, captures) => {
        const used = new Set();
        const blocks = captures.map(capture => {
            const rec = captureRecommended(capture);
            const name = pomIdentifier(capture, used, 'camel');
            const expr = playwrightTargetExpr(rec.selector, capture, 'this.page', 'ts');
            const docs = pomDocLines(capture, rec).map(line => `   * ${line}`).join('\n');
            return `  /**\n${docs}\n   */\n  get ${name}(): Locator {\n    return ${expr};\n  }`;
        });
        return [
            "import { type Locator, type Page } from '@playwright/test';",
            '',
            '// Generated by QA FastTrack Advanced Spy — Lite',
            `export class ${className} {`,
            '  constructor(private readonly page: Page) {}',
            '',
            blocks.join('\n\n'),
            '}',
            '',
        ].join('\n');
    };

    const buildPlaywrightJsPom = (className, captures) => {
        const used = new Set();
        const blocks = captures.map(capture => {
            const rec = captureRecommended(capture);
            const name = pomIdentifier(capture, used, 'camel');
            const expr = playwrightTargetExpr(rec.selector, capture, 'this.page', 'js');
            const docs = pomDocLines(capture, rec).map(line => `   * ${line}`).join('\n');
            return `  /**\n${docs}\n   */\n  get ${name}() {\n    return ${expr};\n  }`;
        });
        return [
            '// Generated by QA FastTrack Advanced Spy — Lite',
            `export class ${className} {`,
            '  constructor(page) {',
            '    this.page = page;',
            '  }',
            '',
            blocks.join('\n\n'),
            '}',
            '',
        ].join('\n');
    };

    const buildPlaywrightPythonPom = (className, captures) => {
        const used = new Set();
        const blocks = captures.map(capture => {
            const rec = captureRecommended(capture);
            const name = pomIdentifier(capture, used, 'snake');
            const expr = playwrightTargetExpr(rec.selector, capture, 'self.page', 'python');
            const docs = pomDocLines(capture, rec).join('\n        ');
            return `    @property\n    def ${name}(self) -> Locator:\n        """${docs}"""\n        return ${expr}`;
        });
        return [
            'from playwright.sync_api import Locator, Page',
            '',
            '# Generated by QA FastTrack Advanced Spy — Lite',
            `class ${className}:`,
            '    def __init__(self, page: Page):',
            '        self.page = page',
            '',
            blocks.join('\n\n'),
            '',
        ].join('\n');
    };

    const captureSeleniumRecommended = capture => {
        const rec = captureRecommended(capture);
        if (parseLocatorClient(rec.selector).strategy !== 'semantic') return rec;
        const alternatives = captureItemList(capture)
            .filter(item => item && item.type !== 'semantic' && item.unique)
            .sort((a, b) => itemScoreValue(b) - itemScoreValue(a));
        return alternatives[0] || rec;
    };

    const buildSeleniumPythonPom = (className, captures) => {
        const used = new Set();
        const blocks = captures.map(capture => {
            const rec = captureSeleniumRecommended(capture);
            const parsed = parseLocatorClient(rec.selector);
            const resolved = resolveSeleniumTarget(parsed, rec.selector);
            const strategy = resolved.strategy;
            const sel = resolved.sel;
            const name = pomIdentifier(capture, used, 'snake');
            const iframes = Array.isArray(capture.iframeChain) ? capture.iframeChain : [];
            const shadows = Array.isArray(capture.shadowChain) ? capture.shadowChain : [];
            const lines = [];
            lines.push(`    def ${name}(self):`);
            const docs = pomDocLines(capture, rec).join('\n        ').replace(/"""/g, '\\"\\"\\"');
            lines.push(`        """${docs}"""`);
            if (iframes.length) {
                lines.push('        self.driver.switch_to.default_content()');
                iframes.forEach(item => {
                    const frame = seleniumFrameSelector(item);
                    lines.push(`        self.driver.switch_to.frame(self.driver.find_element(${seleniumByFor(frame.strategy, 'python')}, ${pyString(frame.value)}))`);
                });
            }
            let rootVar = 'self.driver';
            shadows.forEach(item => {
                const host = seleniumShadowSelector(item);
                lines.push(`        host = ${rootVar}.find_element(${seleniumByFor(host.strategy, 'python')}, ${pyString(host.value)})`);
                lines.push('        root = host.shadow_root');
                rootVar = 'root';
            });
            if (shadows.length) lines.push('        # Shadow hosts must be open shadow roots; closed roots need JS/CDP.');
            lines.push(`        return ${rootVar}.find_element(${seleniumByFor(strategy, 'python')}, ${pyString(sel)})`);
            return lines.join('\n');
        });
        return [
            'from selenium.webdriver.common.by import By',
            'from selenium.webdriver.remote.webdriver import WebDriver',
            'from selenium.webdriver.remote.webelement import WebElement',
            '',
            '# Generated by QA FastTrack Advanced Spy — Lite',
            `class ${className}:`,
            '    def __init__(self, driver: WebDriver):',
            '        self.driver = driver',
            '',
            blocks.join('\n\n'),
            '',
        ].join('\n');
    };

    const javaByCall = (strategy, value) => {
        const map = {
            xpath: 'By.xpath', css: 'By.cssSelector', id: 'By.id', name: 'By.name',
            className: 'By.className', tagName: 'By.tagName', linkText: 'By.linkText',
            partialLinkText: 'By.partialLinkText',
        };
        const fn = map[strategy] || map.css;
        return `${fn}(${JSON.stringify(String(value == null ? '' : value))})`;
    };

    const buildSeleniumJavaPom = (className, captures) => {
        const used = new Set();
        const blocks = captures.map(capture => {
            const rec = captureSeleniumRecommended(capture);
            const parsed = parseLocatorClient(rec.selector);
            const resolved = resolveSeleniumTarget(parsed, rec.selector);
            const strategy = resolved.strategy;
            const sel = resolved.sel;
            const name = pomIdentifier(capture, used, 'camel');
            const iframes = Array.isArray(capture.iframeChain) ? capture.iframeChain : [];
            const shadows = Array.isArray(capture.shadowChain) ? capture.shadowChain : [];
            const docs = pomDocLines(capture, rec).map(line => `     * ${line}`).join('\n');
            const lines = [];
            lines.push(`    /**\n${docs}\n     */`);
            lines.push(`    public WebElement ${name}() {`);
            if (iframes.length) {
                lines.push('        driver.switchTo().defaultContent();');
                iframes.forEach(item => {
                    const frame = seleniumFrameSelector(item);
                    lines.push(`        driver.switchTo().frame(driver.findElement(${javaByCall(frame.strategy, frame.value)}));`);
                });
            }
            let rootVar = 'driver';
            shadows.forEach((item, index) => {
                const host = seleniumShadowSelector(item);
                if (index === 0) {
                    lines.push(`        WebElement host = ${rootVar}.findElement(${javaByCall(host.strategy, host.value)});`);
                    lines.push('        SearchContext root = host.getShadowRoot();');
                } else {
                    lines.push(`        host = ${rootVar}.findElement(${javaByCall(host.strategy, host.value)});`);
                    lines.push('        root = host.getShadowRoot();');
                }
                rootVar = 'root';
            });
            if (shadows.length) lines.push('        // Shadow hosts must be open shadow roots; closed roots need JS/CDP.');
            lines.push(`        return ${rootVar}.findElement(${javaByCall(strategy, sel)});`);
            lines.push('    }');
            return lines.join('\n');
        });
        return [
            'import org.openqa.selenium.*;',
            '',
            '// Generated by QA FastTrack Advanced Spy — Lite',
            `public class ${className} {`,
            '    private final WebDriver driver;',
            '',
            `    public ${className}(WebDriver driver) {`,
            '        this.driver = driver;',
            '    }',
            '',
            blocks.join('\n\n'),
            '}',
            '',
        ].join('\n');
    };

    const POM_LANGUAGES = {
        playwright: [['ts', 'TypeScript'], ['js', 'JavaScript'], ['python', 'Python']],
        selenium: [['python', 'Python'], ['java', 'Java']],
    };

    const syncPomLanguages = () => {
        if (!ui.pomFramework || !ui.pomLanguage) return;
        const options = POM_LANGUAGES[ui.pomFramework.value] || POM_LANGUAGES.playwright;
        const previous = ui.pomLanguage.value;
        ui.pomLanguage.textContent = '';
        options.forEach(entry => {
            const option = document.createElement('option');
            option.value = entry[0];
            option.textContent = entry[1];
            ui.pomLanguage.appendChild(option);
        });
        if (options.some(entry => entry[0] === previous)) ui.pomLanguage.value = previous;
    };

    const buildPom = () => {
        if (!isBusinessAccount()) return '';
        const captures = pomCaptures();
        if (!captures.length || !ui.pomFramework || !ui.pomLanguage) return '';
        const framework = ui.pomFramework.value;
        const language = ui.pomLanguage.value;
        const className = toPascal(ui.pomClassName ? ui.pomClassName.value : 'CapturedPage');
        if (framework === 'selenium') {
            return language === 'java'
                ? buildSeleniumJavaPom(className, captures)
                : buildSeleniumPythonPom(className, captures);
        }
        if (language === 'js') return buildPlaywrightJsPom(className, captures);
        if (language === 'python') return buildPlaywrightPythonPom(className, captures);
        return buildPlaywrightTsPom(className, captures);
    };

    const updatePomPreview = () => {
        if (!ui.pomPreview) return;
        const code = buildPom();
        ui.pomPreview.textContent = code;
        if (ui.pomCopyBtn) ui.pomCopyBtn.disabled = !code;
        if (ui.pomDownloadBtn) ui.pomDownloadBtn.disabled = !code;
        if (ui.pomSummary) {
            if (!isBusinessAccount()) {
                ui.pomSummary.textContent = 'Business feature';
            } else {
                const fw = ui.pomFramework && ui.pomFramework.value === 'selenium' ? 'Selenium' : 'Playwright';
                const langOption = ui.pomLanguage && ui.pomLanguage.options[ui.pomLanguage.selectedIndex];
                ui.pomSummary.textContent = `${fw} · ${langOption ? langOption.textContent : 'TypeScript'}`;
            }
        }
        if (!ui.pomMessage) return;
        if (!isBusinessAccount()) {
            ui.pomMessage.textContent = 'Page Object export is a Business feature. Start your 14-day free trial from Business plans.';
        } else if (!code) {
            ui.pomMessage.textContent = 'Capture an element first to generate a Page Object.';
        } else {
            const count = pomCaptures().length;
            ui.pomMessage.textContent = `${count} captured element${count === 1 ? '' : 's'} · ${code.split('\n').length} lines`;
        }
    };

    const downloadPom = () => {
        const code = buildPom();
        if (!code) return;
        const language = ui.pomLanguage.value;
        const ext = language === 'python' ? 'py' : language === 'java' ? 'java' : language === 'ts' ? 'ts' : 'js';
        const className = toPascal(ui.pomClassName ? ui.pomClassName.value : 'CapturedPage');
        const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `${className}.${ext}`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        if (ui.pomMessage) ui.pomMessage.textContent = `Downloaded ${className}.${ext}.`;
    };

    const REC_FORMATS = [
        { value: 'video/webm;codecs=vp9,opus', ext: 'webm', label: 'WebM · VP9 + Opus' },
        { value: 'video/webm;codecs=vp8,opus', ext: 'webm', label: 'WebM · VP8 + Opus' },
        { value: 'video/webm', ext: 'webm', label: 'WebM (default)' },
        { value: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4', label: 'MP4 · H.264 + AAC' },
        { value: 'video/mp4', ext: 'mp4', label: 'MP4' },
    ];

    const recState = {
        active: false,
        paused: false,
        stopping: false,
        finalizing: false,
        recorder: null,
        streams: [],
        recordStream: null,
        chunks: [],
        audioContext: null,
        startedAt: 0,
        pausedAt: 0,
        pausedTotal: 0,
        timer: null,
        ext: 'webm',
        mimeType: '',
        tabId: null,
        overlayStarted: false,
    };

    const formatRecTime = ms => {
        const total = Math.max(0, Math.floor(ms / 1000));
        const seconds = total % 60;
        const minutes = Math.floor(total / 60) % 60;
        const hours = Math.floor(total / 3600);
        const prefix = hours ? `${String(hours).padStart(2, '0')}:` : '';
        return `${prefix}${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    };

    const formatRecStamp = date => {
        const d = date || new Date();
        return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
            + `-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`;
    };

    const formatRecBytes = bytes => {
        const value = Number(bytes) || 0;
        if (value < 1024) return `${value} B`;
        if (value < 1048576) return `${(value / 1024).toFixed(1)} KB`;
        if (value < 1073741824) return `${(value / 1048576).toFixed(1)} MB`;
        return `${(value / 1073741824).toFixed(2)} GB`;
    };

    const updateRecSummary = () => {
        if (!ui.recSummary) return;
        if (recState.active) {
            const time = ui.recTimer ? ui.recTimer.textContent : '00:00';
            ui.recSummary.textContent = `${recState.paused ? '⏸ Paused' : '● Rec'} ${time}`;
            ui.recSummary.className = 'collapse-summary ' + (recState.paused ? 'paused' : 'recording');
        } else {
            ui.recSummary.textContent = ui.recStatus ? ui.recStatus.textContent : 'Idle';
            ui.recSummary.className = 'collapse-summary';
        }
    };

    const setRecStatus = (text, idle) => {
        if (!ui.recStatus) return;
        if (idle) ui.recStatus.dataset.idle = text;
        ui.recStatus.textContent = text;
        updateRecSummary();
    };

    const setRecMessage = (text, error) => {
        if (!ui.recMessage) return;
        ui.recMessage.textContent = text || '';
        ui.recMessage.style.color = error ? '#fbbf24' : '';
    };

    const updateRecorderTimer = () => {
        if (!ui.recTimer) return;
        if (!recState.active) {
            ui.recTimer.textContent = '00:00';
            updateRecSummary();
            return;
        }
        const now = Date.now();
        const pausedExtra = recState.paused && recState.pausedAt ? now - recState.pausedAt : 0;
        const elapsed = now - recState.startedAt - recState.pausedTotal - pausedExtra;
        ui.recTimer.textContent = formatRecTime(elapsed);
        updateRecSummary();
    };

    const updateRecorderUi = () => {
        if (!ui.recStartBtn) return;
        const active = recState.active;
        ui.recStartBtn.hidden = active;
        ui.recStartBtn.disabled = active;
        ui.recPauseBtn.hidden = !active;
        ui.recStopBtn.hidden = !active;
        if (ui.recPauseBtn) ui.recPauseBtn.textContent = recState.paused ? '▶ Resume' : '⏸ Pause';
        if (ui.recDot) ui.recDot.className = 'rec-dot' + (active ? (recState.paused ? ' paused' : ' on') : '');
        if (ui.recStatus) {
            if (active) ui.recStatus.textContent = recState.paused ? 'Paused' : 'Recording…';
            else ui.recStatus.textContent = ui.recStatus.dataset.idle || 'Idle';
        }
        const controls = [
            ui.recSource, ui.recFormat, ui.recResolution, ui.recFps, ui.recQuality,
            ui.recPointer, ui.recRipple, ui.recMic, ui.recSystemAudio, ui.recFileName,
        ];
        controls.forEach(node => { if (node) node.disabled = active; });
        updateRecSummary();
    };

    const initRecorderUi = () => {
        if (!ui.recFormat) return;
        const available = REC_FORMATS.filter(entry => {
            try {
                return typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
                    && MediaRecorder.isTypeSupported(entry.value);
            } catch (_) {
                return false;
            }
        });
        const list = available.length ? available : [{ value: '', ext: 'webm', label: 'WebM (browser default)' }];
        ui.recFormat.textContent = '';
        list.forEach(entry => {
            const option = document.createElement('option');
            option.value = entry.value;
            option.textContent = entry.label;
            option.dataset.ext = entry.ext;
            ui.recFormat.appendChild(option);
        });
        ui.recFormat.value = list[0].value;
        if (ui.recStatus) ui.recStatus.dataset.idle = 'Idle';
        setRecStatus('Idle', true);
        updateRecorderUi();
    };

    const getRecOptions = () => {
        const resolution = ui.recResolution ? ui.recResolution.value : 'source';
        const quality = ui.recQuality ? ui.recQuality.value : 'medium';
        const width = resolution === '1080' ? 1920 : resolution === '720' ? 1280 : 0;
        const height = resolution === '1080' ? 1080 : resolution === '720' ? 720 : 0;
        return {
            source: ui.recSource ? ui.recSource.value : 'tab',
            resolution,
            fps: Number(ui.recFps ? ui.recFps.value : 30) || 30,
            quality,
            pointer: ui.recPointer ? ui.recPointer.value : 'ring',
            ripple: !!(ui.recRipple && ui.recRipple.checked),
            mic: !!(ui.recMic && ui.recMic.checked),
            systemAudio: !!(ui.recSystemAudio && ui.recSystemAudio.checked),
            bitrate: quality === 'low' ? 1500000 : quality === 'high' ? 8000000 : 4000000,
            width,
            height,
        };
    };

    const recVideoConstraints = opts => {
        const constraints = { frameRate: { ideal: opts.fps, max: opts.fps } };
        if (opts.width && opts.height) {
            constraints.width = { ideal: opts.width, max: opts.width };
            constraints.height = { ideal: opts.height, max: opts.height };
        }
        return constraints;
    };

    const getRecTabId = async () => {
        if (state.tabId) return state.tabId;
        if (state.pageTabId) return state.pageTabId;
        try {
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
            return tabs && tabs[0] ? tabs[0].id : null;
        } catch (_) {
            return null;
        }
    };

    const getTabStreamId = options => new Promise((resolve, reject) => {
        let settled = false;
        const done = id => {
            if (settled) return;
            settled = true;
            resolve(id);
        };
        const fail = error => {
            if (settled) return;
            settled = true;
            reject(error instanceof Error ? error : new Error(String(error || 'Could not start tab capture.')));
        };
        try {
            const maybePromise = chrome.tabCapture.getMediaStreamId(options, id => {
                const lastError = chrome.runtime && chrome.runtime.lastError;
                if (lastError) fail(new Error(lastError.message));
                else done(id);
            });
            if (maybePromise && typeof maybePromise.then === 'function') {
                maybePromise.then(done, fail);
            }
        } catch (error) {
            fail(error);
        }
    });

    const captureTabStream = async (opts, tabId) => {
        if (!chrome.tabCapture || typeof chrome.tabCapture.getMediaStreamId !== 'function') {
            throw new Error('Tab capture is not available in this browser.');
        }
        const requestStream = async includeAudio => {
            const options = tabId ? { targetTabId: tabId } : {};
            const streamId = await getTabStreamId(options);
            if (!streamId) throw new Error('Could not start tab capture.');
            return navigator.mediaDevices.getUserMedia({
                audio: includeAudio ? { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId } } : false,
                video: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId } },
            });
        };
        if (!opts.systemAudio) return requestStream(false);
        try {
            return await requestStream(true);
        } catch (_) {
            return requestStream(false);
        }
    };

    const captureDisplayStream = opts => {
        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
            throw new Error('Screen capture is not available in this browser.');
        }
        return navigator.mediaDevices.getDisplayMedia({
            video: recVideoConstraints(opts),
            audio: !!opts.systemAudio,
        });
    };

    const captureMicStream = () => {
        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
            throw new Error('Microphone capture is not available in this browser.');
        }
        return navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            video: false,
        });
    };

    const buildRecStream = async (videoStream, micStream, includeSystemAudio) => {
        const videoTracks = videoStream.getVideoTracks();
        const systemTracks = videoStream.getAudioTracks();
        const micTracks = micStream ? micStream.getAudioTracks() : [];
        let audioTracks = [];
        if (includeSystemAudio && systemTracks.length) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                const ctx = new AudioCtx();
                try { await ctx.resume(); } catch (_) {}
                const sysSource = ctx.createMediaStreamSource(new MediaStream(systemTracks));
                try { sysSource.connect(ctx.destination); } catch (_) {}
                if (micTracks.length) {
                    const micSource = ctx.createMediaStreamSource(new MediaStream(micTracks));
                    const dest = ctx.createMediaStreamDestination();
                    micSource.connect(dest);
                    sysSource.connect(dest);
                    audioTracks = dest.stream.getAudioTracks();
                } else {
                    audioTracks = systemTracks.slice();
                }
                recState.audioContext = ctx;
            } else {
                audioTracks = micTracks.length ? micTracks.slice() : systemTracks.slice();
            }
        } else if (micTracks.length) {
            audioTracks = micTracks.slice();
        }
        return new MediaStream(videoTracks.concat(audioTracks));
    };

    const cleanupRecResources = async () => {
        recState.active = false;
        recState.paused = false;
        recState.stopping = false;
        if (recState.timer) {
            clearInterval(recState.timer);
            recState.timer = null;
        }
        try {
            recState.streams.forEach(stream => stream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} }));
        } catch (_) {}
        try {
            if (recState.recordStream) {
                recState.recordStream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
            }
        } catch (_) {}
        if (recState.audioContext) {
            try { recState.audioContext.close(); } catch (_) {}
            recState.audioContext = null;
        }
        const tabId = recState.tabId;
        if (recState.overlayStarted) {
            recState.overlayStarted = false;
            if (tabId) {
                try { await send({ type: 'spy:videoOverlayStop', tabId }); } catch (_) {}
            }
        }
        recState.streams = [];
        recState.recordStream = null;
        recState.recorder = null;
    };

    const finalizeScreenRecording = async () => {
        if (recState.finalizing) return;
        recState.finalizing = true;
        const chunks = recState.chunks.slice();
        recState.chunks = [];
        const mimeType = recState.mimeType || 'video/webm';
        const ext = recState.ext || 'webm';
        await cleanupRecResources();
        recState.finalizing = false;
        updateRecorderUi();
        setRecStatus('Saved', true);
        if (ui.recTimer) ui.recTimer.textContent = '00:00';
        if (!chunks.length) {
            setRecMessage('Recording was empty — nothing was saved.', true);
            return;
        }
        const baseType = mimeType.split(';')[0] || 'video/webm';
        const blob = new Blob(chunks, { type: baseType });
        if (!blob.size) {
            setRecMessage('Recording was empty — nothing was saved.', true);
            return;
        }
        const rawName = String((ui.recFileName && ui.recFileName.value) || 'qafasttrack-recording').trim();
        const safeName = rawName.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'qafasttrack-recording';
        const filename = `${safeName}-${formatRecStamp(new Date())}.${ext}`;
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 15000);
        setRecMessage(`Saved ${filename} (${formatRecBytes(blob.size)}) to Downloads.`);
    };

    const describeMicError = error => {
        const name = String(error && error.name || '');
        const message = String(error && error.message || error || '');
        if (/dismiss/i.test(message)) {
            return 'Microphone prompt was dismissed — recording video only. Click Start again and choose Allow, or allow microphone for this extension in Chrome settings.';
        }
        if (/denied|blocked|NotAllowed/i.test(name + ' ' + message)) {
            return 'Microphone permission is blocked — recording video only. Allow microphone for this extension in Chrome settings or uncheck Microphone narration.';
        }
        if (/NotFound|DevicesNotFound/i.test(name)) {
            return 'No microphone found — recording video only.';
        }
        return `Microphone unavailable (${message || 'permission error'}) — recording video only.`;
    };

    const startScreenRecording = async () => {
        if (!isBusinessAccount()) {
            openUpgradeModal();
            return;
        }
        if (recState.active) return;
        setRecMessage('');
        const opts = getRecOptions();
        const initialTabId = state.tabId || state.pageTabId || null;
        let videoPromise = null;
        if (opts.source === 'screen') {
            try {
                videoPromise = captureDisplayStream(opts);
            } catch (error) {
                setRecMessage(String(error && error.message || error || 'Screen capture failed.'), true);
                return;
            }
        }
        ui.recStartBtn.disabled = true;
        setRecStatus('Requesting permissions…', false);
        let videoStream = null;
        let micStream = null;
        let micWarning = '';
        try {
            // Request microphone before tab capture: tab capture can steal focus and cause Chrome's mic prompt to auto-dismiss.
            if (opts.mic && opts.source !== 'screen') {
                setRecStatus('Requesting microphone permission…', false);
                try {
                    micStream = await captureMicStream();
                } catch (error) {
                    micWarning = describeMicError(error);
                }
            }
            if (!videoPromise) {
                videoPromise = (async () => {
                    const targetTabId = initialTabId || await getRecTabId();
                    recState.tabId = targetTabId || null;
                    return await captureTabStream(opts, targetTabId);
                })();
            }
            setRecStatus(opts.source === 'screen' ? 'Requesting capture permission…' : 'Starting capture…', false);
            try {
                videoStream = await videoPromise;
            } catch (error) {
                if (opts.source === 'tab' && navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function') {
                    setRecStatus('Tab capture unavailable — choose a screen/window…', false);
                    videoStream = await captureDisplayStream(opts);
                    opts.source = 'screen';
                } else {
                    throw error;
                }
            }
            if (opts.mic && opts.source === 'screen' && !micStream) {
                setRecStatus('Requesting microphone permission…', false);
                try {
                    micStream = await captureMicStream();
                } catch (error) {
                    micWarning = describeMicError(error);
                }
            }
            const videoTrack = videoStream.getVideoTracks()[0];
            if (!videoTrack) throw new Error('No video track was captured.');
            try { await videoTrack.applyConstraints(recVideoConstraints(opts)); } catch (_) {}
            const recordStream = await buildRecStream(videoStream, micStream, opts.systemAudio);
            recState.streams = [videoStream, micStream].filter(Boolean);
            recState.recordStream = recordStream;
            const overlayTabId = initialTabId || recState.tabId || await getRecTabId();
            recState.tabId = overlayTabId || null;
            if ((opts.pointer !== 'none' || opts.ripple) && recState.tabId) {
                try {
                    const overlayResult = await send({
                        type: 'spy:videoOverlayStart',
                        tabId: recState.tabId,
                        options: { pointer: opts.pointer, ripple: opts.ripple },
                    });
                    recState.overlayStarted = !!(overlayResult && overlayResult.ok);
                } catch (_) {
                    recState.overlayStarted = false;
                }
            }
            const mimeType = ui.recFormat ? ui.recFormat.value : '';
            const recorderOptions = { videoBitsPerSecond: opts.bitrate, audioBitsPerSecond: 128000 };
            if (mimeType) recorderOptions.mimeType = mimeType;
            let recorder;
            try {
                recorder = new MediaRecorder(recordStream, recorderOptions);
            } catch (error) {
                if (recorderOptions.mimeType) {
                    delete recorderOptions.mimeType;
                    recorder = new MediaRecorder(recordStream, recorderOptions);
                } else {
                    throw error;
                }
            }
            recState.recorder = recorder;
            recState.chunks = [];
            recState.mimeType = recorder.mimeType || mimeType || 'video/webm';
            recState.ext = /mp4/i.test(recState.mimeType) ? 'mp4' : 'webm';
            recState.active = true;
            recState.paused = false;
            recState.stopping = false;
            recState.startedAt = Date.now();
            recState.pausedAt = 0;
            recState.pausedTotal = 0;
            recorder.ondataavailable = event => {
                if (event.data && event.data.size > 0) recState.chunks.push(event.data);
            };
            recorder.onerror = event => {
                setRecMessage(`Recorder error: ${event && event.error ? event.error.message : 'unknown'}`, true);
            };
            recorder.onstop = () => { finalizeScreenRecording(); };
            videoTrack.addEventListener('ended', () => {
                if (recState.active && !recState.stopping) stopScreenRecording();
            });
            recorder.start(1000);
            recState.timer = setInterval(updateRecorderTimer, 500);
            if (ui.recTimer) ui.recTimer.textContent = '00:00';
            setRecStatus(`Recording ${opts.source === 'screen' ? 'screen' : 'tab'}…`, false);
            updateRecorderUi();
            if (micWarning) setRecMessage(micWarning, true);
            else setRecMessage(opts.mic && micStream ? 'Recording with microphone narration.' : 'Recording video only.');
        } catch (error) {
            try {
                if (videoStream) videoStream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
                if (micStream) micStream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
            } catch (_) {}
            await cleanupRecResources();
            updateRecorderUi();
            setRecStatus('Idle', true);
            setRecMessage(String(error && error.message || error || 'Could not start recording.'), true);
        }
    };

    const stopScreenRecording = async () => {
        if (!recState.active || recState.stopping) return;
        recState.stopping = true;
        setRecStatus('Finishing…', false);
        try {
            if (recState.recorder && recState.recorder.state !== 'inactive') {
                recState.recorder.stop();
            } else {
                await finalizeScreenRecording();
            }
        } catch (_) {
            await finalizeScreenRecording();
        }
    };

    const toggleRecorderPause = () => {
        if (!recState.active || !recState.recorder) return;
        try {
            if (recState.paused) {
                recState.recorder.resume();
                recState.paused = false;
                if (recState.pausedAt) {
                    recState.pausedTotal += Date.now() - recState.pausedAt;
                    recState.pausedAt = 0;
                }
            } else {
                recState.recorder.pause();
                recState.paused = true;
                recState.pausedAt = Date.now();
            }
        } catch (_) {}
        updateRecorderUi();
        updateRecorderTimer();
    };

    const stopInternal = async (statusText) => {
        stopPolling();
        state.active = false;
        await send({ type: 'spy:stop', tabId: state.tabId });
        setStatus(statusText || defaultStatus(), false);
    };

    const pollOnce = async () => {
        if (!state.active || !state.tabId) return;
        const result = await send({ type: 'spy:poll', tabId: state.tabId, runId: state.runId });
        if (!result || result.error) return;
        const basic = !isBusinessAccount();
        if (result.click && result.click.locator) {
            if (basic && isAdvancedPayload(result.click)) {
                stopPolling();
                state.active = false;
                await send({ type: 'spy:stop', tabId: state.tabId });
                showLocked();
                setStatus('Locked — shadow DOM & frame capture needs a business email', false);
                return;
            }
            addCapture({ ...result.click, tabId: state.tabId });
            renderLive({
                ...result.click,
                _key: `${result.click.locator}|${result.click.value}|${result.click.tip}`,
            });
            await stopInternal('Captured — click Start Spy to capture another element');
            return;
        }
        if (result.hover && result.hover.locator) {
            if (basic && isAdvancedPayload(result.hover)) {
                showLocked();
                return;
            }
            const h = result.hover;
            const key = `${h.locator}|${h.value}|${h.tip}`;
            if (!state.live || state.live._key !== key || state.lockedShown) {
                renderLive({ ...h, _key: key });
            }
        } else if (state.live || state.lockedShown) {
            renderLive(null);
        }
    };

    const startPolling = () => {
        stopPolling();
        state.pollTimer = setInterval(pollOnce, 280);
    };

    const startSpy = async () => {
        setError(ui.errorText, '');
        if (!state.account) {
            openSignup();
            return;
        }
        await refreshTab();
        if (!state.tabId || blockedUrl(state.tabUrl)) return;
        if (isBusinessLicenseExpired()) {
            setStatus(defaultStatus(), false);
            openUpgradeModal();
            return;
        }
        const result = await send({ type: 'spy:start', tabId: state.tabId });
        if (!result || !result.ok) {
            setError(ui.errorText, (result && result.error) || 'Could not start the spy on this tab.');
            return;
        }
        state.runId = result.runId || Date.now();
        state.active = true;
        renderLive(null);
        setStatus(defaultStatus(), true);
        startPolling();
    };

    const stopSpy = async () => {
        await stopInternal('Idle');
        renderLive(null);
    };

    const seedClosed = async () => {
        if (!isBusinessAccount() || state.closedScanning) return;
        if (!hasDebuggerCapability()) {
            ui.closedResult.textContent = 'Closed-shadow capture is not available in this Lite build.';
            return;
        }
        ui.closedResult.textContent = '';
        if (!ui.closedConsent || !ui.closedConsent.checked) {
            ui.closedResult.textContent = 'Read and accept the Closed-Shadow Capture Terms before enabling closed-shadow capture.';
            updateClosedUi();
            return;
        }
        const targetTabId = state.tabId && !blockedUrl(state.tabUrl) ? state.tabId : state.pageTabId;
        if (!targetTabId) {
            setError(ui.errorText, 'Open a normal website tab first.');
            return;
        }
        let consentSaved = false;
        try {
            await chrome.storage.local.set({
                [CLOSED_CONSENT_STORAGE_KEY]: {
                    accepted: true,
                    version: CLOSED_CONSENT_VERSION,
                    acceptedAt: new Date().toISOString(),
                    scope: 'debugger-closed-shadow',
                },
            });
            consentSaved = true;
        } catch (_) {}
        if (!consentSaved) {
            ui.closedResult.textContent = 'Could not save consent in Chrome storage. Closed-shadow capture was not started.';
            updateClosedUi();
            return;
        }
        state.closedConsentAccepted = true;
        state.closedScanning = true;
        updateClosedUi();
        if (ui.closedResult) ui.closedResult.textContent = 'Scanning for closed shadow roots…';
        if (ui.closedSummary) ui.closedSummary.textContent = 'Scanning…';
        try {
            const result = await send({ type: 'spy:seedClosed', tabId: targetTabId, runId: state.runId });
            if (!result || !result.ok) {
                ui.closedResult.textContent = (result && result.error) || 'Closed-root scan failed.';
                if (ui.closedSummary) ui.closedSummary.textContent = 'Failed';
            } else {
                ui.closedResult.textContent = result.count
                    ? `Found ${result.count} closed shadow root${result.count === 1 ? '' : 's'}. Hover again — new captures will use them.`
                    : 'No closed shadow roots found on this page (or they are not exposed to the debugger).';
                if (ui.closedSummary) ui.closedSummary.textContent = result.count ? `${result.count} found` : 'None found';
            }
        } finally {
            state.closedScanning = false;
            updateClosedUi();
        }
    };

    const showSignupView = view => {
        state.signupStep = view;
        ui.signupEmailView.hidden = view !== 'email';
        ui.signupVerifyView.hidden = view !== 'verify';
        ui.signupPersonalView.hidden = view !== 'personal';
        ui.signupSignInView.hidden = view !== 'signin';
        if (ui.signupQaFastTrackView) ui.signupQaFastTrackView.hidden = view !== 'qafasttrack';
        if (ui.signupAccountView) ui.signupAccountView.hidden = view !== 'account';
        setError(ui.signupError, '');
        setError(ui.verifyError, '');
        setError(ui.personalError, '');
        setError(ui.signInError, '');
        setError(ui.qaSignInError, '');
        setQaHint('');
    };

    const setQaHint = text => {
        if (!ui.qaSignInHint) return;
        ui.qaSignInHint.hidden = !text;
        ui.qaSignInHint.textContent = text || '';
    };

    const openSignup = (prefillEmail) => {
        ui.signup.hidden = false;
        if (!state.account) ui.tools.hidden = true;
        if (prefillEmail) {
            ui.signupEmail.value = prefillEmail;
        } else if (state.account && state.account.email) {
            ui.signupEmail.value = state.account.email;
        }
        showSignupView('email');
        if (state.signupStep === 'email') ui.signupEmail.focus();
    };

    const openAccountPanel = () => {
        if (!state.account) {
            openSignup();
            return;
        }
        ui.signup.hidden = false;
        updateAccountPanel();
        showSignupView('account');
    };

    const hideSignup = () => {
        ui.signup.hidden = true;
        ui.tools.hidden = false;
    };

    const clearAccountScopedState = async () => {
        state.captures = [];
        state.live = null;
        state.lockedShown = false;
        state.labContext = null;
        state.labResult = null;
        state.qaProjects = [];
        state.qaSelectedProject = null;
        state.qaDrafts = null;
        state.qaKeywords = [];
        state.qaBeforeAfterSteps = [];
        state.qaCatalog = { pages: [], features: [] };
        try { await chrome.storage.local.remove(ACCOUNT_SCOPED_STORAGE_KEYS); } catch (_) {}
        renderCaptures();
        renderLive(null);
        clearLabResult();
    };

    const signOut = async (forBasicSwitch) => {
        if (state.active) await stopInternal('Idle');
        try { await chrome.storage.local.remove('account'); } catch (_) {}
        state.account = null;
        if (state.closedConsentAccepted) await clearClosedConsent();
        await clearAccountScopedState();
        updateAccountUi();
        ui.tools.hidden = true;
        setPlanMessage('', false);
        if (forBasicSwitch) {
            ui.signup.hidden = false;
            ui.signupEmail.value = '';
            showSignupView('email');
            ui.signupEmail.focus();
        } else {
            openSignup();
        }
        setStatus('Idle', false);
    };

    const isPersonalDomain = domain => PERSONAL_DOMAINS.has(domain) || PERSONAL_PATTERN.test(domain);

    const completeSignup = async account => {
        const previous = state.account;
        if (state.active) await stopInternal('Idle');
        if (previous && (previous.token !== account.token || previous.kind !== account.kind)) {
            await clearAccountScopedState();
        }
        state.account = account;
        try {
            await chrome.storage.local.set({ account });
        } catch (_) {}
        hideSignup();
        updateAccountUi();
        setStatus(defaultStatus(), state.active);
        if (!state.active) await refreshTab();
        if (account.kind === 'qafasttrack') loadQaMetadata();
    };

    const requestCode = async (email, errorNode, plan) => {
        const node = errorNode || ui.signupError;
        setError(node, '');
        ui.signupContinue.disabled = true;
        ui.resendBtn.disabled = true;
        try {
            const result = await send({ type: 'spy:signupRequestCode', email, plan: plan || state.pendingPlan });
            if (!result || !result.ok) {
                setError(node, (result && result.error) || 'Could not send the verification email. Try again.');
                return false;
            }
            state.pendingEmail = email;
            state.pendingPlan = plan || state.pendingPlan;
            ui.verifyEmailLabel.textContent = email;
            ui.verifyCode.value = '';
            if (result.dev && result.devCode) {
                ui.verifyDevHint.hidden = false;
                ui.verifyDevHint.textContent = `Dev mode: email service is not configured yet — use code ${result.devCode}.`;
            } else if (isDevBuild()) {
                ui.verifyDevHint.hidden = false;
                ui.verifyDevHint.textContent = `Dev build: enter ${DEV_VERIFY_CODE} to bypass email verification and sign in locally.`;
            } else {
                ui.verifyDevHint.hidden = true;
                ui.verifyDevHint.textContent = '';
            }
            showSignupView('verify');
            ui.verifyCode.focus();
            return true;
        } finally {
            ui.signupContinue.disabled = false;
            ui.resendBtn.disabled = false;
        }
    };

    const handleEmailContinue = async () => {
        setError(ui.signupError, '');
        const email = ui.signupEmail.value.trim().toLowerCase();
        if (!EMAIL_PATTERN.test(email)) {
            setError(ui.signupError, 'Enter a valid email address.');
            return;
        }
        const domain = email.split('@')[1];
        // QA FastTrack accounts sign in with QA FastTrack — never start a Spy Lite signup for them.
        if (QA_STAFF_DOMAIN_PATTERN.test(domain)) {
            ui.qaSignInEmail.value = email;
            ui.qaSignInPassword.value = '';
            showSignupView('qafasttrack');
            setQaHint('QA FastTrack accounts sign in with QA FastTrack — enter your QA FastTrack password (no email code needed).');
            ui.qaSignInPassword.focus();
            return;
        }
        const password = ui.signupPassword.value;
        if (password.trim().length < 8) {
            setError(ui.signupError, 'Password must be at least 8 characters.');
            return;
        }
        state.pendingEmail = email;
        state.pendingDomain = domain;
        state.pendingPassword = password;
        if (isPersonalDomain(domain)) {
            state.pendingPlan = 'basic';
            ui.personalDomainLabel.textContent = domain;
            showSignupView('personal');
            return;
        }
        state.pendingPlan = 'business';
        await requestCode(email, ui.signupError, 'business');
    };

    const handleVerify = async () => {
        setError(ui.verifyError, '');
        const code = ui.verifyCode.value.replace(/\D/g, '').slice(0, 6);
        if (code.length !== 6) {
            setError(ui.verifyError, 'Enter the 6-digit code from the email.');
            return;
        }
        ui.verifyBtn.disabled = true;
        try {
            if (code === DEV_VERIFY_CODE && isDevBuild()) {
                const devPlan = state.pendingPlan === 'basic' || isPersonalDomain(state.pendingDomain) ? 'basic' : 'business';
                await completeSignup({
                    kind: 'spylite',
                    provider: 'spylite',
                    email: state.pendingEmail,
                    domain: state.pendingDomain,
                    plan: devPlan,
                    verified: true,
                    token: 'local-dev',
                    integration: false,
                    license: null,
                    emailType: devPlan === 'basic' ? 'personal' : 'business',
                    passwordSet: true,
                    dev: true,
                    source: 'chrome_advanced_spy_lite',
                    createdAt: new Date().toISOString(),
                });
                state.pendingPassword = '';
                return;
            }
            const result = await send({
                type: 'spy:signupVerify',
                email: state.pendingEmail,
                code,
                password: state.pendingPassword,
            });
            if (!result || !result.ok) {
                setError(ui.verifyError, (result && result.error) || 'That code didn’t match. Try again.');
                return;
            }
            const license = result.license || null;
            let plan = state.pendingPlan === 'basic' || isPersonalDomain(state.pendingDomain) ? 'basic' : 'business';
            if (license) {
                plan = license.active && license.tier === 'business' ? 'business' : 'basic';
            }
            await completeSignup({
                kind: 'spylite',
                provider: 'spylite',
                email: state.pendingEmail,
                domain: state.pendingDomain,
                plan,
                verified: true,
                token: result.token || '',
                integration: false,
                license,
                emailType: license && license.email_type ? license.email_type : (isPersonalDomain(state.pendingDomain) ? 'personal' : 'business'),
                passwordSet: true,
                dev: !!result.dev,
                source: 'chrome_advanced_spy_lite',
                createdAt: new Date().toISOString(),
            });
            state.pendingPassword = '';
        } finally {
            ui.verifyBtn.disabled = false;
        }
    };

    const handleContinueBasic = async () => {
        setError(ui.personalError, '');
        const email = state.pendingEmail;
        if (!email) {
            showSignupView('email');
            return;
        }
        ui.continueBasicBtn.disabled = true;
        try {
            await requestCode(email, ui.personalError, 'basic');
        } finally {
            ui.continueBasicBtn.disabled = false;
        }
    };

    const handleSignIn = async () => {
        setError(ui.signInError, '');
        const email = ui.signInEmail.value.trim().toLowerCase();
        const password = ui.signInPassword.value;
        if (!EMAIL_PATTERN.test(email) || !password) {
            setError(ui.signInError, 'Enter your email and password.');
            return;
        }
        ui.signInBtn.disabled = true;
        try {
            const result = await send({ type: 'spy:accountLogin', email, password });
            if (!result || !result.ok) {
                setError(ui.signInError, (result && result.error) || 'Invalid email or password.');
                return;
            }
            const license = result.license || null;
            const plan = license && license.active && license.tier === 'business' ? 'business' : 'basic';
            await completeSignup({
                kind: 'spylite',
                provider: 'spylite',
                email,
                domain: email.split('@')[1] || '',
                plan,
                verified: true,
                token: result.token || '',
                integration: false,
                license,
                emailType: license && license.email_type ? license.email_type : '',
                passwordSet: true,
                dev: false,
                source: 'chrome_advanced_spy_lite',
                createdAt: new Date().toISOString(),
            });
            ui.signInPassword.value = '';
        } finally {
            ui.signInBtn.disabled = false;
        }
    };

    const expireQaSession = async message => {
        await signOut(false);
        showSignupView('qafasttrack');
        setError(ui.qaSignInError, message || 'Your QA FastTrack session has ended. Sign in again.');
    };

    const validateQaSession = async account => {
        if (!account || account.kind !== 'qafasttrack' || !account.token) return { ok: true, account };
        const result = await send({ type: 'spy:qaValidate', token: account.token });
        if (result && result.ok) {
            const user = result.user || {};
            const updated = {
                ...account,
                email: user.email || account.email || '',
                name: user.name || account.name || '',
                userId: user.id ?? account.userId ?? null,
                clientId: user.client_id ?? account.clientId ?? null,
                clientStatus: user.client_status || account.clientStatus || '',
                role: user.role || account.role || '',
                verified: true,
            };
            try { await chrome.storage.local.set({ account: updated }); } catch (_) {}
            return { ok: true, account: updated };
        }
        if (result && (result.unauthorized || result.blocked || result.status === 401 || result.status === 403)) {
            return {
                ok: false,
                unauthorized: true,
                blocked: !!result.blocked,
                error: result.error || 'Your QA FastTrack session has expired.',
            };
        }
        return { ok: true, account, warning: (result && result.error) || '' };
    };

    const handleQaSignIn = async () => {
        setError(ui.qaSignInError, '');
        const email = ui.qaSignInEmail.value.trim().toLowerCase();
        const password = ui.qaSignInPassword.value;
        if (!EMAIL_PATTERN.test(email) || !password) {
            setError(ui.qaSignInError, 'Enter your QA FastTrack email and password.');
            return;
        }
        ui.qaSignInBtn.disabled = true;
        try {
            const result = await send({ type: 'spy:qaLogin', email, password });
            if (!result || !result.ok) {
                setError(ui.qaSignInError, (result && result.error) || 'Invalid QA FastTrack email or password.');
                return;
            }
            const user = result.user || {};
            const accountEmail = user.email || email;
            await completeSignup({
                kind: 'qafasttrack',
                provider: 'qafasttrack',
                email: accountEmail,
                domain: accountEmail.split('@')[1] || '',
                name: user.name || '',
                userId: user.id ?? null,
                clientId: user.client_id ?? null,
                clientStatus: user.client_status || '',
                role: user.role || '',
                plan: 'qafasttrack',
                verified: true,
                token: result.token || '',
                integration: true,
                license: null,
                createdAt: new Date().toISOString(),
                source: 'qafasttrack',
            });
            ui.qaSignInPassword.value = '';
        } finally {
            ui.qaSignInBtn.disabled = false;
        }
    };

    const sendQa = async message => {
        if (!isQaFastTrackAccount() || !state.account || !state.account.token) {
            return { ok: false, status: 403, error: 'QA FastTrack client account is required.' };
        }
        const result = await send({ ...message, token: state.account.token });
        if (result && (result.status === 401 || result.status === 403 || result.unauthorized)) {
            await expireQaSession(result.error || 'Your QA FastTrack session has ended.');
        }
        return result;
    };

    const qaApi = {
        listProjects: q => sendQa({ type: 'qa:listProjects', q: q || '' }),
        listKeywords: () => sendQa({ type: 'qa:keywords' }),
        listBeforeAfterSteps: () => sendQa({ type: 'qa:beforeAfterSteps' }),
        componentCatalog: params => sendQa({ type: 'qa:componentCatalog', ...params }),
        componentExists: params => sendQa({ type: 'qa:componentExists', ...params }),
        createComponent: component => sendQa({ type: 'qa:createComponent', component }),
        updateComponent: (componentId, component) => sendQa({ type: 'qa:updateComponent', componentId, component }),
        getComponent: componentId => sendQa({ type: 'qa:getComponent', componentId }),
        testSuiteStates: () => sendQa({ type: 'qa:testSuiteStates' }),
        createTestSuite: testSuite => sendQa({ type: 'qa:createTestSuite', testSuite }),
        getTestSuite: testDesignId => sendQa({ type: 'qa:getTestSuite', testDesignId }),
        releaseTestEditSession: (testDesignId, sessionId) => sendQa({
            type: 'qa:releaseTestEditSession',
            testDesignId,
            sessionId,
        }),
        deleteTestSuite: testDesignId => sendQa({ type: 'qa:deleteTestSuite', testDesignId }),
        saveComponentDatasets: (testDesignId, testComponentId, datasets, options) => sendQa({
            type: 'qa:saveComponentDatasets',
            testDesignId,
            testComponentId,
            datasets,
            testEditSessions: options && options.testEditSessions,
        }),
    };
    window.__qaFastTrackApi = qaApi;

    const recorderApi = {
        start: (tabId, options) => send({ type: 'recorder:start', tabId, ...(options || {}) }),
        stop: tabId => send({ type: 'recorder:stop', tabId }),
        pause: tabId => send({ type: 'recorder:pause', tabId }),
        resume: tabId => send({ type: 'recorder:resume', tabId }),
        poll: () => send({ type: 'recorder:poll' }),
        clear: tabId => send({ type: 'recorder:clear', tabId }),
        mapper: window.qaRecorderMapper || null,
    };
    window.__qaRecorderApi = recorderApi;

    const loadQaMetadata = async () => {
        if (!isQaFastTrackAccount()) return;
        const [projects, keywords, helpers] = await Promise.all([
            qaApi.listProjects(),
            qaApi.listKeywords(),
            qaApi.listBeforeAfterSteps(),
        ]);
        if (projects && projects.ok) {
            state.qaProjects = projects.projects || [];
            try { await chrome.storage.local.set({ qaProjects: state.qaProjects }); } catch (_) {}
        }
        if (keywords && keywords.ok) state.qaKeywords = keywords.keywords || [];
        if (helpers && helpers.ok) state.qaBeforeAfterSteps = helpers.steps || [];
    };

    const refreshLicense = async account => {
        if (!account || account.kind === 'qafasttrack' || !account.token || account.token === 'local-dev') return account;
        const result = await send({ type: 'spy:licenseCheck', token: account.token });
        if (!result || !result.ok || !result.license) return account;
        const license = result.license;
        const plan = license.active && license.tier === 'business' ? 'business' : 'basic';
        const updated = {
            ...account,
            plan,
            verified: !!license.email_verified,
            license,
            emailType: license.email_type || account.emailType || '',
            planLabel: license.plan || '',
        };
        try { await chrome.storage.local.set({ account: updated }); } catch (_) {}
        return updated;
    };

    const formatPlanDate = value => {
        if (!value) return '';
        try {
            const date = new Date(value);
            if (Number.isNaN(date.getTime())) return '';
            return date.toLocaleDateString();
        } catch (_) {
            return '';
        }
    };

    const updatePlanUi = () => {
        if (!ui.planStatus) return;
        const account = state.account;
        if (!account) return;
        if (isQaFastTrackAccount()) {
            ui.planStatus.textContent = 'QA FastTrack client account — full Spy Lite + QA FastTrack integration unlocked.';
            if (ui.manageBillingBtn) ui.manageBillingBtn.hidden = true;
            if (ui.planSummary) ui.planSummary.textContent = 'QA FastTrack · Full Lite + Integration';
            return;
        }
        const license = account.license || {};
        const planKey = String(license.plan || account.planLabel || '');
        const active = license.active !== false;
        let text = '';
        if (planKey === 'business_lifetime') {
            text = 'Business Lifetime — active. All Lite features, Recorder and Page Scan unlocked.';
            ui.manageBillingBtn.hidden = true;
        } else if (planKey === 'business_monthly' || planKey === 'business_yearly') {
            const until = license.license_expires_at ? ` — renews/expires ${formatPlanDate(license.license_expires_at)}` : '';
            text = `Business ${planKey === 'business_yearly' ? 'Yearly' : 'Monthly'} — active${until}. Recorder and Page Scan unlocked.`;
            ui.manageBillingBtn.hidden = false;
        } else if (planKey === 'business_trial') {
            const trial = getTrialState(account);
            const ends = license.trial_ends_at ? ` — ends ${formatPlanDate(license.trial_ends_at)}` : '';
            if (trial && trial.expired) {
                text = `Business trial ended${ends}. Pick a plan below to keep Business, or switch to a free Basic account with a personal email.`;
            } else if (trial) {
                text = `Business trial active — Trial Day ${trial.day} of ${TRIAL_DAYS} (${trial.daysLeft} day${trial.daysLeft === 1 ? '' : 's'} left)${ends}. Recorder and Page Scan are unlocked.`;
            } else {
                text = `Business trial active${ends}. Recorder and Page Scan are unlocked.`;
            }
            ui.manageBillingBtn.hidden = true;
        } else if (account.plan === 'business') {
            text = license.license_expires_at
                ? `Business — active until ${formatPlanDate(license.license_expires_at)}. Recorder and Page Scan unlocked.`
                : 'Business — Full Lite, Recorder and Page Scan active.';
            ui.manageBillingBtn.hidden = false;
        } else {
            text = 'Basic (free) — regular DOM only. Your business email starts a 14-day free trial; or pick a plan below.';
            ui.manageBillingBtn.hidden = true;
        }
        if (!active && license.license_status) {
            text += ` License status: ${license.license_status}.`;
        }
        ui.planStatus.textContent = text;
        if (ui.planSummary) {
            let summary;
            if (!active) {
                summary = planKey === 'business_trial' ? 'Trial ended' : 'Expired';
            } else if (planKey === 'business_lifetime') {
                summary = 'Lifetime';
            } else if (planKey === 'business_monthly') {
                summary = 'Business · Monthly';
            } else if (planKey === 'business_yearly') {
                summary = 'Business · Yearly';
            } else if (planKey === 'business_trial') {
                const trial = getTrialState(account);
                summary = trial ? `Trial Day ${trial.day} of ${TRIAL_DAYS}` : 'Business trial';
            } else {
                summary = 'Basic · free';
            }
            ui.planSummary.textContent = summary;
        }
    };

    const setPlanMessage = (text, warning) => {
        const color = warning ? '#fbbf24' : '';
        if (ui.planMessage) {
            ui.planMessage.textContent = text;
            ui.planMessage.style.color = color;
        }
        if (ui.upgradeMessage) {
            ui.upgradeMessage.textContent = text;
            ui.upgradeMessage.style.color = color;
        }
    };

    const openUpgradeModal = () => {
        if (!ui.upgradeModal || isQaFastTrackAccount()) return;
        ui.upgradeModal.hidden = false;
        updatePlanUi();
        if (state.account && (!state.account.token || state.account.token === 'local-dev')) {
            setPlanMessage('Local dev mode is not connected to billing yet. Set API_BASE in background.js and verify your email to enable Stripe checkout.', true);
        } else if (isBusinessLicenseExpired()) {
            setPlanMessage('Your Business trial has ended — choose a plan, or switch to free Basic with a personal email.', true);
        } else {
            setPlanMessage('', false);
        }
    };

    const closeUpgradeModal = () => {
        if (ui.upgradeModal) ui.upgradeModal.hidden = true;
    };

    const startCheckout = async plan => {
        const account = state.account;
        if (!account) {
            openSignup();
            return;
        }
        setPlanMessage('', false);
        if (!account.token || account.token === 'local-dev') {
            setPlanMessage('Billing needs the QA FastTrack service. Set API_BASE in background.js and verify your email.', true);
            return;
        }
        setPlanMessage('Opening secure checkout…', false);
        const result = await send({ type: 'spy:checkout', token: account.token, plan });
        if (result && result.ok && result.url) {
            try {
                await chrome.tabs.create({ url: result.url });
            } catch (_) {}
            setPlanMessage('Checkout opened in a new tab. After payment, click Refresh license.', false);
        } else {
            setPlanMessage((result && result.error) || 'Could not start checkout.', true);
        }
    };

    const openBillingPortal = async () => {
        const account = state.account;
        if (!account || !account.token || account.token === 'local-dev') {
            setPlanMessage('Billing portal needs the QA FastTrack service.', true);
            return;
        }
        setPlanMessage('Opening billing portal…', false);
        const result = await send({ type: 'spy:billingPortal', token: account.token });
        if (result && result.ok && result.url) {
            try {
                await chrome.tabs.create({ url: result.url });
            } catch (_) {}
            setPlanMessage('Billing portal opened in a new tab.', false);
        } else {
            setPlanMessage((result && result.error) || 'Could not open billing portal.', true);
        }
    };

    const refreshLicenseUi = async () => {
        if (!state.account) return;
        if (isQaFastTrackAccount()) {
            const validation = await validateQaSession(state.account);
            if (!validation.ok) {
                await expireQaSession(validation.error);
                return;
            }
            state.account = validation.account;
            updateAccountUi();
            setStatus(defaultStatus(), state.active);
            ui.planMessage.textContent = 'QA FastTrack session refreshed.';
            return;
        }
        ui.planMessage.textContent = 'Checking license…';
        ui.planMessage.style.color = '';
        const account = await refreshLicense(state.account);
        state.account = account;
        updateAccountUi();
        setStatus(defaultStatus(), state.active);
        ui.planMessage.textContent = 'License refreshed.';
    };

    const loadAccount = async () => {
        let account = null;
        try {
            const stored = await chrome.storage.local.get('account');
            account = stored && stored.account ? stored.account : null;
        } catch (_) {
            account = null;
        }
        if (account && account.kind === 'qafasttrack') {
            const validation = await validateQaSession(account);
            if (!validation.ok) {
                await expireQaSession(validation.error);
                return;
            }
            account = validation.account;
        } else if (account) {
            account = await refreshLicense(account);
        }
        state.account = account;
        if (account) {
            ui.signup.hidden = true;
            ui.tools.hidden = false;
            updateAccountUi();
            setStatus(defaultStatus(), false);
            await refreshTab();
            if (account.kind === 'qafasttrack') loadQaMetadata();
        } else {
            ui.tools.hidden = true;
            setStatus('Idle', false);
            openSignup();
        }
    };

    if (ui.spyWorkspaceBtn) ui.spyWorkspaceBtn.addEventListener('click', () => setWorkspaceMode('spy'));
    if (ui.recorderWorkspaceBtn) ui.recorderWorkspaceBtn.addEventListener('click', () => setWorkspaceMode('recorder'));
    ui.startBtn.addEventListener('click', startSpy);
    ui.stopBtn.addEventListener('click', stopSpy);
    ui.clearBtn.addEventListener('click', () => {
        state.captures = [];
        state.labContext = null;
        renderCaptures();
        renderLive(null);
        clearLabResult();
        ui.highlightResult.textContent = '';
        setStatus(defaultStatus(), state.active);
    });
    ui.copyLiveLocator.addEventListener('click', () => copyText(state.live && state.live.locator));
    ui.copyLivePath.addEventListener('click', () => copyText(state.live && state.live.value));
    ui.closedBtn.addEventListener('click', seedClosed);
    if (ui.closedConsent) ui.closedConsent.addEventListener('change', handleClosedConsentChange);
    if (ui.closedRevokeBtn) ui.closedRevokeBtn.addEventListener('click', disableClosedAccess);
    ui.signupContinue.addEventListener('click', handleEmailContinue);
    ui.signupEmail.addEventListener('keydown', event => {
        if (event.key === 'Enter') handleEmailContinue();
    });
    ui.signupPassword.addEventListener('keydown', event => {
        if (event.key === 'Enter') handleEmailContinue();
    });
    ui.signInLink.addEventListener('click', () => {
        ui.signInEmail.value = ui.signupEmail.value.trim().toLowerCase();
        ui.signInPassword.value = '';
        showSignupView('signin');
        if (ui.signInEmail.value) ui.signInPassword.focus();
        else ui.signInEmail.focus();
    });
    ui.signInBtn.addEventListener('click', handleSignIn);
    ui.signInPassword.addEventListener('keydown', event => {
        if (event.key === 'Enter') handleSignIn();
    });
    const openQaFastTrackLogin = hint => {
        const prefill = (ui.signupEmail && ui.signupEmail.value.trim())
            || (ui.signInEmail && ui.signInEmail.value.trim())
            || (state.pendingEmail || '')
            || (ui.qaSignInEmail && ui.qaSignInEmail.value.trim())
            || '';
        ui.qaSignInEmail.value = prefill;
        ui.qaSignInPassword.value = '';
        showSignupView('qafasttrack');
        if (typeof hint === 'string') setQaHint(hint);
        if (ui.qaSignInEmail.value) ui.qaSignInPassword.focus();
        else ui.qaSignInEmail.focus();
    };
    if (ui.qaLoginLink) ui.qaLoginLink.addEventListener('click', () => openQaFastTrackLogin());
    if (ui.qaFromSignInLink) ui.qaFromSignInLink.addEventListener('click', () => openQaFastTrackLogin());
    if (ui.qaFromVerifyLink) ui.qaFromVerifyLink.addEventListener('click', () => openQaFastTrackLogin());
    if (ui.qaSignInBtn) ui.qaSignInBtn.addEventListener('click', handleQaSignIn);
    if (ui.qaSignInPassword) {
        ui.qaSignInPassword.addEventListener('keydown', event => {
            if (event.key === 'Enter') handleQaSignIn();
        });
    }
    if (ui.qaBackToSpyLiteBtn) {
        ui.qaBackToSpyLiteBtn.addEventListener('click', () => {
            showSignupView('signin');
            ui.signInEmail.focus();
        });
    }
    ui.signUpBackBtn.addEventListener('click', () => {
        showSignupView('email');
        ui.signupEmail.focus();
    });
    ui.verifyBtn.addEventListener('click', handleVerify);
    ui.verifyCode.addEventListener('keydown', event => {
        if (event.key === 'Enter') handleVerify();
    });
    ui.verifyCode.addEventListener('input', () => {
        ui.verifyCode.value = ui.verifyCode.value.replace(/\D/g, '').slice(0, 6);
    });
    ui.resendBtn.addEventListener('click', () => {
        if (state.pendingEmail) requestCode(state.pendingEmail, ui.verifyError, state.pendingPlan);
    });
    ui.changeEmailBtn.addEventListener('click', () => {
        ui.signupEmail.value = state.pendingEmail || '';
        showSignupView('email');
        ui.signupEmail.focus();
    });
    ui.useWorkEmailBtn.addEventListener('click', () => {
        ui.signupEmail.value = '';
        showSignupView('email');
        ui.signupEmail.focus();
        setError(ui.signupError, 'Enter your work email for the full Advanced Spy Lite.');
    });
    ui.continueBasicBtn.addEventListener('click', handleContinueBasic);
    ui.unlockBtn.addEventListener('click', () => {
        if (state.account) openUpgradeModal();
        else openSignup();
    });
    ui.settingsBtn.addEventListener('click', () => {
        if (!state.account) {
            openSignup();
            return;
        }
        if (!ui.signup.hidden && state.signupStep === 'account') {
            hideSignup();
        } else {
            openAccountPanel();
        }
    });
    if (ui.accountManageBtn) {
        ui.accountManageBtn.addEventListener('click', () => {
            hideSignup();
            openUpgradeModal();
        });
    }
    if (ui.accountRefreshBtn) ui.accountRefreshBtn.addEventListener('click', refreshLicenseUi);
    if (ui.accountSignOutBtn) ui.accountSignOutBtn.addEventListener('click', () => signOut(false));
    if (ui.accountCloseBtn) ui.accountCloseBtn.addEventListener('click', hideSignup);
    if (ui.trialUpgradeBtn) ui.trialUpgradeBtn.addEventListener('click', openUpgradeModal);
    if (ui.trialExpiredPlansBtn) ui.trialExpiredPlansBtn.addEventListener('click', openUpgradeModal);
    if (ui.trialExpiredBasicBtn) ui.trialExpiredBasicBtn.addEventListener('click', () => signOut(true));

    ui.labInput.addEventListener('input', () => {
        updateLabType();
        clearLabResult();
    });
    ui.labInput.addEventListener('keydown', event => {
        if (event.key === 'Enter') verifyLab();
    });
    ui.labVerifyBtn.addEventListener('click', verifyLab);
    ui.labCopyBtn.addEventListener('click', () => copyText(ui.labInput.value.trim()));
    ui.labHighlightBtn.addEventListener('click', () => highlightLabAt(0, true));
    ui.copyRunner.addEventListener('click', () => copyAs('runner'));
    ui.copyPlaywright.addEventListener('click', () => copyAs('playwright'));
    ui.copyPlaywrightJs.addEventListener('click', () => copyAs('playwrightJs'));
    ui.copySelenium.addEventListener('click', () => copyAs('selenium'));
    ui.copyCypress.addEventListener('click', () => copyAs('cypress'));
    ui.copyRawXpath.addEventListener('click', () => copyAs('rawXpath'));
    ui.copyBundle.addEventListener('click', () => copyAs('bundle'));
    const labTryPanel = buildTryPanel(() => contextFromLab(), () => ui.labInput.value.trim());
    if (ui.labTryMount) ui.labTryMount.appendChild(labTryPanel);
    if (ui.labTryToggle) {
        ui.labTryToggle.addEventListener('click', () => {
            if (!isBusinessAccount()) {
                openUpgradeModal();
                return;
            }
            toggleTryPanel(labTryPanel);
        });
    }
    if (ui.recStartBtn) ui.recStartBtn.addEventListener('click', startScreenRecording);
    if (ui.recStopBtn) ui.recStopBtn.addEventListener('click', stopScreenRecording);
    if (ui.recPauseBtn) ui.recPauseBtn.addEventListener('click', toggleRecorderPause);
    if (ui.pomFramework) {
        ui.pomFramework.addEventListener('change', () => {
            syncPomLanguages();
            updatePomPreview();
        });
    }
    if (ui.pomLanguage) ui.pomLanguage.addEventListener('change', updatePomPreview);
    if (ui.pomClassName) ui.pomClassName.addEventListener('input', updatePomPreview);
    if (ui.pomCopyBtn) {
        ui.pomCopyBtn.addEventListener('click', () => {
            const code = buildPom();
            if (!code) return;
            copyText(code);
            if (ui.pomMessage) ui.pomMessage.textContent = 'Page Object copied to clipboard.';
        });
    }
    if (ui.pomDownloadBtn) ui.pomDownloadBtn.addEventListener('click', downloadPom);
    [ui.filterAll, ui.filterCss, ui.filterXpath].forEach(button => {
        button.addEventListener('click', () => {
            state.locatorFilter = button.dataset.filter || 'all';
            [ui.filterAll, ui.filterCss, ui.filterXpath].forEach(other => {
                other.classList.toggle('on', other === button);
            });
            renderCaptures();
        });
    });

    document.addEventListener('click', event => {
        const planButton = event.target && event.target.closest ? event.target.closest('[data-plan]') : null;
        if (planButton) startCheckout(planButton.dataset.plan);
    });
    if (ui.upgradeClose) ui.upgradeClose.addEventListener('click', closeUpgradeModal);
    if (ui.upgradeModal) {
        ui.upgradeModal.addEventListener('click', event => {
            if (event.target === ui.upgradeModal) closeUpgradeModal();
        });
    }
    ui.manageBillingBtn.addEventListener('click', openBillingPortal);
    ui.refreshLicenseBtn.addEventListener('click', refreshLicenseUi);

    chrome.tabs?.onActivated?.addListener(() => {
        if (!state.active) refreshTab();
    });

    window.__qaSidepanelBridge = {
        getAccount: () => state.account,
        isQaFastTrackAccount: () => isQaFastTrackAccount(),
        activeTab: () => send({ type: 'spy:activeTab' }),
        switchToSpy: () => setWorkspaceMode('spy'),
        openAccount: () => {
            setWorkspaceMode('spy');
            openAccountPanel();
        },
    };

    let panelPort = null;
    const connectPanelPort = () => {
        try {
            if (!chrome.runtime || typeof chrome.runtime.connect !== 'function') return;
            panelPort = chrome.runtime.connect({ name: 'sidepanel' });
            if (panelPort && panelPort.onDisconnect && typeof panelPort.onDisconnect.addListener === 'function') {
                panelPort.onDisconnect.addListener(() => {
                    panelPort = null;
                    // Service worker restarted while the panel is open: reconnect so close-cleanup keeps working.
                    setTimeout(connectPanelPort, 500);
                });
            }
        } catch (_) {
            panelPort = null;
        }
    };
    connectPanelPort();

    initCollapsibleSections();
    syncPomLanguages();
    initRecorderUi();
    renderCaptures();
    setStatus('Idle', false);
    updateLabType();
    updateAccountUi();
    loadClosedConsent();
    loadAccount();
    setInterval(() => {
        if (!state.account) return;
        updatePlanUi();
        updateTrialUi();
    }, 60000);
})();

