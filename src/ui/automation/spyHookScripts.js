const injectXPathRecorderHooksScript = function (currentDepth, currentIframeChain, currentRunId) {
                const KEY = '__qaSelectorSpy';
                // Closed shadow support: keep refs of closed roots created after capture starts.
                try {
                    if (!window.__qaClosedShadowHookInstalled) {
                        window.__qaClosedShadowHookInstalled = true;
                        const closedRootRegistry = window.__qaClosedShadowRoots || (window.__qaClosedShadowRoots = new Map());
                        const originalAttachShadow = Element.prototype.attachShadow;
                        if (typeof originalAttachShadow === 'function') {
                            Element.prototype.attachShadow = function (init) {
                                const root = originalAttachShadow.call(this, init);
                                try {
                                    if (init && init.mode === 'closed' && root && root.host === this) {
                                        closedRootRegistry.set(this, root);
                                        try {
                                            if (typeof window.__qaSpyLiteSyncListenerRoots === 'function') {
                                                window.__qaSpyLiteSyncListenerRoots();
                                            }
                                        } catch (_) {}
                                    }
                                } catch (_) {}
                                return root;
                            };
                        }
                    }
                } catch (_) {}
                const state = window[KEY] || {};
                const overlayId = 'qa-selectorhub-overlay';
                const tipId = 'qa-selectorhub-tip';

                let clickBlocker = null;
                const removeClickBlocker = () => {
                    if (!clickBlocker) return;
                    clearTimeout(clickBlocker.timer);
                    clickBlocker.types.forEach(type => {
                        try { window.removeEventListener(type, clickBlocker.handler, true); } catch (_) {}
                    });
                    clickBlocker = null;
                };
                // A canceled pointerdown still lets Chrome dispatch click for links/buttons in
                // several cases; swallow the pending click so spying never triggers page actions.
                const blockNextClick = () => {
                    removeClickBlocker();
                    const types = ['pointerup', 'mouseup', 'mousedown', 'click', 'auxclick', 'dblclick'];
                    const handler = event => {
                        if (!event) return;
                        event.preventDefault();
                        event.stopPropagation();
                        event.stopImmediatePropagation();
                        if (event.type === 'click' || event.type === 'auxclick' || event.type === 'dblclick') {
                            setTimeout(removeClickBlocker, 0);
                        }
                    };
                    types.forEach(type => {
                        try { window.addEventListener(type, handler, true); } catch (_) {}
                    });
                    clickBlocker = { handler, types, timer: setTimeout(removeClickBlocker, 600) };
                };

                const cleanup = () => {
                    removeClickBlocker();
                    state.active = false;
                    const listenerRoots = Array.isArray(state.listenerRoots) && state.listenerRoots.length
                        ? state.listenerRoots
                        : [document];
                    listenerRoots.forEach(root => {
                        try {
                            if (state.onMove) root.removeEventListener('pointermove', state.onMove, true);
                            if (state.onLeave) root.removeEventListener('pointerleave', state.onLeave, true);
                            if (state.onPointerDown) root.removeEventListener('pointerdown', state.onPointerDown, true);
                        } catch (_) {}
                    });
                    state.listenerRoots = [];
                    state.recentHovers = [];
                    if (state.onMessage) window.removeEventListener('message', state.onMessage, true);
                    document.getElementById(overlayId)?.remove();
                    document.getElementById(tipId)?.remove();
                };

                cleanup();

                state.active = true;
                state.depth = currentDepth;
                state.iframeChain = Array.isArray(currentIframeChain) ? currentIframeChain : [];
                state.runId = Number(currentRunId || 0);
                state.canCaptureClick = false;
                state.canCaptureClickAt = 0;
                state.queue = [];
                state.hover = null;
                state.selected = null;
                state.lastTarget = null;
                state.recentHovers = [];
                const quoteXpath = value => {
                    const text = String(value ?? '');
                    if (!text.includes("'")) return `'${text}'`;
                    if (!text.includes('"')) return `"${text}"`;
                    return `concat('${text.split("'").join(`', "'", '`)}')`;
                };

                const cssEscape = value =>
                    String(value ?? '').replace(/([ !"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');

                const ensureUi = () => {
                    let overlay = document.getElementById(overlayId);
                    if (!overlay) {
                        overlay = document.createElement('div');
                        overlay.id = overlayId;
                        overlay.setAttribute('data-qa-spy-ui', '1');
                        Object.assign(overlay.style, {
                            position: 'fixed',
                            left: '0',
                            top: '0',
                            width: '0',
                            height: '0',
                            border: '2px solid #f59e0b',
                            background: 'rgba(245, 158, 11, 0.18)',
                            boxShadow: '0 0 0 1px rgba(15,23,42,0.18)',
                            borderRadius: '3px',
                            pointerEvents: 'none',
                            zIndex: '2147483646',
                            opacity: '0',
                        });
                        document.documentElement.appendChild(overlay);
                    }
                    let tip = document.getElementById(tipId);
                    if (!tip) {
                        tip = document.createElement('div');
                        tip.id = tipId;
                        tip.setAttribute('data-qa-spy-ui', '1');
                        Object.assign(tip.style, {
                            position: 'fixed',
                            left: '0',
                            top: '0',
                            maxWidth: '420px',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            background: 'rgba(15, 23, 42, 0.96)',
                            color: '#f8fafc',
                            fontFamily: 'Consolas, Monaco, monospace',
                            fontSize: '11px',
                            lineHeight: '1.4',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            pointerEvents: 'none',
                            zIndex: '2147483647',
                            boxShadow: '0 8px 22px rgba(15,23,42,0.28)',
                            opacity: '0',
                        });
                        document.documentElement.appendChild(tip);
                    }
                    return { overlay, tip };
                };

                const hideUi = () => {
                    const { overlay, tip } = ensureUi();
                    overlay.style.opacity = '0';
                    overlay.style.width = '0px';
                    overlay.style.height = '0px';
                    tip.style.opacity = '0';
                    tip.textContent = '';
                };

                const deactivateLocal = () => {
                    state.active = false;
                    state.hover = null;
                    state.lastTarget = null;
                    const listenerRoots = Array.isArray(state.listenerRoots) && state.listenerRoots.length
                        ? state.listenerRoots
                        : [document];
                    listenerRoots.forEach(root => {
                        try {
                            if (state.onMove) root.removeEventListener('pointermove', state.onMove, true);
                            if (state.onLeave) root.removeEventListener('pointerleave', state.onLeave, true);
                            if (state.onPointerDown) root.removeEventListener('pointerdown', state.onPointerDown, true);
                        } catch (_) {}
                    });
                    state.listenerRoots = [];
                    if (state.onMessage) window.removeEventListener('message', state.onMessage, true);
                    hideUi();
                };

                const clearInspectorUiInWindow = targetWindow => {
                    try {
                        const targetState = targetWindow.__qaSelectorSpy;
                        if (targetState) {
                            targetState.hover = null;
                            targetState.lastTarget = null;
                        }
                        const targetOverlay = targetWindow.document.getElementById(overlayId);
                        const targetTip = targetWindow.document.getElementById(tipId);
                        if (targetOverlay) {
                            targetOverlay.style.opacity = '0';
                            targetOverlay.style.width = '0px';
                            targetOverlay.style.height = '0px';
                        }
                        if (targetTip) {
                            targetTip.style.opacity = '0';
                            targetTip.textContent = '';
                        }
                    } catch (_) {}
                };

                const deactivateInspectorInWindow = targetWindow => {
                    try {
                        const targetState = targetWindow.__qaSelectorSpy;
                        if (targetState) {
                            targetState.active = false;
                            targetState.hover = null;
                            targetState.lastTarget = null;
                            const listenerRoots = Array.isArray(targetState.listenerRoots) && targetState.listenerRoots.length
                                ? targetState.listenerRoots
                                : [targetWindow.document];
                            listenerRoots.forEach(root => {
                                try {
                                    if (targetState.onMove) root.removeEventListener('pointermove', targetState.onMove, true);
                                    if (targetState.onLeave) root.removeEventListener('pointerleave', targetState.onLeave, true);
                                    if (targetState.onPointerDown) root.removeEventListener('pointerdown', targetState.onPointerDown, true);
                                } catch (_) {}
                            });
                            targetState.listenerRoots = [];
                            if (targetState.onMessage) targetWindow.removeEventListener('message', targetState.onMessage, true);
                        }
                        clearInspectorUiInWindow(targetWindow);
                    } catch (_) {}
                };

                const visitAccessibleWindows = (startWindow, visitor, visited = new Set()) => {
                    if (!startWindow || visited.has(startWindow)) return;
                    visited.add(startWindow);
                    visitor(startWindow);
                    try {
                        const frameNodes = Array.from(startWindow.document?.querySelectorAll?.('iframe, frame') || []);
                        frameNodes.forEach(frame => {
                            try {
                                if (frame.contentWindow) {
                                    visitAccessibleWindows(frame.contentWindow, visitor, visited);
                                }
                            } catch (_) {}
                        });
                    } catch (_) {}
                };

                const clearOtherAccessibleInspectorUi = () => {
                    let rootWindow = window;
                    while (true) {
                        let parentWindow = null;
                        try {
                            parentWindow = rootWindow.parent;
                        } catch (_) {
                            break;
                        }
                        if (!parentWindow || parentWindow === rootWindow) {
                            break;
                        }
                        rootWindow = parentWindow;
                    }
                    visitAccessibleWindows(rootWindow, targetWindow => {
                        if (targetWindow === window) return;
                        clearInspectorUiInWindow(targetWindow);
                    });
                };

                const deactivateAccessibleInspectors = () => {
                    let rootWindow = window;
                    while (true) {
                        let parentWindow = null;
                        try {
                            parentWindow = rootWindow.parent;
                        } catch (_) {
                            break;
                        }
                        if (!parentWindow || parentWindow === rootWindow) {
                            break;
                        }
                        rootWindow = parentWindow;
                    }
                    visitAccessibleWindows(rootWindow, deactivateInspectorInWindow);
                };

                const deactivateAncestorInspectors = () => {
                    let currentWindow = window;
                    while (currentWindow) {
                        deactivateInspectorInWindow(currentWindow);
                        let parentWindow = null;
                        try {
                            parentWindow = currentWindow.parent;
                        } catch (_) {
                            break;
                        }
                        if (!parentWindow || parentWindow === currentWindow) {
                            break;
                        }
                        currentWindow = parentWindow;
                    }
                };

                const relayToParent = message => {
                    try {
                        if (window.parent && window.parent !== window) {
                            window.parent.postMessage(message, '*');
                        }
                    } catch (_) {}
                };

                state.onMessage = event => {
                    const data = event?.data;
                    if (!data || data.__qaSelectorSpyBridge !== true) return;
                    if (data.kind === 'live') {
                        window.__qaSelectorSpyLive = data.payload?.locator ? data.payload : null;
                    }
                    if (data.kind === 'pending') {
                        window.__qaSelectorSpyPending = data.payload?.locator ? data.payload : null;
                    }
                    relayToParent(data);
                };
                window.addEventListener('message', state.onMessage, true);

                const publishPendingSelection = payload => {
                    if (!payload?.locator) return;
                    window.__qaSelectorSpyPending = payload;
                    relayToParent({
                        __qaSelectorSpyBridge: true,
                        kind: 'pending',
                        payload,
                    });
                };

                const isIgnored = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return true;
                    if (element.closest?.('[data-qa-spy-ui="1"]')) return true;
                    const tag = String(element.tagName || '').toLowerCase();
                    return ['html', 'body'].includes(tag);
                };

                const isOversizedContainer = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return false;
                    const tag = String(element.tagName || '').toLowerCase();
                    if (!['div', 'section', 'main', 'article', 'form'].includes(tag)) return false;
                    const id = String(element.id || '').toLowerCase();
                    const name = String(element.getAttribute?.('name') || '').toLowerCase();
                    const dataTestId = String(element.getAttribute?.('data-testid') || '').toLowerCase();
                    const ariaLabel = String(element.getAttribute?.('aria-label') || '').toLowerCase();
                    const keepBecauseNamed =
                        (id && !['content', 'container', 'wrapper', 'main', 'root', 'app', 'page'].includes(id)) ||
                        (name && !['content', 'container', 'wrapper', 'main', 'root', 'app', 'page'].includes(name)) ||
                        !!dataTestId ||
                        !!ariaLabel;
                    if (keepBecauseNamed) {
                        return false;
                    }
                    const rect = element.getBoundingClientRect?.();
                    if (!rect) return false;
                    const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
                    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
                    if (!viewportWidth || !viewportHeight) return false;
                    const widthRatio = rect.width / viewportWidth;
                    const heightRatio = rect.height / viewportHeight;
                    const isGenericShell = ['content', 'container', 'wrapper', 'main', 'root', 'app', 'page'].includes(id)
                        || ['content', 'container', 'wrapper', 'main', 'root', 'app', 'page'].includes(name);
                    if (isGenericShell && (widthRatio > 0.45 || heightRatio > 0.45)) {
                        return true;
                    }
                    return widthRatio > 0.75 && heightRatio > 0.55;
                };

                const isValidSpyTarget = element => !isIgnored(element) && !isOversizedContainer(element);

                const collectListenerRoots = () => {
                    const roots = [];
                    const visited = new Set();
                    const visitRoot = root => {
                        if (!root || visited.has(root)) return;
                        visited.add(root);
                        roots.push(root);
                        let elements = [];
                        try {
                            elements = Array.from(root.querySelectorAll?.('*') || []);
                        } catch (_) {
                            elements = [];
                        }
                        elements.forEach(element => {
                            try {
                                if (element.shadowRoot) {
                                    visitRoot(element.shadowRoot);
                                }
                            } catch (_) {}
                        });
                    };
                    visitRoot(document);
                    try {
                        const closedRoots = window.__qaClosedShadowRoots;
                        if (closedRoots && typeof closedRoots.forEach === 'function') {
                            closedRoots.forEach(root => visitRoot(root));
                        }
                    } catch (_) {}
                    return roots;
                };

                const syncListenerRoots = () => {
                    const existing = new Set(Array.isArray(state.listenerRoots) ? state.listenerRoots : []);
                    collectListenerRoots().forEach(root => {
                        if (existing.has(root)) return;
                        try {
                            root.addEventListener('pointermove', state.onMove, true);
                            root.addEventListener('pointerleave', state.onLeave, true);
                            root.addEventListener('pointerdown', state.onPointerDown, true);
                            existing.add(root);
                        } catch (_) {}
                    });
                    state.listenerRoots = Array.from(existing);
                    return state.listenerRoots.length;
                };
                window.__qaSpyLiteSyncListenerRoots = syncListenerRoots;

                const publishLiveHover = payload => {
                    window.__qaSelectorSpyLive = payload && payload.locator ? payload : null;
                    relayToParent({
                        __qaSelectorSpyBridge: true,
                        kind: 'live',
                        payload: payload && payload.locator ? payload : null,
                    });
                };

                const resolveHoveredElement = event => {
                    const candidates = [];
                    const pushCandidate = element => {
                        if (!element || element.nodeType !== Node.ELEMENT_NODE) return;
                        if (candidates.includes(element)) return;
                        candidates.push(element);
                    };

                    const eventPathTarget = event?.composedPath?.()?.[0];
                    if (eventPathTarget?.nodeType === Node.ELEMENT_NODE) {
                        pushCandidate(eventPathTarget);
                    }

                    try {
                        const path = Array.isArray(event?.composedPath?.()) ? event.composedPath() : [];
                        path.forEach(node => {
                            if (node?.nodeType === Node.ELEMENT_NODE) {
                                pushCandidate(node);
                            }
                        });
                    } catch (_) {}

                    try {
                        const root = event?.currentTarget && typeof event.currentTarget.elementsFromPoint === 'function'
                            ? event.currentTarget
                            : document;
                        const pointTargets = Array.from(root.elementsFromPoint?.(event.clientX, event.clientY) || []);
                        pointTargets.forEach(pushCandidate);
                    } catch (_) {
                        pushCandidate(document.elementFromPoint(event.clientX, event.clientY));
                    }

                    const eventTarget = event?.target && event.target.nodeType === Node.ELEMENT_NODE ? event.target : null;
                    pushCandidate(eventTarget);

                    return candidates.find(isValidSpyTarget) || null;
                };

                const buildCss = element => {
                    if (element.id) return `#${cssEscape(element.id)}`;
                    const parts = [];
                    let node = element;
                    while (node && node.nodeType === Node.ELEMENT_NODE && parts.length < 5) {
                        let part = node.tagName.toLowerCase();
                        if (node.getAttribute('name')) {
                            part += `[name="${cssEscape(node.getAttribute('name'))}"]`;
                            parts.unshift(part);
                            break;
                        }
                        const classes = Array.from(node.classList || []).filter(Boolean).slice(0, 2);
                        if (classes.length) {
                            part += `.${classes.map(cssEscape).join('.')}`;
                        }
                        parts.unshift(part);
                        node = node.parentElement;
                    }
                    return parts.join(' > ');
                };

                // Shadow selectors must resolve to exactly one element: repeated components
                // with no stable attributes fall back to :nth-of-type within the current root.
                const buildUniqueCss = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return '';
                    const rootNode = element.getRootNode?.();
                    const scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
                    const isUnique = selector => {
                        try {
                            const matches = Array.from(scope.querySelectorAll(selector));
                            return matches.length === 1 && matches[0] === element;
                        } catch (_) {
                            return false;
                        }
                    };
                    const escapeAttr = value => String(value ?? '').replace(/["\\]/g, '\\$&');
                    const isVolatileId = id => {
                        const text = String(id || '').trim();
                        if (!text) return true;
                        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) return true;
                        if (/^[0-9a-f]{10,}$/i.test(text)) return true;
                        return /^\d{6,}$/.test(text);
                    };
                    const tag = String(element.tagName || '').toLowerCase();
                    if (!tag) return '';
                    for (const attr of ['data-test-id', 'data-testid', 'slot', 'aria-label', 'name', 'placeholder', 'title', 'role']) {
                        const value = String(element.getAttribute?.(attr) || '').trim();
                        if (!value) continue;
                        const candidate = `${tag}[${attr}="${escapeAttr(value)}"]`;
                        if (isUnique(candidate)) return candidate;
                    }
                    const id = String(element.id || '').trim();
                    if (id && !isVolatileId(id)) {
                        const candidate = `#${cssEscape(id)}`;
                        if (isUnique(candidate)) return candidate;
                    }
                    const nthOfType = node => {
                        let index = 1;
                        let sibling = node.previousElementSibling;
                        while (sibling) {
                            if (sibling.tagName === node.tagName) index += 1;
                            sibling = sibling.previousElementSibling;
                        }
                        return index;
                    };
                    const segmentFor = node => {
                        let segment = String(node.tagName || '').toLowerCase();
                        const classes = Array.from(node.classList || []).filter(Boolean).slice(0, 2);
                        if (classes.length) segment += `.${classes.map(cssEscape).join('.')}`;
                        if (node.parentElement) {
                            const sameTagSiblings = Array.from(node.parentElement.children).filter(sibling => sibling.tagName === node.tagName).length;
                            if (sameTagSiblings > 1) segment += `:nth-of-type(${nthOfType(node)})`;
                        }
                        return segment;
                    };
                    const parts = [];
                    let node = element;
                    while (node && node.nodeType === Node.ELEMENT_NODE && parts.length < 12) {
                        parts.unshift(segmentFor(node));
                        const candidate = parts.join(' > ');
                        if (isUnique(candidate)) return candidate;
                        node = node.parentElement;
                    }
                    return parts.join(' > ');
                };

                // Attribute-based shadow selector only (no structural fallback).
                const buildSemanticCss = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return '';
                    const rootNode = element.getRootNode?.();
                    const scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
                    const isUnique = selector => {
                        try {
                            const matches = Array.from(scope.querySelectorAll(selector));
                            return matches.length === 1 && matches[0] === element;
                        } catch (_) {
                            return false;
                        }
                    };
                    const escapeAttr = value => String(value ?? '').replace(/["\\]/g, '\\$&');
                    const isVolatileId = id => {
                        const text = String(id || '').trim();
                        if (!text) return true;
                        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) return true;
                        if (/^[0-9a-f]{10,}$/i.test(text)) return true;
                        return /^\d{6,}$/.test(text);
                    };
                    const tag = String(element.tagName || '').toLowerCase();
                    if (!tag) return '';
                    for (const attr of ['data-test-id', 'data-testid', 'slot', 'aria-label', 'name', 'placeholder', 'title', 'role']) {
                        const value = String(element.getAttribute?.(attr) || '').trim();
                        if (!value) continue;
                        const candidate = `${tag}[${attr}="${escapeAttr(value)}"]`;
                        if (isUnique(candidate)) return candidate;
                    }
                    const id = String(element.id || '').trim();
                    if (id && !isVolatileId(id)) {
                        const candidate = `#${cssEscape(id)}`;
                        if (isUnique(candidate)) return candidate;
                    }
                    return '';
                };

                // Shadow roots scope XPath: evaluating against the shadow root keeps readable
                // text locators like //arc-text[normalize-space(.)='Click me'].
                const buildShadowTextXpath = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return '';
                    const rootNode = element.getRootNode?.();
                    if (!rootNode || rootNode.toString?.() !== '[object ShadowRoot]') return '';
                    if (element.children && element.children.length > 0) return '';
                    const text = String(element.innerText || element.textContent || '').trim().replace(/\s+/g, ' ');
                    if (!text || text.length > 80) return '';
                    if (/^[\d\s.,:;%$€£+\-()/]+$/.test(text)) return '';
                    const tag = String(element.tagName || '').toLowerCase();
                    if (!tag) return '';
                    const xpath = `//${tag}[normalize-space(.)=${quoteXpath(text)}]`;
                    try {
                        const doc = rootNode.ownerDocument || document;
                        const result = doc.evaluate(`count(${xpath})`, element, null, XPathResult.NUMBER_TYPE, null);
                        if (Number(result?.numberValue || 0) !== 1) return '';
                    } catch (_) {
                        return '';
                    }
                    return xpath;
                };

                const buildSelectorDescriptor = element => {
                    const xpathTag = '*';
                    const id = String(element.id || '').trim();
                    if (id) {
                        return {
                            kind: 'xpath',
                            selector: `//${xpathTag}[@id=${quoteXpath(id)}]`,
                        };
                    }
                    const name = String(element.getAttribute?.('name') || '').trim();
                    if (name) {
                        return {
                            kind: 'xpath',
                            selector: `//${xpathTag}[@name=${quoteXpath(name)}]`,
                        };
                    }
                    const dataTestId = String(element.getAttribute?.('data-testid') || '').trim();
                    if (dataTestId) {
                        return {
                            kind: 'xpath',
                            selector: `//${xpathTag}[@data-testid=${quoteXpath(dataTestId)}]`,
                        };
                    }
                    return {
                        kind: 'css',
                        selector: buildCss(element),
                    };
                };

                const buildIframeChain = () => {
                    const source = Array.isArray(state.iframeChain) ? state.iframeChain : [];
                    const chain = [];
                    let previousKey = '';
                    source.forEach(item => {
                        if (!item?.selector) {
                            return;
                        }
                        const shadowKey = (Array.isArray(item?.shadowHosts) ? item.shadowHosts : []).join('>');
                        const key = `${item?.kind || ''}:${item.selector}:${shadowKey}`;
                        // Keep repeated selectors across levels; collapse only immediate duplicates.
                        if (key === previousKey) {
                            return;
                        }
                        chain.push(item);
                        previousKey = key;
                    });
                    return chain;
                };

                const getShadowHosts = element => {
                    const hosts = [];
                    let current = element;
                    while (current) {
                        let rootNode = null;
                        try {
                            rootNode = current.getRootNode?.();
                        } catch (_) {
                            rootNode = null;
                        }
                        const host = rootNode?.host;
                        if (!host || host === current) {
                            break;
                        }
                        hosts.unshift(host);
                        current = host;
                    }
                    return hosts;
                };

                const buildShadowChain = element =>
                    getShadowHosts(element)
                        .map(host => ({
                            kind: 'css',
                            selector: buildUniqueCss(host),
                        }))
                        .filter(item => item?.selector);

                // switchToDom only treats '>>' as a chain when it has two or more hosts, so a
                // single shadow host has to use the explicit `shadow(host=css=...)` token.
                const buildShadowTraversal = shadowChain => {
                    if (shadowChain.length === 0) return '';
                    if (shadowChain.length === 1) {
                        const selector = String(shadowChain[0]?.selector || '').trim();
                        return selector ? `shadow(host=css=${selector})` : '';
                    }
                    return shadowChain.map(item => item.selector).join(' >> ');
                };

                // Frames without id/name are captured as CSS, and switchToIframe defaults
                // unprefixed selectors to XPath, so the prefix has to travel with the value.
                const formatFrameSegment = item => {
                    const selector = String(item?.selector || '').trim();
                    if (!selector) return '';
                    const isCss = String(item?.kind || '').toLowerCase() === 'css';
                    return isCss && !/^css=/.test(selector) ? `css=${selector}` : selector;
                };

                const formatShadowHostToken = selector => {
                    const text = String(selector || '').trim();
                    if (!text) return '';
                    return `shadow(host=${/^css=/.test(text) ? text : `css=${text}`})`;
                };

                // A frame that lives inside a shadow root cannot be expressed with switchToIframe
                // selectors, so the whole path becomes one switchToDom chain.
                const buildShadowHostedTraversal = (iframeChain, shadowChain) => {
                    const steps = [];
                    iframeChain.forEach(item => {
                        (Array.isArray(item?.shadowHosts) ? item.shadowHosts : []).forEach(host => {
                            const token = formatShadowHostToken(host);
                            if (token) steps.push(token);
                        });
                        const selector = String(item?.cssSelector || item?.selector || '').trim();
                        if (!selector) return;
                        const frameSelector = /^(css|id|name|xpath|tagName|linkText|partialLinkText)=/.test(selector)
                            ? selector
                            : `css=${selector}`;
                        steps.push(`iframe(selector=${frameSelector})`);
                    });
                    shadowChain.forEach(item => {
                        const token = formatShadowHostToken(item?.selector);
                        if (token) steps.push(token);
                    });
                    return steps.join(' -> ');
                };

                const buildTraversalValue = (iframeChain, shadowChain) => {
                    if (iframeChain.some(item => Array.isArray(item?.shadowHosts) && item.shadowHosts.length > 0)) {
                        return buildShadowHostedTraversal(iframeChain, shadowChain);
                    }
                    if (shadowChain.length === 0) {
                        if (iframeChain.length === 1) {
                            return formatFrameSegment(iframeChain[0]);
                        }
                        if (iframeChain.length > 1) {
                            return iframeChain
                                .map(formatFrameSegment)
                                .filter(Boolean)
                                .join(' >> ');
                        }
                        return '';
                    }
                    const shadowPath = buildShadowTraversal(shadowChain);
                    if (iframeChain.length === 0) {
                        return shadowPath;
                    }
                    const iframePath = iframeChain
                        .map(formatFrameSegment)
                        .filter(Boolean)
                        .join(' >> ');
                    const iframeStep = `switchToIframe=${iframePath}`;
                    const shadowStep = `switchToDom=${shadowPath}`;
                    return `Step 1=${iframeStep} || Step 2=${shadowStep}`;
                };

                const buildAbsoluteXpath = element => {
                    const parts = [];
                    let node = element;
                    while (node && node.nodeType === Node.ELEMENT_NODE) {
                        let index = 1;
                        let sibling = node.previousElementSibling;
                        while (sibling) {
                            if (sibling.tagName === node.tagName) index += 1;
                            sibling = sibling.previousElementSibling;
                        }
                        parts.unshift(`${node.tagName.toLowerCase()}[${index}]`);
                        node = node.parentElement;
                    }
                    return `/${parts.join('/')}`;
                };

                const evaluateXpathCount = xpath => {
                    try {
                        const result = document.evaluate(
                            `count(${xpath})`,
                            document,
                            null,
                            XPathResult.NUMBER_TYPE,
                            null,
                        );
                        return Number(result?.numberValue || 0);
                    } catch (_) {
                        return 0;
                    }
                };

                const isUniqueXpath = xpath => evaluateXpathCount(xpath) === 1;

                const xpathMatchStats = (xpath, element) => {
                    try {
                        const result = document.evaluate(
                            xpath,
                            document,
                            null,
                            XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
                            null,
                        );
                        let index = 0;
                        for (let i = 0; i < result.snapshotLength; i += 1) {
                            if (result.snapshotItem(i) === element) {
                                index = i + 1;
                                break;
                            }
                        }
                        return { count: result.snapshotLength, index };
                    } catch (_) {
                        return { count: 0, index: 0 };
                    }
                };

                const scoreLiveLocator = selector => {
                    const value = String(selector || '');
                    const lower = value.toLowerCase();
                    const count = evaluateXpathCount(value);
                    let score = 0;
                    if (count === 1) score += 45;
                    else if (count > 1) score += 8;
                    const positional = /^\(.+\)\[\d+\]$/i.test(value.trim())
                        || /^\/html(\[|\/|$)/i.test(value)
                        || /^\/[a-z0-9_-]+\[\d+\]\//i.test(value)
                        || /\/[a-z*][\w*-]*\[\d+\](?:\/|$)/i.test(value);
                    let dynamicPenalty = 0;
                    if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(value)) dynamicPenalty += 18;
                    if (/:r[0-9a-z]+:/i.test(value)) dynamicPenalty += 18;
                    if (/\b(?:css|sc|emotion|styled|svelte|jsx)-[a-z0-9_-]{3,}\b/i.test(value)) dynamicPenalty += 12;
                    if (/\b[a-z][a-z0-9_-]*-\d{5,}\b/i.test(value)) dynamicPenalty += 6;
                    if (/\b\d{6,}\b/.test(value)) dynamicPenalty += 8;
                    const dynamic = dynamicPenalty > 0 || /dynamic|hashed|volatile/i.test(value);
                    if (count === 1 && !positional && !dynamic) score += 30;
                    else if (count > 1) score += 15;
                    if (/data-(?:testid|test-id|test|qa|cy|automation-id|action)\b/.test(lower)) score += 20;
                    else if (/\[@id=|^\s*#/.test(lower)) score += 18;
                    else if (/(?:\[@|\b)(?:name|aria-label|placeholder|title|alt|for|formcontrolname|role)=/.test(lower)) score += 14;
                    else score += 6;
                    if (positional) score -= 25;
                    if (dynamic) score -= 12;
                    score -= dynamicPenalty;
                    if (count > 1) score -= 15;
                    if (value.length > 72) score -= Math.min(4, Math.ceil((value.length - 72) / 40));
                    return Math.max(0, Math.min(100, Math.round(score)));
                };

                const rankLiveLocators = list => {
                    const upper = Array.isArray(list) ? list : [];
                    const cache = new Map();
                    const scoreOf = value => {
                        if (!cache.has(value)) cache.set(value, scoreLiveLocator(value));
                        return cache.get(value);
                    };
                    return upper.slice().sort((a, b) => {
                        const diff = scoreOf(b) - scoreOf(a);
                        if (diff) return diff;
                        return String(a).length - String(b).length;
                    });
                };

                const getElementIndexForXpath = element => {
                    if (!element?.parentElement) return 1;
                    const siblings = Array.from(element.parentElement.children || []);
                    let index = 0;
                    for (const sibling of siblings) {
                        if (String(sibling.tagName || '').toLowerCase() === String(element.tagName || '').toLowerCase()) {
                            index += 1;
                        }
                        if (sibling === element) return index || 1;
                    }
                    return 1;
                };

                const buildRelativeFromAnchor = element => {
                    let current = element?.parentElement;
                    let depth = 0;
                    while (current && depth < 5) {
                        const id = String(current.id || '').trim();
                        const dataTestId = String(current.getAttribute?.('data-testid') || '').trim();
                        const name = String(current.getAttribute?.('name') || '').trim();
                        const ariaLabel = String(current.getAttribute?.('aria-label') || '').trim();
                        let anchor = '';
                        if (id) anchor = `//*[@id=${quoteXpath(id)}]`;
                        else if (dataTestId) anchor = `//*[@data-testid=${quoteXpath(dataTestId)}]`;
                        else if (name) anchor = `//*[@name=${quoteXpath(name)}]`;
                        else if (ariaLabel) anchor = `//*[@aria-label=${quoteXpath(ariaLabel)}]`;
                        if (anchor && isUniqueXpath(anchor)) {
                            const elTag = String(element.tagName || '').toLowerCase();
                            const index = getElementIndexForXpath(element);
                            return `${anchor}//${elTag}[${index}]`;
                        }
                        current = current.parentElement;
                        depth += 1;
                    }
                    return '';
                };

                const textFragmentForXpath = (text, maxLength = 48) => {
                    const clean = String(text || '').trim().replace(/\s+/g, ' ');
                    if (!clean) return '';
                    if (clean.length <= maxLength) return clean;
                    const sliced = clean.slice(0, maxLength);
                    const lastSpace = sliced.lastIndexOf(' ');
                    return (lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced).trim();
                };

                const stableClassTokens = element => Array.from(element?.classList || [])
                    .map(token => String(token || '').trim())
                    .filter(token => token.length > 2 && !/^(ng-|css-|sc-|jsx-|is-|has-)/i.test(token));

                const findScopedAnchors = (element, maxDepth = 6) => {
                    const anchors = [];
                    const seen = new Set();
                    let current = element?.parentElement;
                    let depth = 0;
                    while (current && depth < maxDepth) {
                        const tag = String(current.tagName || '').toLowerCase();
                        const id = String(current.id || '').trim();
                        const testIdAttr = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-action']
                            .find(attr => String(current.getAttribute?.(attr) || '').trim());
                        const testId = testIdAttr ? String(current.getAttribute?.(testIdAttr) || '').trim() : '';
                        const name = String(current.getAttribute?.('name') || '').trim();
                        const ariaLabel = String(current.getAttribute?.('aria-label') || '').trim();
                        let anchor = '';
                        if (id) anchor = `//*[@id=${quoteXpath(id)}]`;
                        else if (testId) anchor = `//*[@${testIdAttr}=${quoteXpath(testId)}]`;
                        else if (ariaLabel) anchor = `//*[@aria-label=${quoteXpath(ariaLabel)}]`;
                        else if (name && tag !== 'body') anchor = `//${tag || '*'}[@name=${quoteXpath(name)}]`;
                        if (anchor && !seen.has(anchor) && isUniqueXpath(anchor)) {
                            anchors.push({ anchor, tag, depth, node: current });
                            seen.add(anchor);
                        }
                        current = current.parentElement;
                        depth += 1;
                    }
                    return anchors;
                };

                const buildScopedRelativeXpaths = element => {
                    const results = [];
                    const seen = new Set();
                    const add = value => {
                        const candidate = String(value || '').trim();
                        if (!candidate || seen.has(candidate)) return;
                        seen.add(candidate);
                        if (isUniqueXpath(candidate)) results.push(candidate);
                    };
                    const tag = String(element?.tagName || '').toLowerCase();
                    if (!tag) return results;
                    const classTokens = stableClassTokens(element);
                    const firstClass = classTokens[0] || '';
                    const classPred = firstClass
                        ? `contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${firstClass} `)})`
                        : '';
                    const rawClass = String(element.getAttribute?.('class') || '').trim().replace(/\s+/g, ' ');
                    const rawClassTokens = rawClass ? rawClass.split(' ') : [];
                    const exactClassPred = rawClassTokens.length > 0 && rawClassTokens.length === classTokens.length
                        ? `@class=${quoteXpath(rawClass)}`
                        : '';
                    const text = (element.innerText || element.textContent || '').trim().replace(/\s+/g, ' ');
                    const hasBadText = !text || text.length > 100 || /[\u0000-\u001F\u007F]/.test(text);
                    const textFragment = hasBadText ? '' : textFragmentForXpath(text, 48);
                    const textPred = textFragment ? `contains(normalize-space(.),${quoteXpath(textFragment)})` : '';
                    let href = String(element.getAttribute?.('href') || '').trim();
                    if (/^javascript:/i.test(href) || href.length > 180 || /[?#]/.test(href)) href = '';
                    const hrefPred = href ? `@href=${quoteXpath(href)}` : '';
                    const scopes = findScopedAnchors(element, 6);
                    scopes.forEach(scope => {
                        if (classPred && textPred) add(`${scope.anchor}//${tag}[${classPred} and ${textPred}]`);
                        if (classPred && hrefPred) add(`${scope.anchor}//${tag}[${classPred} and ${hrefPred}]`);
                        if (textPred) add(`${scope.anchor}//${tag}[${textPred}]`);
                        if (classPred) add(`${scope.anchor}//${tag}[${classPred}]`);
                        if (hrefPred) add(`${scope.anchor}//${tag}[${hrefPred}]`);
                    });
                    const parent = element.parentElement;
                    if (parent) {
                        const parentTag = String(parent.tagName || '').toLowerCase();
                        const parentClass = stableClassTokens(parent)[0] || '';
                        if (parentTag && parentClass) {
                            const parentClassPred = `contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${parentClass} `)})`;
                            if (classPred && textPred) add(`//${parentTag}[${parentClassPred}]//${tag}[${classPred} and ${textPred}]`);
                            if (textPred) add(`//${parentTag}[${parentClassPred}]//${tag}[${textPred}]`);
                            if (classPred && hrefPred) add(`//${parentTag}[${parentClassPred}]//${tag}[${classPred} and ${hrefPred}]`);
                            if (hrefPred) add(`//${parentTag}[${parentClassPred}]//${tag}[${hrefPred}]`);
                        }
                    }
                    const ownAttrPreds = [];
                    ['placeholder', 'name', 'aria-label', 'title', 'data-testid', 'data-test-id', 'data-qa', 'data-cy', 'data-action'].forEach(attr => {
                        const value = String(element.getAttribute?.(attr) || '').trim();
                        if (value && value.length <= 80) ownAttrPreds.push(`@${attr}=${quoteXpath(value)}`);
                    });
                    const ownType = String(element.getAttribute?.('type') || '').trim();
                    if (ownType && ownType.length <= 40) ownAttrPreds.push(`@type=${quoteXpath(ownType)}`);
                    const uniqueClassScopes = [];
                    const genericClassScopes = [];
                    let ancestor = element.parentElement;
                    let ancestorDepth = 0;
                    while (ancestor && ancestorDepth < 8) {
                        const ancestorTag = String(ancestor.tagName || '').toLowerCase();
                        const ancestorClasses = stableClassTokens(ancestor);
                        const ancestorClass = ancestorClasses[0] || '';
                        if (ancestorTag && ancestorClass && ancestorTag !== 'body' && ancestorTag !== 'html') {
                            const rawAncestorClass = String(ancestor.getAttribute?.('class') || '').trim().replace(/\s+/g, ' ');
                            const classScope = ancestorClasses.length === 1 && rawAncestorClass === ancestorClass
                                ? `//${ancestorTag}[@class=${quoteXpath(ancestorClass)}]`
                                : `//${ancestorTag}[contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${ancestorClass} `)})]`;
                            if (isUniqueXpath(classScope)) uniqueClassScopes.push(classScope);
                            else genericClassScopes.push(classScope);
                        }
                        ancestor = ancestor.parentElement;
                        ancestorDepth += 1;
                    }
                    const findWrappingLabelText = el => {
                        const labelNode = el?.closest?.('label');
                        if (labelNode) {
                            const labelText = String(labelNode.innerText || labelNode.textContent || '').trim().replace(/\s+/g, ' ');
                            if (labelText && labelText.length <= 60) return labelText;
                        }
                        const elId = String(el?.id || '').trim();
                        if (elId) {
                            const match = Array.from(document.querySelectorAll('label[for]'))
                                .find(label => String(label.getAttribute('for') || '').trim() === elId);
                            if (match) {
                                const labelText = String(match.innerText || match.textContent || '').trim().replace(/\s+/g, ' ');
                                if (labelText && labelText.length <= 60) return labelText;
                            }
                        }
                        return '';
                    };
                    const labelText = findWrappingLabelText(element);
                    const addLabelContextCandidates = scopePrefix => {
                        if (!labelText) return;
                        const labelExpr = `${scopePrefix}//label[normalize-space(.)=${quoteXpath(labelText)}]`;
                        const direct = element.parentElement?.tagName?.toLowerCase() === 'label' ? '/' : '//';
                        if (results.length < 6) add(`${labelExpr}${direct}${tag}`);
                        if (results.length < 6) add(`${labelExpr}//${tag}`);
                        if (results.length < 6 && exactClassPred) add(`${labelExpr}//${tag}[${exactClassPred}]`);
                        if (results.length < 6 && ownAttrPreds.length) {
                            ownAttrPreds.forEach(attrPred => {
                                if (results.length < 6) add(`${labelExpr}//${tag}[${attrPred}]`);
                            });
                        }
                    };
                    addLabelContextCandidates('');
                    const orderedClassScopes = [...uniqueClassScopes, ...genericClassScopes];
                    orderedClassScopes.forEach(classScope => {
                        addLabelContextCandidates(classScope);
                        if (results.length < 6 && ownAttrPreds.length) {
                            ownAttrPreds.forEach(attrPred => {
                                if (results.length < 6) add(`${classScope}//${tag}[${attrPred}]`);
                                if (results.length < 6 && exactClassPred) add(`${classScope}//${tag}[${exactClassPred} and ${attrPred}]`);
                            });
                        }
                        if (exactClassPred) add(`${classScope}//${tag}[${exactClassPred}]`);
                        if (classPred) add(`${classScope}//${tag}[${classPred}]`);
                        if (exactClassPred && textPred) add(`${classScope}//${tag}[${exactClassPred} and ${textPred}]`);
                        if (classPred && textPred) add(`${classScope}//${tag}[${classPred} and ${textPred}]`);
                        if (textPred) add(`${classScope}//${tag}[${textPred}]`);
                        if (exactClassPred && hrefPred) add(`${classScope}//${tag}[${exactClassPred} and ${hrefPred}]`);
                        if (classPred && hrefPred) add(`${classScope}//${tag}[${classPred} and ${hrefPred}]`);
                        if (hrefPred) add(`${classScope}//${tag}[${hrefPred}]`);
                    });
                    if (hrefPred) add(`//${tag}[${hrefPred}]`);
                    return results;
                };

                const xpathNodeFor = xpath => {
                    try {
                        const result = document.evaluate(
                            xpath,
                            document,
                            null,
                            XPathResult.FIRST_ORDERED_NODE_TYPE,
                            null,
                        );
                        return result?.singleNodeValue || null;
                    } catch (_) {
                        return null;
                    }
                };

                const xpathResolvesTo = (xpath, element) => {
                    const node = xpathNodeFor(xpath);
                    return !!node && node === element;
                };

                const ancestorOrdinalForTag = (descendant, target) => {
                    let node = descendant?.parentElement || null;
                    let count = 0;
                    while (node) {
                        if (node.tagName === target.tagName) count += 1;
                        if (node === target) return count;
                        node = node.parentElement;
                    }
                    return 0;
                };

                const descendantAnchorXpaths = element => {
                    const results = [];
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return results;
                    const targetTag = String(element.tagName || '').toLowerCase();
                    if (!targetTag) return results;
                    const classTokens = stableClassTokens(element);
                    const classPred = classTokens.length
                        ? `contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${classTokens[0]} `)})`
                        : '';
                    const scopes = findScopedAnchors(element, 6);
                    const seen = new Set();
                    const add = value => {
                        const candidate = String(value || '').trim();
                        if (!candidate || seen.has(candidate) || candidate.length > 320) return;
                        seen.add(candidate);
                        if (xpathResolvesTo(candidate, element) && results.length < 8) results.push(candidate);
                    };
                    const addClimbCandidates = (anchorExpr, descendant) => {
                        if (!anchorExpr || !descendant) return;
                        const ordinal = ancestorOrdinalForTag(descendant, element);
                        if (classPred) {
                            add(`${anchorExpr}/ancestor::${targetTag}[${classPred}][1]`);
                        }
                        if (ordinal > 0) {
                            add(`${anchorExpr}/ancestor::${targetTag}[${ordinal}]`);
                        }
                    };
                    const descendants = Array.from(element.querySelectorAll?.('*') || [])
                        .filter(node => {
                            const tag = String(node.tagName || '').toLowerCase();
                            return !!tag && !['script', 'style', 'noscript', 'template'].includes(tag)
                                && !node.closest?.('[data-qa-spy-ui="1"]');
                        })
                        .sort((a, b) => (a.children?.length || 0) - (b.children?.length || 0))
                        .slice(0, 160);
                    const shortText = node => {
                        const raw = String(node.innerText || node.textContent || '').trim().replace(/\s+/g, ' ');
                        if (!raw || raw.length > 60) return '';
                        if (/^[\d\s.,:;%$€£+\-()/]+$/.test(raw)) return '';
                        return raw;
                    };
                    descendants.forEach(node => {
                        if (results.length >= 8) return;
                        const tag = String(node.tagName || '').toLowerCase();
                        const isLeaf = !node.children || node.children.length === 0;
                        const text = isLeaf ? shortText(node) : '';
                        if (text) {
                            const textAnchor = `//${tag}[normalize-space(.)=${quoteXpath(text)}]`;
                            if (xpathResolvesTo(textAnchor, node)) {
                                addClimbCandidates(textAnchor, node);
                            }
                            scopes.forEach(scope => {
                                if (xpathResolvesTo(`${scope.anchor}//${tag}[normalize-space(.)=${quoteXpath(text)}]`, node)) {
                                    addClimbCandidates(`${scope.anchor}//${tag}[normalize-space(.)=${quoteXpath(text)}]`, node);
                                    if (classPred) {
                                        add(`${scope.anchor}//${targetTag}[${classPred}][.//${tag}[normalize-space(.)=${quoteXpath(text)}]]`);
                                    }
                                }
                            });
                        }
                        const alt = String(node.getAttribute?.('alt') || '').trim();
                        if (alt && alt.length <= 100) {
                            const altAnchor = `//${tag}[@alt=${quoteXpath(alt)}]`;
                            if (xpathResolvesTo(altAnchor, node)) addClimbCandidates(altAnchor, node);
                        }
                        const title = String(node.getAttribute?.('title') || '').trim();
                        if (title && title.length <= 100) {
                            const titleAnchor = `//${tag}[@title=${quoteXpath(title)}]`;
                            if (xpathResolvesTo(titleAnchor, node)) addClimbCandidates(titleAnchor, node);
                        }
                        const aria = String(node.getAttribute?.('aria-label') || '').trim();
                        if (aria && aria.length <= 100) {
                            const ariaAnchor = `//${tag}[@aria-label=${quoteXpath(aria)}]`;
                            if (xpathResolvesTo(ariaAnchor, node)) addClimbCandidates(ariaAnchor, node);
                        }
                        const testId = String(node.getAttribute?.('data-testid') || '').trim();
                        if (testId && testId.length <= 100) {
                            const testAnchor = `//${tag}[@data-testid=${quoteXpath(testId)}]`;
                            if (xpathResolvesTo(testAnchor, node)) addClimbCandidates(testAnchor, node);
                        }
                        if (tag === 'a') {
                            let href = String(node.getAttribute('href') || '').trim();
                            if (/^javascript:/i.test(href) || href.length > 180 || /[?#]/.test(href)) href = '';
                            if (href) {
                                const hrefAnchor = `//a[@href=${quoteXpath(href)}]`;
                                if (xpathResolvesTo(hrefAnchor, node)) addClimbCandidates(hrefAnchor, node);
                            }
                        }
                    });
                    return results;
                };

                const buildScopedPositionalXpaths = element => {
                    const results = [];
                    const scopes = findScopedAnchors(element, 8);
                    scopes.forEach(scope => {
                        if (!scope.node || typeof scope.node.contains !== 'function' || !scope.node.contains(element)) return;
                        const segments = [];
                        let node = element;
                        while (node && node !== scope.node && node.nodeType === Node.ELEMENT_NODE && segments.length < 14) {
                            const tag = String(node.tagName || '').toLowerCase();
                            if (!tag) return;
                            let index = 1;
                            let sibling = node.previousElementSibling;
                            while (sibling) {
                                if (sibling.tagName === node.tagName) index += 1;
                                sibling = sibling.previousElementSibling;
                            }
                            segments.unshift(`${tag}[${index}]`);
                            node = node.parentElement;
                        }
                        if (!segments.length || node !== scope.node) return;
                        const candidate = `${scope.anchor}/${segments.join('/')}`;
                        if (xpathResolvesTo(candidate, element) && !results.includes(candidate)) {
                            results.push(candidate);
                        }
                    });
                    return results;
                };

                const buildLocators = element => {
                    if (typeof window.__qaSpyLiteAllLocators === 'function') {
                        try {
                            const result = window.__qaSpyLiteAllLocators(element, null);
                            const primary = result && result.bundle && result.bundle.primary;
                            if (primary && primary.selector) {
                                const paths = [String(primary.selector)];
                                const alternatives = Array.isArray(result.bundle.alternatives) ? result.bundle.alternatives : [];
                                alternatives.forEach(item => {
                                    const selector = String(item && item.selector || '').trim();
                                    if (selector && !paths.includes(selector)) paths.push(selector);
                                });
                                return paths;
                            }
                        } catch (_) {}
                    }
                    const rootNode = element?.getRootNode?.();
                    if (rootNode && rootNode.toString?.() === '[object ShadowRoot]') {
                        const semanticCss = buildSemanticCss(element);
                        if (semanticCss) return [`css=${semanticCss}`];
                        const textXpath = buildShadowTextXpath(element);
                        if (textXpath) return [textXpath];
                        const css = buildUniqueCss(element);
                        // findElement resolves shadow targets only for css=/id=/name=/xpath locators.
                        return css ? [`css=${css}`] : [];
                    }
                    const tag = String(element?.tagName || '').toLowerCase();
                    const preferredTag = tag || '*';
                    const wildcardTag = '*';
                    const uniqueLocators = [];
                    const fallbackLocators = [];
                    const seen = new Set();
                    const push = value => {
                        const candidate = String(value || '').trim();
                        if (!candidate || seen.has(candidate)) return;
                        seen.add(candidate);
                        if (isUniqueXpath(candidate)) uniqueLocators.push(candidate);
                        else fallbackLocators.push(candidate);
                    };
                    ['id', 'data-testid', 'name', 'aria-label', 'placeholder', 'title', 'role', 'value'].forEach(attr => {
                        const value = String(element.getAttribute?.(attr) || '').trim();
                        if (!value) return;
                        push(`//${wildcardTag}[@${attr}=${quoteXpath(value)}]`);
                        if (preferredTag !== wildcardTag) push(`//${preferredTag}[@${attr}=${quoteXpath(value)}]`);
                    });
                    const typeValue = String(element.getAttribute?.('type') || '').trim();
                    const nameValue = String(element.getAttribute?.('name') || '').trim();
                    if (typeValue && nameValue) {
                        push(`//*[@type=${quoteXpath(typeValue)} and @name=${quoteXpath(nameValue)}]`);
                        if (preferredTag !== wildcardTag) {
                            push(`//${preferredTag}[@type=${quoteXpath(typeValue)} and @name=${quoteXpath(nameValue)}]`);
                        }
                    }
                    const text = (element.innerText || element.textContent || '').trim().replace(/\s+/g, ' ');
                    const hasMojibakeGlyphs = /ÃŽâ€œÃƒÂ»|Ã¯Â¿Â½/.test(text);
                    const hasSymbolNoise = /[Ã¢â€“Â¸Ã¢â€“Â¾Ã¢â‚¬Â¢Ã¢â€”Â¦Ã¢â€”â€ Ã¢â€”â€¡Ã¢â€“Â Ã¢â€“Â¡Ã¢â€“Â²Ã¢â€“Â¼Ã¢â€”â‚¬Ã¢â€“Â¶]/.test(text);
                    const hasControlChars = /[\u0000-\u001F\u007F]/.test(text);
                    if (text && text.length <= 60 && !hasMojibakeGlyphs && !hasSymbolNoise && !hasControlChars) {
                        const tagTextXpath = `//${preferredTag}[normalize-space(.)=${quoteXpath(text)}]`;
                        push(tagTextXpath);
                        const tagTextStats = xpathMatchStats(tagTextXpath, element);
                        if (tagTextStats.count > 1 && tagTextStats.index > 0) {
                            push(`(${tagTextXpath})[${tagTextStats.index}]`);
                        }
                        push(`//*[normalize-space(.)=${quoteXpath(text)}]`);
                    }
                    buildScopedRelativeXpaths(element).forEach(push);
                    const classToken = String(element.getAttribute?.('class') || '')
                        .trim()
                        .split(/\s+/)
                        .filter(Boolean)
                        .find(token => token.length > 2) || '';
                    if (classToken) {
                        const classContains = `contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${classToken} `)})`;
                        push(`//*[${classContains}]`);
                        if (preferredTag !== wildcardTag) push(`//${preferredTag}[${classContains}]`);
                    }
                    if (text && text.length <= 80 && !hasMojibakeGlyphs && !hasSymbolNoise && !hasControlChars) {
                        push(`//*[contains(normalize-space(.),${quoteXpath(text)})]`);
                        push(`//${preferredTag}[contains(normalize-space(.),${quoteXpath(text)})]`);
                    }
                    const relative = buildRelativeFromAnchor(element);
                    if (relative) push(relative);
                    push(buildCss(element));
                    if (uniqueLocators.length === 0) {
                        descendantAnchorXpaths(element).forEach(push);
                        if (uniqueLocators.length === 0) {
                            buildScopedPositionalXpaths(element).forEach(push);
                        }
                    }
                    push(buildAbsoluteXpath(element));
                    return [...rankLiveLocators(uniqueLocators), ...rankLiveLocators(fallbackLocators)].slice(0, 10);
                };

                const menuLikeNode = node => {
                    let current = node;
                    for (let depth = 0; current && depth < 4; depth += 1) {
                        const role = String(current.getAttribute?.('role') || '').toLowerCase();
                        const className = String(current.className || '').toLowerCase();
                        if (/(^|\s)(menu|menuitem|menubar|dropdown|submenu|popover|flyout|drawer|offcanvas)(\s|$)/.test(role)
                            || /(menu|dropdown|submenu|popover|flyout|drawer|offcanvas|mega)/.test(className)) {
                            return true;
                        }
                        current = current.parentElement;
                    }
                    return false;
                };

                const isExposureTrigger = (trigger, target) => {
                    if (!trigger || !target || trigger === target || !trigger.isConnected || !target.isConnected) return false;
                    if (trigger.contains?.(target) || target.contains?.(trigger)) return false;
                    if ((trigger.querySelectorAll?.('a,button,[role="menuitem"]').length || 0) > 2) return false;
                    const controls = String(trigger.getAttribute?.('aria-controls') || '').trim();
                    if (controls) {
                        const ids = controls.split(/\s+/).filter(Boolean);
                        for (const id of ids) {
                            let controlled = null;
                            try { controlled = document.getElementById(id); } catch (_) { controlled = null; }
                            if (controlled && (controlled === target || controlled.contains?.(target) || target.contains?.(controlled))) {
                                return true;
                            }
                        }
                    }
                    const triggerId = String(trigger.id || '').trim();
                    if (triggerId) {
                        let current = target;
                        for (let depth = 0; current && depth < 16; depth += 1) {
                            const labelledby = String(current.getAttribute?.('aria-labelledby') || '').trim();
                            if (labelledby && labelledby.split(/\s+/).includes(triggerId)) return true;
                            current = current.parentElement;
                        }
                    }
                    const hasPopup = trigger.hasAttribute?.('aria-haspopup') || trigger.hasAttribute?.('aria-expanded');
                    if (hasPopup && menuLikeNode(target)) return true;
                    if (trigger.hasAttribute?.('aria-controls') && menuLikeNode(target)) return true;
                    let current = target.parentElement;
                    for (let depth = 0; current && depth < 16; depth += 1) {
                        const role = String(current.getAttribute?.('role') || '').toLowerCase();
                        const tag = String(current.tagName || '').toLowerCase();
                        const className = String(current.className || '').toLowerCase();
                        if (tag === 'li' || role === 'menuitem' || role === 'listitem'
                            || /(menu-item|menu_item|dropdown|submenu|nav-item)/.test(className)) {
                            if (current.contains?.(trigger)) {
                                return menuLikeNode(target) || hasPopup;
                            }
                        }
                        current = current.parentElement;
                    }
                    return false;
                };

                const nearestTriggerControl = node => {
                    let current = node;
                    for (let depth = 0; current && current.nodeType === Node.ELEMENT_NODE && depth < 4; depth += 1) {
                        if (current.matches?.('button, a[href], [role="button"], [aria-haspopup], [aria-controls], [aria-expanded]')) {
                            return current;
                        }
                        current = current.parentElement;
                    }
                    return node;
                };

                const rememberHover = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return;
                    const now = Date.now();
                    const trail = (Array.isArray(state.recentHovers) ? state.recentHovers : [])
                        .filter(entry => entry && entry.element && entry.element !== element && entry.element.isConnected
                            && now - Number(entry.at || 0) < 10000);
                    trail.push({ element, at: now });
                    state.recentHovers = trail.slice(-40);
                };

                const exposureLabelFor = element => {
                    const text = String(element?.innerText || element?.textContent || '').trim().replace(/\s+/g, ' ');
                    if (text && text.length <= 48) return text;
                    const aria = String(element?.getAttribute?.('aria-label') || '').trim();
                    if (aria) return aria.slice(0, 48);
                    const title = String(element?.getAttribute?.('title') || '').trim();
                    if (title) return title.slice(0, 48);
                    return String(element?.tagName || 'element').toLowerCase();
                };

                const buildExposureChain = element => {
                    if (!element) return [];
                    const chain = [];
                    const used = new Set();
                    const now = Date.now();
                    const fullTrail = (Array.isArray(state.recentHovers) ? state.recentHovers : [])
                        .filter(entry => entry && entry.element && entry.element.isConnected
                            && now - Number(entry.at || 0) < 10000);
                    const elementEntry = fullTrail.slice().reverse().find(entry => entry.element === element);
                    let cutoff = elementEntry ? Number(elementEntry.at || now) : now;
                    let currentNode = element;
                    for (let depth = 0; depth < 3; depth += 1) {
                        const trail = fullTrail.filter(entry => Number(entry.at || 0) < cutoff);
                        let trigger = null;
                        let triggerEntry = null;
                        for (let i = trail.length - 1; i >= 0; i -= 1) {
                            const rawCandidate = trail[i].element;
                            if (!rawCandidate || used.has(rawCandidate)) continue;
                            const candidate = nearestTriggerControl(rawCandidate);
                            if (used.has(candidate)) continue;
                            if (isExposureTrigger(candidate, currentNode)) {
                                trigger = candidate;
                                triggerEntry = trail[i];
                                break;
                            }
                        }
                        if (!trigger) break;
                        used.add(trigger);
                        const locator = buildLocators(trigger)[0] || '';
                        if (!locator) break;
                        chain.unshift({
                            kind: 'menuTrigger',
                            action: 'hover',
                            fallbackAction: 'click',
                            locator,
                            label: exposureLabelFor(trigger),
                            tag: String(trigger.tagName || '').toLowerCase(),
                        });
                        cutoff = Number(triggerEntry && triggerEntry.at || cutoff - 1);
                        currentNode = trigger;
                    }
                    if (chain.length === 0) {
                        let discovered = null;
                        let current = element;
                        for (let depth = 0; current && depth < 16 && !discovered; depth += 1) {
                            const labelledby = String(current.getAttribute?.('aria-labelledby') || '').trim();
                            if (labelledby) {
                                for (const id of labelledby.split(/\s+/).filter(Boolean)) {
                                    const node = document.getElementById(id);
                                    if (node && node !== element && !node.contains?.(element) && !element.contains?.(node)
                                        && node.matches?.('button, a, [role="button"], [aria-haspopup], [aria-controls], [aria-expanded]')) {
                                        discovered = node;
                                        break;
                                    }
                                }
                            }
                            const currentId = String(current.id || '').trim();
                            if (!discovered && currentId) {
                                const controls = Array.from(document.querySelectorAll('[aria-controls], [aria-owns]'))
                                    .filter(node => {
                                        if (!node || node === element || node.contains?.(element) || element.contains?.(node)) return false;
                                        const ids = `${node.getAttribute('aria-controls') || ''} ${node.getAttribute('aria-owns') || ''}`.split(/\s+/);
                                        return ids.includes(currentId);
                                    });
                                if (controls.length) discovered = controls[0];
                            }
                            if (!discovered) {
                                const role = String(current.getAttribute?.('role') || '').toLowerCase();
                                const tag = String(current.tagName || '').toLowerCase();
                                if (tag === 'li' || role === 'menuitem' || role === 'listitem') {
                                    const control = Array.from(current.querySelectorAll('button, a, [role="button"], [aria-haspopup], [aria-controls]'))
                                        .find(node => node !== element && !node.contains?.(element));
                                    if (control) discovered = control;
                                }
                            }
                            current = current.parentElement;
                        }
                        if (discovered) {
                            const locator = buildLocators(discovered)[0] || '';
                            if (locator) {
                                chain.push({
                                    kind: 'menuTrigger',
                                    action: 'hover',
                                    fallbackAction: 'click',
                                    locator,
                                    label: exposureLabelFor(discovered),
                                    tag: String(discovered.tagName || '').toLowerCase(),
                                });
                            }
                        }
                    }
                    return chain;
                };

                const formatTip = element => {
                    if (!element) return '';
                    if (currentDepth > 0) {
                        return 'Element is inside an iframe';
                    }
                    try {
                        const rootNode = element.getRootNode?.();
                        if (rootNode && rootNode.toString?.() === '[object ShadowRoot]') {
                            return 'Element is inside shadow DOM';
                        }
                    } catch (_) {}
                    return '';
                };

                const draw = (element, mode) => {
                    const rect = element.getBoundingClientRect();
                    const { overlay, tip } = ensureUi();
                    overlay.style.left = `${rect.left}px`;
                    overlay.style.top = `${rect.top}px`;
                    overlay.style.width = `${rect.width}px`;
                    overlay.style.height = `${rect.height}px`;
                    overlay.style.borderColor = mode === 'selected' ? '#ea580c' : '#f59e0b';
                    overlay.style.background = mode === 'selected' ? 'rgba(234, 88, 12, 0.24)' : 'rgba(245, 158, 11, 0.18)';
                    overlay.style.opacity = '1';
                    tip.textContent = `${mode === 'selected' ? 'Locked' : 'Hover'} Ã¢â‚¬Â¢ ${formatTip(element)}`;
                    tip.style.left = `${Math.max(8, rect.left)}px`;
                    tip.style.top = `${Math.max(8, rect.top - 34)}px`;
                    tip.style.opacity = '1';
                    const tipText = formatTip(element);
                    if (tipText) {
                        tip.textContent = tipText;
                    } else {
                        tip.textContent = '';
                        tip.style.opacity = '0';
                    }
                };

                const updatePayload = (element, mode) => {
                    if (mode === 'hover') rememberHover(element);
                    const paths = buildLocators(element);
                    const iframeChain = buildIframeChain();
                    const shadowChain = buildShadowChain(element);
                    const exposureChain = buildExposureChain(element);
                    const tag = String(element?.tagName || '').toLowerCase();
                    const isFrameTag = tag === 'iframe' || tag === 'frame';
                    let value = buildTraversalValue(iframeChain, shadowChain);
                    if (!value && isFrameTag) {
                        value = formatFrameSegment(buildSelectorDescriptor(element));
                    }
                    const firstLocator = paths[0] || '';
                    const locatorKind = /^(\/|\(.*\)|\.\.?\/)/.test(firstLocator) || /^xpath=/i.test(firstLocator)
                        ? 'xpath'
                        : 'css';
                    const payload = {
                        locator: paths[0] || '',
                        paths,
                        value,
                        locatorKind,
                        iframeChain,
                        shadowChain,
                        exposureChain,
                        tip: formatTip(element),
                        depth: currentDepth,
                        mode,
                        runId: Number(currentRunId || 0),
                        capturedAt: Date.now(),
                    };
                    if (mode === 'selected') {
                        state.selected = payload;
                        state.queue.push(payload);
                    } else {
                        state.hover = payload;
                    }
                };

                state.onMove = event => {
                    if (!state.active) return;
                    const element = resolveHoveredElement(event);
                    if (!element) {
                        state.hover = null;
                        state.lastTarget = null;
                        state.canCaptureClick = false;
                        state.canCaptureClickAt = 0;
                        publishLiveHover(null);
                        hideUi();
                        return;
                    }
                    if (state.lastTarget === element) return;
                    state.lastTarget = element;
                    state.canCaptureClick = true;
                    state.canCaptureClickAt = Date.now();
                    clearOtherAccessibleInspectorUi();
                    draw(element, 'hover');
                    updatePayload(element, 'hover');
                    publishLiveHover(state.hover);
                };

                state.onLeave = () => {
                    if (!state.active) return;
                    state.hover = null;
                    state.lastTarget = null;
                    state.canCaptureClick = false;
                    state.canCaptureClickAt = 0;
                    publishLiveHover(null);
                    hideUi();
                };

                state.onPointerDown = event => {
                    if (!state.active) return;
                    const element = resolveHoveredElement(event);
                    if (!element) return;
                    // Closed shadow roots retarget the event at the host for outside listeners; let
                    // the listener on the closed root capture the inner element instead.
                    const pathTarget = event?.composedPath?.()?.[0];
                    if (
                        pathTarget
                        && state.lastTarget
                        && pathTarget !== state.lastTarget
                        && state.lastTarget.isConnected
                        && state.lastTarget.getRootNode?.()?.host === pathTarget
                    ) {
                        return;
                    }
                    event.preventDefault();
                    event.stopPropagation();
                    event.stopImmediatePropagation();
                    blockNextClick();
                    state.lastTarget = element;
                    state.canCaptureClick = false;
                    state.canCaptureClickAt = 0;
                    updatePayload(element, 'selected');
                    if (state.selected?.locator) {
                        publishPendingSelection(state.selected);
                    }
                    publishLiveHover(null);
                    state.clickedAt = Date.now();
                    hideUi();
                    deactivateAncestorInspectors();
                    deactivateAccessibleInspectors();
                    deactivateLocal();
                };

                state.listenerRoots = collectListenerRoots();
                state.listenerRoots.forEach(root => {
                    try {
                        root.addEventListener('pointermove', state.onMove, true);
                        root.addEventListener('pointerleave', state.onLeave, true);
                        root.addEventListener('pointerdown', state.onPointerDown, true);
                    } catch (_) {}
                });

                window[KEY] = state;
        };

