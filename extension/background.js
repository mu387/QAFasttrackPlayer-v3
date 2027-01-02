/* QA FastTrack Advanced Spy — Lite: service worker.
 * Owns tab injection, cross-frame polling/aggregation, opt-in closed-shadow seeding via CDP,
 * and free-account signup / business-email verification calls.
 */

// QA FastTrack API base. Defaults to the deployed API; use 'http://127.0.0.1:8001/api'
// for local backend testing. When empty, the extension runs in local dev mode:
// the code is generated locally and shown in the panel.
const API_BASE = 'https://api.qafasttrack.com/api';
const SIGNUP_SOURCE = 'chrome_advanced_spy_lite';
const DEV_CODE_TTL_MS = 10 * 60 * 1000;
const CLOSED_SHADOW_CONSENT_KEY = 'closedShadowConsent';
const CLOSED_SHADOW_CONSENT_VERSION = 1;
const DEBUGGER_PERMISSION = 'debugger';
const CLOSED_SHADOW_UNAVAILABLE = 'Closed-shadow capture is not available in this Lite build. Use the Advanced/Enterprise build.';

function isDebuggerBuild() {
    try {
        const manifest = chrome.runtime && typeof chrome.runtime.getManifest === 'function'
            ? chrome.runtime.getManifest()
            : null;
        const permissions = manifest && Array.isArray(manifest.permissions) ? manifest.permissions : [];
        return permissions.includes(DEBUGGER_PERMISSION);
    } catch (_) {
        return false;
    }
}

async function hasDebuggerPermission() {
    if (!isDebuggerBuild()) return false;
    try {
        if (!chrome.permissions || typeof chrome.permissions.contains !== 'function') return false;
        return !!(await chrome.permissions.contains({ permissions: [DEBUGGER_PERMISSION] }));
    } catch (_) {
        return false;
    }
}

async function hasClosedShadowConsent() {
    try {
        const stored = await chrome.storage.local.get(CLOSED_SHADOW_CONSENT_KEY);
        const consent = stored && stored[CLOSED_SHADOW_CONSENT_KEY];
        return !!(consent && consent.accepted === true && Number(consent.version) === CLOSED_SHADOW_CONSENT_VERSION);
    } catch (_) {
        return false;
    }
}

const state = {
    runId: 0,
    tabId: null,
};

const recorderState = {
    tabId: null,
    runId: 0,
    active: false,
    paused: false,
    allowSynthetic: false,
    actions: [],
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
    await executeInAllFrames(tabId, { files: ['content/qaDomContext.js', 'content/spyLiteAllLocators.js', 'content/spyLiteCore.js', 'content/spyLiteAgent.js'] });
}

async function startSpy(tabId) {
    if (dragModeState.enabled) await stopDragMode();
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
                                if (allLocators) {
                                    const primary = allLocators.bundle && allLocators.bundle.primary;
                                    if (primary && primary.selector) {
                                        pending = {
                                            ...pending,
                                            locator: primary.selector,
                                            locatorKind: /^(\/|\(.*\)|\.\.?\/)/.test(primary.selector) || /^xpath=/i.test(primary.selector)
                                                ? 'xpath'
                                                : 'css',
                                            allLocators,
                                        };
                                    } else {
                                        pending = { ...pending, allLocators };
                                    }
                                }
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
        exposureChain: Array.isArray(payload.exposureChain) ? payload.exposureChain : [],
        tip: payload.tip || '',
        depth: Number(payload.depth ?? -1),
        capturedAt: payload.capturedAt || null,
        allLocators: payload.allLocators || null,
        source: payload.source || (payload.mode === 'selected' ? 'click' : 'hover'),
    };
}

