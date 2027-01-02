/* QA FastTrack Interaction Recorder: raw capture engine (MAIN world). */
(function () {
    if (window.__qaRecorderLoaded) return;
    window.__qaRecorderLoaded = true;

    var domCtx = window.qaDomContext || window.__qaDomContext;
    if (!domCtx) throw new Error('QA shared DOM context module is not loaded.');

    var MAX_ACTIONS = 800;
    var HOVER_WINDOW_MS = 2200;
    var EVENT_TYPES = ['click', 'contextmenu', 'input', 'change', 'focusin', 'focusout', 'mouseover', 'keydown'];

    var handledEvents = new WeakSet();

    var state = {
        active: false,
        paused: false,
        runId: 0,
        allowSynthetic: false,
        actions: [],
        pendingInputs: new Map(),
        focusInitial: new Map(),
        focusClicks: new Map(),
        hoverTrail: [],
        roots: new Set(),
        frameChain: [],
        frameTimer: null,
        rootTimer: null,
        sequence: 0,
        pageToken: '',
    };

    var cssEscape = domCtx.cssEscape;
    var quoteXpath = domCtx.quoteXpath;
    var attrEscape = domCtx.attrEscape;
    var getShadowHosts = domCtx.getShadowHosts;
    var rootFor = domCtx.rootFor;
    var uniqueInRoot = domCtx.uniqueInRoot;
    var cssSelectorFor = domCtx.cssSelectorFor;
    var normalizeText = domCtx.normalizeText || function (value) {
        return String(value == null ? '' : value).trim().replace(/\s+/g, ' ');
    };

    function isElement(node) {
        return !!node && node.nodeType === 1;
    }

    function isIgnoredTarget(element) {
        if (!isElement(element)) return true;
        try {
            if (element.closest && element.closest('[data-qa-spy-ui="1"], #qa-selectorhub-overlay, #qa-selectorhub-tip, [data-qaf-spy-hl="1"]')) {
                return true;
            }
        } catch (_) {}
        return false;
    }

    function absoluteXpath(element) {
        var parts = [];
        var node = element;
        while (node && node.nodeType === 1) {
            var index = 1;
            var sibling = node.previousElementSibling;
            while (sibling) {
                if (sibling.tagName === node.tagName) index += 1;
                sibling = sibling.previousElementSibling;
            }
            parts.unshift(String(node.tagName || '').toLowerCase() + '[' + index + ']');
            node = node.parentElement;
        }
        return parts.length ? '/' + parts.join('/') : '';
    }

    function fallbackLocator(element) {
        var tag = String(element.tagName || '').toLowerCase();
        var id = String(element.id || '').trim();
        if (id) return '//*[@id=' + quoteXpath(id) + ']';
        ['data-testid', 'data-test-id', 'name', 'aria-label', 'placeholder', 'title'].forEach(function (attr) {
            var value = String(element.getAttribute && element.getAttribute(attr) || '').trim();
            if (value && !fallbackLocator._picked) {
                var candidate = '//' + tag + '[@' + attr + '=' + quoteXpath(value) + ']';
                if (uniqueInRootPath(candidate)) {
                    fallbackLocator._picked = candidate;
                }
            }
        });
        var picked = fallbackLocator._picked || '';
        fallbackLocator._picked = '';
        return picked || absoluteXpath(element) || cssSelectorFor(element);
    }

    function uniqueInRootPath(xpath) {
        try {
            var doc = document;
            var count = doc.evaluate('count(' + xpath + ')', doc, null, XPathResult.NUMBER_TYPE, null);
            return Number(count && count.numberValue) === 1;
        } catch (_) {
            return false;
        }
    }

    function isRunnerLocatorItem(item) {
        return !!(item && item.selector && item.type !== 'semantic' && !/^getBy/i.test(String(item.selector)));
    }

    function mapCanonicalLocatorItem(item) {
        return {
            selector: item.selector,
            type: item.type || '',
            group: item.group || '',
            score: Number(item.score) || 0,
            scoreLabel: item.scoreLabel || '',
            stability: item.stability || '',
            matchCount: Number(item.matchCount) || 0,
            unique: item.unique === true,
            reason: item.reason || '',
        };
    }

    function pickRunnerLocator(result) {
        var bundle = result && result.bundle;
        if (bundle && isRunnerLocatorItem(bundle.primary)) {
            var primary = mapCanonicalLocatorItem(bundle.primary);
            var seen = new Set([primary.selector]);
            var alternatives = [];
            (Array.isArray(bundle.alternatives) ? bundle.alternatives : []).forEach(function (item) {
                if (!isRunnerLocatorItem(item) || seen.has(item.selector)) return;
                seen.add(item.selector);
                alternatives.push(mapCanonicalLocatorItem(item));
            });
            return {
                locator: primary.selector,
                locatorKind: /^(\/|\(.*\)|\.\.?\/)/.test(primary.selector) || /^xpath=/i.test(primary.selector) ? 'xpath' : 'css',
                locatorScore: primary.score,
                locatorStability: primary.stability || '',
                locatorUnique: primary.unique,
                locatorMatchCount: primary.matchCount,
                locatorType: primary.type || (/^(\/|\(.*\)|\.\.?\/)/.test(primary.selector) || /^xpath=/i.test(primary.selector) ? 'xpath' : 'css'),
                locatorReason: primary.reason,
                alternatives: alternatives,
            };
        }
        // Legacy fallback for pages still running an older all-locators script.
        var items = [];
        if (result && Array.isArray(result.groups)) {
            result.groups.forEach(function (group) {
                (group.items || []).forEach(function (item) {
                    if (item && item.selector && !/^getBy/i.test(String(item.selector)) && item.type !== 'semantic') {
                        items.push(item);
                    }
                });
            });
        }
        if (result && result.bundle && result.bundle.primary) {
            var primary = result.bundle.primary;
            if (primary && primary.selector && !/^getBy/i.test(String(primary.selector)) && primary.type !== 'semantic'
                && !items.some(function (item) { return item.selector === primary.selector; })) {
                items.push(primary);
            }
        }
        items.sort(function (a, b) {
            if ((b.unique === true ? 1 : 0) !== (a.unique === true ? 1 : 0)) return (b.unique === true ? 1 : 0) - (a.unique === true ? 1 : 0);
            if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
            return String(a.selector).length - String(b.selector).length;
        });
        var primaryItem = items[0] || null;
        if (!primaryItem) return { locator: '', locatorKind: '', alternatives: [] };
        var selector = String(primaryItem.selector || '');
        var locatorKind = /^(\/|\(.*\)|\.\.?\/)/.test(selector) || /^xpath=/i.test(selector) ? 'xpath' : 'css';
        return {
            locator: selector,
            locatorKind: locatorKind,
            locatorScore: Number(primaryItem.score) || 0,
            locatorStability: primaryItem.stability || '',
            locatorUnique: primaryItem.unique === true,
            locatorMatchCount: Number(primaryItem.matchCount) || (primaryItem.unique === true ? 1 : 0),
            locatorType: primaryItem.type || locatorKind,
            locatorReason: primaryItem.reason || '',
            alternatives: items.slice(1, 6).map(function (item) {
                return {
                    selector: item.selector,
                    type: item.type || '',
                    score: item.score || 0,
                    stability: item.stability || '',
                    unique: item.unique === true,
                    matchCount: Number(item.matchCount) || 0,
                    reason: item.reason || '',
                };
            }),
        };
    }

    function captureTarget(element) {
        var payload = {
            tagName: String(element.tagName || '').toLowerCase(),
            text: normalizeText(element.innerText || element.textContent || '').slice(0, 120),
            attributes: {},
        };
        var result = null;
        try {
            if (typeof window.__qaSpyLiteAllLocators === 'function') {
                result = window.__qaSpyLiteAllLocators(element, payload);
            }
        } catch (_) {
            result = null;
        }
        var picked = pickRunnerLocator(result);
        var fallback = picked.locator ? '' : fallbackLocator(element);
        var locator = picked.locator || fallback;
        return {
            locator: locator,
            locatorKind: picked.locatorKind || (String(locator).startsWith('//') || String(locator).startsWith('/') ? 'xpath' : 'css'),
            locatorScore: picked.locatorScore || (fallback ? 35 : 0),
            locatorStability: fallback ? '' : (picked.locatorStability || ''),
            locatorUnique: fallback ? false : picked.locatorUnique === true,
            locatorMatchCount: picked.locatorMatchCount || 0,
            locatorType: picked.locatorType || '',
            locatorReason: picked.locatorReason || (fallback ? 'fallback locator' : ''),
            alternatives: picked.alternatives || [],
            shadowChain: domCtx.shadowChainFor(element),
        };
    }

    function getElementLabel(element) {
        var tag = String(element.tagName || '').toLowerCase();
        var text = normalizeText(element.innerText || element.textContent || '').slice(0, 80);
        if (text) return text;
        try {
            if (element.labels && element.labels[0]) {
                var labelText = normalizeText(element.labels[0].innerText || element.labels[0].textContent || '');
                if (labelText) return labelText.slice(0, 80);
            }
            var wrappingLabel = element.closest && element.closest('label');
            if (wrappingLabel) {
                var wrappingText = normalizeText(wrappingLabel.innerText || wrappingLabel.textContent || '');
                if (wrappingText) return wrappingText.slice(0, 80);
            }
        } catch (_) {}
        var aria = normalizeText(element.getAttribute && element.getAttribute('aria-label'));
        if (aria) return aria.slice(0, 80);
        var placeholder = normalizeText(element.getAttribute && element.getAttribute('placeholder'));
        if (placeholder) return placeholder.slice(0, 80);
        var title = normalizeText(element.getAttribute && element.getAttribute('title'));
        if (title) return title.slice(0, 80);
        var name = normalizeText(element.getAttribute && element.getAttribute('name'));
        if (name) return name.slice(0, 80);
        var id = normalizeText(element.id);
        if (id) return id.slice(0, 80);
        return tag || 'element';
    }

    function targetMeta(element) {
        return {
            tagName: String(element.tagName || '').toLowerCase(),
            id: String(element.id || ''),
            name: String(element.getAttribute && element.getAttribute('name') || ''),
            type: String(element.getAttribute && element.getAttribute('type') || '').toLowerCase(),
            role: String(element.getAttribute && element.getAttribute('role') || ''),
            ariaLabel: normalizeText(element.getAttribute && element.getAttribute('aria-label')).slice(0, 120),
            placeholder: normalizeText(element.getAttribute && element.getAttribute('placeholder')).slice(0, 120),
            text: normalizeText(element.innerText || element.textContent || '').slice(0, 120),
            label: getElementLabel(element),
        };
    }

    function isMenuLikeNode(node) {
        var current = node;
        for (var depth = 0; current && depth < 5; depth += 1) {
            var role = String(current.getAttribute && current.getAttribute('role') || '').toLowerCase();
            var className = String(current.className || '').toLowerCase();
            if (/(^|\s)(menu|menuitem|menubar|dropdown|submenu|popover|flyout|drawer|offcanvas)(\s|$)/.test(role)
                || /(menu|dropdown|submenu|popover|flyout|drawer|offcanvas|mega)/.test(className)) {
                return true;
            }
            current = current.parentElement;
        }
        return false;
    }

    function isExposureTrigger(trigger, target) {
        if (!trigger || !target || trigger === target || !trigger.isConnected || !target.isConnected) return false;
        if (trigger.contains(target) || target.contains(trigger)) return false;
        if ((trigger.querySelectorAll && trigger.querySelectorAll('a,button,[role="menuitem"]').length || 0) > 2) return false;
        var controls = String(trigger.getAttribute && trigger.getAttribute('aria-controls') || '').trim();
        if (controls) {
            var ids = controls.split(/\s+/).filter(Boolean);
            for (var i = 0; i < ids.length; i += 1) {
                var controlled = null;
                try { controlled = document.getElementById(ids[i]); } catch (_) { controlled = null; }
                if (controlled && (controlled === target || controlled.contains(target))) return true;
            }
        }
        var triggerId = String(trigger.id || '').trim();
        if (triggerId) {
            var current = target;
            for (var depth = 0; current && depth < 14; depth += 1) {
                var labelledby = String(current.getAttribute && current.getAttribute('aria-labelledby') || '').trim();
                if (labelledby && labelledby.split(/\s+/).indexOf(triggerId) >= 0) return true;
                current = current.parentElement;
            }
        }
        var hasPopup = trigger.hasAttribute && (trigger.hasAttribute('aria-haspopup') || trigger.hasAttribute('aria-expanded'));
        if (hasPopup && isMenuLikeNode(target)) return true;
        var parent = target.parentElement;
        for (var up = 0; parent && up < 12; up += 1) {
            if (parent.contains(trigger) && isMenuLikeNode(parent)) return true;
            parent = parent.parentElement;
        }
        return false;
    }

    function rememberHover(element) {
        if (!state.active || !isElement(element) || isIgnoredTarget(element)) return;
        var now = Date.now();
        state.hoverTrail = state.hoverTrail.filter(function (entry) {
            return entry && entry.element && entry.element.isConnected && (now - entry.ts) <= HOVER_WINDOW_MS;
        });
        for (var i = state.hoverTrail.length - 1; i >= 0; i -= 1) {
            if (state.hoverTrail[i].element === element) state.hoverTrail.splice(i, 1);
        }
        state.hoverTrail.push({ element: element, ts: now });
        if (state.hoverTrail.length > 12) state.hoverTrail.splice(0, state.hoverTrail.length - 12);
    }

    function exposeItemForTrigger(trigger) {
        var capture = captureTarget(trigger);
        if (!capture.locator) return null;
        return {
            kind: 'menuTrigger',
            action: 'hover',
            fallbackAction: 'click',
            locator: capture.locator,
            label: getElementLabel(trigger),
            tag: String(trigger.tagName || '').toLowerCase(),
        };
    }

    function computeExposure(target) {
        var now = Date.now();
        var recent = state.hoverTrail.filter(function (entry) {
            return entry && entry.element && entry.element !== target && entry.element.isConnected && (now - entry.ts) <= HOVER_WINDOW_MS;
        }).slice(-8).reverse();
        var chain = [];
        for (var i = 0; i < recent.length && chain.length < 3; i += 1) {
            if (!isExposureTrigger(recent[i].element, target)) continue;
            var item = exposeItemForTrigger(recent[i].element);
            if (item && !chain.some(function (existing) { return existing.locator === item.locator; })) chain.push(item);
        }
        if (!chain.length) {
            var current = target;
            for (var depth = 0; current && depth < 12 && chain.length < 2; depth += 1) {
                var id = String(current.id || '').trim();
                if (id) {
                    var trigger = Array.prototype.slice.call(document.querySelectorAll('[aria-controls], [aria-owns]')).find(function (node) {
                        if (!node || node === target || node.contains(target) || target.contains(node)) return false;
                        var tokens = ((node.getAttribute('aria-controls') || '') + ' ' + (node.getAttribute('aria-owns') || '')).split(/\s+/);
                        return tokens.indexOf(id) >= 0;
                    });
                    if (trigger) {
                        var item = exposeItemForTrigger(trigger);
                        if (item) chain.push(item);
                    }
                }
                current = current.parentElement;
            }
        }
        return chain;
    }

    function readEditableValue(element) {
        var tag = String(element.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea') return element.value == null ? '' : String(element.value);
        var editable = element.isContentEditable || (element.getAttribute && element.getAttribute('contenteditable') === 'true');
        if (editable) return String(element.innerText || element.textContent || '');
        return '';
    }

    function isEditableTarget(element) {
        if (!isElement(element)) return false;
        var tag = String(element.tagName || '').toLowerCase();
        if (tag === 'textarea') return true;
        if (tag === 'input') {
            var type = String(element.getAttribute('type') || 'text').toLowerCase();
            return ['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'image', 'range', 'color'].indexOf(type) < 0;
        }
        return !!element.isContentEditable || (element.getAttribute && element.getAttribute('contenteditable') === 'true');
    }

    function labelControlFor(element) {
        var tag = String(element.tagName || '').toLowerCase();
        if (tag !== 'label') return null;
        try {
            if (element.control) return element.control;
            return element.querySelector ? element.querySelector('input, textarea, select, [contenteditable="true"]') : null;
        } catch (_) {
            return null;
        }
    }

    function editableClickTarget(target) {
        if (isEditableTarget(target)) return target;
        var control = labelControlFor(target);
        return control && isEditableTarget(control) ? control : null;
    }

    function isSelectClick(target) {
        var tag = String(target.tagName || '').toLowerCase();
        if (tag === 'option') return true;
        try {
            if (target.closest && target.closest('select')) return true;
        } catch (_) {}
        var control = labelControlFor(target);
        if (control && String(control.tagName || '').toLowerCase() === 'select') return true;
        return false;
    }

    function sendAction(action) {
        try {
            window.postMessage({ __qaRecorderMessage: true, runId: action.runId, action: action }, '*');
        } catch (_) {}
    }

    function buildAction(type, element, extra) {
        if (!state.active || !isElement(element) || isIgnoredTarget(element)) return null;
        var details = extra || {};
        var capture = captureTarget(element);
        var action = {
            id: 'rec-' + state.runId + '-' + state.pageToken + '-' + (++state.sequence),
            runId: state.runId,
            action: type,
            timestamp: Date.now(),
            url: location.href,
            title: document.title,
            locator: details.locator || capture.locator,
            locatorKind: capture.locatorKind,
            locatorScore: capture.locatorScore || 0,
            locatorStability: capture.locatorStability || '',
            locatorUnique: capture.locatorUnique === true,
            locatorMatchCount: capture.locatorMatchCount || 0,
            locatorType: capture.locatorType || '',
            locatorReason: capture.locatorReason || '',
            alternatives: capture.alternatives,
            frameChain: Array.isArray(state.frameChain) ? state.frameChain.slice() : [],
            shadowChain: capture.shadowChain,
            exposureChain: ['click', 'rightClick', 'doubleClick'].indexOf(type) >= 0 ? computeExposure(element) : [],
            value: details.value == null ? '' : String(details.value),
            target: targetMeta(element),
        };
        if (details.selectText != null) action.selectText = String(details.selectText);
        if (details.optionValue != null) action.optionValue = String(details.optionValue);
        return action;
    }

    function commitAction(action) {
        if (!action) return null;
        state.actions.push(action);
        if (state.actions.length > MAX_ACTIONS) state.actions.splice(0, state.actions.length - MAX_ACTIONS);
        sendAction(action);
        return action;
    }

    function recordAction(type, element, extra) {
        return commitAction(buildAction(type, element, extra));
    }

    function flushFocusClick(element) {
        var pending = state.focusClicks.get(element);
        if (!pending) return null;
        state.focusClicks.delete(element);
        return commitAction(pending);
    }

    function flushAllFocusClicks() {
        Array.from(state.focusClicks.keys()).forEach(function (element) {
            try { flushFocusClick(element); } catch (_) {}
        });
    }

    function schedulePendingInput(element) {
        if (!isEditableTarget(element)) return;
        var value = readEditableValue(element);
        var entry = state.pendingInputs.get(element);
        if (!entry) {
            entry = {
                element: element,
                initialValue: state.focusInitial.has(element) ? state.focusInitial.get(element) : null,
                value: value,
                lastAt: Date.now(),
                timer: null,
            };
            state.pendingInputs.set(element, entry);
        }
        entry.value = value;
        entry.lastAt = Date.now();
    }

    function flushPendingInput(element) {
        var entry = state.pendingInputs.get(element);
        if (!entry) return;
        if (entry.timer) clearTimeout(entry.timer);
        state.pendingInputs.delete(element);
        state.focusInitial.delete(element);
        var value = readEditableValue(element);
        if (entry.initialValue !== null && value === entry.initialValue) return;
        if (value === '') recordAction('clear', element, { value: '' });
        else recordAction('type', element, { value: value });
    }

    function flushAllPendingInputs() {
        var entries = Array.from(state.pendingInputs.entries()).sort(function (a, b) {
            return (a[1].lastAt || 0) - (b[1].lastAt || 0);
        });
        entries.forEach(function (pair) {
            try { flushPendingInput(pair[0]); } catch (_) {}
        });
    }

    function captureSelect(element) {
        var options = [];
        try {
            options = Array.prototype.slice.call(element.selectedOptions || []);
        } catch (_) { options = []; }
        if (!options.length && element.options && element.selectedIndex >= 0) {
            options = [element.options[element.selectedIndex]];
        }
        var first = options[0];
        if (!first) {
            recordAction('select', element, { selectText: '', optionValue: String(element.value || '') });
            return;
        }
        recordAction('select', element, {
            selectText: normalizeText(first.textContent || first.label || first.innerText || ''),
            optionValue: String(first.value == null ? '' : first.value),
            value: normalizeText(first.textContent || first.label || first.innerText || ''),
        });
    }

    function handleEvent(event) {
        if (!state.active || state.paused || !event) return;
        if (event.isTrusted === false && !state.allowSynthetic) return;
        if (handledEvents.has(event)) return;
        var path = [];
        try { path = typeof event.composedPath === 'function' ? event.composedPath() : []; } catch (_) { path = []; }
        var registry = window.__qaClosedShadowRoots;
        if (registry && typeof registry.get === 'function') {
            var closedHosts = path.filter(function (node) {
                return isElement(node) && registry.get(node);
            });
            if (closedHosts.length) {
                var currentTarget = event.currentTarget;
                var fromClosedRootListener = closedHosts.some(function (host) {
                    return currentTarget === registry.get(host);
                });
                if (!fromClosedRootListener) return;
            }
        }
        handledEvents.add(event);
        var target = isElement(path[0]) ? path[0] : event.target;
        if (!isElement(target)) return;
        if (isIgnoredTarget(target)) return;

        if (event.type === 'mouseover' || event.type === 'pointerover') {
            rememberHover(target);
            return;
        }

        if (event.type === 'focusin') {
            if (isEditableTarget(target)) state.focusInitial.set(target, readEditableValue(target));
            return;
        }

        if (event.type === 'keydown') {
            if ((event.key === 'Enter' || event.key === 'Tab') && isEditableTarget(target)) flushPendingInput(target);
            return;
        }

        if (event.type === 'input') {
            var inputTag = String(target.tagName || '').toLowerCase();
            if (inputTag === 'select') return;
            if (isEditableTarget(target)) {
                // Typing turns the pending field click into a single sendKeys step.
                state.focusClicks.delete(target);
                schedulePendingInput(target);
            }
            return;
        }

        if (event.type === 'change') {
            var changeTag = String(target.tagName || '').toLowerCase();
            if (changeTag === 'select') {
                flushAllPendingInputs();
                captureSelect(target);
                return;
            }
            if (isEditableTarget(target)) {
                state.focusClicks.delete(target);
                flushPendingInput(target);
            }
            return;
        }

        if (event.type === 'focusout') {
            if (isEditableTarget(target)) {
                if (state.pendingInputs.has(target)) {
                    state.focusClicks.delete(target);
                    flushPendingInput(target);
                } else if (state.focusClicks.has(target)) {
                    flushFocusClick(target);
                }
            }
            return;
        }

        if (event.type === 'click') {
            if (event.button !== undefined && event.button !== 0) return;
            if (isSelectClick(target)) return;
            flushAllPendingInputs();
            var editable = editableClickTarget(target);
            if (editable) {
                // Clicking a text field (or its label) is part of typing into it; hold the
                // click so it is dropped if the user types (one sendKeys step, no extra click).
                var deferred = buildAction('click', editable);
                if (deferred) state.focusClicks.set(editable, deferred);
                return;
            }
            recordAction('click', target);
            return;
        }

        if (event.type === 'contextmenu') {
            flushAllPendingInputs();
            recordAction('rightClick', target);
            return;
        }
    }

    function attachShadowHook() {
        try {
            if (window.__qaClosedShadowHookInstalled) return;
            window.__qaClosedShadowHookInstalled = true;
            var closedRootRegistry = window.__qaClosedShadowRoots || (window.__qaClosedShadowRoots = new Map());
            var originalAttachShadow = Element.prototype.attachShadow;
            if (typeof originalAttachShadow === 'function') {
                Element.prototype.attachShadow = function (init) {
                    var root = originalAttachShadow.call(this, init);
                    try {
                        if (init && init.mode === 'closed' && root && root.host === this) {
                            closedRootRegistry.set(this, root);
                            setTimeout(refreshRoots, 0);
                        }
                    } catch (_) {}
                    return root;
                };
            }
        } catch (_) {}
    }

    function collectRoots() {
        var roots = [];
        var visited = new Set();
        var visitRoot = function (root) {
            if (!root || visited.has(root)) return;
            visited.add(root);
            roots.push(root);
            var elements = [];
            try { elements = Array.prototype.slice.call(root.querySelectorAll ? root.querySelectorAll('*') : []); } catch (_) { elements = []; }
            elements.forEach(function (element) {
                var shadow = null;
                try { shadow = element.shadowRoot; } catch (_) { shadow = null; }
                if (shadow) visitRoot(shadow);
            });
        };
        visitRoot(document);
        try {
            var closedRoots = window.__qaClosedShadowRoots;
            if (closedRoots && typeof closedRoots.forEach === 'function') {
                closedRoots.forEach(function (root) { visitRoot(root); });
            }
        } catch (_) {}
        return roots;
    }

    function attachListeners(root) {
        if (!root || typeof root.addEventListener !== 'function') return;
        EVENT_TYPES.forEach(function (type) {
            try { root.addEventListener(type, handleEvent, true); } catch (_) {}
        });
    }

    function detachListeners(root) {
        if (!root || typeof root.removeEventListener !== 'function') return;
        EVENT_TYPES.forEach(function (type) {
            try { root.removeEventListener(type, handleEvent, true); } catch (_) {}
        });
    }

    function refreshRoots() {
        if (!state.active && state.roots.size === 0) return;
        var roots = collectRoots();
        roots.forEach(function (root) {
            if (state.roots.has(root)) return;
            state.roots.add(root);
            attachListeners(root);
        });
    }

    function collectFrames() {
        return domCtx.collectFrameElements(document);
    }

    function frameDescriptor(frameElement, index) {
        var descriptor = domCtx.frameDescriptor(frameElement);
        descriptor.label = 'Iframe ' + (index + 1);
        return descriptor;
    }

    function syncFrameInfo() {
        var chain = Array.isArray(state.frameChain) ? state.frameChain : [];
        window.__qaRecorderFrameInfo = {
            depth: chain.length,
            chain: chain.slice(),
        };
    }

    function syncChildFrames() {
        if (!state.active) return;
        var chain = Array.isArray(state.frameChain) ? state.frameChain : [];
        var frames = collectFrames();
        frames.forEach(function (frameElement, index) {
            var childWindow = null;
            try { childWindow = frameElement.contentWindow; } catch (_) { childWindow = null; }
            if (!childWindow) return;
            try {
                childWindow.postMessage({
                    __qaRecorderFrame: true,
                    channel: 'qa-recorder-frame-descriptor',
                    runId: state.runId,
                    iframeChain: chain.concat([frameDescriptor(frameElement, index)]),
                }, '*');
            } catch (_) {}
        });
    }

    window.addEventListener('message', function (event) {
        var data = event && event.data;
        if (!data || data.__qaRecorderFrame !== true || data.channel !== 'qa-recorder-frame-descriptor') return;
        if (window === window.top) return;
        if (event.source !== window.parent) return;
        if (state.runId && data.runId && Number(data.runId) !== Number(state.runId)) return;
        state.frameChain = Array.isArray(data.iframeChain) ? data.iframeChain : [];
        syncFrameInfo();
    });

    function start(options) {
        var opts = options || {};
        if (state.roots.size) {
            state.roots.forEach(detachListeners);
            state.roots.clear();
        }
        if (state.pendingInputs.size) flushAllPendingInputs();
        state.active = true;
        state.paused = !!opts.paused;
        state.runId = Number(opts.runId || Date.now());
        state.allowSynthetic = !!opts.allowSynthetic;
        state.actions = [];
        state.pendingInputs.clear();
        state.focusInitial.clear();
        state.focusClicks.clear();
        state.hoverTrail = [];
        state.sequence = 0;
        state.pageToken = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
        if (window === window.top) state.frameChain = [];
        syncFrameInfo();
        attachShadowHook();
        refreshRoots();
        syncChildFrames();
        if (state.rootTimer) clearInterval(state.rootTimer);
        state.rootTimer = setInterval(function () {
            if (!state.active) return;
            refreshRoots();
        }, 700);
        if (state.frameTimer) clearInterval(state.frameTimer);
        state.frameTimer = setInterval(function () {
            if (!state.active) return;
            syncChildFrames();
        }, 800);
        return { ok: true, runId: state.runId };
    }

    function stop(options) {
        if (state.pendingInputs.size) flushAllPendingInputs();
        if (state.focusClicks.size) flushAllFocusClicks();
        state.active = false;
        state.paused = false;
        if (state.rootTimer) {
            clearInterval(state.rootTimer);
            state.rootTimer = null;
        }
        if (state.frameTimer) {
            clearInterval(state.frameTimer);
            state.frameTimer = null;
        }
        state.roots.forEach(detachListeners);
        state.roots.clear();
        state.focusInitial.clear();
        var actions = state.actions.slice();
        if (options && options.clear) state.actions = [];
        return { ok: true, actions: actions };
    }

    function pause() {
        if (!state.active) return { ok: true, paused: true };
        if (state.pendingInputs.size) flushAllPendingInputs();
        state.paused = true;
        return { ok: true, paused: true };
    }

    function resume() {
        state.paused = false;
        state.hoverTrail = [];
        return { ok: true, paused: false };
    }

    window.__qaRecorder = {
        start: start,
        stop: stop,
        pause: pause,
        resume: resume,
        clear: function () { state.actions = []; state.hoverTrail = []; state.focusClicks.clear(); state.pendingInputs.clear(); return { ok: true }; },
        getActions: function () { return state.actions.slice(); },
        isActive: function () { return !!state.active; },
        getState: function () { return { active: state.active, paused: state.paused, runId: state.runId, count: state.actions.length }; },
    };
})();