const injectAdvancedSpyHooksScript = function (currentDepth, currentIframeChain) {
                const KEY = '__qaAdvancedSpy';
                // Closed shadow support: keep refs of closed roots created after capture starts.
                try {
                    if (!window.__qaClosedShadowHookInstalled) {
                        window.__qaClosedShadowHookInstalled = true;
                        const closedRootRegistry = window.__qaClosedShadowRoots || (window.__qaClosedShadowRoots = new Map());
                        const originalAttachShadow = Element.prototype.attachShadow;
                        if (typeof originalAttachShadow === 'function') {
                            Element.prototype.attachShadow = function (init) {
                                const root = originalAttachShadow.call(this, init);
                                try {
                                    if (init && init.mode === 'closed' && root && root.host === this) {
                                        closedRootRegistry.set(this, root);
                                    }
                                } catch (_) {}
                                return root;
                            };
                        }
                    }
                } catch (_) {}
                const getRootWindow = () => {
                    let rootWindow = window;
                    while (true) {
                        let parentWindow = null;
                        try {
                            parentWindow = rootWindow.parent;
                        } catch (_) {
                            break;
                        }
                        if (!parentWindow || parentWindow === rootWindow) break;
                        rootWindow = parentWindow;
                    }
                    return rootWindow;
                };
                const state = window[KEY] || {};
                const overlayId = 'qa-advanced-spy-overlay';
                const tipId = 'qa-advanced-spy-tip';

                const removeClosedRootListeners = () => {
                    if (!Array.isArray(state.closedListenerRoots)) return;
                    state.closedListenerRoots.forEach(root => {
                        try {
                            if (state.onMove) root.removeEventListener('pointermove', state.onMove, true);
                            if (state.onLeave) root.removeEventListener('pointerleave', state.onLeave, true);
                            if (state.onPointerDown) root.removeEventListener('pointerdown', state.onPointerDown, true);
                            if (state.onClick) root.removeEventListener('click', state.onClick, true);
                        } catch (_) {}
                    });
                    state.closedListenerRoots = [];
                };

                const cleanup = () => {
                    state.active = false;
                    if (state.onMove) document.removeEventListener('pointermove', state.onMove, true);
                    if (state.onLeave) document.removeEventListener('pointerleave', state.onLeave, true);
                    if (state.onPointerDown) document.removeEventListener('pointerdown', state.onPointerDown, true);
                    if (state.onMessage) window.removeEventListener('message', state.onMessage, true);
                    removeClosedRootListeners();
                    document.getElementById(overlayId)?.remove();
                    document.getElementById(tipId)?.remove();
                };

                cleanup();

                state.active = true;
                state.depth = currentDepth;
                state.iframeChain = Array.isArray(currentIframeChain) ? currentIframeChain : [];
                state.selected = null;
                state.lastTarget = null;

                const quoteXpath = value => {
                    const text = String(value ?? '');
                    if (!text.includes("'")) return `'${text}'`;
                    if (!text.includes('"')) return `"${text}"`;
                    return `concat('${text.split("'").join(`', "'", '`)}')`;
                };

                const cssEscape = value =>
                    String(value ?? '').replace(/([ !"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');

                const ensureUi = () => {
                    let overlay = document.getElementById(overlayId);
                    if (!overlay) {
                        overlay = document.createElement('div');
                        overlay.id = overlayId;
                        overlay.setAttribute('data-qa-spy-ui', '1');
                        Object.assign(overlay.style, {
                            position: 'fixed',
                            left: '0',
                            top: '0',
                            width: '0',
                            height: '0',
                            border: '2px solid #f59e0b',
                            background: 'rgba(245, 158, 11, 0.18)',
                            boxShadow: '0 0 0 1px rgba(15,23,42,0.18)',
                            borderRadius: '3px',
                            pointerEvents: 'none',
                            zIndex: '2147483646',
                            opacity: '0',
                        });
                        document.documentElement.appendChild(overlay);
                    }
                    let tip = document.getElementById(tipId);
                    if (!tip) {
                        tip = document.createElement('div');
                        tip.id = tipId;
                        tip.setAttribute('data-qa-spy-ui', '1');
                        Object.assign(tip.style, {
                            position: 'fixed',
                            left: '0',
                            top: '0',
                            maxWidth: '420px',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            background: 'rgba(15, 23, 42, 0.96)',
                            color: '#f8fafc',
                            fontFamily: 'Consolas, Monaco, monospace',
                            fontSize: '11px',
                            lineHeight: '1.4',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            pointerEvents: 'none',
                            zIndex: '2147483647',
                            boxShadow: '0 8px 22px rgba(15,23,42,0.28)',
                            opacity: '0',
                        });
                        document.documentElement.appendChild(tip);
                    }
                    return { overlay, tip };
                };

                const hideUi = () => {
                    const { overlay, tip } = ensureUi();
                    overlay.style.opacity = '0';
                    overlay.style.width = '0px';
                    overlay.style.height = '0px';
                    tip.style.opacity = '0';
                    tip.textContent = '';
                };

                const deactivateLocal = () => {
                    state.active = false;
                    state.lastTarget = null;
                    if (state.onMove) document.removeEventListener('pointermove', state.onMove, true);
                    if (state.onLeave) document.removeEventListener('pointerleave', state.onLeave, true);
                    if (state.onPointerDown) document.removeEventListener('pointerdown', state.onPointerDown, true);
                    if (state.onClick) document.removeEventListener('click', state.onClick, true);
                    if (state.onMessage) window.removeEventListener('message', state.onMessage, true);
                    removeClosedRootListeners();
                    hideUi();
                };

                const clearInspectorUiInWindow = targetWindow => {
                    try {
                        const targetState = targetWindow.__qaAdvancedSpy;
                        if (targetState) {
                            targetState.lastTarget = null;
                        }
                        const targetOverlay = targetWindow.document.getElementById(overlayId);
                        const targetTip = targetWindow.document.getElementById(tipId);
                        if (targetOverlay) {
                            targetOverlay.style.opacity = '0';
                            targetOverlay.style.width = '0px';
                            targetOverlay.style.height = '0px';
                        }
                        if (targetTip) {
                            targetTip.style.opacity = '0';
                            targetTip.textContent = '';
                        }
                    } catch (_) {}
                };

                const deactivateInspectorInWindow = targetWindow => {
                    try {
                        const targetState = targetWindow.__qaAdvancedSpy;
                        if (targetState) {
                            targetState.active = false;
                            targetState.lastTarget = null;
                            if (targetState.onMove) targetWindow.document.removeEventListener('pointermove', targetState.onMove, true);
                            if (targetState.onLeave) targetWindow.document.removeEventListener('pointerleave', targetState.onLeave, true);
                            if (targetState.onPointerDown) targetWindow.document.removeEventListener('pointerdown', targetState.onPointerDown, true);
                            if (targetState.onClick) targetWindow.document.removeEventListener('click', targetState.onClick, true);
                            if (targetState.onMessage) targetWindow.removeEventListener('message', targetState.onMessage, true);
                        }
                        clearInspectorUiInWindow(targetWindow);
                    } catch (_) {}
                };

                const visitAccessibleWindows = (startWindow, visitor, visited = new Set()) => {
                    if (!startWindow || visited.has(startWindow)) return;
                    visited.add(startWindow);
                    visitor(startWindow);
                    try {
                        const frameNodes = Array.from(startWindow.document?.querySelectorAll?.('iframe, frame') || []);
                        frameNodes.forEach(frame => {
                            try {
                                if (frame.contentWindow) {
                                    visitAccessibleWindows(frame.contentWindow, visitor, visited);
                                }
                            } catch (_) {}
                        });
                    } catch (_) {}
                };

                const getStopToken = () => {
                    try {
                        return Number(getRootWindow().__qaAdvancedSpyStopToken || 0);
                    } catch (_) {
                        return 0;
                    }
                };

                state.stopToken = getStopToken();

                const hasStopSignal = () => getStopToken() !== Number(state.stopToken || 0);

                const clearOtherAccessibleInspectorUi = () => {
                    const rootWindow = getRootWindow();
                    visitAccessibleWindows(rootWindow, targetWindow => {
                        if (targetWindow === window) return;
                        clearInspectorUiInWindow(targetWindow);
                    });
                };

                const deactivateAccessibleInspectors = () => {
                    const rootWindow = getRootWindow();
                    visitAccessibleWindows(rootWindow, deactivateInspectorInWindow);
                };

                const deactivateAncestorInspectors = () => {
                    let currentWindow = window;
                    while (currentWindow) {
                        deactivateInspectorInWindow(currentWindow);
                        let parentWindow = null;
                        try {
                            parentWindow = currentWindow.parent;
                        } catch (_) {
                            break;
                        }
                        if (!parentWindow || parentWindow === currentWindow) {
                            break;
                        }
                        currentWindow = parentWindow;
                    }
                };

                const publishStopSignal = () => {
                    const nextToken = getStopToken() + 1;
                    const rootWindow = getRootWindow();
                    try {
                        rootWindow.__qaAdvancedSpyStopToken = nextToken;
                    } catch (_) {}
                    visitAccessibleWindows(rootWindow, targetWindow => {
                        try {
                            targetWindow.__qaAdvancedSpyStopToken = nextToken;
                        } catch (_) {}
                    });
                    let currentWindow = window;
                    while (currentWindow) {
                        try {
                            currentWindow.__qaAdvancedSpyStopToken = nextToken;
                        } catch (_) {}
                        let parentWindow = null;
                        try {
                            parentWindow = currentWindow.parent;
                        } catch (_) {
                            break;
                        }
                        if (!parentWindow || parentWindow === currentWindow) {
                            break;
                        }
                        currentWindow = parentWindow;
                    }
                    state.stopToken = nextToken;
                };

                const relayToParent = message => {
                    try {
                        if (window.parent && window.parent !== window) {
                            window.parent.postMessage(message, '*');
                        }
                    } catch (_) {}
                };

                state.onMessage = event => {
                    const data = event?.data;
                    if (!data || data.__qaAdvancedSpyBridge !== true) return;
                    if (data.kind === 'pending') {
                        window.__qaAdvancedSpyPending = data.payload?.contract ? data.payload : null;
                    }
                    relayToParent(data);
                };
                window.addEventListener('message', state.onMessage, true);

                const publishPendingSelection = payload => {
                    if (!payload?.contract) return;
                    window.__qaAdvancedSpyPending = payload;
                    let currentWindow = window;
                    while (currentWindow) {
                        try {
                            currentWindow.__qaAdvancedSpyPending = payload;
                        } catch (_) {}
                        let parentWindow = null;
                        try {
                            parentWindow = currentWindow.parent;
                        } catch (_) {
                            break;
                        }
                        if (!parentWindow || parentWindow === currentWindow) {
                            break;
                        }
                        currentWindow = parentWindow;
                    }
                    relayToParent({
                        __qaAdvancedSpyBridge: true,
                        kind: 'pending',
                        payload,
                    });
                };

                const isIgnored = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return true;
                    if (element.closest?.('[data-qa-spy-ui="1"]')) return true;
                    const tag = String(element.tagName || '').toLowerCase();
                    return ['html', 'body', 'iframe', 'frame'].includes(tag);
                };

                const isOversizedContainer = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return false;
                    const tag = String(element.tagName || '').toLowerCase();
                    if (!['div', 'section', 'main', 'article', 'form'].includes(tag)) return false;
                    const id = String(element.id || '').toLowerCase();
                    const name = String(element.getAttribute?.('name') || '').toLowerCase();
                    const dataTestId = String(element.getAttribute?.('data-testid') || '').toLowerCase();
                    const ariaLabel = String(element.getAttribute?.('aria-label') || '').toLowerCase();
                    const keepBecauseNamed =
                        (id && !['content', 'container', 'wrapper', 'main', 'root', 'app', 'page'].includes(id)) ||
                        (name && !['content', 'container', 'wrapper', 'main', 'root', 'app', 'page'].includes(name)) ||
                        !!dataTestId ||
                        !!ariaLabel;
                    if (keepBecauseNamed) return false;
                    const rect = element.getBoundingClientRect?.();
                    if (!rect) return false;
                    const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 0;
                    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
                    if (!viewportWidth || !viewportHeight) return false;
                    const widthRatio = rect.width / viewportWidth;
                    const heightRatio = rect.height / viewportHeight;
                    const isGenericShell = ['content', 'container', 'wrapper', 'main', 'root', 'app', 'page'].includes(id)
                        || ['content', 'container', 'wrapper', 'main', 'root', 'app', 'page'].includes(name);
                    if (isGenericShell && (widthRatio > 0.45 || heightRatio > 0.45)) {
                        return true;
                    }
                    return widthRatio > 0.75 && heightRatio > 0.55;
                };

                const isValidSpyTarget = element => !isIgnored(element) && !isOversizedContainer(element);

                const resolveHoveredElement = event => {
                    const candidates = [];
                    const pushCandidate = element => {
                        if (!element || element.nodeType !== Node.ELEMENT_NODE) return;
                        if (candidates.includes(element)) return;
                        candidates.push(element);
                    };

                    // The event path starts at the real target; event.target is retargeted to the
                    // shadow host once the event crosses a shadow boundary.
                    const eventPathTarget = event?.composedPath?.()?.[0];
                    if (eventPathTarget?.nodeType === Node.ELEMENT_NODE) {
                        pushCandidate(eventPathTarget);
                    }

                    try {
                        const path = Array.isArray(event?.composedPath?.()) ? event.composedPath() : [];
                        path.forEach(node => {
                            if (node?.nodeType === Node.ELEMENT_NODE) pushCandidate(node);
                        });
                    } catch (_) {}

                    const eventTarget = event?.target && event.target.nodeType === Node.ELEMENT_NODE ? event.target : null;
                    pushCandidate(eventTarget);

                    try {
                        const pointTargets = Array.from(document.elementsFromPoint(event.clientX, event.clientY) || []);
                        pointTargets.forEach(pushCandidate);
                    } catch (_) {
                        pushCandidate(document.elementFromPoint(event.clientX, event.clientY));
                    }

                    return candidates.find(isValidSpyTarget) || null;
                };

                const getShadowHosts = element => {
                    const hosts = [];
                    try {
                        let root = element.getRootNode?.();
                        while (root && root.host) {
                            hosts.unshift(root.host);
                            root = root.host.getRootNode?.();
                        }
                    } catch (_) {}
                    return hosts;
                };

                const buildCss = element => {
                    if (element.id) return `#${cssEscape(element.id)}`;
                    const parts = [];
                    let node = element;
                    while (node && node.nodeType === Node.ELEMENT_NODE && parts.length < 5) {
                        let part = node.tagName.toLowerCase();
                        const dataTestId = node.getAttribute?.('data-testid');
                        const ariaLabel = node.getAttribute?.('aria-label');
                        if (dataTestId) {
                            part += `[data-testid="${cssEscape(dataTestId)}"]`;
                            parts.unshift(part);
                            break;
                        }
                        if (ariaLabel) {
                            part += `[aria-label="${cssEscape(ariaLabel)}"]`;
                            parts.unshift(part);
                            break;
                        }
                        if (node.getAttribute('name')) {
                            part += `[name="${cssEscape(node.getAttribute('name'))}"]`;
                            parts.unshift(part);
                            break;
                        }
                        const classes = Array.from(node.classList || []).filter(Boolean).slice(0, 2);
                        if (classes.length) {
                            part += `.${classes.map(cssEscape).join('.')}`;
                        }
                        parts.unshift(part);
                        node = node.parentElement;
                    }
                    return parts.join(' > ');
                };

                // Shadow selectors must resolve to exactly one element: repeated components
                // with no stable attributes fall back to :nth-of-type within the current root.
                const buildUniqueCss = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return '';
                    const rootNode = element.getRootNode?.();
                    const scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
                    const isUnique = selector => {
                        try {
                            const matches = Array.from(scope.querySelectorAll(selector));
                            return matches.length === 1 && matches[0] === element;
                        } catch (_) {
                            return false;
                        }
                    };
                    const escapeAttr = value => String(value ?? '').replace(/["\\]/g, '\\$&');
                    const isVolatileId = id => {
                        const text = String(id || '').trim();
                        if (!text) return true;
                        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) return true;
                        if (/^[0-9a-f]{10,}$/i.test(text)) return true;
                        return /^\d{6,}$/.test(text);
                    };
                    const tag = String(element.tagName || '').toLowerCase();
                    if (!tag) return '';
                    for (const attr of ['data-test-id', 'data-testid', 'slot', 'aria-label', 'name', 'placeholder', 'title', 'role']) {
                        const value = String(element.getAttribute?.(attr) || '').trim();
                        if (!value) continue;
                        const candidate = `${tag}[${attr}="${escapeAttr(value)}"]`;
                        if (isUnique(candidate)) return candidate;
                    }
                    const id = String(element.id || '').trim();
                    if (id && !isVolatileId(id)) {
                        const candidate = `#${cssEscape(id)}`;
                        if (isUnique(candidate)) return candidate;
                    }
                    const nthOfType = node => {
                        let index = 1;
                        let sibling = node.previousElementSibling;
                        while (sibling) {
                            if (sibling.tagName === node.tagName) index += 1;
                            sibling = sibling.previousElementSibling;
                        }
                        return index;
                    };
                    const segmentFor = node => {
                        let segment = String(node.tagName || '').toLowerCase();
                        const classes = Array.from(node.classList || []).filter(Boolean).slice(0, 2);
                        if (classes.length) segment += `.${classes.map(cssEscape).join('.')}`;
                        if (node.parentElement) {
                            const sameTagSiblings = Array.from(node.parentElement.children).filter(sibling => sibling.tagName === node.tagName).length;
                            if (sameTagSiblings > 1) segment += `:nth-of-type(${nthOfType(node)})`;
                        }
                        return segment;
                    };
                    const parts = [];
                    let node = element;
                    while (node && node.nodeType === Node.ELEMENT_NODE && parts.length < 12) {
                        parts.unshift(segmentFor(node));
                        const candidate = parts.join(' > ');
                        if (isUnique(candidate)) return candidate;
                        node = node.parentElement;
                    }
                    return parts.join(' > ');
                };

                // Attribute-based shadow selector only (no structural fallback).
                const buildSemanticCss = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return '';
                    const rootNode = element.getRootNode?.();
                    const scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
                    const isUnique = selector => {
                        try {
                            const matches = Array.from(scope.querySelectorAll(selector));
                            return matches.length === 1 && matches[0] === element;
                        } catch (_) {
                            return false;
                        }
                    };
                    const escapeAttr = value => String(value ?? '').replace(/["\\]/g, '\\$&');
                    const isVolatileId = id => {
                        const text = String(id || '').trim();
                        if (!text) return true;
                        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) return true;
                        if (/^[0-9a-f]{10,}$/i.test(text)) return true;
                        return /^\d{6,}$/.test(text);
                    };
                    const tag = String(element.tagName || '').toLowerCase();
                    if (!tag) return '';
                    for (const attr of ['data-test-id', 'data-testid', 'slot', 'aria-label', 'name', 'placeholder', 'title', 'role']) {
                        const value = String(element.getAttribute?.(attr) || '').trim();
                        if (!value) continue;
                        const candidate = `${tag}[${attr}="${escapeAttr(value)}"]`;
                        if (isUnique(candidate)) return candidate;
                    }
                    const id = String(element.id || '').trim();
                    if (id && !isVolatileId(id)) {
                        const candidate = `#${cssEscape(id)}`;
                        if (isUnique(candidate)) return candidate;
                    }
                    return '';
                };

                // Shadow roots scope XPath: evaluating against the shadow root keeps readable
                // text locators like //arc-text[normalize-space(.)='Click me'].
                const buildShadowTextXpath = element => {
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return '';
                    const rootNode = element.getRootNode?.();
                    if (!rootNode || rootNode.toString?.() !== '[object ShadowRoot]') return '';
                    if (element.children && element.children.length > 0) return '';
                    const text = String(element.innerText || element.textContent || '').trim().replace(/\s+/g, ' ');
                    if (!text || text.length > 80) return '';
                    if (/^[\d\s.,:;%$€£+\-()/]+$/.test(text)) return '';
                    const tag = String(element.tagName || '').toLowerCase();
                    if (!tag) return '';
                    const xpath = `//${tag}[normalize-space(.)=${quoteXpath(text)}]`;
                    try {
                        const doc = rootNode.ownerDocument || document;
                        const result = doc.evaluate(`count(${xpath})`, element, null, XPathResult.NUMBER_TYPE, null);
                        if (Number(result?.numberValue || 0) !== 1) return '';
                    } catch (_) {
                        return '';
                    }
                    return xpath;
                };

                const evaluateXpathCount = xpath => {
                    try {
                        const result = document.evaluate(
                            `count(${xpath})`,
                            document,
                            null,
                            XPathResult.NUMBER_TYPE,
                            null,
                        );
                        return Number(result?.numberValue || 0);
                    } catch (_) {
                        return 0;
                    }
                };

                const isUniqueXpath = xpath => evaluateXpathCount(xpath) === 1;

                const xpathMatchStatsAdvanced = (xpath, element) => {
                    try {
                        const result = document.evaluate(
                            xpath,
                            document,
                            null,
                            XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
                            null,
                        );
                        let index = 0;
                        for (let i = 0; i < result.snapshotLength; i += 1) {
                            if (result.snapshotItem(i) === element) {
                                index = i + 1;
                                break;
                            }
                        }
                        return { count: result.snapshotLength, index };
                    } catch (_) {
                        return { count: 0, index: 0 };
                    }
                };

                const scoreLiveLocatorAdvanced = selector => {
                    const value = String(selector || '');
                    const lower = value.toLowerCase();
                    const count = evaluateXpathCount(value);
                    let score = 0;
                    if (count === 1) score += 45;
                    else if (count > 1) score += 8;
                    const positional = /^\(.+\)\[\d+\]$/i.test(value.trim())
                        || /^\/html(\[|\/|$)/i.test(value)
                        || /^\/[a-z0-9_-]+\[\d+\]\//i.test(value)
                        || /\/[a-z*][\w*-]*\[\d+\](?:\/|$)/i.test(value);
                    let dynamicPenalty = 0;
                    if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(value)) dynamicPenalty += 18;
                    if (/:r[0-9a-z]+:/i.test(value)) dynamicPenalty += 18;
                    if (/\b(?:css|sc|emotion|styled|svelte|jsx)-[a-z0-9_-]{3,}\b/i.test(value)) dynamicPenalty += 12;
                    if (/\b[a-z][a-z0-9_-]*-\d{5,}\b/i.test(value)) dynamicPenalty += 6;
                    if (/\b\d{6,}\b/.test(value)) dynamicPenalty += 8;
                    const dynamic = dynamicPenalty > 0 || /dynamic|hashed|volatile/i.test(value);
                    if (count === 1 && !positional && !dynamic) score += 30;
                    else if (count > 1) score += 15;
                    if (/data-(?:testid|test-id|test|qa|cy|automation-id|action)\b/.test(lower)) score += 20;
                    else if (/\[@id=|^\s*#/.test(lower)) score += 18;
                    else if (/(?:\[@|\b)(?:name|aria-label|placeholder|title|alt|for|formcontrolname|role)=/.test(lower)) score += 14;
                    else score += 6;
                    if (positional) score -= 25;
                    if (dynamic) score -= 12;
                    score -= dynamicPenalty;
                    if (count > 1) score -= 15;
                    if (value.length > 72) score -= Math.min(4, Math.ceil((value.length - 72) / 40));
                    return Math.max(0, Math.min(100, Math.round(score)));
                };

                const rankLiveLocatorsAdvanced = list => {
                    const upper = Array.isArray(list) ? list : [];
                    const cache = new Map();
                    const scoreOf = value => {
                        if (!cache.has(value)) cache.set(value, scoreLiveLocatorAdvanced(value));
                        return cache.get(value);
                    };
                    return upper.slice().sort((a, b) => {
                        const diff = scoreOf(b) - scoreOf(a);
                        if (diff) return diff;
                        return String(a).length - String(b).length;
                    });
                };

                const textFragmentForScopedXpath = (text, maxLength = 48) => {
                    const clean = String(text || '').trim().replace(/\s+/g, ' ');
                    if (!clean) return '';
                    if (clean.length <= maxLength) return clean;
                    const sliced = clean.slice(0, maxLength);
                    const lastSpace = sliced.lastIndexOf(' ');
                    return (lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced).trim();
                };

                const stableScopedClassTokens = element => Array.from(element?.classList || [])
                    .map(token => String(token || '').trim())
                    .filter(token => token.length > 2 && !/^(ng-|css-|sc-|jsx-|is-|has-)/i.test(token));

                const findScopedAnchors = (element, maxDepth = 6) => {
                    const anchors = [];
                    const seen = new Set();
                    let current = element?.parentElement;
                    let depth = 0;
                    while (current && depth < maxDepth) {
                        const tag = String(current.tagName || '').toLowerCase();
                        const id = String(current.id || '').trim();
                        const testIdAttr = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-action']
                            .find(attr => String(current.getAttribute?.(attr) || '').trim());
                        const testId = testIdAttr ? String(current.getAttribute?.(testIdAttr) || '').trim() : '';
                        const name = String(current.getAttribute?.('name') || '').trim();
                        const ariaLabel = String(current.getAttribute?.('aria-label') || '').trim();
                        let anchor = '';
                        if (id) anchor = `//*[@id=${quoteXpath(id)}]`;
                        else if (testId) anchor = `//*[@${testIdAttr}=${quoteXpath(testId)}]`;
                        else if (ariaLabel) anchor = `//*[@aria-label=${quoteXpath(ariaLabel)}]`;
                        else if (name && tag !== 'body') anchor = `//${tag || '*'}[@name=${quoteXpath(name)}]`;
                        if (anchor && !seen.has(anchor) && isUniqueXpath(anchor)) {
                            anchors.push({ anchor, tag, depth, node: current });
                            seen.add(anchor);
                        }
                        current = current.parentElement;
                        depth += 1;
                    }
                    return anchors;
                };

                const buildScopedRelativeXpaths = element => {
                    const results = [];
                    const seen = new Set();
                    const add = value => {
                        const candidate = String(value || '').trim();
                        if (!candidate || seen.has(candidate)) return;
                        seen.add(candidate);
                        if (isUniqueXpath(candidate)) results.push(candidate);
                    };
                    const tag = String(element?.tagName || '').toLowerCase();
                    if (!tag) return results;
                    const classTokens = stableScopedClassTokens(element);
                    const firstClass = classTokens[0] || '';
                    const classPred = firstClass
                        ? `contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${firstClass} `)})`
                        : '';
                    const rawClass = String(element.getAttribute?.('class') || '').trim().replace(/\s+/g, ' ');
                    const rawClassTokens = rawClass ? rawClass.split(' ') : [];
                    const exactClassPred = rawClassTokens.length > 0 && rawClassTokens.length === classTokens.length
                        ? `@class=${quoteXpath(rawClass)}`
                        : '';
                    const text = (element.innerText || element.textContent || '').trim().replace(/\s+/g, ' ');
                    const hasBadText = !text || text.length > 100 || /[\u0000-\u001F\u007F]/.test(text);
                    const textFragment = hasBadText ? '' : textFragmentForScopedXpath(text, 48);
                    const textPred = textFragment ? `contains(normalize-space(.),${quoteXpath(textFragment)})` : '';
                    let href = String(element.getAttribute?.('href') || '').trim();
                    if (/^javascript:/i.test(href) || href.length > 180 || /[?#]/.test(href)) href = '';
                    const hrefPred = href ? `@href=${quoteXpath(href)}` : '';
                    findScopedAnchors(element, 6).forEach(scope => {
                        if (classPred && textPred) add(`${scope.anchor}//${tag}[${classPred} and ${textPred}]`);
                        if (classPred && hrefPred) add(`${scope.anchor}//${tag}[${classPred} and ${hrefPred}]`);
                        if (textPred) add(`${scope.anchor}//${tag}[${textPred}]`);
                        if (classPred) add(`${scope.anchor}//${tag}[${classPred}]`);
                        if (hrefPred) add(`${scope.anchor}//${tag}[${hrefPred}]`);
                    });
                    const parent = element.parentElement;
                    if (parent) {
                        const parentTag = String(parent.tagName || '').toLowerCase();
                        const parentClass = stableScopedClassTokens(parent)[0] || '';
                        if (parentTag && parentClass) {
                            const parentClassPred = `contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${parentClass} `)})`;
                            if (classPred && textPred) add(`//${parentTag}[${parentClassPred}]//${tag}[${classPred} and ${textPred}]`);
                            if (textPred) add(`//${parentTag}[${parentClassPred}]//${tag}[${textPred}]`);
                            if (classPred && hrefPred) add(`//${parentTag}[${parentClassPred}]//${tag}[${classPred} and ${hrefPred}]`);
                            if (hrefPred) add(`//${parentTag}[${parentClassPred}]//${tag}[${hrefPred}]`);
                        }
                    }
                    const ownAttrPreds = [];
                    ['placeholder', 'name', 'aria-label', 'title', 'data-testid', 'data-test-id', 'data-qa', 'data-cy', 'data-action'].forEach(attr => {
                        const value = String(element.getAttribute?.(attr) || '').trim();
                        if (value && value.length <= 80) ownAttrPreds.push(`@${attr}=${quoteXpath(value)}`);
                    });
                    const ownType = String(element.getAttribute?.('type') || '').trim();
                    if (ownType && ownType.length <= 40) ownAttrPreds.push(`@type=${quoteXpath(ownType)}`);
                    const uniqueClassScopes = [];
                    const genericClassScopes = [];
                    let ancestor = element.parentElement;
                    let ancestorDepth = 0;
                    while (ancestor && ancestorDepth < 8) {
                        const ancestorTag = String(ancestor.tagName || '').toLowerCase();
                        const ancestorClasses = stableScopedClassTokens(ancestor);
                        const ancestorClass = ancestorClasses[0] || '';
                        if (ancestorTag && ancestorClass && ancestorTag !== 'body' && ancestorTag !== 'html') {
                            const rawAncestorClass = String(ancestor.getAttribute?.('class') || '').trim().replace(/\s+/g, ' ');
                            const classScope = ancestorClasses.length === 1 && rawAncestorClass === ancestorClass
                                ? `//${ancestorTag}[@class=${quoteXpath(ancestorClass)}]`
                                : `//${ancestorTag}[contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${ancestorClass} `)})]`;
                            if (isUniqueXpath(classScope)) uniqueClassScopes.push(classScope);
                            else genericClassScopes.push(classScope);
                        }
                        ancestor = ancestor.parentElement;
                        ancestorDepth += 1;
                    }
                    const findWrappingLabelText = el => {
                        const labelNode = el?.closest?.('label');
                        if (labelNode) {
                            const labelText = String(labelNode.innerText || labelNode.textContent || '').trim().replace(/\s+/g, ' ');
                            if (labelText && labelText.length <= 60) return labelText;
                        }
                        const elId = String(el?.id || '').trim();
                        if (elId) {
                            const match = Array.from(document.querySelectorAll('label[for]'))
                                .find(label => String(label.getAttribute('for') || '').trim() === elId);
                            if (match) {
                                const labelText = String(match.innerText || match.textContent || '').trim().replace(/\s+/g, ' ');
                                if (labelText && labelText.length <= 60) return labelText;
                            }
                        }
                        return '';
                    };
                    const labelText = findWrappingLabelText(element);
                    const addLabelContextCandidates = scopePrefix => {
                        if (!labelText) return;
                        const labelExpr = `${scopePrefix}//label[normalize-space(.)=${quoteXpath(labelText)}]`;
                        const direct = element.parentElement?.tagName?.toLowerCase() === 'label' ? '/' : '//';
                        if (results.length < 6) add(`${labelExpr}${direct}${tag}`);
                        if (results.length < 6) add(`${labelExpr}//${tag}`);
                        if (results.length < 6 && exactClassPred) add(`${labelExpr}//${tag}[${exactClassPred}]`);
                        if (results.length < 6 && ownAttrPreds.length) {
                            ownAttrPreds.forEach(attrPred => {
                                if (results.length < 6) add(`${labelExpr}//${tag}[${attrPred}]`);
                            });
                        }
                    };
                    addLabelContextCandidates('');
                    const orderedClassScopes = [...uniqueClassScopes, ...genericClassScopes];
                    orderedClassScopes.forEach(classScope => {
                        addLabelContextCandidates(classScope);
                        if (results.length < 6 && ownAttrPreds.length) {
                            ownAttrPreds.forEach(attrPred => {
                                if (results.length < 6) add(`${classScope}//${tag}[${attrPred}]`);
                                if (results.length < 6 && exactClassPred) add(`${classScope}//${tag}[${exactClassPred} and ${attrPred}]`);
                            });
                        }
                        if (exactClassPred) add(`${classScope}//${tag}[${exactClassPred}]`);
                        if (classPred) add(`${classScope}//${tag}[${classPred}]`);
                        if (exactClassPred && textPred) add(`${classScope}//${tag}[${exactClassPred} and ${textPred}]`);
                        if (classPred && textPred) add(`${classScope}//${tag}[${classPred} and ${textPred}]`);
                        if (textPred) add(`${classScope}//${tag}[${textPred}]`);
                        if (exactClassPred && hrefPred) add(`${classScope}//${tag}[${exactClassPred} and ${hrefPred}]`);
                        if (classPred && hrefPred) add(`${classScope}//${tag}[${classPred} and ${hrefPred}]`);
                        if (hrefPred) add(`${classScope}//${tag}[${hrefPred}]`);
                    });
                    if (hrefPred) add(`//${tag}[${hrefPred}]`);
                    return results;
                };

                const xpathMatchesElementAdvanced = (xpath, element) => {
                    try {
                        const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
                        return !!result?.singleNodeValue && result.singleNodeValue === element;
                    } catch (_) {
                        return false;
                    }
                };

                const ancestorOrdinalAdvanced = (descendant, target) => {
                    let node = descendant?.parentElement || null;
                    let count = 0;
                    while (node) {
                        if (node.tagName === target.tagName) count += 1;
                        if (node === target) return count;
                        node = node.parentElement;
                    }
                    return 0;
                };

                const descendantAnchorXpathsAdvanced = element => {
                    const results = [];
                    if (!element || element.nodeType !== Node.ELEMENT_NODE) return results;
                    const targetTag = String(element.tagName || '').toLowerCase();
                    if (!targetTag) return results;
                    const classTokens = stableScopedClassTokens(element);
                    const classPred = classTokens.length
                        ? `contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${classTokens[0]} `)})`
                        : '';
                    const scopes = findScopedAnchors(element, 6);
                    const seen = new Set();
                    const add = value => {
                        const candidate = String(value || '').trim();
                        if (!candidate || seen.has(candidate) || candidate.length > 320 || results.length >= 8) return;
                        seen.add(candidate);
                        if (xpathMatchesElementAdvanced(candidate, element)) results.push(candidate);
                    };
                    const climb = (anchorExpr, descendant) => {
                        const ordinal = ancestorOrdinalAdvanced(descendant, element);
                        if (classPred) add(`${anchorExpr}/ancestor::${targetTag}[${classPred}][1]`);
                        if (ordinal > 0) add(`${anchorExpr}/ancestor::${targetTag}[${ordinal}]`);
                    };
                    const descendants = Array.from(element.querySelectorAll?.('*') || [])
                        .filter(node => {
                            const tag = String(node.tagName || '').toLowerCase();
                            return !!tag && !['script', 'style', 'noscript', 'template'].includes(tag)
                                && !node.closest?.('[data-qa-spy-ui="1"]');
                        })
                        .sort((a, b) => (a.children?.length || 0) - (b.children?.length || 0))
                        .slice(0, 160);
                    descendants.forEach(node => {
                        if (results.length >= 8) return;
                        const tag = String(node.tagName || '').toLowerCase();
                        const isLeaf = !node.children || node.children.length === 0;
                        const text = isLeaf ? String(node.innerText || node.textContent || '').trim().replace(/\s+/g, ' ') : '';
                        if (text && text.length <= 60 && !/^[\d\s.,:;%$€£+\-()/]+$/.test(text)) {
                            const anchor = `//${tag}[normalize-space(.)=${quoteXpath(text)}]`;
                            if (xpathMatchesElementAdvanced(anchor, node)) climb(anchor, node);
                            scopes.forEach(scope => {
                                const scoped = `${scope.anchor}//${tag}[normalize-space(.)=${quoteXpath(text)}]`;
                                if (xpathMatchesElementAdvanced(scoped, node)) {
                                    climb(scoped, node);
                                    if (classPred) add(`${scope.anchor}//${targetTag}[${classPred}][.//${tag}[normalize-space(.)=${quoteXpath(text)}]]`);
                                }
                            });
                        }
                        const attrs = [['alt', 'alt'], ['title', 'title'], ['aria-label', 'aria-label'], ['data-testid', 'data-testid']];
                        attrs.forEach(([attr, label]) => {
                            const attrValue = String(node.getAttribute?.(attr) || '').trim();
                            if (!attrValue || attrValue.length > 100) return;
                            const anchor = `//${tag}[@${label}=${quoteXpath(attrValue)}]`;
                            if (xpathMatchesElementAdvanced(anchor, node)) climb(anchor, node);
                        });
                        if (tag === 'a') {
                            let href = String(node.getAttribute('href') || '').trim();
                            if (/^javascript:/i.test(href) || href.length > 180 || /[?#]/.test(href)) href = '';
                            if (href) {
                                const anchor = `//a[@href=${quoteXpath(href)}]`;
                                if (xpathMatchesElementAdvanced(anchor, node)) climb(anchor, node);
                            }
                        }
                    });
                    return results;
                };

                const scopedPositionalXpathsAdvanced = element => {
                    const results = [];
                    findScopedAnchors(element, 8).forEach(scope => {
                        if (!scope.node || typeof scope.node.contains !== 'function' || !scope.node.contains(element)) return;
                        const segments = [];
                        let node = element;
                        while (node && node !== scope.node && node.nodeType === Node.ELEMENT_NODE && segments.length < 14) {
                            const tag = String(node.tagName || '').toLowerCase();
                            if (!tag) return;
                            let index = 1;
                            let sibling = node.previousElementSibling;
                            while (sibling) {
                                if (sibling.tagName === node.tagName) index += 1;
                                sibling = sibling.previousElementSibling;
                            }
                            segments.unshift(`${tag}[${index}]`);
                            node = node.parentElement;
                        }
                        if (!segments.length || node !== scope.node) return;
                        const candidate = `${scope.anchor}/${segments.join('/')}`;
                        if (xpathMatchesElementAdvanced(candidate, element) && !results.includes(candidate)) results.push(candidate);
                    });
                    return results;
                };

                const buildXpath = element => {
                    const rootNode = element.getRootNode?.();
                    if (rootNode && rootNode.toString?.() === '[object ShadowRoot]') {
                        return '';
                    }
                    const tag = String(element?.tagName || '').toLowerCase() || '*';
                    const candidates = [];
                    const seen = new Set();
                    const push = value => {
                        const candidate = String(value || '').trim();
                        if (!candidate || seen.has(candidate)) return;
                        seen.add(candidate);
                        candidates.push(candidate);
                    };
                    const attributes = ['id', 'data-testid', 'name', 'aria-label', 'placeholder', 'title', 'role', 'value'];
                    for (const attr of attributes) {
                        const value = String(element.getAttribute?.(attr) || '').trim();
                        if (value) {
                            push(`//*[@${attr}=${quoteXpath(value)}]`);
                            push(`//${tag}[@${attr}=${quoteXpath(value)}]`);
                        }
                    }
                    const typeValue = String(element.getAttribute?.('type') || '').trim();
                    const nameValue = String(element.getAttribute?.('name') || '').trim();
                    if (typeValue && nameValue) {
                        push(`//*[@type=${quoteXpath(typeValue)} and @name=${quoteXpath(nameValue)}]`);
                        push(`//${tag}[@type=${quoteXpath(typeValue)} and @name=${quoteXpath(nameValue)}]`);
                    }
                    const text = (element.innerText || element.textContent || '').trim().replace(/\s+/g, ' ');
                    const hasMojibakeGlyphs = /ÃŽâ€œÃƒÂ»|Ã¯Â¿Â½/.test(text);
                    const hasSymbolNoise = /[Ã¢â€“Â¸Ã¢â€“Â¾Ã¢â‚¬Â¢Ã¢â€”Â¦Ã¢â€”â€ Ã¢â€”â€¡Ã¢â€“Â Ã¢â€“Â¡Ã¢â€“Â²Ã¢â€“Â¼Ã¢â€”â‚¬Ã¢â€“Â¶]/.test(text);
                    const hasControlChars = /[\u0000-\u001F\u007F]/.test(text);
                    if (text && text.length <= 60 && !hasMojibakeGlyphs && !hasSymbolNoise && !hasControlChars) {
                        const tagTextXpath = `//${tag}[normalize-space(.)=${quoteXpath(text)}]`;
                        push(tagTextXpath);
                        const tagTextStats = xpathMatchStatsAdvanced(tagTextXpath, element);
                        if (tagTextStats.count > 1 && tagTextStats.index > 0) {
                            push(`(${tagTextXpath})[${tagTextStats.index}]`);
                        }
                        push(`//*[normalize-space(.)=${quoteXpath(text)}]`);
                    }
                    buildScopedRelativeXpaths(element).forEach(push);
                    const classToken = String(element.getAttribute?.('class') || '')
                        .trim()
                        .split(/\s+/)
                        .filter(Boolean)
                        .find(token => token.length > 2) || '';
                    if (classToken) {
                        const classContains = `contains(concat(' ', normalize-space(@class), ' '), ${quoteXpath(` ${classToken} `)})`;
                        push(`//*[${classContains}]`);
                        push(`//${tag}[${classContains}]`);
                    }
                    if (text && text.length <= 80 && !hasMojibakeGlyphs && !hasSymbolNoise && !hasControlChars) {
                        push(`//*[contains(normalize-space(.),${quoteXpath(text)})]`);
                        push(`//${tag}[contains(normalize-space(.),${quoteXpath(text)})]`);
                    }
                    const parts = [];
                    let node = element;
                    while (node && node.nodeType === Node.ELEMENT_NODE) {
                        let index = 1;
                        let sibling = node.previousElementSibling;
                        while (sibling) {
                            if (sibling.tagName === node.tagName) index += 1;
                            sibling = sibling.previousElementSibling;
                        }
                        parts.unshift(`${node.tagName.toLowerCase()}[${index}]`);
                        node = node.parentElement;
                    }
                    if (!candidates.some(isUniqueXpath)) {
                        descendantAnchorXpathsAdvanced(element).forEach(push);
                        if (!candidates.some(isUniqueXpath)) {
                            scopedPositionalXpathsAdvanced(element).forEach(push);
                        }
                    }
                    push(`/${parts.join('/')}`);
                    const rankedCandidates = rankLiveLocatorsAdvanced(candidates);
                    const unique = rankedCandidates.find(isUniqueXpath);
                    return unique || rankedCandidates[0] || '';
                };

                const buildIndexedXpath = element => {
                    const rootNode = element.getRootNode?.();
                    if (rootNode && rootNode.toString?.() === '[object ShadowRoot]') {
                        return '';
                    }
                    const parts = [];
                    let node = element;
                    while (node && node.nodeType === Node.ELEMENT_NODE) {
                        const tagName = node.tagName.toLowerCase();
                        if (tagName === 'html' || tagName === 'body') {
                            node = node.parentElement;
                            continue;
                        }
                        let index = 1;
                        let sibling = node.previousElementSibling;
                        while (sibling) {
                            if (sibling.tagName === node.tagName) index += 1;
                            sibling = sibling.previousElementSibling;
                        }
                        parts.unshift(`${tagName}[${index}]`);
                        node = node.parentElement;
                    }
                    return parts.length ? `//${parts.join('/')}` : '';
                };

                const formatContext = element => {
                    const parts = [];
                    if (currentDepth > 0) {
                        parts.push(currentDepth > 1 ? `nested-iframe-depth:${currentDepth}` : 'iframe');
                    }
                    const shadowHosts = getShadowHosts(element);
                    if (shadowHosts.length) {
                        parts.push(`shadow-dom:${shadowHosts.length}`);
                    }
                    return parts.join(' | ') || 'regular-dom';
                };

                const buildTraversal = element => {
                    const parts = [];
                    if (currentDepth > 0) {
                        parts.push(currentDepth > 1 ? `iframe-depth:${currentDepth}` : 'iframe');
                    }
                    const shadowHosts = getShadowHosts(element);
                    shadowHosts.forEach(host => {
                        const hostCss = buildUniqueCss(host);
                        if (hostCss) parts.push(`shadow(host=css=${hostCss})`);
                    });
                    return parts.join(' -> ');
                };

                const buildIframeChain = () => {
                    if (!Array.isArray(state.iframeChain)) return [];
                    const seen = new Set();
                    return state.iframeChain.filter(item => {
                        const key = `${item?.kind || ''}::${item?.selector || ''}`;
                        if (!item?.selector || seen.has(key)) return false;
                        seen.add(key);
                        return true;
                    });
                };

                const buildShadowChain = element => {
                    const chain = [];
                    const hosts = getShadowHosts(element);
                    hosts.forEach((host, index) => {
                        const hostCss = buildUniqueCss(host);
                        if (!hostCss) return;
                        chain.push({
                            label: `Shadow Host ${index + 1}`,
                            kind: 'css',
                            selector: hostCss,
                        });
                    });
                    return chain;
                };

                const buildShadowPath = element => {
                    const chain = buildShadowChain(element);
                    if (chain.length === 0) return '';
                    return chain.map(item => item.selector).join(' >> ');
                };

                const buildSelectors = (element, css, xpath, preferXpath = false) => {
                    const selectors = [];
                    const rootNode = element?.getRootNode?.();
                    const inShadowRoot = !!rootNode && rootNode.toString?.() === '[object ShadowRoot]';
                    const push = (label, value, kind) => {
                        if (!value || selectors.some(entry => entry.value === value)) return;
                        selectors.push({ label, value, kind });
                    };
                    // Shadow targets need the css= prefix so findElement resolves them inside
                    // window.__qaCurrentShadowRoot.
                    const cssSelector = inShadowRoot && css ? `css=${css}` : css;
                    if (preferXpath) {
                        push('Rel XPath', xpath, 'xpath');
                        push('Rel cssSelector', cssSelector, 'css');
                    } else {
                        push('Rel cssSelector', cssSelector, 'css');
                        push('Rel XPath', xpath, 'xpath');
                    }
                    push('index XPath', buildIndexedXpath(element), 'xpath');
                    const tag = String(element?.tagName || '').toLowerCase() || '*';
                    ['id', 'data-testid', 'name', 'aria-label', 'placeholder', 'title'].forEach(attr => {
                        const value = String(element.getAttribute?.(attr) || '').trim();
                        if (!value) return;
                        push(`Attr XPath (${attr})`, `//${tag}[@${attr}=${quoteXpath(value)}]`, 'xpath');
                    });
                    return selectors;
                };

                const buildElementDetails = element => {
                    const text = (element.innerText || element.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 140);
                    const attrs = ['id', 'name', 'data-testid', 'aria-label', 'role']
                        .map(attr => {
                            const value = element.getAttribute?.(attr);
                            return value ? `${attr}=${value}` : null;
                        })
                        .filter(Boolean);
                    return [
                        `tag=${String(element.tagName || '').toLowerCase()}`,
                        text ? `text=${text}` : '',
                        attrs.length ? `attrs=${attrs.join(', ')}` : '',
                    ].filter(Boolean).join(' | ');
                };

                const formatTip = element => {
                    const shadowHosts = getShadowHosts(element);
                    if (currentDepth > 0) return 'Element is inside an iframe';
                    if (shadowHosts.length) return 'Element is inside shadow DOM';
                    return '';
                };

                const draw = element => {
                    const rect = element.getBoundingClientRect();
                    const { overlay, tip } = ensureUi();
                    overlay.style.left = `${rect.left}px`;
                    overlay.style.top = `${rect.top}px`;
                    overlay.style.width = `${rect.width}px`;
                    overlay.style.height = `${rect.height}px`;
                    overlay.style.borderColor = '#f59e0b';
                    overlay.style.background = 'rgba(245, 158, 11, 0.18)';
                    overlay.style.opacity = '1';
                    const tipText = formatTip(element);
                    if (tipText) {
                        tip.textContent = tipText;
                        tip.style.left = `${Math.max(8, rect.left)}px`;
                        tip.style.top = `${Math.max(8, rect.top - 34)}px`;
                        tip.style.opacity = '1';
                    } else {
                        tip.textContent = '';
                        tip.style.opacity = '0';
                    }
                };

                const buildPayload = element => {
                    const rootNode = element?.getRootNode?.();
                    const inShadowRoot = !!rootNode && rootNode.toString?.() === '[object ShadowRoot]';
                    const semanticCss = inShadowRoot ? buildSemanticCss(element) : '';
                    const shadowTextXpath = inShadowRoot ? buildShadowTextXpath(element) : '';
                    const css = inShadowRoot ? (semanticCss || buildUniqueCss(element)) : buildCss(element);
                    const xpath = inShadowRoot ? shadowTextXpath : buildXpath(element);
                    const traversal = buildTraversal(element);
                    const iframeChain = buildIframeChain();
                    const shadowChain = buildShadowChain(element);
                    const shadowPath = buildShadowPath(element);
                    const selectors = buildSelectors(element, css, xpath, inShadowRoot && !semanticCss && !!shadowTextXpath);
                    const notes = [];
                    if (currentDepth > 0) notes.push('iframe traversal required');
                    if (!xpath) notes.push('xpath omitted for shadow DOM content');
                    return {
                        source: 'click',
                        contract: {
                            traversal,
                            selectors,
                            iframeChain,
                            shadowChain,
                            shadowPath,
                            css,
                            xpath,
                            context: formatContext(element),
                            elementDetails: buildElementDetails(element),
                            notes,
                        },
                    };
                };

                state.onMove = event => {
                    if (!state.active) return;
                    if (hasStopSignal()) {
                        deactivateLocal();
                        return;
                    }
                    const element = resolveHoveredElement(event);
                    if (!element) {
                        state.lastTarget = null;
                        clearOtherAccessibleInspectorUi();
                        hideUi();
                        return;
                    }
                    if (state.lastTarget === element) return;
                    state.lastTarget = element;
                    clearOtherAccessibleInspectorUi();
                    draw(element);
                };

                state.onLeave = () => {
                    if (!state.active) return;
                    if (hasStopSignal()) {
                        deactivateLocal();
                        return;
                    }
                    state.lastTarget = null;
                    hideUi();
                };

                state.onPointerDown = event => {
                    if (!state.active) return;
                    if (hasStopSignal()) {
                        deactivateLocal();
                        return;
                    }
                    const pathTarget = event?.composedPath?.()?.[0];
                    // Closed shadow roots retarget events to the host for outside listeners. Wait
                    // for the listener on the closed root so the inner element is captured.
                    if (
                        pathTarget
                        && state.lastTarget
                        && pathTarget !== state.lastTarget
                        && state.lastTarget.isConnected
                        && state.lastTarget.getRootNode?.()?.host === pathTarget
                    ) {
                        return;
                    }
                    const element = resolveHoveredElement(event);
                    if (!element) return;
                    event.preventDefault();
                    event.stopPropagation();
                    event.stopImmediatePropagation();
                    const payload = buildPayload(element);
                    state.selected = payload;
                    publishStopSignal();
                    publishPendingSelection(payload);
                    hideUi();
                    deactivateAncestorInspectors();
                    deactivateAccessibleInspectors();
                    deactivateLocal();
                };

                state.onClick = event => {
                    if (!state.active && !hasStopSignal()) return;
                    event.preventDefault();
                    event.stopPropagation();
                    event.stopImmediatePropagation();
                };

                document.addEventListener('pointermove', state.onMove, true);
                document.addEventListener('pointerleave', state.onLeave, true);
                document.addEventListener('pointerdown', state.onPointerDown, true);
                document.addEventListener('click', state.onClick, true);
                state.closedListenerRoots = [];
                try {
                    const closedRoots = window.__qaClosedShadowRoots;
                    if (closedRoots && typeof closedRoots.forEach === 'function') {
                        closedRoots.forEach(root => {
                            try {
                                root.addEventListener('pointermove', state.onMove, true);
                                root.addEventListener('pointerleave', state.onLeave, true);
                                root.addEventListener('pointerdown', state.onPointerDown, true);
                                root.addEventListener('click', state.onClick, true);
                                state.closedListenerRoots.push(root);
                            } catch (_) {}
                        });
                    }
                } catch (_) {}
            };

module.exports = {
    injectXPathRecorderHooksScript,
    injectAdvancedSpyHooksScript,
};


