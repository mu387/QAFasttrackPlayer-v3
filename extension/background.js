/* QA FastTrack Advanced Spy — Lite: service worker.
 * Owns tab injection, cross-frame polling/aggregation, optional closed-shadow seeding via CDP,
 * and free-account signup / business-email verification calls.
 */

// QA FastTrack API base. Defaults to the deployed API; use 'http://127.0.0.1:8001/api'
// for local backend testing. When empty, the extension runs in local dev mode:
// the code is generated locally and shown in the panel.
const API_BASE = 'https://beta-api.qafasttrack.com/api';
const SIGNUP_SOURCE = 'chrome_advanced_spy_lite';
const DEV_CODE_TTL_MS = 10 * 60 * 1000;

const state = {
    runId: 0,
    tabId: null,
};

chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});

async function executeInAllFrames(tabId, details) {
    return chrome.scripting.executeScript({
        target: { tabId, allFrames: true },
        world: 'MAIN',
        ...details,
    });
}

async function ensureAgentInjected(tabId) {
    await executeInAllFrames(tabId, { files: ['content/spyLiteAllLocators.js', 'content/spyLiteCore.js', 'content/spyLiteAgent.js'] });
}

async function startSpy(tabId) {
    await ensureAgentInjected(tabId);
    state.runId = Date.now();
    state.tabId = tabId;
    await executeInAllFrames(tabId, {
        func: runId => {
            if (typeof window.__qaSpyLiteStart === 'function') window.__qaSpyLiteStart(runId);
        },
        args: [state.runId],
    });
    return { runId: state.runId };
}

async function stopSpy(tabId) {
    const targetTab = tabId || state.tabId;
    if (!targetTab) return { ok: true };
    try {
        await executeInAllFrames(targetTab, {
            func: () => {
                if (typeof window.__qaSpyLiteStop === 'function') window.__qaSpyLiteStop();
            },
        });
    } catch (_) {}
    return { ok: true };
}