async function seedClosedShadowRoots(tabId) {
    if (!isDebuggerBuild()) {
        return { ok: false, error: CLOSED_SHADOW_UNAVAILABLE };
    }
    if (!(await hasClosedShadowConsent())) {
        return { ok: false, error: 'Closed-shadow capture requires accepting the Closed-Shadow Capture Terms first.' };
    }
    if (!(await hasDebuggerPermission())) {
        return { ok: false, error: 'Chrome debugger support is unavailable. Reload the extension or check Chrome extension settings.' };
    }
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

async function ensureRecorderInjected(tabId) {
    try {
        await chrome.scripting.executeScript({
            target: { tabId, allFrames: true },
            files: ['content/recorderBridge.js'],
        });
    } catch (_) {}
    await executeInAllFrames(tabId, {
        files: ['content/qaDomContext.js', 'content/spyLiteAllLocators.js', 'content/recorderEngine.js'],
    });
}

async function startRecorderEngine(tabId, options) {
    await ensureRecorderInjected(tabId);
    const opts = options || {};
    await executeInAllFrames(tabId, {
        func: o => {
            if (window.__qaRecorder && typeof window.__qaRecorder.start === 'function') {
                return window.__qaRecorder.start(o);
            }
            return { ok: false, error: 'Recorder engine unavailable.' };
        },
        args: [{
            runId: opts.runId,
            allowSynthetic: !!opts.allowSynthetic,
            paused: !!opts.paused,
        }],
    });
}

function mergeRecorderActions(incoming) {
    const list = Array.isArray(incoming) ? incoming : [];
    list.forEach(action => {
        if (!action || !action.id) return;
        if (recorderState.actions.some(existing => existing.id === action.id)) return;
        recorderState.actions.push(action);
    });
    if (recorderState.actions.length > 2000) {
        recorderState.actions.splice(0, recorderState.actions.length - 2000);
    }
}

async function startRecorder(tabId, options) {
    if (!tabId) return { ok: false, error: 'Open a normal website tab first.' };
    if (dragModeState.enabled) await stopDragMode();
    const runId = Date.now();
    recorderState.tabId = tabId;
    recorderState.runId = runId;
    recorderState.active = true;
    recorderState.paused = false;
    recorderState.allowSynthetic = !!(options && options.allowSynthetic);
    recorderState.actions = [];
    await startRecorderEngine(tabId, {
        runId,
        allowSynthetic: recorderState.allowSynthetic,
        paused: false,
    });
    return { ok: true, runId };
}

async function stopRecorder(tabId) {
    const targetTab = tabId || recorderState.tabId;
    if (!targetTab) {
        recorderState.active = false;
        return { ok: true, actions: recorderState.actions.slice() };
    }
    try {
        const results = await executeInAllFrames(targetTab, {
            func: () => {
                if (!window.__qaRecorder || typeof window.__qaRecorder.stop !== 'function') return [];
                const result = window.__qaRecorder.stop({ clear: true });
                return result && Array.isArray(result.actions) ? result.actions : [];
            },
        });
        const collected = [];
        (Array.isArray(results) ? results : []).forEach(entry => {
            if (entry && Array.isArray(entry.result)) collected.push(...entry.result);
        });
        mergeRecorderActions(collected);
    } catch (_) {}
    recorderState.active = false;
    recorderState.paused = false;
    recorderState.allowSynthetic = false;
    return { ok: true, actions: recorderState.actions.slice() };
}

async function setRecorderPaused(tabId, paused) {
    const targetTab = tabId || recorderState.tabId;
    recorderState.paused = !!paused;
    if (!targetTab) return { ok: true, paused: recorderState.paused };
    try {
        await executeInAllFrames(targetTab, {
            func: shouldPause => {
                if (!window.__qaRecorder) return false;
                const fn = shouldPause ? window.__qaRecorder.pause : window.__qaRecorder.resume;
                if (typeof fn === 'function') fn();
                return true;
            },
            args: [!!paused],
        });
    } catch (_) {}
    return { ok: true, paused: recorderState.paused };
}

function handleRecorderAction(tabId, payload) {
    const action = payload && payload.action;
    if (!action || !action.id) return { ok: false, error: 'Missing recorded action.' };
    if (recorderState.tabId && tabId && Number(recorderState.tabId) !== Number(tabId)) {
        return { ok: false, ignored: true };
    }
    if (action.runId && recorderState.runId && Number(action.runId) !== Number(recorderState.runId)) {
        return { ok: false, ignored: true };
    }
    mergeRecorderActions([action]);
    return { ok: true };
}

async function rearmRecorderOnNavigation(tabId) {
    if (!recorderState.active || !tabId) return { ok: false, skipped: true };
    if (!recorderState.tabId || Number(recorderState.tabId) !== Number(tabId)) return { ok: false, skipped: true };
    try {
        await startRecorderEngine(tabId, {
            runId: recorderState.runId,
            allowSynthetic: recorderState.allowSynthetic,
            paused: recorderState.paused,
        });
        return { ok: true };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
}

async function clearRecorder(tabId) {
    recorderState.actions = [];
    recorderState.paused = false;
    const targetTab = tabId || recorderState.tabId;
    if (targetTab) {
        try {
            await executeInAllFrames(targetTab, {
                func: () => {
                    if (window.__qaRecorder && typeof window.__qaRecorder.clear === 'function') {
                        window.__qaRecorder.clear();
                    }
                },
            });
        } catch (_) {}
    }
    return { ok: true };
}

// ---------- drag-to-add-step mode ----------

const dragModeState = { enabled: false, tabId: null };
const dragModePorts = new Set();
const panelPorts = new Set();
const DRAG_STAGE_KEY = 'dragElements';
const DRAG_STAGE_TTL_MS = 2 * 60 * 1000;
const DRAG_STAGE_MAX = 12;

function isWebTabUrl(url) {
    return /^(https?|file):/i.test(String(url || ''));
}

async function readDragStages() {
    try {
        if (!chrome.storage || !chrome.storage.session) return {};
        const stored = await chrome.storage.session.get(DRAG_STAGE_KEY);
        const map = stored && stored[DRAG_STAGE_KEY];
        if (!map || typeof map !== 'object') return {};
        const now = Date.now();
        const cleaned = {};
        Object.keys(map).forEach(key => {
            const entry = map[key];
            if (entry && Number(entry.expiresAt) > now) cleaned[key] = entry;
        });
        return cleaned;
    } catch (_) {
        return {};
    }
}

async function writeDragStages(map) {
    try {
        if (!chrome.storage || !chrome.storage.session) return;
        await chrome.storage.session.set({ [DRAG_STAGE_KEY]: map });
    } catch (_) {}
}

async function stageDragElement(token, metadata) {
    const key = String(token || '').trim();
    if (!key || !metadata) return { ok: false, error: 'Nothing to stage.' };
    const map = await readDragStages();
    map[key] = { metadata, stagedAt: Date.now(), expiresAt: Date.now() + DRAG_STAGE_TTL_MS };
    const keys = Object.keys(map);
    if (keys.length > DRAG_STAGE_MAX) {
        keys.sort((a, b) => Number(map[a].stagedAt) - Number(map[b].stagedAt));
        keys.slice(0, keys.length - DRAG_STAGE_MAX).forEach(oldKey => delete map[oldKey]);
    }
    await writeDragStages(map);
    return { ok: true };
}

async function takeDragElement(token) {
    const key = String(token || '').trim();
    if (!key) return { ok: false, error: 'Missing drop token.' };
    const map = await readDragStages();
    const entry = map[key];
    if (!entry) return { ok: false, error: 'Dropped element data expired. Hover the element again and drag the grip.' };
    delete map[key];
    await writeDragStages(map);
    return { ok: true, metadata: entry.metadata };
}

async function ensureDragHandleInjected(tabId) {
    try {
        await chrome.scripting.executeScript({
            target: { tabId, allFrames: true },
            files: ['content/recorderBridge.js'],
        });
    } catch (_) {}
    try {
        await executeInAllFrames(tabId, { files: ['content/qaDomContext.js', 'content/spyLiteAllLocators.js', 'content/spyDragHandle.js'] });
    } catch (_) {}
    try {
        await executeInAllFrames(tabId, {
            func: () => {
                if (window.__qaDragHandle && typeof window.__qaDragHandle.start === 'function') {
                    return window.__qaDragHandle.start();
                }
                return { ok: false, error: 'Drag handle unavailable.' };
            },
        });
    } catch (_) {}
}

async function stopDragHandleOnTab(tabId) {
    if (!tabId) return;
    try {
        await executeInAllFrames(tabId, {
            func: () => {
                if (window.__qaDragHandle && typeof window.__qaDragHandle.stop === 'function') window.__qaDragHandle.stop();
            },
        });
    } catch (_) {}
}

async function startDragMode(tabId) {
    if (!tabId) return { ok: false, error: 'Open a normal website tab first.' };
    dragModeState.enabled = true;
    dragModeState.tabId = Number(tabId);
    await ensureDragHandleInjected(tabId);
    return { ok: true, tabId: Number(tabId) };
}

async function stopDragMode() {
    const tabId = dragModeState.tabId;
    dragModeState.enabled = false;
    dragModeState.tabId = null;
    if (tabId) await stopDragHandleOnTab(tabId);
    return { ok: true };
}

async function scanPageInteractables(tabId, options) {
    if (!tabId) return { ok: false, error: 'Open a normal website tab first.' };
    const opts = options && typeof options === 'object' ? options : {};
    let results = [];
    try {
        await ensureDragHandleInjected(tabId);
        // Give frames a moment to receive the iframe chain broadcast before scanning.
        await new Promise(resolve => setTimeout(resolve, 120));
        results = await executeInAllFrames(tabId, {
            func: scanOptions => {
                if (!window.__qaDragHandle || typeof window.__qaDragHandle.scanInteractables !== 'function') return [];
                try {
                    return window.__qaDragHandle.scanInteractables(scanOptions || {});
                } catch (_) {
                    return [];
                }
            },
            args: [opts],
        });
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
    const candidates = [];
    (Array.isArray(results) ? results : []).forEach(item => {
        if (item && Array.isArray(item.result)) candidates.push(...item.result);
    });
    return { ok: true, candidates };
}

async function ensureLocatorHelper(tabId) {
    try {
        await executeInAllFrames(tabId, { files: ['content/qaDomContext.js', 'content/spyLiteAllLocators.js'] });
    } catch (_) {}
}

async function exposeCapturedTarget(tabId, payload) {
    const chain = payload && Array.isArray(payload.exposureChain) ? payload.exposureChain : [];
    if (!tabId) return { ok: true, skipped: true };
    let attempted = chain.length > 0;
    try {
        const results = await executeInAllFrames(tabId, {
            func: async p => {
                const info = window.__qaRecorderFrameInfo || window.__qaSpyLiteFrameInfo || { depth: window === window.top ? 0 : -1, chain: [] };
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
                    if (!host) return { skipped: true };
                    let nextRoot = null;
                    try { nextRoot = host.shadowRoot; } catch (_) {}
                    if (!nextRoot) {
                        try {
                            const registry = window.__qaClosedShadowRoots;
                            nextRoot = registry && typeof registry.get === 'function' ? registry.get(host) : null;
                        } catch (_) {}
                    }
                    if (!nextRoot) return { skipped: true };
                    root = nextRoot;
                }
                if (typeof window.__qaSpyLiteExposeTarget !== 'function') return { skipped: true };
                return await window.__qaSpyLiteExposeTarget(root, p);
            },
            args: [payload],
        });
        if (Array.isArray(results) && results.some(entry => entry && entry.result && entry.result.attempted)) {
            attempted = true;
        }
        if (attempted) {
            await new Promise(resolve => setTimeout(resolve, Math.min(1100, 360 + Math.max(1, chain.length) * 220)));
        }
    } catch (_) {}
    return { ok: true };
}

async function highlightElement(tabId, payload) {
    if (!tabId || !payload || !String(payload.locator || '').trim()) return { ok: false, error: 'Nothing to highlight.' };
    await ensureLocatorHelper(tabId);
    await exposeCapturedTarget(tabId, payload);
    let results = [];
    try {
        results = await executeInAllFrames(tabId, {
            func: p => {
                const info = window.__qaRecorderFrameInfo || window.__qaSpyLiteFrameInfo || { depth: window === window.top ? 0 : -1, chain: [] };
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

async function ensureReplayEngine(tabId) {
    await ensureLocatorHelper(tabId);
    try {
        await executeInAllFrames(tabId, { files: ['content/qaDomContext.js', 'content/replayEngine.js'] });
    } catch (_) {}
    const syncFrameInfo = async () => {
        try {
            await executeInAllFrames(tabId, {
                func: () => {
                    if (window.__qaReplay && typeof window.__qaReplay.syncFrameInfo === 'function') window.__qaReplay.syncFrameInfo();
                },
            });
        } catch (_) {}
    };
    await syncFrameInfo();
    // Let the frame descriptors propagate to nested iframes before running the step.
    await new Promise(resolve => setTimeout(resolve, 90));
    await syncFrameInfo();
}

async function runReplayStep(tabId, payload) {
    try {
        await ensureReplayEngine(tabId);
    } catch (error) {
        return { ok: false, error: 'Replay engine could not be injected: ' + String(error && error.message || error) };
    }
    let results = [];
    let scriptError = null;
    try {
        results = await executeInAllFrames(tabId, {
            func: async p => {
                if (!window.__qaReplay || typeof window.__qaReplay.run !== 'function') {
                    return { ok: false, error: 'Replay engine unavailable in this frame.' };
                }
                try {
                    return await window.__qaReplay.run(p);
                } catch (error) {
                    return { ok: false, error: String(error && error.message || error) };
                }
            },
            args: [payload],
        });
    } catch (error) {
        scriptError = String(error && error.message || error);
    }
    let success = null;
    let failure = null;
    for (const entry of (Array.isArray(results) ? results : [])) {
        const value = entry && entry.result;
        if (!value) continue;
        if (value.ok) {
            success = value;
            break;
        }
        if (!value.skipped && value.error && !failure) failure = value.error;
    }
    if (success) return success;
    if (failure) return { ok: false, error: failure };
    if (scriptError) {
        // A navigation keyword unloads the frame mid-call; that is expected.
        if (String(payload && payload.keyword || '').toLowerCase() === 'navigate') return { ok: true, action: 'navigate' };
        return { ok: false, error: scriptError };
    }
    return { ok: false, error: 'No frame matched the recorded context.' };
}

async function performAction(tabId, payload) {
    if (!payload) return { ok: false, error: 'Nothing to act on.' };
    if (payload.keyword) {
        if (!tabId) return { ok: false, error: 'No active tab to replay on.' };
        return await runReplayStep(tabId, payload);
    }
    if (!tabId || !String(payload.locator || '').trim()) return { ok: false, error: 'Nothing to act on.' };
    const action = String(payload.action || '').toLowerCase();
    if (!['click', 'type', 'clear', 'hover'].includes(action)) return { ok: false, error: 'Unsupported action.' };
    await ensureLocatorHelper(tabId);
    await exposeCapturedTarget(tabId, payload);
    let results = [];
    try {
        results = await executeInAllFrames(tabId, {
            func: p => {
                const info = window.__qaRecorderFrameInfo || window.__qaSpyLiteFrameInfo || { depth: window === window.top ? 0 : -1, chain: [] };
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
                    if (!nextRoot) return { ok: false, error: 'Closed shadow root not available. Click "Enable closed-shadow capture" first.' };
                    root = nextRoot;
                }
                const resolver = window.__qaSpyLiteResolveLocator;
                if (typeof resolver !== 'function') return { ok: false, error: 'Locator helper unavailable — reload the page and try again.' };
                const resolved = resolver(root, p.locator);
                if (resolved.error) return { ok: false, error: resolved.error };
                const matches = resolved.matches || [];
                if (!matches.length) return { ok: false, error: 'Element not found on the page anymore.' };
                const index = Number.isFinite(Number(p.matchIndex)) ? Math.max(0, Number(p.matchIndex)) : 0;
                const el = matches[index] || matches[0];
                const isVisible = node => {
                    try {
                        const rect = node.getBoundingClientRect();
                        if (rect.width <= 0 || rect.height <= 0) return false;
                        const style = window.getComputedStyle(node);
                        return style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0';
                    } catch (_) {
                        return false;
                    }
                };
                if (!isVisible(el)) return { ok: false, error: 'Element is not visible on the page.' };
                const flash = () => {
                    try { el.scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
                    try {
                        const rect = el.getBoundingClientRect();
                        const box = doc.createElement('div');
                        box.setAttribute('data-qaf-spy-hl', '1');
                        box.style.cssText = [
                            'position:fixed',
                            `left:${Math.max(0, rect.left)}px`,
                            `top:${Math.max(0, rect.top)}px`,
                            `width:${Math.max(2, rect.width)}px`,
                            `height:${Math.max(2, rect.height)}px`,
                            'border:3px solid #22d3ee',
                            'background:rgba(34,211,238,0.18)',
                            'border-radius:5px',
                            'pointer-events:none',
                            'z-index:2147483647',
                            'box-sizing:border-box',
                        ].join(';');
                        doc.documentElement.appendChild(box);
                        setTimeout(() => { try { box.remove(); } catch (_) {} }, 900);
                    } catch (_) {}
                };
                flash();
                const tag = String(el.tagName || '').toLowerCase();
                const meta = { tag, count: matches.length };
                if (p.action === 'click') {
                    if (el.disabled || (el.getAttribute && el.getAttribute('aria-disabled') === 'true')) {
                        return { ok: false, error: 'Element is disabled.' };
                    }
                    try { el.focus({ preventScroll: true }); } catch (_) {}
                    try {
                        if (typeof el.click === 'function') el.click();
                        else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
                    } catch (error) {
                        return { ok: false, error: String(error && error.message || error) };
                    }
                    return { ok: true, action: 'click', ...meta };
                }
                if (p.action === 'hover') {
                    ['mouseover', 'mouseenter', 'mousemove'].forEach(type => {
                        try {
                            el.dispatchEvent(new MouseEvent(type, {
                                bubbles: type !== 'mouseenter',
                                cancelable: true,
                                view: window,
                            }));
                        } catch (_) {}
                    });
                    return { ok: true, action: 'hover', ...meta };
                }
                const isContentEditable = !!el.isContentEditable || (el.getAttribute && el.getAttribute('contenteditable') === 'true');
                const isEditable = tag === 'input' || tag === 'textarea' || isContentEditable;
                if (!isEditable) return { ok: false, error: 'This element is not an input, textarea or contenteditable. Use Click instead.' };
                if (el.disabled || el.readOnly) return { ok: false, error: 'This field is disabled or read-only.' };
                try { el.focus({ preventScroll: true }); } catch (_) {}
                const text = String(p.text == null ? '' : p.text);
                const setNativeValue = (node, value) => {
                    try {
                        const proto = tag === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
                        const desc = Object.getOwnPropertyDescriptor(proto, 'value');
                        if (desc && desc.set) { desc.set.call(node, value); return; }
                    } catch (_) {}
                    node.value = value;
                };
                const fireInput = () => {
                    try { el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text })); }
                    catch (_) { try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {} }
                    try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
                };
                if (p.action === 'clear') {
                    if (isContentEditable) el.textContent = '';
                    else setNativeValue(el, '');
                    fireInput();
                    return { ok: true, action: 'clear', ...meta };
                }
                if (isContentEditable) {
                    el.textContent = String(el.textContent || '') + text;
                } else {
                    const current = typeof el.value === 'string' ? el.value : '';
                    setNativeValue(el, current + text);
                }
                fireInput();
                if (p.pressEnter) {
                    const keyInit = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
                    let notCancelled = true;
                    try { notCancelled = el.dispatchEvent(new KeyboardEvent('keydown', keyInit)); } catch (_) {}
                    try { el.dispatchEvent(new KeyboardEvent('keypress', keyInit)); } catch (_) {}
                    try { el.dispatchEvent(new KeyboardEvent('keyup', keyInit)); } catch (_) {}
                    if (notCancelled && el.form && typeof el.form.requestSubmit === 'function') {
                        try { el.form.requestSubmit(); } catch (_) {}
                    }
                }
                return { ok: true, action: 'type', typed: text.length, ...meta };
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
        if (value.ok) return value;
        if (!value.skipped && value.error && !failure) failure = value.error;
    }
    return { ok: false, error: failure || 'Element not found on the page anymore.' };
}

async function startVideoOverlay(tabId, options) {
    if (!tabId) return { ok: false, error: 'No active tab for pointer effects.' };
    const opts = Object.assign({ pointer: 'ring', ripple: true }, options || {});
    try {
        await executeInAllFrames(tabId, { files: ['content/qaDomContext.js', 'content/spyLiteRecorderOverlay.js'] });
    } catch (_) {}
    try {
        await executeInAllFrames(tabId, {
            func: o => {
                if (window.__qaSpyLiteRecorderOverlay) window.__qaSpyLiteRecorderOverlay.start(o);
                return true;
            },
            args: [opts],
        });
        try {
            if (chrome.storage && chrome.storage.session) {
                await chrome.storage.session.set({ videoOverlay: { tabId, options: opts } });
            }
        } catch (_) {}
        return { ok: true };
    } catch (error) {
        return { ok: false, error: String(error && error.message || error) };
    }
}

async function stopVideoOverlay(tabId) {
    try {
        if (chrome.storage && chrome.storage.session) await chrome.storage.session.remove('videoOverlay');
    } catch (_) {}
    if (!tabId) return { ok: true };
    try {
        await executeInAllFrames(tabId, {
            func: () => {
                if (window.__qaSpyLiteRecorderOverlay) window.__qaSpyLiteRecorderOverlay.stop();
            },
        });
    } catch (_) {}
    return { ok: true };
}

if (chrome.tabs && chrome.tabs.onUpdated && typeof chrome.tabs.onUpdated.addListener === 'function') {
    chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
        if (!changeInfo || changeInfo.status !== 'complete') return;
        if (!recorderState.active || Number(recorderState.tabId) !== Number(tabId)) return;
        rearmRecorderOnNavigation(tabId).catch(() => {});
    });
    chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
        if (!changeInfo || changeInfo.status !== 'complete') return;
        if (!dragModeState.enabled || Number(dragModeState.tabId) !== Number(tabId)) return;
        ensureDragHandleInjected(tabId).catch(() => {});
    });
    if (chrome.tabs.onActivated && typeof chrome.tabs.onActivated.addListener === 'function') {
        chrome.tabs.onActivated.addListener(activeInfo => {
            if (!dragModeState.enabled || !activeInfo || !activeInfo.tabId) return;
            (async () => {
                try {
                    if (dragModeState.tabId && Number(dragModeState.tabId) !== Number(activeInfo.tabId)) {
                        await stopDragHandleOnTab(dragModeState.tabId);
                    }
                    const tab = await chrome.tabs.get(activeInfo.tabId);
                    if (!tab || !isWebTabUrl(tab.url)) {
                        dragModeState.tabId = null;
                        return;
                    }
                    dragModeState.tabId = Number(activeInfo.tabId);
                    await ensureDragHandleInjected(activeInfo.tabId);
                } catch (_) {}
            })();
        });
    }
    chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
        if (!changeInfo || changeInfo.status !== 'complete') return;
        (async () => {
            try {
                if (!chrome.storage || !chrome.storage.session) return;
                const stored = await chrome.storage.session.get('videoOverlay');
                const overlay = stored && stored.videoOverlay;
                if (!overlay || Number(overlay.tabId) !== Number(tabId)) return;
                await startVideoOverlay(tabId, overlay.options || {});
            } catch (_) {}
        })();
    });
    if (chrome.tabs.onRemoved && typeof chrome.tabs.onRemoved.addListener === 'function') {
        chrome.tabs.onRemoved.addListener(tabId => {
            if (dragModeState.tabId && Number(dragModeState.tabId) === Number(tabId)) dragModeState.tabId = null;
        });
    }
}

// Side panels hold ports so the service worker can clean up page injections when a panel closes.
// - 'recorder-drag-mode': pick mode is on while this port lives.
// - 'sidepanel': panel lifetime; closing the panel tears down pick mode and any active spy overlay.
if (chrome.runtime && chrome.runtime.onConnect && typeof chrome.runtime.onConnect.addListener === 'function') {
    chrome.runtime.onConnect.addListener(port => {
        if (!port) return;
        if (port.name === 'recorder-drag-mode') {
            dragModePorts.add(port);
            try {
                port.onDisconnect.addListener(() => {
                    dragModePorts.delete(port);
                    if (dragModePorts.size === 0 && dragModeState.enabled) {
                        stopDragMode().catch(() => {});
                    }
                });
            } catch (_) {}
            return;
        }
        if (port.name === 'sidepanel') {
            panelPorts.add(port);
            try {
                port.onDisconnect.addListener(() => {
                    panelPorts.delete(port);
                    if (panelPorts.size > 0) return;
                    if (dragModeState.enabled) stopDragMode().catch(() => {});
                    if (state.tabId) stopSpy(state.tabId).catch(() => {});
                });
            } catch (_) {}
        }
    });
}

async function verifyLocator(tabId, payload) {
    if (!tabId || !payload || !String(payload.locator || '').trim()) return { ok: false, error: 'Enter a locator to verify.' };
    await ensureLocatorHelper(tabId);
    await exposeCapturedTarget(tabId, payload);
    let results = [];
    try {
        results = await executeInAllFrames(tabId, {
            func: p => {
                const info = window.__qaRecorderFrameInfo || window.__qaSpyLiteFrameInfo || { depth: window === window.top ? 0 : -1, chain: [] };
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
function buildApiUrl(path, params) {
    const base = `${API_BASE.replace(/\/+$/, '')}${path}`;
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        search.set(key, String(value));
    });
    const query = search.toString();
    return query ? `${base}?${query}` : base;
}

async function apiRequest(method, path, options = {}) {
    const { body, token, params } = options;
    const url = buildApiUrl(path, params);
    // Without a JSON Accept header, Laravel redirects unauthenticated API calls to a non-GET route
    // and answers 405 HTML instead of 401 JSON, which hides expired sessions from the panel.
    const headers = { Accept: 'application/json' };
    if (body !== undefined && body !== null) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(url, {
        method,
        headers,
        ...(body !== undefined && body !== null ? { body: JSON.stringify(body) } : {}),
    });
    let json = null;
    try { json = await response.json(); } catch (_) { json = null; }
    if (!response.ok || (json && (json.ok === false || json.success === false))) {
        const message = (json && (json.error || json.message)) || `Service error (${response.status}).`;
        const error = new Error(message);
        error.status = response.status;
        error.payload = json;
        error.validation = json && json.errors ? json.errors : null;
        throw error;
    }
    return json || {};
}

async function apiPost(path, body, token) {
    return apiRequest('POST', path, { body, token });
}

async function apiPatch(path, body, token) {
    return apiRequest('PATCH', path, { body, token });
}

async function apiPut(path, body, token) {
    return apiRequest('PUT', path, { body, token });
}

async function apiGet(path, token, params) {
    return apiRequest('GET', path, { token, params });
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

function normalizeQaFastTrackUser(data, fallbackEmail) {
    const user = data || {};
    return {
        id: user.id ?? null,
        name: user.name || '',
        email: user.email || fallbackEmail || '',
        client_id: user.client_id ?? null,
        client_status: user.client_status || '',
        is_active: user.is_active,
        role: user.role || '',
        is_client: user.is_client ?? null,
    };
}

async function qaFastTrackLogin(email, password) {
    if (!API_BASE) {
        return { ok: false, error: 'QA FastTrack sign-in needs the QA FastTrack service.' };
    }
    try {
        const json = await apiPost('/client/login', { email, password });
        const data = (json && json.data) || json || {};
        const token = data.token || (json && json.token) || '';
        if (!token) return { ok: false, error: 'QA FastTrack login did not return a session token.' };
        return { ok: true, token, user: normalizeQaFastTrackUser(data, email) };
    } catch (error) {
        return {
            ok: false,
            status: Number(error && error.status) || 0,
            error: String(error && error.message || error),
        };
    }
}

async function qaFastTrackValidate(token) {
    if (!token) return { ok: false, unauthorized: true, error: 'Missing QA FastTrack session token.' };
    try {
        const json = await apiGet('/me', token);
        const data = (json && json.data) || json || {};
        const user = normalizeQaFastTrackUser(data, '');
        const clientStatus = String(user.client_status || '').toLowerCase();
        if (clientStatus === 'disabled') {
            return { ok: false, unauthorized: true, blocked: true, status: 403, error: 'QA FastTrack client account is disabled.', user };
        }
        if (user.is_active === false || user.is_active === 0 || user.is_active === '0') {
            return { ok: false, unauthorized: true, blocked: true, status: 403, error: 'QA FastTrack user account is inactive.', user };
        }
        return { ok: true, user };
    } catch (error) {
        const status = Number(error && error.status) || 0;
        const message = String(error && error.message || error);
        return {
            ok: false,
            status,
            unauthorized: status === 401 || status === 403 || /unauth|forbidden|inactive|disabled|blocked/i.test(message),
            error: message,
        };
    }
}

function qaApiFailure(error) {
    const status = Number(error && error.status) || 0;
    const message = String(error && error.message || error || 'Request failed.');
    return {
        ok: false,
        status,
        unauthorized: status === 401 || status === 403 || /unauth|forbidden|inactive|disabled|blocked/i.test(message),
        error: message,
        errors: (error && error.validation) || null,
    };
}

function qaValidationFailure(errors) {
    return { ok: false, status: 422, validation: true, error: 'Validation failed.', errors };
}

function qaRequireToken(token) {
    if (token) return null;
    return { ok: false, status: 401, unauthorized: true, error: 'QA FastTrack session is required.' };
}

function qaData(json) {
    return json && json.data !== undefined ? json.data : (json || {});
}

function qaListFromData(data, candidateKeys = []) {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== 'object') return [];
    for (const key of candidateKeys) {
        if (Array.isArray(data[key])) return data[key];
    }
    if (Array.isArray(data.data)) return data.data;
    return [];
}

function qaNormalizeHelpers(value) {
    if (value === undefined || value === null) return [];
    if (Array.isArray(value)) {
        return value.map(item => String(item == null ? '' : item).trim()).filter(Boolean);
    }
    const text = String(value).trim();
    if (!text) return [];
    return text.split(';').map(item => item.trim()).filter(Boolean);
}

function qaValidateHelperList(value, errors, key) {
    const source = Array.isArray(value) ? value.join(';') : String(value == null ? '' : value);
    if (source.includes(';;')) {
        errors[key] = 'Use one helper per token separated by a single ;.';
        return [];
    }
    const list = qaNormalizeHelpers(value);
    list.forEach((token, index) => {
        const equalsIndex = token.indexOf('=');
        if (equalsIndex <= 0 || !token.slice(0, equalsIndex).trim()) {
            errors[`${key}.${index}`] = 'Helper token must use name=:value.';
        }
    });
    return list;
}

function qaValidateComponentPayload(payload) {
    const input = payload && typeof payload === 'object' ? payload : {};
    const errors = {};
    const name = String(input.name || '').trim();
    if (!name) errors.name = 'Component name is required.';
    const projectId = Number(input.project_id);
    if (!Number.isInteger(projectId) || projectId <= 0) errors.project_id = 'Select a valid project.';
    const page = String(input.page || '').trim();
    if (!page) errors.page = 'Page is required.';
    else if (page.length > 255) errors.page = 'Page must be 255 characters or fewer.';
    const feature = String(input.feature || '').trim();
    if (!feature) errors.feature = 'Feature is required.';
    else if (feature.length > 20) errors.feature = 'Feature must be 20 characters or fewer.';

    const rawSteps = Array.isArray(input.steps) ? input.steps : null;
    if (!rawSteps) errors.steps = 'Steps must be an array.';
    const steps = (rawSteps || []).map((step, index) => {
        const source = step && typeof step === 'object' ? { ...step } : {};
        const description = String(source.description || '').trim();
        if (!description) errors[`steps.${index}.description`] = 'Step description is required.';
        else if (description.length > 255) errors[`steps.${index}.description`] = 'Description must be 255 characters or fewer.';
        source.description = description;

        if (source.keyword_ref !== undefined && source.keyword_ref !== null && String(source.keyword_ref).trim() !== '') {
            const ref = String(source.keyword_ref).trim();
            if (!/^[gc]:\d+$/.test(ref)) errors[`steps.${index}.keyword_ref`] = 'keyword_ref must be g:<id> or c:<id>.';
            source.keyword_ref = ref;
        }
        if (source.before_step !== undefined) source.before_step = qaValidateHelperList(source.before_step, errors, `steps.${index}.before_step`);
        if (source.after_step !== undefined) source.after_step = qaValidateHelperList(source.after_step, errors, `steps.${index}.after_step`);
        if (source.display_id !== undefined && source.display_id !== null) {
            const displayId = Number(source.display_id);
            if (!Number.isInteger(displayId)) errors[`steps.${index}.display_id`] = 'display_id must be an integer.';
            else source.display_id = displayId;
        }
        if (source.id !== undefined && source.id !== null) {
            const stepId = Number(source.id);
            if (!Number.isInteger(stepId) || stepId <= 0) errors[`steps.${index}.id`] = 'id must be a positive integer.';
            else source.id = stepId;
        }
        return source;
    });

    const normalized = { ...input, name, project_id: projectId, page, feature, steps };
    if (input.type_id !== undefined && input.type_id !== null) normalized.type_id = Number(input.type_id);
    return { ok: Object.keys(errors).length === 0, errors, payload: normalized };
}

function qaValidateDatasetSteps(datasets, errors, prefix) {
    if (!Array.isArray(datasets)) {
        errors[prefix] = 'datasets must be an array.';
        return [];
    }
    return datasets.map((dataset, datasetIndex) => {
        const source = dataset && typeof dataset === 'object' ? { ...dataset } : {};
        const base = `${prefix}.${datasetIndex}`;
        if (typeof source.status !== 'boolean') errors[`${base}.status`] = 'Dataset status must be boolean.';
        const steps = Array.isArray(source.steps) ? source.steps : null;
        if (!steps) {
            errors[`${base}.steps`] = 'Dataset steps must be an array.';
            source.steps = [];
            return source;
        }
        source.steps = steps.map((step, stepIndex) => {
            const item = step && typeof step === 'object' ? { ...step } : {};
            const stepBase = `${base}.steps.${stepIndex}`;
            const displayId = Number(item.display_id);
            if (!Number.isInteger(displayId)) errors[`${stepBase}.display_id`] = 'display_id must be an integer.';
            else item.display_id = displayId;
            const id = Number(item.id);
            if (!Number.isInteger(id) || id <= 0) errors[`${stepBase}.id`] = 'id must be a positive integer.';
            else item.id = id;
            if (item.override !== undefined && item.override !== null && typeof item.override !== 'boolean') {
                errors[`${stepBase}.override`] = 'override must be boolean.';
            }
            if (item.override === true && (item.override_value === undefined || item.override_value === null || item.override_value === '')) {
                errors[`${stepBase}.override_value`] = 'override_value is required when override is true.';
            }
            return item;
        });
        return source;
    });
}

function qaValidateTestSuitePayload(payload) {
    const input = payload && typeof payload === 'object' ? { ...payload } : {};
    const errors = {};
    const details = input.details && typeof input.details === 'object' ? { ...input.details } : null;
    if (!details) {
        errors.details = 'details object is required.';
    } else {
        details.title = String(details.title || '').trim();
        if (!details.title) errors['details.title'] = 'Title is required.';
        const stateId = Number(details.test_state_id);
        if (!Number.isInteger(stateId) || stateId <= 0) errors['details.test_state_id'] = 'test_state_id is required.';
        else details.test_state_id = stateId;
        const suiteType = Number(details.test_suite_type);
        if (![1, 2].includes(suiteType)) errors['details.test_suite_type'] = 'test_suite_type must be 1 or 2.';
        else details.test_suite_type = suiteType;
        if (details.project_id !== undefined && details.project_id !== null && details.project_id !== '') {
            const projectId = Number(details.project_id);
            if (!Number.isInteger(projectId) || projectId <= 0) errors['details.project_id'] = 'project_id must be a positive integer.';
            else details.project_id = projectId;
        }
        input.details = details;
    }

    const components = Array.isArray(input.designed_components) ? input.designed_components : null;
    if (!components) {
        errors.designed_components = 'designed_components must be an array.';
        input.designed_components = [];
    } else {
        input.designed_components = components.map((component, index) => {
            const item = component && typeof component === 'object' ? { ...component } : {};
            const base = `designed_components.${index}`;
            const componentId = Number(item.component_id);
            if (!Number.isInteger(componentId) || componentId <= 0) errors[`${base}.component_id`] = 'component_id is required.';
            else item.component_id = componentId;
            if (item.project_id !== undefined && item.project_id !== null && item.project_id !== '') {
                const projectId = Number(item.project_id);
                if (!Number.isInteger(projectId) || projectId <= 0) errors[`${base}.project_id`] = 'project_id must be a positive integer.';
                else item.project_id = projectId;
            }
            item.datasets = qaValidateDatasetSteps(item.datasets, errors, `${base}.datasets`);
            return item;
        });
    }
    return { ok: Object.keys(errors).length === 0, errors, payload: input };
}

async function qaListProjects(token, params) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    try {
        const query = { picker: 1 };
        if (params && params.q) query.q = String(params.q).trim();
        const json = await apiGet('/projects', token, query);
        const data = qaData(json);
        const projects = qaListFromData(data, ['projects']).map(project => ({
            id: Number(project.id),
            name: String(project.project_name || project.name || ''),
            azure_area_path: project.azure_area_path || '',
        })).filter(project => Number.isInteger(project.id) && project.name);
        return { ok: true, projects };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaListKeywords(token) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    try {
        const json = await apiGet('/keywords', token);
        const data = qaData(json);
        const keywords = qaListFromData(data, ['keywords']).map(keyword => {
            const id = Number(keyword.id);
            const source = String(keyword.source || '').toLowerCase() === 'custom' ? 'custom' : 'global';
            return {
                id,
                name: String(keyword.name || ''),
                source,
                ref: `${source === 'custom' ? 'c' : 'g'}:${id}`,
            };
        }).filter(keyword => Number.isInteger(keyword.id) && keyword.name);
        return { ok: true, keywords };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaListBeforeAfterSteps(token) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    try {
        const json = await apiGet('/before-after-steps', token);
        const data = qaData(json);
        const steps = qaListFromData(data, ['steps', 'before_after_steps']).map(step => ({
            id: Number(step.id),
            name: String(step.name || ''),
        })).filter(step => step.name);
        return { ok: true, steps };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaComponentCatalog(token, params) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const projectId = Number(params && params.project_id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
        return qaValidationFailure({ project_id: 'Select a valid project.' });
    }
    const query = { project_id: projectId };
    const excludeId = Number(params && params.exclude_id);
    if (Number.isInteger(excludeId) && excludeId > 0) query.exclude_id = excludeId;
    try {
        const json = await apiGet('/components/catalog', token, query);
        const data = qaData(json);
        return {
            ok: true,
            pages: Array.isArray(data.pages) ? data.pages : [],
            features: Array.isArray(data.features) ? data.features : [],
        };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaComponentExists(token, params) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const projectId = Number(params && params.project_id);
    const page = String(params && params.page || '').trim().toLowerCase();
    const feature = String(params && params.feature || '').trim().toLowerCase();
    const errors = {};
    if (!Number.isInteger(projectId) || projectId <= 0) errors.project_id = 'Select a valid project.';
    if (!page) errors.page = 'Page is required.';
    if (!feature) errors.feature = 'Feature is required.';
    else if (feature.length > 20) errors.feature = 'Feature must be 20 characters or fewer.';
    if (Object.keys(errors).length) return qaValidationFailure(errors);
    const query = { project_id: projectId, page, feature };
    const excludeId = Number(params && params.exclude_id);
    if (Number.isInteger(excludeId) && excludeId > 0) query.exclude_id = excludeId;
    try {
        const json = await apiGet('/components/exists', token, query);
        const data = qaData(json);
        return { ok: true, exists: Boolean(data && data.exists) };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaCreateComponent(token, component) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const validation = qaValidateComponentPayload(component);
    if (!validation.ok) return qaValidationFailure(validation.errors);
    try {
        const json = await apiPost('/components', validation.payload, token);
        return { ok: true, component: qaData(json) };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaUpdateComponent(token, componentId, component) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const id = Number(componentId);
    if (!Number.isInteger(id) || id <= 0) {
        return qaValidationFailure({ component_id: 'component_id must be a positive integer.' });
    }
    const validation = qaValidateComponentPayload(component);
    if (!validation.ok) return qaValidationFailure(validation.errors);
    try {
        const json = await apiPatch(`/components/${id}`, validation.payload, token);
        return { ok: true, component: qaData(json) };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaGetComponent(token, componentId) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const id = Number(componentId);
    if (!Number.isInteger(id) || id <= 0) {
        return qaValidationFailure({ component_id: 'component_id must be a positive integer.' });
    }
    try {
        const json = await apiGet(`/components/${id}`, token);
        return { ok: true, component: qaData(json) };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaTestSuiteStates(token) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    try {
        const json = await apiGet('/testsuite/states', token);
        return { ok: true, states: qaListFromData(qaData(json), ['states']) };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaCreateTestSuite(token, testSuite) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const validation = qaValidateTestSuitePayload(testSuite);
    if (!validation.ok) return qaValidationFailure(validation.errors);
    try {
        const json = await apiPost('/test-suite', validation.payload, token);
        const data = qaData(json);
        return { ok: true, testSuite: data, testSuiteId: data && (data.id ?? data.test_design_id ?? null) };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaSaveComponentDatasets(token, params) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const testDesignId = Number(params && params.testDesignId);
    const testComponentId = Number(params && params.testComponentId);
    const errors = {};
    if (!Number.isInteger(testDesignId) || testDesignId <= 0) errors.testDesignId = 'testDesignId must be a positive integer.';
    if (!Number.isInteger(testComponentId) || testComponentId <= 0) errors.testComponentId = 'testComponentId must be a positive integer.';
    const datasets = qaValidateDatasetSteps(params && params.datasets, errors, 'datasets');
    if (Object.keys(errors).length) return qaValidationFailure(errors);
    const body = { datasets };
    const sessions = params && params.testEditSessions;
    if (sessions && typeof sessions === 'object' && !Array.isArray(sessions)) {
        const normalized = {};
        Object.entries(sessions).forEach(([key, value]) => {
            const id = Number(key);
            const tokenValue = String(value || '').trim();
            if (Number.isInteger(id) && id > 0 && tokenValue) normalized[String(id)] = tokenValue;
        });
        if (Object.keys(normalized).length) body.test_edit_sessions = normalized;
    }
    try {
        const json = await apiPut(`/test-suite/${testDesignId}/components/${testComponentId}/datasets`, body, token);
        return { ok: true, datasets: qaData(json) };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaGetTestSuite(token, testDesignId) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const id = Number(testDesignId);
    if (!Number.isInteger(id) || id <= 0) {
        return qaValidationFailure({ testDesignId: 'testDesignId must be a positive integer.' });
    }
    try {
        const json = await apiGet(`/test-suite/${id}`, token);
        return { ok: true, testSuite: qaData(json), testSuiteId: id };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaReleaseTestEditSession(token, params) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const testDesignId = Number(params && params.testDesignId);
    const sessionId = String(params && params.sessionId || '').trim();
    if (!Number.isInteger(testDesignId) || testDesignId <= 0 || !sessionId) {
        return qaValidationFailure({
            testDesignId: 'testDesignId must be a positive integer.',
            sessionId: 'sessionId is required.',
        });
    }
    try {
        await apiPost(`/test-suite/${testDesignId}/edit-session/release`, { session_id: sessionId }, token);
        return { ok: true };
    } catch (error) {
        return qaApiFailure(error);
    }
}

async function qaDeleteTestSuite(token, testDesignId) {
    const missing = qaRequireToken(token);
    if (missing) return missing;
    const id = Number(testDesignId);
    if (!Number.isInteger(id) || id <= 0) {
        return qaValidationFailure({ testDesignId: 'testDesignId must be a positive integer.' });
    }
    try {
        await apiRequest('DELETE', `/test-suite/${id}`, { token });
        return { ok: true };
    } catch (error) {
        return qaApiFailure(error);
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
                if (!isDebuggerBuild()) return { ok: false, error: CLOSED_SHADOW_UNAVAILABLE };
                if (!payload.tabId) return { ok: false, error: 'Open a normal website tab first.' };
                const consent = await hasClosedShadowConsent();
                if (!consent) {
                    return { ok: false, error: 'Closed-shadow capture requires accepting the Closed-Shadow Capture Terms first.' };
                }
                const granted = await hasDebuggerPermission();
                if (!granted) {
                    return { ok: false, error: 'Chrome debugger support is unavailable. Reload the extension or check Chrome extension settings.' };
                }
                const result = await seedClosedShadowRoots(payload.tabId);
                if (result.ok) {
                    try {
                        await executeInAllFrames(payload.tabId, {
                            func: () => {
                                if (typeof window.__qaSpyLiteSyncListenerRoots === 'function') {
                                    window.__qaSpyLiteSyncListenerRoots();
                                }
                            },
                        });
                    } catch (_) {}
                    await restartSpy(payload.tabId, payload.runId);
                }
                return result;
            }
            case 'spy:highlight':
                return await highlightElement(payload.tabId, payload.payload || {});
            case 'spy:verifyLocator':
                return await verifyLocator(payload.tabId, payload.payload || {});
            case 'spy:tryAction':
                return await performAction(payload.tabId, payload.payload || {});
            case 'spy:videoOverlayStart':
                return await startVideoOverlay(payload.tabId, payload.options || {});
            case 'spy:videoOverlayStop':
                return await stopVideoOverlay(payload.tabId);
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
            case 'spy:qaLogin':
                return await qaFastTrackLogin(String(payload.email || '').trim().toLowerCase(), String(payload.password || ''));
            case 'spy:qaValidate':
                return await qaFastTrackValidate(String(payload.token || ''));
            case 'qa:listProjects':
                return await qaListProjects(String(payload.token || ''), { q: payload.q });
            case 'qa:keywords':
                return await qaListKeywords(String(payload.token || ''));
            case 'qa:beforeAfterSteps':
                return await qaListBeforeAfterSteps(String(payload.token || ''));
            case 'qa:componentCatalog':
                return await qaComponentCatalog(String(payload.token || ''), payload);
            case 'qa:componentExists':
                return await qaComponentExists(String(payload.token || ''), payload);
            case 'qa:createComponent':
                return await qaCreateComponent(String(payload.token || ''), payload.component || payload.payload || payload);
            case 'qa:updateComponent':
                return await qaUpdateComponent(String(payload.token || ''), payload.componentId, payload.component || payload.payload || payload);
            case 'qa:getComponent':
                return await qaGetComponent(String(payload.token || ''), payload.componentId);
            case 'qa:testSuiteStates':
                return await qaTestSuiteStates(String(payload.token || ''));
            case 'qa:createTestSuite':
                return await qaCreateTestSuite(String(payload.token || ''), payload.testSuite || payload.payload || payload);
            case 'qa:getTestSuite':
                return await qaGetTestSuite(String(payload.token || ''), payload.testDesignId);
            case 'qa:releaseTestEditSession':
                return await qaReleaseTestEditSession(String(payload.token || ''), {
                    testDesignId: payload.testDesignId,
                    sessionId: payload.sessionId,
                });
            case 'qa:deleteTestSuite':
                return await qaDeleteTestSuite(String(payload.token || ''), payload.testDesignId);
            case 'qa:saveComponentDatasets':
                return await qaSaveComponentDatasets(String(payload.token || ''), {
                    testDesignId: payload.testDesignId,
                    testComponentId: payload.testComponentId,
                    datasets: payload.datasets,
                    testEditSessions: payload.testEditSessions,
                });
            case 'recorder:start':
                return await startRecorder(payload.tabId, payload);
            case 'recorder:stop':
                return await stopRecorder(payload.tabId);
            case 'recorder:pause':
                return await setRecorderPaused(payload.tabId, true);
            case 'recorder:resume':
                return await setRecorderPaused(payload.tabId, false);
            case 'recorder:poll':
                return {
                    ok: true,
                    active: recorderState.active,
                    paused: recorderState.paused,
                    runId: recorderState.runId,
                    actions: recorderState.actions.slice(),
                };
            case 'recorder:clear':
                return await clearRecorder(payload.tabId);
            case 'recorder:action':
                return handleRecorderAction(sender && sender.tab ? sender.tab.id : null, payload);
            case 'recorder:dragMode': {
                if (payload.enabled) {
                    let tabId = Number(payload.tabId) || 0;
                    if (!tabId) {
                        try {
                            const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
                            tabId = tabs && tabs[0] ? Number(tabs[0].id) : 0;
                        } catch (_) {
                            tabId = 0;
                        }
                    }
                    if (!tabId) return { ok: false, error: 'Open a normal website tab first.' };
                    if (dragModeState.enabled && dragModeState.tabId && Number(dragModeState.tabId) !== tabId) {
                        await stopDragHandleOnTab(dragModeState.tabId);
                    }
                    return await startDragMode(tabId);
                }
                return await stopDragMode();
            }
            case 'recorder:scanPage':
                return await scanPageInteractables(Number(payload.tabId) || 0, payload.options || {});
            case 'recorder:stageDragElement':
                return await stageDragElement(payload.token, payload.metadata);
            case 'recorder:takeDragElement':
                return await takeDragElement(payload.token);
            case 'recorder:pickElement': {
                const metadata = payload.metadata || null;
                if (!metadata) return { ok: false, error: 'Nothing picked.' };
                // Store in session storage (reliable across side panel contexts) and also broadcast.
                try {
                    if (chrome.storage && chrome.storage.session) {
                        await chrome.storage.session.set({
                            pickedElement: {
                                token: String(metadata.token || ''),
                                metadata,
                                at: Date.now(),
                            },
                        });
                    }
                } catch (_) {}
                try {
                    await chrome.runtime.sendMessage({ type: 'recorder:elementPicked', metadata });
                } catch (_) {}
                return { ok: true };
            }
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

