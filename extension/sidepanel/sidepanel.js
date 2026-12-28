(function () {
    'use strict';

    const el = id => document.getElementById(id);
    const ui = {
        settingsBtn: el('settingsBtn'),
        signup: el('signup'),
        signupEmailView: el('signupEmailView'),
        signupVerifyView: el('signupVerifyView'),
        signupPersonalView: el('signupPersonalView'),
        signupSignInView: el('signupSignInView'),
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
        copyRunner: el('copyRunner'),
        copyPlaywright: el('copyPlaywright'),
        copyCypress: el('copyCypress'),
        copyRawXpath: el('copyRawXpath'),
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

    const state = {
        account: null,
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

    const setStatus = (text, active) => {
        ui.statusText.textContent = text;
        ui.statusDot.classList.toggle('on', !!active);
        ui.startBtn.disabled = !!active;
        ui.stopBtn.disabled = !active;
    };

    const defaultStatus = () => {
        if (!state.active) return 'Idle';
        return state.account && state.account.plan === 'basic'
            ? 'Spying — regular DOM only'
            : 'Spying — hover an element, click to capture';
    };

    const blockedUrl = url => /^(chrome|edge|about|devtools|chrome-extension|view-source):/i.test(url || '');

    const isBusinessAccount = () => !!(state.account && state.account.plan === 'business' && state.account.verified);

    const isAdvancedPayload = payload => {
        if (!payload) return false;
        if (Number(payload.depth || 0) > 0) return true;
        if (Array.isArray(payload.shadowChain) && payload.shadowChain.length) return true;
        if (Array.isArray(payload.iframeChain) && payload.iframeChain.length) return true;
        return String(payload.value || '').trim() !== '';
    };

    const updateAccountUi = () => {
        const account = state.account;
        if (!account) {
            ui.planBadge.textContent = '';
            ui.planBadge.className = 'badge';
            ui.accountEmail.textContent = '';
            return;
        }
        const business = isBusinessAccount();
        ui.planBadge.textContent = business ? 'Business · Full Lite' : 'Basic · Personal email';
        ui.planBadge.className = 'badge ' + (business ? 'business' : 'basic');
        ui.accountEmail.textContent = account.email || '';
        ui.closedBtn.disabled = !business;
        ui.closedHint.textContent = business
            ? 'Closed roots cannot be read through element.shadowRoot. Enable this once per page to find them (Chrome shows a debugging notice while scanning).'
            : 'Available on the Business plan.';
        ui.closedHint.innerHTML = business
            ? 'Closed roots cannot be read through <code>element.shadowRoot</code>. Enable this once per page to find them (Chrome shows a debugging notice while scanning).'
            : 'Available on the Business plan.';
        if (business) {
            clearLocked();
        }
        renderCaptures();
        updatePlanUi();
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

    const itemTypeLabel = item => ({ id: 'ID', css: 'CSS', xpath: 'XPATH', sel: 'SEL' }[item && item.type] || 'CSS');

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
        if (!parts.length) return '';
        return parts.join(' › ');
    };

    const visibleLocatorGroups = groups => {
        const list = Array.isArray(groups) ? groups : [];
        if (state.locatorFilter === 'css') return list.filter(group => group.key === 'id' || group.key === 'css');
        if (state.locatorFilter === 'xpath') return list.filter(group => group.key === 'xpath');
        return list;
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
        row.appendChild(sub);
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
            const qClass = rec.unique ? (rec.stability === 'stable' ? '' : ' ok') : ' warn';
            const qText = rec.unique ? (rec.stability === 'stable' ? 'Stable target' : 'Unique target') : 'Multiple matches';
            head.appendChild(make('span', 'quality' + qClass, qText));
        }
        card.appendChild(head);

        const hasPath = !!String(capture.value || '').trim();
        const bestValue = hasPath ? String(capture.value) : String(capture.locator || (rec && rec.selector) || '');
        const best = make('div', 'best-row');
        const bestLabel = make('div', 'best-label');
        bestLabel.appendChild(make('span', '', hasPath ? 'Recommended path' : 'Recommended locator'));
        if (rec) {
            bestLabel.appendChild(make('span', 'best-match', `${rec.matchCount} match${Number(rec.matchCount) === 1 ? '' : 'es'}${rec.unique ? ' · unique' : ''}`));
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
        best.appendChild(bestCode);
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
        ui.captureCount.textContent = String(state.captures.length);
        if (!state.captures.length) {
            ui.captures.innerHTML = '<p class="muted small">Click an element while the spy is running to capture it.</p>';
            return;
        }
        ui.captures.innerHTML = '';
        state.captures.slice().reverse().forEach(capture => {
            const card = capture.allLocators && Array.isArray(capture.allLocators.groups)
                ? buildCaptureCard(capture)
                : renderLegacyCapture(capture);
            ui.captures.appendChild(card);
        });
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

    const updateLabType = () => {
        const parsed = parseLocatorClient(ui.labInput.value);
        const type = parsed.type || 'css';
        ui.labType.className = 'type ' + type;
        ui.labType.textContent = ({ css: 'CSS', xpath: 'XPATH', id: 'ID', sel: 'SEL' })[type] || 'CSS';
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
            tabId: capture.tabId || state.pageTabId || state.tabId,
            depth: capture.depth,
            shadowChain: capture.shadowChain || [],
            iframeChain: capture.iframeChain || [],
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
            return;
        }
        state.labResult = result;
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

    const buildCopyAs = (raw, kind) => {
        const parsed = parseLocatorClient(raw);
        const strategy = parsed.strategy;
        const sel = parsed.selector || raw;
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
        if (kind === 'playwright') {
            if (strategy === 'xpath') return `page.locator(${jsSingle('xpath=' + sel)})`;
            if (strategy === 'id') return `page.locator(${jsSingle('#' + sel)})`;
            if (strategy === 'name') return `page.locator(${jsSingle('[name="' + sel + '"]')})`;
            if (strategy === 'className') return `page.locator(${jsSingle('.' + sel.split(/\s+/).filter(Boolean).join('.'))})`;
            if (strategy === 'tagName') return `page.locator(${jsSingle(sel)})`;
            if (strategy === 'linkText') return `page.getByRole('link', { name: ${jsSingle(sel)} })`;
            if (strategy === 'partialLinkText') return `page.locator('a', { hasText: ${jsSingle(sel)} })`;
            return `page.locator(${jsSingle(sel)})`;
        }
        if (kind === 'cypress') {
            if (strategy === 'xpath') return `cy.xpath(${jsSingle(sel)})`;
            if (strategy === 'id') return `cy.get(${jsSingle('#' + sel)})`;
            if (strategy === 'name') return `cy.get(${jsSingle('[name="' + sel + '"]')})`;
            if (strategy === 'className') return `cy.get(${jsSingle('.' + sel.split(/\s+/).filter(Boolean).join('.'))})`;
            if (strategy === 'tagName') return `cy.get(${jsSingle(sel)})`;
            if (strategy === 'linkText' || strategy === 'partialLinkText') return `cy.contains('a', ${jsSingle(sel)})`;
            return `cy.get(${jsSingle(sel)})`;
        }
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
        copyText(buildCopyAs(raw, kind));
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
        if (!isBusinessAccount()) return;
        ui.closedResult.textContent = '';
        const targetTabId = state.tabId && !blockedUrl(state.tabUrl) ? state.tabId : state.pageTabId;
        if (!targetTabId) {
            setError(ui.errorText, 'Open a normal website tab first.');
            return;
        }
        let granted = false;
        try {
            granted = await chrome.permissions.contains({ permissions: ['debugger'] });
            if (!granted) granted = await chrome.permissions.request({ permissions: ['debugger'] });
        } catch (error) {
            ui.closedResult.textContent = `Permission failed: ${error && error.message || error}`;
            return;
        }
        if (!granted) {
            ui.closedResult.textContent = 'Debugger permission was declined; closed roots cannot be scanned.';
            return;
        }
        ui.closedBtn.disabled = true;
        ui.closedResult.textContent = 'Scanning for closed shadow roots…';
        try {
            const result = await send({ type: 'spy:seedClosed', tabId: targetTabId, runId: state.runId });
            if (!result || !result.ok) {
                ui.closedResult.textContent = (result && result.error) || 'Closed-root scan failed.';
            } else {
                ui.closedResult.textContent = result.count
                    ? `Found ${result.count} closed shadow root${result.count === 1 ? '' : 's'}. Hover again — new captures will use them.`
                    : 'No closed shadow roots found on this page (or they are not exposed to the debugger).';
            }
        } finally {
            ui.closedBtn.disabled = !isBusinessAccount();
        }
    };

    const showSignupView = view => {
        state.signupStep = view;
        ui.signupEmailView.hidden = view !== 'email';
        ui.signupVerifyView.hidden = view !== 'verify';
        ui.signupPersonalView.hidden = view !== 'personal';
        ui.signupSignInView.hidden = view !== 'signin';
        setError(ui.signupError, '');
        setError(ui.verifyError, '');
        setError(ui.personalError, '');
        setError(ui.signInError, '');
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

    const hideSignup = () => {
        ui.signup.hidden = true;
        ui.tools.hidden = false;
    };

    const isPersonalDomain = domain => PERSONAL_DOMAINS.has(domain) || PERSONAL_PATTERN.test(domain);

    const completeSignup = async account => {
        state.account = account;
        try {
            await chrome.storage.local.set({ account });
        } catch (_) {}
        hideSignup();
        updateAccountUi();
        setStatus(defaultStatus(), state.active);
        if (!state.active) await refreshTab();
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
        const password = ui.signupPassword.value;
        if (password.trim().length < 8) {
            setError(ui.signupError, 'Password must be at least 8 characters.');
            return;
        }
        const domain = email.split('@')[1];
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
                email: state.pendingEmail,
                domain: state.pendingDomain,
                plan,
                verified: true,
                token: result.token || '',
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
                email,
                domain: email.split('@')[1] || '',
                plan,
                verified: true,
                token: result.token || '',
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

    const refreshLicense = async account => {
        if (!account || !account.token || account.token === 'local-dev') return account;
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
        const license = account.license || {};
        const planKey = String(license.plan || account.planLabel || '');
        const active = license.active !== false;
        let text = '';
        if (planKey === 'business_lifetime') {
            text = 'Business Lifetime — active. All Lite features unlocked.';
            ui.manageBillingBtn.hidden = true;
        } else if (planKey === 'business_monthly' || planKey === 'business_yearly') {
            const until = license.license_expires_at ? ` — renews/expires ${formatPlanDate(license.license_expires_at)}` : '';
            text = `Business ${planKey === 'business_yearly' ? 'Yearly' : 'Monthly'} — active${until}.`;
            ui.manageBillingBtn.hidden = false;
        } else if (account.plan === 'business' && (planKey === 'business_trial' || !planKey)) {
            const ends = license.trial_ends_at ? ` — ends ${formatPlanDate(license.trial_ends_at)}` : '';
            text = `Business trial active${ends}. Pick a plan to keep full Lite after the trial.`;
            ui.manageBillingBtn.hidden = true;
        } else if (account.plan === 'business') {
            text = license.license_expires_at
                ? `Business — active until ${formatPlanDate(license.license_expires_at)}.`
                : 'Business — Full Lite active.';
            ui.manageBillingBtn.hidden = false;
        } else {
            text = 'Basic (free) — regular DOM only. Your business email starts a 14-day free trial; or pick a plan below.';
            ui.manageBillingBtn.hidden = true;
        }
        if (!active && license.license_status) {
            text += ` License status: ${license.license_status}.`;
        }
        ui.planStatus.textContent = text;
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
        if (!ui.upgradeModal) return;
        ui.upgradeModal.hidden = false;
        updatePlanUi();
        if (state.account && (!state.account.token || state.account.token === 'local-dev')) {
            setPlanMessage('Local dev mode is not connected to billing yet. Set API_BASE in background.js and verify your email to enable Stripe checkout.', true);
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
        if (account) {
            account = await refreshLicense(account);
        }
        state.account = account;
        if (account) {
            ui.signup.hidden = true;
            ui.tools.hidden = false;
            updateAccountUi();
            setStatus('Idle', false);
            await refreshTab();
        } else {
            ui.tools.hidden = true;
            setStatus('Idle', false);
            openSignup();
        }
    };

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
        if (!state.account) return;
        if (ui.signup.hidden) {
            openSignup();
        } else {
            hideSignup();
        }
    });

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
    ui.copyCypress.addEventListener('click', () => copyAs('cypress'));
    ui.copyRawXpath.addEventListener('click', () => copyAs('rawXpath'));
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

    renderCaptures();
    setStatus('Idle', false);
    updateLabType();
    updateAccountUi();
    loadAccount();
})();