async function restartSpy(tabId, runId) {
    const targetTab = tabId || state.tabId;
    if (!targetTab) return { ok: false };
    try {
        await ensureAgentInjected(targetTab);
        await executeInAllFrames(targetTab, {
            func: id => {
                if (typeof window.__qaSpyLiteRestart === 'function') window.__qaSpyLiteRestart(id);
            },
            args: [runId || state.runId],
        });
        return { ok: true };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
}

async function pollSpy(tabId, runId) {
    const targetTab = tabId || state.tabId;
    if (!targetTab) return { click: null, hover: null };
    let results = [];
    try {
        results = await executeInAllFrames(targetTab, {
            func: () => {
                const spy = window.__qaSelectorSpy;
                let pending = null;
                try {
                    if (window.__qaSelectorSpyPending && window.__qaSelectorSpyPending.locator) {
                        pending = window.__qaSelectorSpyPending;
                        window.__qaSelectorSpyPending = null;
                        try {
                            const target = window.__qaSpyLiteCapturedElement || (spy && spy.lastTarget);
                            if (target && typeof window.__qaSpyLiteAllLocators === 'function') {
                                const allLocators = window.__qaSpyLiteAllLocators(target, pending);
                                if (allLocators) pending = { ...pending, allLocators };
                            }
                        } catch (_) {}
                        try { window.__qaSpyLiteCapturedElement = null; } catch (_) {}
                    }
                } catch (_) {}
                if (!spy && !pending) return null;
                return {
                    active: !!(spy && spy.active),
                    depth: spy && typeof spy.depth === 'number' ? spy.depth : -1,
                    hover: spy && spy.hover && spy.hover.locator ? spy.hover : null,
                    pending,
                };
            },
        });
    } catch (error) {
        return { click: null, hover: null, error: String(error && error.message || error) };
    }

    const expectedRunId = Number(runId || state.runId || 0);
    let click = null;
    let hover = null;
    let hoverDepth = -1;
    let active = false;
    (Array.isArray(results) ? results : []).forEach(entry => {
        const value = entry && entry.result;
        if (!value) return;
        const pending = value.pending;
        if (pending && pending.locator) {
            const pendingRun = Number(pending.runId || 0);
            if (!expectedRunId || pendingRun === expectedRunId) {
                if (!click || Number(pending.capturedAt || 0) >= Number(click.capturedAt || 0)) {
                    click = pending;
                }
            }
        }
        if (value.active) active = true;
        const h = value.hover;
        if (h && h.locator) {
            const hoverRun = Number(h.runId || 0);
            if (!expectedRunId || hoverRun === expectedRunId) {
                const depth = Number.isFinite(Number(h.depth)) ? Number(h.depth) : Number(value.depth || 0);
                if (depth >= hoverDepth) {
                    hover = { ...h, depth };
                    hoverDepth = depth;
                }
            }
        }
    });
    return { click: toPublicPayload(click), hover: toPublicPayload(hover), active, runId: expectedRunId };
}

function toPublicPayload(payload) {
    if (!payload) return null;
    return {
        locator: payload.locator || '',
        value: payload.value || '',
        locatorKind: payload.locatorKind || '',
        iframeChain: Array.isArray(payload.iframeChain) ? payload.iframeChain : [],
        shadowChain: Array.isArray(payload.shadowChain) ? payload.shadowChain : [],
        tip: payload.tip || '',
        depth: Number(payload.depth ?? -1),
        capturedAt: payload.capturedAt || null,
        allLocators: payload.allLocators || null,
        source: payload.source || (payload.mode === 'selected' ? 'click' : 'hover'),
    };
}

async function seedClosedShadowRoots(tabId) {
    const target = { tabId };
    const debuggerApi = chrome.debugger;
    if (!debuggerApi) return { ok: false, error: 'chrome.debugger is not available.' };
    let attached = false;
    try {
        await debuggerApi.attach(target, '1.3');
        attached = true;
        const doc = await debuggerApi.sendCommand(target, 'DOM.getDocument', { depth: -1, pierce: true });
        const root = doc && doc.root;
        if (!root) return { ok: false, error: 'Could not read the document tree.' };
        const closedNodeIds = [];
        const walk = node => {
            if (!node) return;
            if (Array.isArray(node.shadowRoots)) {
                node.shadowRoots.forEach(shadowRoot => {
                    if (shadowRoot && shadowRoot.shadowRootType === 'closed' && shadowRoot.nodeId) {
                        closedNodeIds.push(shadowRoot.nodeId);
                    }
                    walk(shadowRoot);
                });
            }
            if (Array.isArray(node.children)) node.children.forEach(walk);
            if (node.contentDocument) walk(node.contentDocument);
        };
        walk(root);
        let registered = 0;
        for (const nodeId of closedNodeIds) {
            try {
                const resolved = await debuggerApi.sendCommand(target, 'DOM.resolveNode', { nodeId });
                const objectId = resolved && resolved.object && resolved.object.objectId;
                if (!objectId) continue;
                const result = await debuggerApi.sendCommand(target, 'Runtime.callFunctionOn', {
                    objectId,
                    functionDeclaration: 'function () { if (!this || !this.host) return false; const registry = window.__qaClosedShadowRoots || (window.__qaClosedShadowRoots = new Map()); registry.set(this.host, this); return true; }',
                    returnByValue: true,
                });
                if (result && result.result && result.result.value) registered += 1;
            } catch (_) {}
        }
        return { ok: true, count: registered, total: closedNodeIds.length };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    } finally {
        if (attached) {
            try { await debuggerApi.detach(target); } catch (_) {}
        }
    }
}

async function ensureLocatorHelper(tabId) {
    try {
        await executeInAllFrames(tabId, { files: ['content/spyLiteAllLocators.js'] });
    } catch (_) {}
}

async function highlightElement(tabId, payload) {
    if (!tabId || !payload || !String(payload.locator || '').trim()) return { ok: false, error: 'Nothing to highlight.' };
    await ensureLocatorHelper(tabId);
    let results = [];
    try {
        results = await executeInAllFrames(tabId, {
            func: p => {
                const info = window.__qaSpyLiteFrameInfo || { depth: window === window.top ? 0 : -1, chain: [] };
                const chainSig = chain => (Array.isArray(chain) ? chain.map(item => String((item && item.selector) || '')).join('|') : '');
                const payloadChain = Array.isArray(p.iframeChain) ? p.iframeChain : [];
                if (Number(p.depth ?? 0) !== Number(info.depth) || chainSig(payloadChain) !== chainSig(info.chain)) {
                    return { skipped: true };
                }
                const doc = document;
                const clearBoxes = () => {
                    try {
                        (window.__qafSpyHighlightTimers || []).forEach(clearTimeout);
                        window.__qafSpyHighlightTimers = [];
                        (window.__qafSpyHighlightBoxes || []).forEach(box => { try { box.remove(); } catch (_) {} });
                        window.__qafSpyHighlightBoxes = [];
                    } catch (_) {}
                    try { doc.querySelectorAll('[data-qaf-spy-hl="1"]').forEach(node => node.remove()); } catch (_) {}
                    try { const old = doc.getElementById('__qaf-spy-highlight'); if (old) old.remove(); } catch (_) {}
                };
                const drawBoxes = elements => {
                    clearBoxes();
                    const list = elements.filter(el => el && el.nodeType === 1);
                    if (!list.length) return;
                    try { list[0].scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
                    const boxes = [];
                    list.slice(0, 40).forEach((el, index) => {
                        const rect = el.getBoundingClientRect();
                        const box = doc.createElement('div');
                        box.setAttribute('data-qaf-spy-hl', '1');
                        if (index === 0) box.id = '__qaf-spy-highlight';
                        box.style.cssText = [
                            'position:fixed',
                            `left:${Math.max(0, rect.left)}px`,
                            `top:${Math.max(0, rect.top)}px`,
                            `width:${Math.max(2, rect.width)}px`,
                            `height:${Math.max(2, rect.height)}px`,
                            'border:3px solid #22d3ee',
                            'background:rgba(34,211,238,0.18)',
                            'box-shadow:0 0 0 2px rgba(15,23,42,0.65), 0 0 18px rgba(34,211,238,0.9)',
                            'border-radius:5px',
                            'pointer-events:none',
                            'z-index:2147483647',
                            'box-sizing:border-box',
                            'transition:opacity 80ms linear',
                        ].join(';');
                        doc.documentElement.appendChild(box);
                        boxes.push(box);
                    });
                    window.__qafSpyHighlightBoxes = boxes;
                    window.__qafSpyHighlightTimers = [
                        setTimeout(() => { boxes.forEach(box => { box.style.opacity = '0'; }); }, 500),
                        setTimeout(() => { boxes.forEach(box => { box.style.opacity = '1'; }); }, 750),
                        setTimeout(() => { boxes.forEach(box => { try { box.remove(); } catch (_) {} }); }, 1300),
                    ];
                };
                let root = doc;
                const shadowChain = Array.isArray(p.shadowChain) ? p.shadowChain : [];
                for (const item of shadowChain) {
                    const selector = String((item && item.selector) || '').trim();
                    if (!selector) continue;
                    let host = null;
                    try { host = root.querySelector(selector); } catch (_) { host = null; }
                    if (!host) return { ok: false, error: 'Shadow host not found on the page.' };
                    let nextRoot = null;
                    try { nextRoot = host.shadowRoot; } catch (_) {}
                    if (!nextRoot) {
                        try {
                            const registry = window.__qaClosedShadowRoots;
                            nextRoot = registry && typeof registry.get === 'function' ? registry.get(host) : null;
                        } catch (_) {}
                    }
                    if (!nextRoot) {
                        return { ok: false, error: 'Closed shadow root not available. Click "Enable closed-shadow capture" first.' };
                    }
                    root = nextRoot;
                }
                const resolver = window.__qaSpyLiteResolveLocator;
                if (typeof resolver !== 'function') return { ok: false, error: 'Locator helper unavailable — reload the page and try again.' };
                const resolved = resolver(root, p.locator);
                if (resolved.error) return { ok: false, error: resolved.error };
                const matches = resolved.matches || [];
                if (!matches.length) return { ok: false, error: 'Element not found on the page anymore.' };
                if (p.allMatches) {
                    drawBoxes(matches);
                } else {
                    const index = Number.isFinite(Number(p.matchIndex)) ? Math.max(0, Number(p.matchIndex)) : 0;
                    drawBoxes([matches[index] || matches[0]]);
                }
                return { ok: true, count: matches.length };
            },
            args: [payload],
        });
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
    let failure = null;
    for (const entry of (Array.isArray(results) ? results : [])) {
        const value = entry && entry.result;
        if (!value) continue;
        if (value.ok) return { ok: true, count: value.count };
        if (!value.skipped && value.error && !failure) failure = value.error;
    }
    return { ok: false, error: failure || 'Element not found on the page anymore.' };
}

async function verifyLocator(tabId, payload) {
    if (!tabId || !payload || !String(payload.locator || '').trim()) return { ok: false, error: 'Enter a locator to verify.' };
    await ensureLocatorHelper(tabId);
    let results = [];
    try {
        results = await executeInAllFrames(tabId, {
            func: p => {
                const info = window.__qaSpyLiteFrameInfo || { depth: window === window.top ? 0 : -1, chain: [] };
                const chainSig = chain => (Array.isArray(chain) ? chain.map(item => String((item && item.selector) || '')).join('|') : '');
                const payloadChain = Array.isArray(p.iframeChain) ? p.iframeChain : [];
                if (Number(p.depth ?? 0) !== Number(info.depth) || chainSig(payloadChain) !== chainSig(info.chain)) {
                    return { skipped: true };
                }
                const doc = document;
                let root = doc;
                const shadowChain = Array.isArray(p.shadowChain) ? p.shadowChain : [];
                for (const item of shadowChain) {
                    const selector = String((item && item.selector) || '').trim();
                    if (!selector) continue;
                    let host = null;
                    try { host = root.querySelector(selector); } catch (_) { host = null; }
                    if (!host) return { ok: false, error: 'Shadow host not found on the page.' };
                    let nextRoot = null;
                    try { nextRoot = host.shadowRoot; } catch (_) {}
                    if (!nextRoot) {
                        try {
                            const registry = window.__qaClosedShadowRoots;
                            nextRoot = registry && typeof registry.get === 'function' ? registry.get(host) : null;
                        } catch (_) {}
                    }
                    if (!nextRoot) {
                        return { ok: false, error: 'Closed shadow root not available. Click "Enable closed-shadow capture" first.' };
                    }
                    root = nextRoot;
                }
                const resolver = window.__qaSpyLiteResolveLocator;
                if (typeof resolver !== 'function') return { ok: false, error: 'Locator helper unavailable — reload the page and try again.' };
                const resolved = resolver(root, p.locator);
                if (resolved.error) return { ok: false, error: resolved.error };
                const matches = resolved.matches || [];
                const isVisible = el => {
                    try {
                        const rect = el.getBoundingClientRect();
                        if (rect.width <= 0 || rect.height <= 0) return false;
                        const style = window.getComputedStyle(el);
                        return style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0';
                    } catch (_) {
                        return false;
                    }
                };
                const snippet = el => {
                    const text = String(el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
                    return text.length > 60 ? text.slice(0, 57) + '...' : text;
                };
                const items = matches.slice(0, 8).map((el, index) => ({
                    index,
                    tag: String(el.tagName || '').toLowerCase(),
                    id: String(el.id || ''),
                    name: String((el.getAttribute && el.getAttribute('name')) || ''),
                    type: String((el.getAttribute && el.getAttribute('type')) || ''),
                    text: snippet(el),
                    visible: isVisible(el),
                }));
                return {
                    ok: true,
                    valid: matches.length > 0,
                    strategy: resolved.strategy,
                    selector: resolved.selector,
                    matchCount: matches.length,
                    visibleCount: matches.filter(isVisible).length,
                    matches: items,
                };
            },
            args: [payload],
        });
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
    let empty = null;
    let failure = null;
    for (const entry of (Array.isArray(results) ? results : [])) {
        const value = entry && entry.result;
        if (!value) continue;
        if (value.ok) {
            if (value.valid) return value;
            if (!empty) empty = value;
        } else if (!value.skipped && value.error && !failure) {
            failure = value.error;
        }
    }
    if (empty) return empty;
    if (failure) return { ok: false, error: failure };
    return { ok: true, valid: false, matchCount: 0, visibleCount: 0, matches: [] };
}
async function apiPost(path, body, token) {
    const url = `${API_BASE.replace(/\/+$/, '')}${path}`;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
    });
    let json = null;
    try { json = await response.json(); } catch (_) { json = null; }
    if (!response.ok || (json && (json.ok === false || json.success === false))) {
        const message = (json && (json.error || json.message)) || `Signup service error (${response.status}).`;
        throw new Error(message);
    }
    return json || { ok: true };
}

async function apiGet(path, token) {
    const url = `${API_BASE.replace(/\/+$/, '')}${path}`;
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(url, { method: 'GET', headers });
    let json = null;
    try { json = await response.json(); } catch (_) { json = null; }
    if (!response.ok || (json && (json.ok === false || json.success === false))) {
        const message = (json && (json.error || json.message)) || `Signup service error (${response.status}).`;
        throw new Error(message);
    }
    return json || {};
}

async function signupRequestCode(email, plan) {
    if (!API_BASE) {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        await chrome.storage.local.set({
            devCode: { email, code, expiresAt: Date.now() + DEV_CODE_TTL_MS },
        });
        return { ok: true, dev: true, devCode: code };
    }
    try {
        const json = await apiPost('/spy-lite/request-code', { email, plan: plan || '', source: SIGNUP_SOURCE });
        const data = (json && json.data) || json || {};
        return { ok: true, dev: false, email_type: data.email_type || '' };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
}

async function signupVerify(email, code, password) {
    if (!API_BASE) {
        const stored = await chrome.storage.local.get('devCode');
        const devCode = stored && stored.devCode;
        if (!devCode || devCode.email !== email || devCode.code !== code || Number(devCode.expiresAt || 0) < Date.now()) {
            return { ok: false, error: 'That code didn’t match. Try again.' };
        }
        await chrome.storage.local.remove('devCode');
        return { ok: true, token: 'local-dev', dev: true };
    }
    try {
        const json = await apiPost('/spy-lite/verify-code', {
            email,
            code,
            password: password || undefined,
            source: SIGNUP_SOURCE,
        });
        const data = (json && json.data) || json || {};
        return {
            ok: true,
            token: data.token || (json && json.token) || '',
            user: data.user || null,
            license: data.license || null,
            dev: false,
        };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
}

async function accountLogin(email, password) {
    if (!API_BASE) {
        return { ok: false, error: 'Account sign-in needs the QA FastTrack service (dev mode is local-only).' };
    }
    try {
        const json = await apiPost('/spy-lite/auth/login', { email, password });
        const data = (json && json.data) || json || {};
        return { ok: true, token: data.token || '', user: data.user || null, license: data.license || null };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
}

async function licenseCheck(token) {
    if (!API_BASE) {
        return { ok: true, dev: true, license: null };
    }
    try {
        const json = await apiGet('/spy-lite/license', token);
        const data = (json && json.data) || json || {};
        return { ok: true, dev: false, license: data };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
}

async function createCheckout(token, plan) {
    if (!API_BASE) {
        return { ok: false, error: 'Billing needs the QA FastTrack service.' };
    }
    try {
        const json = await apiPost('/spy-lite/checkout', { plan }, token);
        const data = (json && json.data) || json || {};
        return { ok: true, url: data.url || '', id: data.id || '' };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
}

async function billingPortal(token) {
    if (!API_BASE) {
        return { ok: false, error: 'Billing needs the QA FastTrack service.' };
    }
    try {
        const json = await apiPost('/spy-lite/billing-portal', {}, token);
        const data = (json && json.data) || json || {};
        return { ok: true, url: data.url || '' };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
}

async function signupBasic(email) {
    return signupRequestCode(email, 'basic');
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const handler = async () => {
        const payload = message || {};
        switch (payload.type) {
            case 'spy:start': {
                const started = await startSpy(payload.tabId);
                return { ok: true, ...started };
            }
            case 'spy:stop':
                return await stopSpy(payload.tabId);
            case 'spy:restart':
                return await restartSpy(payload.tabId, payload.runId);
            case 'spy:poll':
                return await pollSpy(payload.tabId, payload.runId);
            case 'spy:seedClosed': {
                const result = await seedClosedShadowRoots(payload.tabId);
                if (result.ok) await restartSpy(payload.tabId, payload.runId);
                return result;
            }
            case 'spy:highlight':
                return await highlightElement(payload.tabId, payload.payload || {});
            case 'spy:verifyLocator':
                return await verifyLocator(payload.tabId, payload.payload || {});
            case 'spy:signupRequestCode':
                return await signupRequestCode(String(payload.email || '').trim().toLowerCase(), String(payload.plan || ''));
            case 'spy:signupVerify':
                return await signupVerify(
                    String(payload.email || '').trim().toLowerCase(),
                    String(payload.code || '').trim(),
                    payload.password ? String(payload.password) : ''
                );
            case 'spy:signupBasic':
                return await signupBasic(String(payload.email || '').trim().toLowerCase());
            case 'spy:accountLogin':
                return await accountLogin(String(payload.email || '').trim().toLowerCase(), String(payload.password || ''));
            case 'spy:licenseCheck':
                return await licenseCheck(String(payload.token || ''));
            case 'spy:checkout':
                return await createCheckout(String(payload.token || ''), String(payload.plan || 'monthly'));
            case 'spy:billingPortal':
                return await billingPortal(String(payload.token || ''));
            case 'spy:activeTab': {
                const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
                const tab = tabs && tabs[0];
                return {
                    tabId: tab ? tab.id : null,
                    url: tab ? tab.url || '' : '',
                    title: tab ? tab.title || '' : '',
                };
            }
            default:
                return { ok: false, error: 'Unknown message type' };
        }
    };
    handler()
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ ok: false, error: String(error && error.message || error) }));
    return true;
});

