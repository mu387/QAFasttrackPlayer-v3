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

    var quoteXpath = function (value) {
        var text = String(value == null ? '' : value);
        if (text.indexOf("'") < 0) return "'" + text + "'";
        if (text.indexOf('"') < 0) return '"' + text + '"';
        return "concat('" + text.split("'").join("', \"'\", '") + "')";
    };

    var cssEscape = function (value) {
        return String(value == null ? '' : value).replace(/([ !"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
    };

    var buildCss = function (element) {
        if (element.id) return '#' + cssEscape(element.id);
        var name = String(element.getAttribute && element.getAttribute('name') || '').trim();
        if (name) return element.tagName.toLowerCase() + '[name="' + cssEscape(name) + '"]';
        var classes = Array.prototype.filter.call(element.classList || [], Boolean).slice(0, 2);
        var part = String(element.tagName || '').toLowerCase();
        if (classes.length) part += '.' + classes.map(cssEscape).join('.');
        return part;
    };

    var buildUniqueCss = function (element) {
        if (!element || element.nodeType !== Node.ELEMENT_NODE) return buildCss(element);
        var rootNode = null;
        try { rootNode = element.getRootNode && element.getRootNode(); } catch (_) { rootNode = null; }
        var scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
        var isUnique = function (selector) {
            try {
                var matches = Array.prototype.slice.call(scope.querySelectorAll(selector));
                return matches.length === 1 && matches[0] === element;
            } catch (_) { return false; }
        };
        var escapeAttr = function (value) { return String(value == null ? '' : value).replace(/["\\]/g, '\\$&'); };
        var isVolatileId = function (id) {
            var text = String(id || '').trim();
            if (!text) return true;
            if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) return true;
            if (/^[0-9a-f]{10,}$/i.test(text)) return true;
            return /^\d{6,}$/.test(text);
        };
        var tag = String(element.tagName || '').toLowerCase();
        if (!tag) return '';
        var attrs = ['data-test-id', 'data-testid', 'slot', 'aria-label', 'name', 'placeholder', 'title', 'role'];
        for (var i = 0; i < attrs.length; i += 1) {
            var attr = attrs[i];
            var value = String((element.getAttribute && element.getAttribute(attr)) || '').trim();
            if (!value) continue;
            var candidate = tag + '[' + attr + '="' + escapeAttr(value) + '"]';
            if (isUnique(candidate)) return candidate;
        }
        var id = String(element.id || '').trim();
        if (id && !isVolatileId(id)) {
            var idCandidate = '#' + cssEscape(id);
            if (isUnique(idCandidate)) return idCandidate;
        }
        var nthOfType = function (node) {
            var index = 1;
            var sibling = node.previousElementSibling;
            while (sibling) {
                if (sibling.tagName === node.tagName) index += 1;
                sibling = sibling.previousElementSibling;
            }
            return index;
        };
        var segmentFor = function (node) {
            var segment = String(node.tagName || '').toLowerCase();
            var nodeClasses = Array.prototype.filter.call(node.classList || [], Boolean).slice(0, 2);
            if (nodeClasses.length) segment += '.' + nodeClasses.map(cssEscape).join('.');
            if (node.parentElement) {
                var sameTag = Array.prototype.filter.call(node.parentElement.children || [], function (sibling) {
                    return sibling.tagName === node.tagName;
                }).length;
                if (sameTag > 1) segment += ':nth-of-type(' + nthOfType(node) + ')';
            }
            return segment;
        };
        var parts = [];
        var node = element;
        while (node && node.nodeType === Node.ELEMENT_NODE && parts.length < 12) {
            parts.unshift(segmentFor(node));
            var candidatePath = parts.join(' > ');
            if (isUnique(candidatePath)) return candidatePath;
            node = node.parentElement;
        }
        return parts.join(' > ') || buildCss(element);
    };

    var shadowHostsFor = function (element) {
        var hosts = [];
        var node = element;
        while (node) {
            var root = null;
            try { root = node.getRootNode && node.getRootNode(); } catch (_) { root = null; }
            var host = root && root.host;
            if (!host || host === node) break;
            hosts.unshift(buildUniqueCss(host));
            node = host;
        }
        return hosts;
    };

    var frameDescriptor = function (element, index) {
        var label = 'Iframe ' + (index + 1);
        var id = String(element.id || '').trim();
        var name = String((element.getAttribute && element.getAttribute('name')) || '').trim();
        var descriptor;
        if (id) descriptor = { label: label, kind: 'xpath', selector: '//*[@id=' + quoteXpath(id) + ']' };
        else if (name) descriptor = { label: label, kind: 'xpath', selector: '//*[@name=' + quoteXpath(name) + ']' };
        else descriptor = { label: label, kind: 'css', selector: buildCss(element) };
        return {
            label: descriptor.label,
            kind: descriptor.kind,
            selector: descriptor.selector,
            cssSelector: buildUniqueCss(element),
            shadowHosts: shadowHostsFor(element),
        };
    };

    var collectFrames = function () {
        var frames = [];
        var visited = new Set();
        var visit = function (root) {
            if (!root || visited.has(root)) return;
            visited.add(root);
            var elements = [];
            try { elements = Array.prototype.slice.call(root.querySelectorAll ? root.querySelectorAll('*') : []); } catch (_) { elements = []; }
            elements.forEach(function (element) {
                var shadow = null;
                try { shadow = element.shadowRoot; } catch (_) { shadow = null; }
                if (shadow) visit(shadow);
                var tag = element.tagName;
                if (tag === 'IFRAME' || tag === 'FRAME') frames.push(element);
            });
        };
        visit(document);
        try {
            var closedRoots = window.__qaClosedShadowRoots;
            if (closedRoots && typeof closedRoots.forEach === 'function') {
                closedRoots.forEach(function (root) { visit(root); });
            }
        } catch (_) {}
        return frames;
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
