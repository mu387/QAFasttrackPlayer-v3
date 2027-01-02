/* QA FastTrack DOM Spy — Lite: per-frame agent (MAIN world content script).
 * Runs the same classic capture script the Electron spy uses (spyLiteCore.js), and assigns
 * frame chains to child frames via postMessage so captures inside frames get the same
 * `Step 1=switchToIframe=... || Step 2=switchToDom=...` traversal values.
 */
(function () {
    if (window.__qaSpyLiteAgentLoaded) return;
    window.__qaSpyLiteAgentLoaded = true;

    var CHANNEL_FRAME_DESC = '__qaSpyLiteFrameDescriptor';
    var CHANNEL_FRAME_READY = '__qaSpyLiteFrameReady';
    window.__qaSpyLiteFrameInfo = window.__qaSpyLiteFrameInfo || { depth: window === window.top ? 0 : -1, chain: [] };

    var agent = {
        active: false,
        runId: 0,
        depth: 0,
        chain: [],
        chainKey: '',
        syncTimer: null,
        readyTimer: null,
    };

    var domCtx = window.qaDomContext || window.__qaDomContext;
    if (!domCtx) throw new Error('QA shared DOM context module is not loaded.');

    var frameDescriptor = function (element, index) {
        var descriptor = domCtx.frameDescriptor(element);
        descriptor.label = 'Iframe ' + (index + 1);
        return descriptor;
    };

    var collectFrames = function () {
        return domCtx.collectFrameElements(document);
    };

    var syncChildren = function () {
        if (!agent.active) return;
        var frames = [];
        try { frames = collectFrames(); } catch (_) { frames = []; }
        frames.forEach(function (element, index) {
            var win = null;
            try { win = element.contentWindow; } catch (_) { win = null; }
            if (!win) return;
            try {
                win.postMessage({
                    __qaSpyLiteFrame: true,
                    channel: CHANNEL_FRAME_DESC,
                    runId: agent.runId,
                    depth: agent.depth + 1,
                    iframeChain: agent.chain.concat([frameDescriptor(element, index)]),
                }, '*');
            } catch (_) {}
        });
    };

    var startSyncTimer = function () {
        if (agent.syncTimer) clearInterval(agent.syncTimer);
        agent.syncTimer = setInterval(function () {
            if (!agent.active) {
                clearInterval(agent.syncTimer);
                agent.syncTimer = null;
                return;
            }
            if (window === window.top || agent.depth >= 0) syncChildren();
        }, 1200);
    };

    var applyFrame = function (depth, iframeChain, runId) {
        if (!agent.active || Number(runId || 0) !== Number(agent.runId || 0)) return;
        if (typeof window.__qaSpyLiteRunHook !== 'function') return;
        var chain = Array.isArray(iframeChain) ? iframeChain : [];
        var chainKey = JSON.stringify(chain);
        agent.depth = depth;
        agent.chain = chain;
        agent.chainKey = chainKey;
        window.__qaSpyLiteFrameInfo = { depth: depth, chain: chain };
        if (agent.readyTimer) {
            clearInterval(agent.readyTimer);
            agent.readyTimer = null;
        }
        try {
            window.__qaSpyLiteRunHook(depth, chain, runId);
        } catch (_) {}
        syncChildren();
        startSyncTimer();
    };

    window.addEventListener('message', function (event) {
        var data = event && event.data;
        if (!data || data.__qaSpyLiteFrame !== true) return;
        if (data.channel === CHANNEL_FRAME_READY) {
            if (agent.active && window === window.top) syncChildren();
            return;
        }
        if (data.channel === CHANNEL_FRAME_DESC) {
            if (window === window.top) return;
            if (event.source !== window.parent) return;
            if (!agent.active) {
                // A parent spy session is active and reached this (dynamically added) frame.
                agent.active = true;
                agent.runId = Number(data.runId || 0);
                agent.chainKey = '';
                agent.depth = -1;
                agent.chain = [];
            }
            if (Number(data.runId || 0) !== Number(agent.runId || 0)) return;
            var chain = Array.isArray(data.iframeChain) ? data.iframeChain : [];
            var key = JSON.stringify(chain);
            if (key === agent.chainKey) return;
            applyFrame(Number(data.depth || 0), chain, data.runId);
        }
    });

    var cleanupHook = function () {
        var state = window.__qaSelectorSpy;
        if (state) {
            state.active = false;
            var roots = Array.isArray(state.listenerRoots) && state.listenerRoots.length
                ? state.listenerRoots
                : [document];
            roots.forEach(function (root) {
                try {
                    if (state.onMove) root.removeEventListener('pointermove', state.onMove, true);
                    if (state.onLeave) root.removeEventListener('pointerleave', state.onLeave, true);
                    if (state.onPointerDown) root.removeEventListener('pointerdown', state.onPointerDown, true);
                } catch (_) {}
            });
            state.listenerRoots = [];
            state.queue = [];
            state.hover = null;
            state.selected = null;
            state.lastTarget = null;
            if (state.onMessage) window.removeEventListener('message', state.onMessage, true);
        }
        window.__qaSelectorSpyPending = null;
        window.__qaSelectorSpyLive = null;
        try { window.__qaSpyLiteCapturedElement = null; } catch (_) {}
        try {
            var overlay = document.getElementById('qa-selectorhub-overlay');
            var tip = document.getElementById('qa-selectorhub-tip');
            if (overlay) overlay.remove();
            if (tip) tip.remove();
        } catch (_) {}
    };

    window.__qaSpyLiteStart = function (runId) {
        agent.active = true;
        agent.runId = Number(runId || Date.now());
        agent.chainKey = '';
        agent.depth = window === window.top ? 0 : -1;
        agent.chain = [];
        if (window === window.top) {
            applyFrame(0, [], agent.runId);
            return;
        }
        try {
            window.parent.postMessage({ __qaSpyLiteFrame: true, channel: CHANNEL_FRAME_READY, runId: agent.runId }, '*');
        } catch (_) {}
        if (agent.readyTimer) clearInterval(agent.readyTimer);
        agent.readyTimer = setInterval(function () {
            if (!agent.active) {
                clearInterval(agent.readyTimer);
                agent.readyTimer = null;
                return;
            }
            if (agent.chainKey) {
                clearInterval(agent.readyTimer);
                agent.readyTimer = null;
                return;
            }
            try {
                window.parent.postMessage({ __qaSpyLiteFrame: true, channel: CHANNEL_FRAME_READY, runId: agent.runId }, '*');
            } catch (_) {}
        }, 800);
    };

    window.__qaSpyLiteRestart = function (runId) {
        if (!agent.active) return;
        if (runId && Number(runId) !== Number(agent.runId || 0)) agent.runId = Number(runId);
        if (window === window.top) {
            agent.chainKey = '';
            applyFrame(0, [], agent.runId);
        } else if (agent.chainKey) {
            applyFrame(agent.depth, agent.chain, agent.runId);
        }
    };

    window.__qaSpyLiteStop = function () {
        agent.active = false;
        if (agent.syncTimer) {
            clearInterval(agent.syncTimer);
            agent.syncTimer = null;
        }
        if (agent.readyTimer) {
            clearInterval(agent.readyTimer);
            agent.readyTimer = null;
        }
        cleanupHook();
    };
})();
