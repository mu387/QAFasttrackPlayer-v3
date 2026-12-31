/* QA FastTrack Interaction Recorder — drag-to-add handle (MAIN world, extension-only).
 * Hovering a page element highlights it, makes the element itself draggable and shows a grip.
 * Dragging the element/grip to the steps list — or double-clicking the element — adds a step.
 */
(function () {
    var DRAG_HANDLE_VERSION = '1.1.4';
    var previousHandle = window.__qaDragHandle;
    if (window.__qaDragHandleLoaded && previousHandle && previousHandle.version === DRAG_HANDLE_VERSION) return;
    // Extension reloaded while this tab stayed open: replace the stale MAIN-world copy.
    if (previousHandle && typeof previousHandle.stop === 'function') {
        try { previousHandle.stop(); } catch (_) {}
    }
    window.__qaDragHandleLoaded = true;

    var FRAME_CHANNEL = '__qaDragHandleFrame';
    var CHANNEL_FRAME_READY = '__qaDragHandleFrameReady';
    var UI_ROOT_ID = 'qa-drag-handle-root';
    var UI_BOX_ID = 'qa-drag-handle-box';
    var UI_GRIP_ID = 'qa-drag-handle-grip';
    var UI_BADGE_ID = 'qa-drag-handle-badge';
    var TOKEN_PREFIX = 'qaf:element:';
    var GRIP_SIZE = 36;
    var HOVER_SETTLE_MS = 130;
    var CLICK_PAIR_MS = 440;
    var SINGLE_CLICK_DELAY_MS = 420;
    var QUICK_ADD_DEDUPE_MS = 300;
    var DRAG_WATCHDOG_MS = 20000;

    try {
        var staleUi = document.getElementById(UI_ROOT_ID);
        if (staleUi && staleUi.parentNode) staleUi.parentNode.removeChild(staleUi);
    } catch (_) {}

    var state = {
        active: false,
        hovered: null,
        dragging: false,
        frameChain: [],
        tickTimer: null,
        syncTimer: null,
        managed: null,
        locatorPreview: null,
        pendingHover: null,
        pendingClick: null,
        lastQuickAdd: null,
        ignoringClick: false,
        dragWatchdog: null,
    };

    // ---------- helpers ----------

    function normalizeText(value) {
        return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    }

    function cssEscape(value) {
        return String(value == null ? '' : value).replace(/([ !"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
    }

    function quoteXpath(value) {
        var text = String(value == null ? '' : value);
        if (text.indexOf("'") < 0) return "'" + text + "'";
        if (text.indexOf('"') < 0) return '"' + text + '"';
        return "concat('" + text.split("'").join("', \"'\", '") + "')";
    }

    function attrEscape(value) {
        return String(value == null ? '' : value).replace(/["\\]/g, '\\$&');
    }

    function attrOf(element, name) {
        try {
            return String((element.getAttribute && element.getAttribute(name)) || '').trim();
        } catch (_) {
            return '';
        }
    }

    // ---------- frame chain ----------

    function buildCss(element) {
        if (element.id) return '#' + cssEscape(element.id);
        var name = attrOf(element, 'name');
        if (name) return String(element.tagName || '').toLowerCase() + '[name="' + cssEscape(name) + '"]';
        var classes = Array.prototype.filter.call(element.classList || [], Boolean).slice(0, 2);
        var part = String(element.tagName || '').toLowerCase();
        if (classes.length) part += '.' + classes.map(cssEscape).join('.');
        return part;
    }

    function uniqueInRoot(selector, element) {
        try {
            var rootNode = element.getRootNode && element.getRootNode();
            var scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
            var matches = Array.prototype.slice.call(scope.querySelectorAll(selector));
            return matches.length === 1 && matches[0] === element;
        } catch (_) {
            return false;
        }
    }

    function buildUniqueCss(element) {
        if (!element || element.nodeType !== 1) return buildCss(element);
        var tag = String(element.tagName || '').toLowerCase();
        if (!tag) return '';
        var attrs = ['data-test-id', 'data-testid', 'slot', 'aria-label', 'name', 'placeholder', 'title', 'role'];
        for (var i = 0; i < attrs.length; i += 1) {
            var value = attrOf(element, attrs[i]);
            if (!value) continue;
            var candidate = tag + '[' + attrs[i] + '="' + attrEscape(value) + '"]';
            if (uniqueInRoot(candidate, element)) return candidate;
        }
        var id = String(element.id || '').trim();
        if (id) {
            var idCandidate = '#' + cssEscape(id);
            if (uniqueInRoot(idCandidate, element)) return idCandidate;
        }
        var parts = [];
        var node = element;
        while (node && node.nodeType === 1 && parts.length < 12) {
            var segment = String(node.tagName || '').toLowerCase();
            var classes = Array.prototype.filter.call(node.classList || [], Boolean).slice(0, 2);
            if (classes.length) segment += '.' + classes.map(cssEscape).join('.');
            if (node.parentElement) {
                var sameTag = Array.prototype.filter.call(node.parentElement.children || [], function (sibling) {
                    return sibling.tagName === node.tagName;
                });
                if (sameTag.length > 1) segment += ':nth-of-type(' + (sameTag.indexOf(node) + 1) + ')';
            }
            parts.unshift(segment);
            var path = parts.join(' > ');
            if (uniqueInRoot(path, element)) return path;
            node = node.parentElement;
        }
        return parts.join(' > ') || buildCss(element);
    }

    function shadowHostsFor(element) {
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
    }

    function frameDescriptor(element) {
        var id = String(element.id || '').trim();
        var name = attrOf(element, 'name');
        var kind = 'css';
        var selector = buildCss(element);
        if (id) {
            kind = 'xpath';
            selector = '//*[@id=' + quoteXpath(id) + ']';
        } else if (name) {
            kind = 'xpath';
            selector = '//*[@name=' + quoteXpath(name) + ']';
        }
        return {
            label: id || name || 'iframe',
            kind: kind,
            selector: selector,
            cssSelector: buildUniqueCss(element),
            shadowHosts: shadowHostsFor(element),
        };
    }

    function collectFrames() {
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
            if (closedRoots && typeof closedRoots.forEach === 'function') closedRoots.forEach(function (root) { visit(root); });
        } catch (_) {}
        return frames;
    }

    function broadcastFrameChain() {
        var chain = Array.isArray(state.frameChain) ? state.frameChain : [];
        collectFrames().forEach(function (frameEl) {
            var childWindow = null;
            try { childWindow = frameEl.contentWindow; } catch (_) { childWindow = null; }
            if (!childWindow) return;
            try {
                childWindow.postMessage({
                    __qaDragHandleFrame: true,
                    channel: FRAME_CHANNEL,
                    iframeChain: chain.concat([frameDescriptor(frameEl)]),
                }, '*');
            } catch (_) {}
        });
    }

    window.addEventListener('message', function (event) {
        var data = event && event.data;
        if (!data || data.__qaDragHandleFrame !== true) return;
        if (data.channel === CHANNEL_FRAME_READY) {
            if (state.active && window === window.top) broadcastFrameChain();
            return;
        }
        if (data.channel !== FRAME_CHANNEL) return;
        if (window === window.top) return;
        if (event.source !== window.parent) return;
        state.frameChain = Array.isArray(data.iframeChain) ? data.iframeChain : [];
        if (state.active) broadcastFrameChain();
    });

    // ---------- hover UI ----------

    function isDragUi(node) {
        try {
            return !!(node && node.nodeType === 1 && node.closest && node.closest('[data-qa-drag-ui="1"]'));
        } catch (_) {
            return false;
        }
    }

    function isNearGrip(pointer) {
        if (!pointer || typeof pointer.x !== 'number' || typeof pointer.y !== 'number') return false;
        var grip = document.getElementById(UI_GRIP_ID);
        if (!grip || grip.style.display === 'none') return false;
        var rect = grip.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;
        var margin = 10;
        return pointer.x >= rect.left - margin && pointer.x <= rect.right + margin
            && pointer.y >= rect.top - margin && pointer.y <= rect.bottom + margin;
    }

    function isOversized(element) {
        var tag = String(element.tagName || '').toLowerCase();
        if (['div', 'section', 'main', 'article', 'form'].indexOf(tag) < 0) return false;
        var named = String(element.id || '').trim()
            || attrOf(element, 'name')
            || attrOf(element, 'data-testid')
            || attrOf(element, 'aria-label');
        if (named) return false;
        var rect = element.getBoundingClientRect();
        return rect.width >= window.innerWidth * 0.95 && rect.height >= window.innerHeight * 0.95;
    }

    function resolveHoveredElement(event) {
        var path = [];
        try { path = event && typeof event.composedPath === 'function' ? event.composedPath() : []; } catch (_) { path = []; }
        var candidates = [];
        if (path && path.length && path[0] && path[0].nodeType === 1) candidates.push(path[0]);
        path.forEach(function (node) { if (node && node.nodeType === 1) candidates.push(node); });
        if (event && event.target && event.target.nodeType === 1) candidates.push(event.target);
        for (var i = 0; i < candidates.length; i += 1) {
            var el = candidates[i];
            if (!el || el.nodeType !== 1) continue;
            if (isDragUi(el)) continue;
            var tag = String(el.tagName || '').toLowerCase();
            if (tag === 'html' || tag === 'body') continue;
            if (isOversized(el)) continue;
            return el;
        }
        return null;
    }

    function ensureUi() {
        var root = document.getElementById(UI_ROOT_ID);
        if (root) {
            return {
                root: root,
                box: document.getElementById(UI_BOX_ID),
                badge: document.getElementById(UI_BADGE_ID),
                grip: document.getElementById(UI_GRIP_ID),
            };
        }
        root = document.createElement('div');
        root.id = UI_ROOT_ID;
        root.setAttribute('data-qa-drag-ui', '1');
        Object.assign(root.style, {
            position: 'fixed',
            left: '0',
            top: '0',
            width: '0',
            height: '0',
            pointerEvents: 'none',
            zIndex: '2147483646',
        });

        var box = document.createElement('div');
        box.id = UI_BOX_ID;
        box.setAttribute('data-qa-drag-ui', '1');
        Object.assign(box.style, {
            position: 'fixed',
            left: '0',
            top: '0',
            width: '0',
            height: '0',
            border: '2px dashed #06b6d4',
            background: 'rgba(6, 182, 212, 0.10)',
            borderRadius: '4px',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            opacity: '0',
            zIndex: '2147483646',
        });

        var badge = document.createElement('div');
        badge.id = UI_BADGE_ID;
        badge.setAttribute('data-qa-drag-ui', '1');
        Object.assign(badge.style, {
            position: 'fixed',
            left: '0',
            top: '0',
            display: 'none',
            pointerEvents: 'none',
            zIndex: '2147483647',
            maxWidth: 'calc(100vw - 16px)',
            padding: '2px 6px',
            borderRadius: '5px',
            border: '1px solid rgba(34, 211, 238, 0.55)',
            background: 'rgba(8, 51, 68, 0.94)',
            color: '#ecfeff',
            font: '600 11px/1.35 system-ui, sans-serif',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            boxShadow: '0 2px 10px rgba(8, 51, 68, 0.35)',
        });

        var grip = document.createElement('div');
        grip.id = UI_GRIP_ID;
        grip.setAttribute('data-qa-drag-ui', '1');
        grip.setAttribute('draggable', 'true');
        grip.setAttribute('role', 'button');
        grip.setAttribute('aria-label', 'Drag to the steps list, or double-click, to add this element as a step');
        grip.setAttribute('title', 'Drag to the steps list — or double-click the element — to add a step');
        grip.textContent = '⋮⋮';
        Object.assign(grip.style, {
            position: 'fixed',
            width: GRIP_SIZE + 'px',
            height: GRIP_SIZE + 'px',
            borderRadius: '9px',
            background: '#06b6d4',
            color: '#083344',
            font: '700 15px/32px system-ui, sans-serif',
            textAlign: 'center',
            letterSpacing: '-1px',
            cursor: 'grab',
            pointerEvents: 'auto',
            userSelect: 'none',
            boxShadow: '0 2px 10px rgba(8, 51, 68, 0.35)',
            border: '2px solid #ecfeff',
            boxSizing: 'border-box',
            display: 'none',
            zIndex: '2147483647',
        });

        root.appendChild(box);
        root.appendChild(badge);
        root.appendChild(grip);
        document.documentElement.appendChild(root);

        grip.addEventListener('dragstart', onGripDragStart);
        grip.addEventListener('dragend', onGripDragEnd);
        grip.addEventListener('pointerdown', function (event) {
            try { event.stopPropagation(); } catch (_) {}
        });
        grip.addEventListener('mousedown', function (event) {
            try { event.stopPropagation(); } catch (_) {}
        });
        return { root: root, box: box, badge: badge, grip: grip };
    }

    function hideUi() {
        var box = document.getElementById(UI_BOX_ID);
        var grip = document.getElementById(UI_GRIP_ID);
        var badge = document.getElementById(UI_BADGE_ID);
        if (box) {
            box.style.opacity = '0';
            box.style.width = '0px';
            box.style.height = '0px';
        }
        if (grip) grip.style.display = 'none';
        if (badge) badge.style.display = 'none';
    }

    function paint() {
        if (!state.active || state.dragging) return;
        var element = state.hovered;
        if (!element || !element.isConnected) {
            clearHover();
            return;
        }
        var rect = element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) {
            hideUi();
            return;
        }
        var ui = ensureUi();
        if (ui.box) {
            ui.box.style.left = rect.left + 'px';
            ui.box.style.top = rect.top + 'px';
            ui.box.style.width = Math.max(2, rect.width) + 'px';
            ui.box.style.height = Math.max(2, rect.height) + 'px';
            ui.box.style.opacity = '1';
        }
        if (ui.grip) {
            var maxLeft = Math.max(4, window.innerWidth - GRIP_SIZE - 4);
            var maxTop = Math.max(4, window.innerHeight - GRIP_SIZE - 4);
            var anchor = elementGripAnchor(rect);
            ui.grip.style.left = Math.min(Math.max(4, anchor.left), maxLeft) + 'px';
            ui.grip.style.top = Math.min(Math.max(4, anchor.top), maxTop) + 'px';
            ui.grip.style.display = 'block';
        }
        if (ui.badge) {
            var preview = state.locatorPreview;
            if (preview && preview.locator) {
                ui.badge.textContent = preview.text + '  ·  ' + preview.summary;
                ui.badge.title = preview.fullText;
                ui.badge.style.display = 'inline-block';
                var badgeWidth = ui.badge.offsetWidth || 220;
                var maxBadgeLeft = Math.max(4, window.innerWidth - badgeWidth - 4);
                var badgeLeft = Math.min(Math.max(4, rect.left), maxBadgeLeft);
                var badgeTop = rect.top - 26;
                if (badgeTop < 4) badgeTop = Math.min(rect.bottom + 6, Math.max(4, window.innerHeight - 24));
                ui.badge.style.left = badgeLeft + 'px';
                ui.badge.style.top = badgeTop + 'px';
            } else {
                ui.badge.style.display = 'none';
            }
        }
    }

    function elementGripAnchor(rect) {
        var margin = 4;
        var fitsWidth = rect.width >= GRIP_SIZE + margin * 2;
        var fitsHeight = rect.height >= GRIP_SIZE + margin * 2;
        var left = fitsWidth
            ? rect.right - GRIP_SIZE - margin
            : rect.left + Math.max(0, (rect.width - GRIP_SIZE) / 2);
        var top = fitsHeight
            ? rect.bottom - GRIP_SIZE - margin
            : rect.top + Math.max(0, (rect.height - GRIP_SIZE) / 2);
        return { left: left, top: top };
    }

    function cancelPendingHover() {
        if (state.pendingHover && state.pendingHover.timer) clearTimeout(state.pendingHover.timer);
        state.pendingHover = null;
    }

    function commitHover(target) {
        state.pendingHover = null;
        if (target === state.hovered) {
            if (target) paint();
            return;
        }
        if (!target) {
            state.hovered = null;
            state.locatorPreview = null;
            restoreManagedDraggable();
            hideUi();
            return;
        }
        state.hovered = target;
        state.locatorPreview = buildLocatorPreview(target);
        setManagedDraggable(target);
        paint();
    }

    // Wait until the pointer settles on a target before moving the highlight/grip. Without this,
    // moving across nested children (parent <-> child) makes the grip jump and flicker.
    function scheduleHover(target, pointer) {
        if (target === state.hovered) {
            cancelPendingHover();
            if (target) paint();
            return;
        }
        if (target && state.hovered) {
            var sameSubtree = false;
            try {
                sameSubtree = !!((state.hovered.contains && state.hovered.contains(target))
                    || (target.contains && target.contains(state.hovered)));
            } catch (_) { sameSubtree = false; }
            // Moving within the hovered element's subtree keeps the highlight/grip fixed.
            if (sameSubtree) {
                cancelPendingHover();
                paint();
                return;
            }
        }
        if (state.pendingHover && state.pendingHover.element === target) {
            state.pendingHover.pointer = pointer;
            return;
        }
        cancelPendingHover();
        var pending = { element: target, pointer: pointer, timer: null };
        pending.timer = setTimeout(function () {
            if (state.pendingHover === pending) state.pendingHover = null;
            if (!state.active || state.dragging) return;
            commitHover(pending.element);
        }, HOVER_SETTLE_MS);
        state.pendingHover = pending;
    }

    function clearHover() {
        cancelPendingHover();
        state.hovered = null;
        state.locatorPreview = null;
        restoreManagedDraggable();
        hideUi();
    }

    function onPointerMove(event) {
        if (!state.active || state.dragging) return;
        var pointer = event ? { x: event.clientX, y: event.clientY } : null;
        if (state.hovered && isNearGrip(pointer)) {
            // Reaching for the grip should never switch the hovered target.
            cancelPendingHover();
            return;
        }
        var path = [];
        try { path = event && typeof event.composedPath === 'function' ? event.composedPath() : []; } catch (_) { path = []; }
        var first = path && path[0];
        if (isDragUi(first) || isDragUi(event && event.target)) {
            // Pointer is on the grip/highlight: keep the current element, drop any pending switch.
            cancelPendingHover();
            return;
        }
        scheduleHover(resolveHoveredElement(event), pointer);
    }

    function onPointerLeave() {
        if (!state.active || state.dragging) return;
        clearHover();
    }

    function onPointerOut(event) {
        if (!state.active || state.dragging) return;
        if (event && event.relatedTarget) return;
        clearHover();
    }

    function onReposition() {
        if (!state.active || state.dragging) return;
        if (state.hovered) paint();
    }

    // ---------- element metadata ----------

    function labelTextFor(element) {
        try {
            var labelledBy = attrOf(element, 'aria-labelledby');
            if (labelledBy) {
                var parts = labelledBy.split(/\s+/).map(function (id) {
                    var node = id ? document.getElementById(id) : null;
                    return node ? normalizeText(node.innerText || node.textContent || '') : '';
                }).filter(Boolean);
                if (parts.length) return parts.join(' ');
            }
        } catch (_) {}
        var aria = attrOf(element, 'aria-label');
        if (aria) return aria;
        try {
            var labels = element.labels ? Array.prototype.slice.call(element.labels) : [];
            var fromLabels = labels.map(function (label) { return normalizeText(label.innerText || label.textContent || ''); }).filter(Boolean);
            if (fromLabels.length) return fromLabels[0];
        } catch (_) {}
        try {
            var closestLabel = element.closest ? element.closest('label') : null;
            if (closestLabel) {
                var cloned = closestLabel.cloneNode(true);
                Array.prototype.forEach.call(cloned.querySelectorAll('input, select, textarea'), function (node) { node.remove(); });
                var labelText = normalizeText(cloned.textContent || '');
                if (labelText) return labelText;
            }
        } catch (_) {}
        return '';
    }

    function locatorConfidenceLabel(score) {
        if (score >= 85) return 'CI-safe';
        if (score >= 65) return 'Good';
        if (score >= 45) return 'Risky';
        return score > 0 ? 'Brittle' : 'No score';
    }

    function buildLocatorPreview(element) {
        var info = null;
        try { info = locatorInfoFor(element); } catch (_) { info = null; }
        if (!info || !info.locator) return null;
        var score = Number(info.locatorScore) || 0;
        var bits = [locatorConfidenceLabel(score) + (score > 0 ? ' ' + score : '')];
        if (info.locatorFallback === true) bits.push('fallback');
        else if (info.locatorUnique === true || Number(info.locatorMatchCount) === 1) bits.push('unique');
        else if (Number(info.locatorMatchCount) > 1) bits.push(Number(info.locatorMatchCount) + ' matches');
        else bits.push('not verified');
        var altCount = Array.isArray(info.alternatives) ? info.alternatives.length : 0;
        if (altCount) bits.push(altCount + ' alt');
        var locator = String(info.locator);
        return {
            locator: locator,
            text: locator.length > 64 ? locator.slice(0, 61) + '…' : locator,
            summary: bits.join(' · '),
            fullText: locator + ' · ' + bits.join(' · '),
        };
    }

    function locatorInfoFor(element) {
        var generator = window.__qaSpyLiteAllLocators;
        if (typeof generator === 'function') {
            var result = null;
            try { result = generator(element, null); } catch (_) { result = null; }
            // Prefer runner-compatible locators (xpath / css / id= / name= / linkText=) over
            // Playwright-style semantic forms, which the Electron runner cannot execute.
            var candidates = [];
            ((result && result.groups) || []).forEach(function (group) {
                ((group && group.items) || []).forEach(function (item) {
                    if (item && item.selector && item.type !== 'semantic') candidates.push(item);
                });
            });
            candidates.sort(function (a, b) {
                var aUnique = a.unique === true ? 1 : 0;
                var bUnique = b.unique === true ? 1 : 0;
                if (aUnique !== bUnique) return bUnique - aUnique;
                var scoreDiff = (Number(b.score) || 0) - (Number(a.score) || 0);
                if (scoreDiff) return scoreDiff;
                return String(a.selector).length - String(b.selector).length;
            });
            var primary = candidates[0] || null;
            if (primary && primary.selector) {
                var selector = String(primary.selector);
                return {
                    locator: selector,
                    locatorKind: /^(xpath=|\/\/|\/|\(|\.\.?\/)/.test(selector) ? 'xpath' : 'css',
                    locatorScore: Number(primary.score) || 0,
                    locatorUnique: primary.unique === true,
                    locatorMatchCount: Number(primary.matchCount) || 0,
                    locatorType: primary.type || '',
                    locatorReason: primary.reason || 'dropped from page',
                    locatorFallback: false,
                    alternatives: Array.isArray(result.bundle && result.bundle.alternatives) ? result.bundle.alternatives : [],
                };
            }
        }
        var tag = String(element.tagName || '').toLowerCase();
        var id = String(element.id || '').trim();
        if (id) {
            return {
                locator: '//*[@id=' + quoteXpath(id) + ']',
                locatorKind: 'xpath',
                locatorScore: 0,
                locatorUnique: true,
                locatorMatchCount: 1,
                locatorType: 'xpath',
                locatorReason: 'id fallback',
                locatorFallback: true,
                alternatives: [],
            };
        }
        var name = attrOf(element, 'name');
        if (name) {
            return {
                locator: '//*[@name=' + quoteXpath(name) + ']',
                locatorKind: 'xpath',
                locatorScore: 0,
                locatorUnique: false,
                locatorMatchCount: 0,
                locatorType: 'xpath',
                locatorReason: 'name fallback',
                locatorFallback: true,
                alternatives: [],
            };
        }
        var css = buildUniqueCss(element);
        if (!css) return null;
        return {
            locator: 'css=' + css,
            locatorKind: 'css',
            locatorScore: 0,
            locatorUnique: uniqueInRoot(css, element),
            locatorMatchCount: 0,
            locatorType: 'css',
            locatorReason: 'css fallback',
            locatorFallback: true,
            alternatives: [],
        };
    }

    function elementInfoFor(element) {
        var tag = String(element.tagName || '').toLowerCase();
        var type = attrOf(element, 'type').toLowerCase();
        var className = typeof element.className === 'string' ? element.className : attrOf(element, 'class');
        var text = normalizeText(element.innerText || element.textContent || '');
        if (text.length > 120) text = text.slice(0, 120);
        var valueText = '';
        if (tag === 'input' && ['submit', 'button', 'reset'].indexOf(type) >= 0) {
            valueText = normalizeText(element.value || '');
        }
        var options = [];
        if (tag === 'select') {
            try {
                options = Array.prototype.slice.call(element.options || []).slice(0, 12).map(function (option) {
                    return {
                        text: normalizeText(option.textContent || option.text || ''),
                        value: String(option.value == null ? '' : option.value),
                    };
                });
            } catch (_) { options = []; }
        }
        var ariaChecked = attrOf(element, 'aria-checked');
        var ariaPressed = attrOf(element, 'aria-pressed');
        var checked = element.checked === true || ariaChecked === 'true' || ariaPressed === 'true';
        var currentValue = '';
        if (tag === 'input' && ['checkbox', 'radio', 'submit', 'button', 'reset', 'image', 'file', 'hidden', 'password'].indexOf(type) < 0) {
            currentValue = String(element.value == null ? '' : element.value);
        } else if (tag === 'textarea') {
            currentValue = String(element.value == null ? '' : element.value);
        } else if (element.isContentEditable) {
            currentValue = normalizeText(element.innerText || element.textContent || '');
        }
        if (currentValue.length > 255) currentValue = currentValue.slice(0, 255);
        var selectedText = '';
        if (tag === 'select') {
            try {
                var selectedOption = element.options && element.selectedIndex >= 0 ? element.options[element.selectedIndex] : null;
                selectedText = selectedOption ? normalizeText(selectedOption.textContent || selectedOption.text || '') : '';
            } catch (_) { selectedText = ''; }
        }
        var contentEditableAttr = attrOf(element, 'contenteditable').toLowerCase();
        var contentEditable = element.isContentEditable === true
            || (element.hasAttribute && element.hasAttribute('contenteditable') && contentEditableAttr !== 'false');
        return {
            tag: tag,
            type: type,
            id: String(element.id || '').trim(),
            name: attrOf(element, 'name'),
            className: className,
            placeholder: attrOf(element, 'placeholder'),
            ariaLabel: attrOf(element, 'aria-label'),
            role: attrOf(element, 'role'),
            title: attrOf(element, 'title'),
            alt: attrOf(element, 'alt'),
            href: attrOf(element, 'href'),
            autocomplete: attrOf(element, 'autocomplete'),
            inputMode: attrOf(element, 'inputmode'),
            dataTestId: attrOf(element, 'data-testid') || attrOf(element, 'data-test-id') || attrOf(element, 'data-test') || attrOf(element, 'data-qa'),
            label: labelTextFor(element),
            text: text || valueText,
            contentEditable: contentEditable,
            checked: checked,
            ariaChecked: ariaChecked,
            ariaPressed: ariaPressed,
            currentValue: currentValue,
            selectedText: selectedText,
            multiple: element.multiple === true,
            required: element.required === true,
            readOnly: element.readOnly === true,
            disabled: element.disabled === true,
            options: options,
        };
    }

    // ---------- page scanner ----------

    function scanLabelFor(element) {
        var label = labelTextFor(element);
        if (!label) label = attrOf(element, 'title') || attrOf(element, 'placeholder') || attrOf(element, 'alt');
        if (!label) {
            var tag = String(element.tagName || '').toLowerCase();
            var type = attrOf(element, 'type').toLowerCase();
            if (tag === 'input' && ['submit', 'button', 'reset'].indexOf(type) >= 0) {
                label = normalizeText(element.value || '');
            }
        }
        if (!label) {
            var text = normalizeText(element.innerText || element.textContent || '');
            if (text && text.length <= 80) label = text;
        }
        if (!label) label = attrOf(element, 'name') || String(element.id || '').trim();
        return normalizeText(label || '').slice(0, 80);
    }

    function scanParentOf(element) {
        if (!element) return null;
        if (element.parentElement) return element.parentElement;
        try {
            var root = element.getRootNode && element.getRootNode();
            return root && root.host ? root.host : null;
        } catch (_) { return null; }
    }

    function isVisibleForScan(element) {
        try {
            if (!element || !element.isConnected) return false;
            var current = element;
            while (current && current.nodeType === 1) {
                if (current.hidden === true) return false;
                if (attrOf(current, 'aria-hidden') === 'true') return false;
                current = scanParentOf(current);
            }
            var rect = element.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return false;
            var style = window.getComputedStyle ? window.getComputedStyle(element) : null;
            if (style) {
                if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return false;
                if (style.opacity === '0') return false;
            }
            return true;
        } catch (_) { return false; }
    }

    function isDisabledForScan(element) {
        try {
            if (element.disabled === true) return true;
            if (attrOf(element, 'aria-disabled') === 'true') return true;
            if (element.closest && element.closest('fieldset[disabled], [inert]')) return true;
        } catch (_) {}
        return false;
    }

    function matchesScanControl(element) {
        var tag = String(element.tagName || '').toLowerCase();
        if (tag === 'input') {
            var type = attrOf(element, 'type').toLowerCase();
            return type !== 'hidden';
        }
        if (tag === 'select' || tag === 'textarea' || tag === 'button' || tag === 'summary') return true;
        if (tag === 'a' && attrOf(element, 'href')) return true;
        if (element.hasAttribute && element.hasAttribute('contenteditable') && attrOf(element, 'contenteditable').toLowerCase() !== 'false') return true;
        var role = attrOf(element, 'role').toLowerCase();
        if (['button', 'link', 'checkbox', 'radio', 'switch', 'combobox', 'menuitem', 'tab', 'option'].indexOf(role) >= 0) return true;
        if (attrOf(element, 'aria-checked') !== '' || attrOf(element, 'aria-pressed') !== '') return true;
        return false;
    }

    function hasVisibleNativeControl(element) {
        try {
            var natives = Array.prototype.slice.call(element.querySelectorAll('input, select, textarea, button'));
            return natives.some(function (node) {
                var type = attrOf(node, 'type').toLowerCase();
                if (type === 'hidden') return false;
                return isVisibleForScan(node);
            });
        } catch (_) { return false; }
    }

    function scanPlanFor(element) {
        var tag = String(element.tagName || '').toLowerCase();
        var type = attrOf(element, 'type').toLowerCase();
        var role = attrOf(element, 'role').toLowerCase();
        var label = scanLabelFor(element);
        var ariaChecked = attrOf(element, 'aria-checked');
        var ariaPressed = attrOf(element, 'aria-pressed');
        var checked = element.checked === true || ariaChecked === 'true' || ariaPressed === 'true';
        if (tag === 'select') {
            var options = [];
            try { options = Array.prototype.slice.call(element.options || []); } catch (_) { options = []; }
            var selected = element.selectedIndex >= 0 && options[element.selectedIndex] ? options[element.selectedIndex] : null;
            var selectedText = selected ? normalizeText(selected.textContent || selected.text || '') : '';
            if (!selectedText || /^(select|choose|please select)/i.test(selectedText) || !String(selected.value || '').trim()) {
                var realOption = options.filter(function (option) {
                    var optionText = normalizeText(option.textContent || option.text || '');
                    return optionText && String(option.value == null ? '' : option.value).trim() !== ''
                        && !/^(select|choose|please select)/i.test(optionText);
                })[0];
                if (realOption) selectedText = normalizeText(realOption.textContent || realOption.text || '');
            }
            return { kind: 'select', action: 'select', description: 'Select ' + (label || 'option'), selectText: selectedText, value: '', label: label, checked: checked };
        }
        if (tag === 'input') {
            if (type === 'checkbox') return { kind: 'checkbox', action: 'click', description: (checked ? 'Uncheck ' : 'Check ') + (label || 'checkbox'), label: label, checked: checked };
            if (type === 'radio') return { kind: 'radio', action: 'click', description: 'Select ' + (label || attrOf(element, 'name') || 'option'), label: label, checked: checked };
            if (['submit', 'button', 'reset', 'image'].indexOf(type) >= 0) {
                return { kind: 'button', action: 'click', description: 'Click ' + ((label || normalizeText(element.value || '')) || 'button'), label: label, checked: checked };
            }
            if (type === 'file') return { kind: 'file', action: 'click', description: 'Choose file' + (label ? ' ' + label : ''), label: label };
            if (type === 'password') return { kind: 'password', action: 'type', description: 'Enter ' + (label || 'password'), value: '', label: label };
            var current = String(element.value == null ? '' : element.value).trim();
            if (current.length > 255) current = current.slice(0, 255);
            return { kind: type || 'text', action: 'type', description: 'Enter ' + (label || type || 'value'), value: current, label: label };
        }
        if (tag === 'textarea') {
            var textareaValue = String(element.value == null ? '' : element.value).trim();
            if (textareaValue.length > 255) textareaValue = textareaValue.slice(0, 255);
            return { kind: 'textarea', action: 'type', description: 'Enter ' + (label || 'text'), value: textareaValue, label: label };
        }
        var contentEditableAttr = attrOf(element, 'contenteditable').toLowerCase();
        var contentEditable = element.isContentEditable === true
            || (element.hasAttribute && element.hasAttribute('contenteditable') && contentEditableAttr !== 'false');
        if (contentEditable) {
            var ceValue = normalizeText(element.innerText || element.textContent || '');
            if (ceValue.length > 255) ceValue = ceValue.slice(0, 255);
            return { kind: 'contenteditable', action: 'type', description: 'Enter ' + (label || 'text'), value: ceValue, label: label };
        }
        if (role === 'switch' || role === 'checkbox' || role === 'radio' || ariaChecked !== '' || ariaPressed !== '') {
            var kind = role === 'switch' ? 'switch' : role === 'radio' ? 'radio' : (role === 'checkbox' || ariaChecked !== '' ? 'checkbox' : 'toggle');
            var verb = kind === 'radio' ? 'Select ' : kind === 'checkbox' ? (checked ? 'Uncheck ' : 'Check ') : (checked ? 'Turn off ' : 'Turn on ');
            return { kind: kind, action: 'click', description: verb + (label || kind), label: label, checked: checked };
        }
        if (role === 'link' || tag === 'a') {
            return { kind: 'link', action: 'click', description: 'Click link' + (label ? ' "' + label + '"' : ''), label: label, isLink: true };
        }
        if (role === 'combobox') return { kind: 'combobox', action: 'click', description: 'Open ' + (label || 'dropdown'), label: label };
        if (tag === 'button' || tag === 'summary' || role === 'button' || role === 'menuitem' || role === 'tab') {
            return { kind: 'button', action: 'click', description: 'Click ' + (label || 'button'), label: label };
        }
        return null;
    }

    function scanCandidateFor(element, includeLinks, formsOnly) {
        if (!matchesScanControl(element)) return null;
        if (!isVisibleForScan(element)) return null;
        if (isDisabledForScan(element)) return null;
        var tag = String(element.tagName || '').toLowerCase();
        var role = attrOf(element, 'role').toLowerCase();
        var isNative = tag === 'input' || tag === 'select' || tag === 'textarea' || tag === 'button';
        if (!isNative && hasVisibleNativeControl(element)) return null;
        var isLink = (tag === 'a' && !!attrOf(element, 'href')) || role === 'link';
        if (isLink && !includeLinks) return null;
        var inForm = !!(element.closest && element.closest('form'));
        if (formsOnly && !inForm) return null;
        var plan = scanPlanFor(element);
        if (!plan) return null;
        var metadata = null;
        try { metadata = buildMetadata(element); } catch (_) { metadata = null; }
        if (!metadata) return null;
        plan.inForm = inForm;
        plan.isLink = isLink || plan.isLink === true;
        plan.value = plan.value == null ? '' : String(plan.value);
        plan.selectText = plan.selectText == null ? '' : String(plan.selectText);
        return { metadata: metadata, plan: plan };
    }

    function scanInteractables(options) {
        var opts = options || {};
        var max = Math.max(1, Math.min(100, Number(opts.max) || 50));
        var includeLinks = opts.includeLinks === true;
        var formsOnly = opts.formsOnly === true;
        var found = [];
        var seen = {};
        function walk(root) {
            var children = [];
            try { children = Array.prototype.slice.call(root && root.children || []); } catch (_) { children = []; }
            for (var i = 0; i < children.length; i += 1) {
                if (found.length >= max) return;
                var element = children[i];
                if (!element || element.nodeType !== 1) continue;
                if (isDragUi(element)) continue;
                var tag = String(element.tagName || '').toLowerCase();
                if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template' || tag === 'meta' || tag === 'link') continue;
                if (tag === 'iframe' || tag === 'frame' || tag === 'object' || tag === 'embed') continue;
                var candidate = scanCandidateFor(element, includeLinks, formsOnly);
                if (candidate && !seen[candidate.metadata.locator]) {
                    seen[candidate.metadata.locator] = true;
                    found.push(candidate);
                    if (found.length >= max) return;
                }
                var shadow = null;
                try { shadow = element.shadowRoot; } catch (_) { shadow = null; }
                if (!shadow && window.__qaClosedShadowRoots && typeof window.__qaClosedShadowRoots.get === 'function') {
                    try { shadow = window.__qaClosedShadowRoots.get(element); } catch (_) { shadow = null; }
                }
                if (shadow) walk(shadow);
                if (found.length >= max) return;
                walk(element);
            }
        }
        walk(document);
        return found;
    }

    function frameChainForMetadata() {
        if (Array.isArray(state.frameChain) && state.frameChain.length) return state.frameChain.slice();
        if (window === window.top) return [];
        var chain = [];
        try {
            var win = window;
            while (win && win !== win.top) {
                var frameEl = win.frameElement;
                if (!frameEl) break;
                chain.unshift(frameDescriptor(frameEl));
                win = win.parent;
            }
        } catch (_) { return []; }
        return chain;
    }

    function buildMetadata(element) {
        var locatorInfo = locatorInfoFor(element);
        if (!locatorInfo || !locatorInfo.locator) return null;
        var info = elementInfoFor(element);
        var frameChain = frameChainForMetadata();
        var token = 'qaf-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
        var attributes = {};
        ['id', 'name', 'type', 'placeholder', 'aria-label', 'title', 'href', 'alt', 'autocomplete'].forEach(function (name) {
            var value = attrOf(element, name);
            if (value) attributes[name] = value;
        });
        if (info.dataTestId) attributes['data-testid'] = info.dataTestId;
        return {
            token: token,
            url: location.href,
            title: document.title,
            depth: frameChain.length,
            iframeChain: frameChain,
            shadowChain: shadowHostsFor(element).map(function (selector) { return { selector: selector }; }),
            locator: locatorInfo.locator,
            locatorKind: locatorInfo.locatorKind,
            locatorScore: locatorInfo.locatorScore,
            locatorUnique: locatorInfo.locatorUnique,
            locatorMatchCount: locatorInfo.locatorMatchCount,
            locatorType: locatorInfo.locatorType,
            locatorReason: locatorInfo.locatorReason,
            locatorFallback: locatorInfo.locatorFallback === true,
            alternatives: locatorInfo.alternatives,
            element: info,
            target: {
                tagName: info.tag,
                tag: info.tag,
                type: info.type,
                id: info.id,
                name: info.name,
                label: info.label,
                placeholder: info.placeholder,
                ariaLabel: info.ariaLabel,
                text: info.text,
                role: info.role,
                className: info.className,
                attributes: attributes,
            },
        };
    }

    // ---------- managed draggable ----------

    function setManagedDraggable(element) {
        if (state.managed && state.managed.element === element) return;
        restoreManagedDraggable();
        if (!element || !element.setAttribute) return;
        var previous = null;
        try { previous = element.getAttribute('draggable'); } catch (_) { return; }
        try { element.setAttribute('draggable', 'true'); } catch (_) { return; }
        var onStart = function (event) { handleElementDragStart(event, element); };
        try { element.addEventListener('dragstart', onStart, true); } catch (_) {}
        state.managed = { element: element, previous: previous, onStart: onStart };
    }

    function restoreManagedDraggable() {
        var managed = state.managed;
        state.managed = null;
        if (!managed || !managed.element) return;
        try { managed.element.removeEventListener('dragstart', managed.onStart, true); } catch (_) {}
        try {
            if (managed.previous == null) managed.element.removeAttribute('draggable');
            else managed.element.setAttribute('draggable', managed.previous);
        } catch (_) {}
    }

    // ---------- drag handlers ----------

    function startDragWithMetadata(event, element) {
        var target = element;
        if (!target || !target.isConnected) {
            try { event.preventDefault(); } catch (_) {}
            return;
        }
        var metadata = null;
        try { metadata = buildMetadata(target); } catch (_) { metadata = null; }
        if (!metadata) {
            try { event.preventDefault(); } catch (_) {}
            return;
        }
        state.dragging = true;
        cancelPendingHover();
        if (state.dragWatchdog) clearTimeout(state.dragWatchdog);
        state.dragWatchdog = setTimeout(function () {
            state.dragWatchdog = null;
            if (!state.dragging) return;
            state.dragging = false;
            clearHover();
        }, DRAG_WATCHDOG_MS);
        try { event.stopPropagation(); } catch (_) {}
        try { event.stopImmediatePropagation(); } catch (_) {}
        var grip = document.getElementById(UI_GRIP_ID);
        try {
            event.dataTransfer.effectAllowed = 'copy';
            event.dataTransfer.setData('text/plain', TOKEN_PREFIX + metadata.token);
            if (grip && typeof event.dataTransfer.setDragImage === 'function') {
                event.dataTransfer.setDragImage(grip, Math.round(GRIP_SIZE / 2), Math.round(GRIP_SIZE / 2));
            }
        } catch (_) {}
        try {
            window.postMessage({ __qaDragStage: true, token: metadata.token, metadata: metadata }, '*');
        } catch (_) {}
        hideUi();
    }

    function onGripDragStart(event) {
        if (!state.active || state.dragging) return;
        startDragWithMetadata(event, state.hovered);
    }

    function handleElementDragStart(event, element) {
        if (!state.active || state.dragging) return;
        startDragWithMetadata(event, element);
    }

    // Captures drags that start on the hovered element (light DOM) before page handlers see them.
    function onWindowDragStart(event) {
        if (!state.active || state.dragging) return;
        var path = [];
        try { path = event && typeof event.composedPath === 'function' ? event.composedPath() : []; } catch (_) { path = []; }
        var first = path && path[0] && path[0].nodeType === 1 ? path[0] : null;
        if (!first) return;
        if (isDragUi(first)) {
            startDragWithMetadata(event, state.hovered);
            return;
        }
        var managed = state.managed && state.managed.element;
        if (managed && (first === managed || (managed.contains && managed.contains(first)))) {
            startDragWithMetadata(event, managed);
        }
    }

    function onGripDragEnd() {
        state.dragging = false;
        if (state.dragWatchdog) { clearTimeout(state.dragWatchdog); state.dragWatchdog = null; }
        clearHover();
    }

    function onWindowDragEnd() {
        if (state.dragWatchdog) { clearTimeout(state.dragWatchdog); state.dragWatchdog = null; }
        if (!state.active || !state.dragging) return;
        state.dragging = false;
        clearHover();
    }

    // ---------- double-click to add a step ----------

    function isPassthroughClick(target) {
        var tag = String(target.tagName || '').toLowerCase();
        if (tag === 'textarea' || tag === 'select' || tag === 'option' || tag === 'label' || tag === 'video' || tag === 'audio') return true;
        if (tag === 'input') {
            var type = attrOf(target, 'type').toLowerCase();
            if (['checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'file', 'range', 'color'].indexOf(type) >= 0) return false;
            return true;
        }
        return target.isContentEditable === true;
    }

    function resolveQuickAddElement(event) {
        var path = [];
        try { path = event && typeof event.composedPath === 'function' ? event.composedPath() : []; } catch (_) { path = []; }
        var target = path && path[0] && path[0].nodeType === 1 ? path[0] : (event && event.target && event.target.nodeType === 1 ? event.target : null);
        if (!target) return null;
        if (isDragUi(target)) return state.hovered || null;
        if (state.hovered && (state.hovered === target || (state.hovered.contains && state.hovered.contains(target)) || (target.contains && target.contains(state.hovered)))) {
            return state.hovered;
        }
        return target;
    }

    function samePickTarget(a, b) {
        if (!a || !b) return false;
        if (a === b) return true;
        try {
            if (a.contains && a.contains(b)) return true;
            if (b.contains && b.contains(a)) return true;
        } catch (_) {}
        return false;
    }

    function quickAdd(element) {
        if (!element || !element.isConnected) return;
        var now = Date.now();
        if (state.lastQuickAdd && samePickTarget(state.lastQuickAdd.element, element) && now - state.lastQuickAdd.at < QUICK_ADD_DEDUPE_MS) return;
        state.lastQuickAdd = { element: element, at: now };
        var metadata = null;
        try { metadata = buildMetadata(element); } catch (_) { metadata = null; }
        if (!metadata) return;
        try { window.postMessage({ __qaPickElement: true, metadata: metadata }, '*'); } catch (_) {}
    }

    function onClickCapture(event) {
        if (!state.active || state.dragging || state.ignoringClick) return;
        if (window.__qaReplayBusy === true) return;
        var element = resolveQuickAddElement(event);
        if (!element) return;
        var path = [];
        try { path = event && typeof event.composedPath === 'function' ? event.composedPath() : []; } catch (_) { path = []; }
        var first = path && path[0] && path[0].nodeType === 1 ? path[0] : (event && event.target && event.target.nodeType === 1 ? event.target : null);
        var uiTarget = !!first && isDragUi(first);
        if (!uiTarget && first && isPassthroughClick(first)) return;

        // Suppress the native click so a double-click does not trigger page actions before
        // the step is added; single clicks are forwarded shortly after.
        try { event.preventDefault(); } catch (_) {}
        try { event.stopPropagation(); } catch (_) {}
        try { event.stopImmediatePropagation(); } catch (_) {}

        var now = Date.now();
        var pending = state.pendingClick;
        if (pending && samePickTarget(pending.element, element) && now - pending.at <= CLICK_PAIR_MS) {
            if (pending.timer) clearTimeout(pending.timer);
            state.pendingClick = null;
            quickAdd(element);
            return;
        }
        if (pending && pending.timer) {
            // Different element was clicked while a single click was still waiting: forward it now.
            clearTimeout(pending.timer);
            state.pendingClick = null;
            state.ignoringClick = true;
            try { pending.element.click(); } catch (_) {}
            state.ignoringClick = false;
        }
        var next = { element: element, at: now, timer: null };
        if (!uiTarget) {
            next.timer = setTimeout(function () {
                if (state.pendingClick === next) state.pendingClick = null;
                state.ignoringClick = true;
                try { element.click(); } catch (_) {}
                state.ignoringClick = false;
            }, SINGLE_CLICK_DELAY_MS);
        }
        state.pendingClick = next;
    }

    function onDblClickCapture(event) {
        if (!state.active || state.dragging) return;
        if (window.__qaReplayBusy === true) return;
        var element = resolveQuickAddElement(event);
        if (!element) return;
        try { event.preventDefault(); } catch (_) {}
        try { event.stopPropagation(); } catch (_) {}
        try { event.stopImmediatePropagation(); } catch (_) {}
        quickAdd(element);
    }

    // ---------- lifecycle ----------

    function attachListeners() {
        if (!state.onMove) {
            state.onMove = onPointerMove;
            document.addEventListener('pointermove', state.onMove, true);
        }
        if (!state.onLeave) {
            state.onLeave = onPointerLeave;
            document.addEventListener('pointerleave', state.onLeave, true);
            document.documentElement.addEventListener('pointerleave', state.onLeave);
            window.addEventListener('blur', state.onLeave);
        }
        if (!state.onPointerOut) {
            state.onPointerOut = onPointerOut;
            window.addEventListener('pointerout', state.onPointerOut, true);
        }
        if (!state.onScroll) {
            state.onScroll = onReposition;
            window.addEventListener('scroll', state.onScroll, true);
            window.addEventListener('resize', state.onScroll);
        }
        if (!state.onClick) {
            state.onClick = onClickCapture;
            window.addEventListener('click', state.onClick, true);
        }
        if (!state.onDblClick) {
            state.onDblClick = onDblClickCapture;
            window.addEventListener('dblclick', state.onDblClick, true);
        }
        if (!state.onDragStart) {
            state.onDragStart = onWindowDragStart;
            window.addEventListener('dragstart', state.onDragStart, true);
        }
        if (!state.onDragEnd) {
            state.onDragEnd = onWindowDragEnd;
            window.addEventListener('dragend', state.onDragEnd, true);
        }
    }

    function detachListeners() {
        if (state.onMove) {
            document.removeEventListener('pointermove', state.onMove, true);
            state.onMove = null;
        }
        if (state.onLeave) {
            document.removeEventListener('pointerleave', state.onLeave, true);
            document.documentElement.removeEventListener('pointerleave', state.onLeave);
            window.removeEventListener('blur', state.onLeave);
            state.onLeave = null;
        }
        if (state.onPointerOut) {
            window.removeEventListener('pointerout', state.onPointerOut, true);
            state.onPointerOut = null;
        }
        if (state.onScroll) {
            window.removeEventListener('scroll', state.onScroll, true);
            window.removeEventListener('resize', state.onScroll);
            state.onScroll = null;
        }
        if (state.onClick) {
            window.removeEventListener('click', state.onClick, true);
            state.onClick = null;
        }
        if (state.onDblClick) {
            window.removeEventListener('dblclick', state.onDblClick, true);
            state.onDblClick = null;
        }
        if (state.onDragStart) {
            window.removeEventListener('dragstart', state.onDragStart, true);
            state.onDragStart = null;
        }
        if (state.onDragEnd) {
            window.removeEventListener('dragend', state.onDragEnd, true);
            state.onDragEnd = null;
        }
    }

    function start() {
        if (state.active) return { ok: true, already: true };
        state.active = true;
        state.hovered = null;
        state.dragging = false;
        state.pendingHover = null;
        state.pendingClick = null;
        state.lastQuickAdd = null;
        attachListeners();
        if (state.tickTimer) clearInterval(state.tickTimer);
        state.tickTimer = setInterval(function () {
            if (!state.active) return;
            if (state.dragging) return;
            if (state.hovered) paint();
        }, 250);
        if (window === window.top) {
            state.frameChain = [];
            broadcastFrameChain();
            if (state.syncTimer) clearInterval(state.syncTimer);
            state.syncTimer = setInterval(function () {
                if (!state.active) {
                    clearInterval(state.syncTimer);
                    state.syncTimer = null;
                    return;
                }
                broadcastFrameChain();
            }, 1200);
        } else {
            try {
                window.parent.postMessage({ __qaDragHandleFrame: true, channel: CHANNEL_FRAME_READY }, '*');
            } catch (_) {}
        }
        return { ok: true };
    }

    function stop() {
        state.active = false;
        state.hovered = null;
        state.dragging = false;
        cancelPendingHover();
        if (state.dragWatchdog) { clearTimeout(state.dragWatchdog); state.dragWatchdog = null; }
        if (state.pendingClick && state.pendingClick.timer) clearTimeout(state.pendingClick.timer);
        state.pendingClick = null;
        state.lastQuickAdd = null;
        restoreManagedDraggable();
        detachListeners();
        if (state.tickTimer) {
            clearInterval(state.tickTimer);
            state.tickTimer = null;
        }
        if (state.syncTimer) {
            clearInterval(state.syncTimer);
            state.syncTimer = null;
        }
        var root = document.getElementById(UI_ROOT_ID);
        if (root) root.remove();
        return { ok: true };
    }

    // Tear down if the extension was reloaded/disabled while pick mode was on.
    window.addEventListener('message', function (event) {
        var data = event && event.data;
        if (!data || data.__qaRecorderBridgeInvalid !== true) return;
        var currentToken = '';
        try { currentToken = document.documentElement.getAttribute('data-qa-recorder-bridge-token') || ''; } catch (_) {}
        // Ignore invalidation posted by an orphaned bridge from a previous extension instance.
        if (currentToken && data.token !== currentToken) return;
        if (state.active) stop();
    });

    window.__qaDragHandle = {
        version: DRAG_HANDLE_VERSION,
        start: start,
        stop: stop,
        scanInteractables: scanInteractables,
        isActive: function () { return state.active; },
        getState: function () {
            return {
                active: state.active,
                dragging: state.dragging,
                hovered: state.hovered ? String(state.hovered.tagName || '').toLowerCase() : '',
                frameDepth: Array.isArray(state.frameChain) ? state.frameChain.length : 0,
            };
        },
    };
})();
