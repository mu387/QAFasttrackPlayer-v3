/* QA FastTrack Interaction Recorder — replay executor (MAIN world, window.__qaReplay).
 * Runs a recorded step with runner-parity before_step / after_step helpers,
 * iframe + shadow context traversal and main web keywords inside the active tab.
 */
(function () {
    var REPLAY_ENGINE_VERSION = '1.1.0';
    if (window.__qaReplayLoaded && window.__qaReplay && window.__qaReplay.version === REPLAY_ENGINE_VERSION) return;
    window.__qaReplayLoaded = true;

    var FRAME_CHANNEL = 'qa-replay-frame-descriptor';
    var DEFAULT_TIMEOUT = 10000;
    var POLL_MS = 150;

    var state = {
        frameInfo: null,
    };

    // Inputs like type=email/number do not expose a text selection API; remember a select-all
    // request so the next type replaces the value like V3's trusted Ctrl+A.
    var pendingFullSelection = new WeakMap();
    var FULL_SELECTION_TTL_MS = 10000;

    // ---------- generic helpers ----------

    function cssEscape(value) {
        return String(value == null ? '' : value).replace(/([ !"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
    }

    function attrEscape(value) {
        return String(value == null ? '' : value).replace(/["\\]/g, '\\$&');
    }

    function quoteXpath(value) {
        var text = String(value == null ? '' : value);
        if (text.indexOf("'") < 0) return "'" + text + "'";
        if (text.indexOf('"') < 0) return '"' + text + '"';
        return "concat('" + text.split("'").join("', \"'\", '") + "')";
    }

    function normalizeName(value) {
        return String(value == null ? '' : value).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    }

    function normalizeText(value) {
        return String(value == null ? '' : value).trim().replace(/\s+/g, ' ');
    }

    function sleep(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    function isElement(node) {
        return !!node && node.nodeType === 1;
    }

    function tagOf(el) {
        return String(el && el.tagName || '').toLowerCase();
    }

    function splitTopLevelSegments(rawValue, delimiter) {
        var value = String(rawValue == null ? '' : rawValue);
        var segments = [];
        var current = '';
        var quote = '';
        var bracketDepth = 0;
        var parenDepth = 0;
        var braceDepth = 0;

        for (var index = 0; index < value.length; index += 1) {
            var char = value[index];
            var next = value.slice(index, index + delimiter.length);

            if (quote) {
                current += char;
                if (char === quote && value[index - 1] !== '\\') quote = '';
                continue;
            }

            if (char === '"' || char === "'") {
                quote = char;
                current += char;
                continue;
            }

            if (char === '[') bracketDepth += 1;
            if (char === ']') bracketDepth = Math.max(0, bracketDepth - 1);
            if (char === '(') parenDepth += 1;
            if (char === ')') parenDepth = Math.max(0, parenDepth - 1);
            if (char === '{') braceDepth += 1;
            if (char === '}') braceDepth = Math.max(0, braceDepth - 1);

            if (delimiter.length > 0 && next === delimiter && bracketDepth === 0 && parenDepth === 0 && braceDepth === 0) {
                segments.push(current.trim());
                current = '';
                index += delimiter.length - 1;
                continue;
            }

            current += char;
        }

        segments.push(current.trim());
        return segments.filter(Boolean);
    }

    function splitHelperValueParts(rawValue) {
        return splitTopLevelSegments(rawValue, '>>');
    }

    function parseNamedHelperValue(rawValue) {
        var entries = [];
        splitHelperValueParts(rawValue).forEach(function (part) {
            var separatorIndex = part.indexOf('=');
            if (separatorIndex <= 0) {
                entries.push({ key: '', value: part });
                return;
            }
            entries.push({
                key: part.slice(0, separatorIndex).trim().toLowerCase(),
                value: part.slice(separatorIndex + 1).trim(),
            });
        });
        return entries;
    }

    function parseHelperToken(raw) {
        if (raw && typeof raw === 'object') {
            var objectName = raw.name || (raw.keyword && raw.keyword.name) || raw.keyword || raw.keywordName || '';
            return { name: String(objectName || '').trim(), value: String(raw.value == null ? '' : raw.value).trim() };
        }
        var text = String(raw == null ? '' : raw).trim();
        if (!text) return null;
        var equalsIndex = text.indexOf('=');
        if (equalsIndex <= 0) return { name: text.replace(/^:+/, '').trim(), value: '' };
        var name = text.slice(0, equalsIndex).replace(/^:+/, '').trim();
        var valueStart = equalsIndex + 1;
        if (text[valueStart] === ':') valueStart += 1;
        return { name: name, value: text.slice(valueStart).trim() };
    }

    function parseHelperList(rawList) {
        var entries = [];
        if (Array.isArray(rawList)) entries = rawList.slice();
        else if (typeof rawList === 'string' && rawList.trim()) entries = splitTopLevelSegments(rawList, ';');
        var tokens = [];
        entries.forEach(function (entry) {
            var parsed = parseHelperToken(entry);
            if (parsed && parsed.name) tokens.push(parsed);
        });
        return tokens;
    }

    // ---------- frame chain sync ----------

    function rootFor(node) {
        try {
            var root = node && node.getRootNode && node.getRootNode();
            if (root && typeof root.querySelectorAll === 'function') return root;
        } catch (_) {}
        return document;
    }

    function uniqueInRoot(selector, element) {
        try {
            var root = rootFor(element);
            var matches = Array.prototype.slice.call(root.querySelectorAll(selector));
            return matches.length === 1 && matches[0] === element;
        } catch (_) {
            return false;
        }
    }

    function cssSelectorFor(element) {
        if (!isElement(element)) return '';
        var tag = tagOf(element);
        if (!tag) return '';
        var id = String(element.id || '').trim();
        if (id) return '#' + cssEscape(id);
        var attrs = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'name', 'aria-label', 'title'];
        for (var i = 0; i < attrs.length; i += 1) {
            var attr = attrs[i];
            var value = String(element.getAttribute && element.getAttribute(attr) || '').trim();
            if (!value) continue;
            var candidate = tag + '[' + attr + '="' + attrEscape(value) + '"]';
            if (uniqueInRoot(candidate, element)) return candidate;
        }
        var classList = Array.prototype.slice.call(element.classList || []).slice(0, 2);
        var base = tag + classList.map(function (cls) { return '.' + cssEscape(cls); }).join('');
        if (classList.length && uniqueInRoot(base, element)) return base;
        var parts = [];
        var node = element;
        while (node && node.nodeType === 1 && parts.length < 10) {
            var part = tagOf(node);
            var classes = Array.prototype.slice.call(node.classList || []).slice(0, 2);
            if (classes.length) part += '.' + classes.map(cssEscape).join('.');
            if (node.parentElement) {
                var sameTag = Array.prototype.filter.call(node.parentElement.children || [], function (sibling) {
                    return sibling.tagName === node.tagName;
                });
                if (sameTag.length > 1) part += ':nth-of-type(' + (sameTag.indexOf(node) + 1) + ')';
            }
            parts.unshift(part);
            var path = parts.join(' > ');
            if (uniqueInRoot(path, element)) return path;
            node = node.parentElement;
        }
        return parts.join(' > ');
    }

    function getShadowHosts(element) {
        var hosts = [];
        var current = element;
        while (current) {
            var root = null;
            try { root = current.getRootNode && current.getRootNode(); } catch (_) { root = null; }
            var host = root && root.host;
            if (!host || host === current) break;
            hosts.unshift(host);
            current = host;
        }
        return hosts;
    }

    function frameDescriptor(frameElement) {
        var id = String(frameElement.id || '').trim();
        var name = String(frameElement.getAttribute ? (frameElement.getAttribute('name') || '') : '').trim();
        var css = cssSelectorFor(frameElement) || '';
        var kind = 'css';
        var selector = css;
        if (id) {
            kind = 'xpath';
            selector = '//*[@id=' + quoteXpath(id) + ']';
        } else if (name) {
            kind = 'xpath';
            selector = '//*[@name=' + quoteXpath(name) + ']';
        }
        return {
            label: id || name || css || 'iframe',
            kind: kind,
            selector: selector,
            cssSelector: css,
            id: id,
            name: name,
            shadowHosts: getShadowHosts(frameElement).map(function (host) { return cssSelectorFor(host); }).filter(Boolean),
        };
    }

    function collectFrameElements(scope, out, depthLevel) {
        var list = out || [];
        var target = scope || document;
        if ((depthLevel || 0) > 5) return list;
        try {
            Array.prototype.forEach.call(target.querySelectorAll('iframe, frame'), function (frameEl) {
                if (list.indexOf(frameEl) < 0) list.push(frameEl);
            });
        } catch (_) {}
        try {
            Array.prototype.forEach.call(target.querySelectorAll('*'), function (el) {
                var shadow = null;
                try { shadow = el.shadowRoot; } catch (_) { shadow = null; }
                if (shadow) collectFrameElements(shadow, list, (depthLevel || 0) + 1);
            });
        } catch (_) {}
        return list;
    }

    function broadcastFrameDescriptors() {
        if (window !== window.top) {
            var chain = (state.frameInfo && Array.isArray(state.frameInfo.chain)) ? state.frameInfo.chain : [];
            collectFrameElements(document).forEach(function (frameEl) {
                var childWindow = null;
                try { childWindow = frameEl.contentWindow; } catch (_) { childWindow = null; }
                if (!childWindow) return;
                try {
                    childWindow.postMessage({
                        __qaReplayFrame: true,
                        channel: FRAME_CHANNEL,
                        iframeChain: chain.concat([frameDescriptor(frameEl)]),
                    }, '*');
                } catch (_) {}
            });
            return;
        }
        collectFrameElements(document).forEach(function (frameEl) {
            var childWindow = null;
            try { childWindow = frameEl.contentWindow; } catch (_) { childWindow = null; }
            if (!childWindow) return;
            try {
                childWindow.postMessage({
                    __qaReplayFrame: true,
                    channel: FRAME_CHANNEL,
                    iframeChain: [frameDescriptor(frameEl)],
                }, '*');
            } catch (_) {}
        });
    }

    window.addEventListener('message', function (event) {
        var data = event && event.data;
        if (!data || data.__qaReplayFrame !== true || data.channel !== FRAME_CHANNEL) return;
        if (window === window.top) return;
        var incoming = Array.isArray(data.iframeChain) ? data.iframeChain : [];
        state.frameInfo = { depth: incoming.length, chain: incoming };
        broadcastFrameDescriptors();
    });

    function syncFrameInfo() {
        if (window === window.top) {
            state.frameInfo = { depth: 0, chain: [] };
            broadcastFrameDescriptors();
        }
        return { ok: true };
    }

    function currentFrameInfo() {
        if (window === window.top) return { depth: 0, chain: [] };
        return state.frameInfo || null;
    }

    async function waitForFrameInfo(timeoutMs) {
        if (window === window.top) return { depth: 0, chain: [] };
        var deadline = Date.now() + (Number(timeoutMs) || 1200);
        for (;;) {
            if (state.frameInfo) return state.frameInfo;
            if (Date.now() >= deadline) return null;
            await sleep(40);
        }
    }

    // ---------- selector + context matching ----------

    function selectorMatchesDescriptor(rawToken, desc) {
        var token = String(rawToken == null ? '' : rawToken).trim();
        if (!token) return false;
        var d = desc || {};
        var candidates = [];
        var add = function (value) {
            var text = String(value == null ? '' : value).trim();
            if (text && candidates.indexOf(text) < 0) candidates.push(text);
        };
        add(d.selector);
        add(d.cssSelector);
        add(d.xpath);
        var id = String(d.id || '').trim();
        if (id) {
            add('//*[@id=' + quoteXpath(id) + ']');
            add('//*[@id="' + id + '"]');
            add("//*[@id='" + id + "']");
            add('#' + cssEscape(id));
            add('css=#' + cssEscape(id));
            add('id=' + id);
        }
        var name = String(d.name || '').trim();
        if (name) {
            add('//*[@name=' + quoteXpath(name) + ']');
            add('//*[@name="' + name + '"]');
            add("//*[@name='" + name + "']");
            add('name=' + name);
        }
        var variants = [token];
        if (/^css=/i.test(token)) variants.push(token.slice(4).trim());
        else variants.push('css=' + token);
        if (/^id=/i.test(token)) variants.push('#' + token.slice(3).trim());
        if (/^name=/i.test(token)) variants.push('//*[@name="' + token.slice(5).trim() + '"]');
        var idXpath = token.match(/^\/\/\*\[@id=(['"])(.*?)\1\]$/);
        if (idXpath) {
            variants.push('#' + idXpath[2]);
            variants.push('css=#' + idXpath[2]);
            variants.push('id=' + idXpath[2]);
        }
        var nameXpath = token.match(/^\/\/\*\[@name=(['"])(.*?)\1\]$/);
        if (nameXpath) {
            variants.push('name=' + nameXpath[2]);
            variants.push('css=[name="' + nameXpath[2] + '"]');
        }
        for (var i = 0; i < variants.length; i += 1) {
            if (candidates.indexOf(variants[i]) >= 0) return true;
        }
        return false;
    }

    function shadowHostMatches(rawToken, hostSelector) {
        var token = String(rawToken == null ? '' : rawToken).trim().replace(/^(css|id|name|xpath)=/i, '').trim();
        var host = String(hostSelector == null ? '' : hostSelector).trim();
        if (!token || !host) return false;
        return token === host;
    }

    function parseSwitchToDomValue(rawValue) {
        var raw = String(rawValue == null ? '' : rawValue).trim();
        if (!raw) return { reset: false, frameSelection: false, frameParts: [], traversal: [] };
        if (raw.toLowerCase() === 'default') return { reset: true, frameSelection: false, frameParts: [], traversal: [] };
        var parts = raw.split('->').map(function (part) { return part.trim(); }).filter(Boolean);
        var lastIframeIndex = -1;
        for (var i = 0; i < parts.length; i += 1) {
            if (/^iframe($|\()/i.test(parts[i]) || /^iframe-depth:/i.test(parts[i])) lastIframeIndex = i;
        }
        if (lastIframeIndex < 0) return { reset: false, frameSelection: false, frameParts: [], traversal: parts };
        return {
            reset: false,
            frameSelection: true,
            frameParts: parts.slice(0, lastIframeIndex + 1),
            traversal: parts.slice(lastIframeIndex + 1),
        };
    }

    function deriveFramePlan(beforeTokens) {
        var stages = [];
        var inFrameTokens = [];
        beforeTokens.forEach(function (token) {
            var name = normalizeName(token.name);
            if (name === 'switchtoiframe') {
                var value = String(token.value || '').trim();
                if (!value || value.toLowerCase() === 'default') {
                    stages = [];
                    inFrameTokens.push({ name: 'switchtoiframe', value: 'default' });
                    return;
                }
                splitTopLevelSegments(value, '>>').forEach(function (part) {
                    stages.push({ selector: part, shadowHosts: [] });
                });
                return;
            }
            if (name === 'switchtodom' || name === 'switchdom' || name === 'switchdom1') {
                var domInfo = parseSwitchToDomValue(token.value);
                if (domInfo.reset) {
                    stages = [];
                    inFrameTokens.push({ name: 'switchtodom', value: 'default' });
                    return;
                }
                if (domInfo.frameSelection) {
                    var pendingHosts = [];
                    domInfo.frameParts.forEach(function (part) {
                        var hostMatch = part.match(/^shadow\(host=(.+)\)$/i);
                        if (hostMatch) {
                            pendingHosts.push(hostMatch[1].trim());
                            return;
                        }
                        var iframeMatch = part.match(/^iframe\(selector=(.+)\)$/i);
                        stages.push({
                            selector: iframeMatch ? iframeMatch[1].trim() : '',
                            shadowHosts: pendingHosts.slice(),
                        });
                        pendingHosts = [];
                    });
                    if (domInfo.traversal.length) {
                        inFrameTokens.push({ name: 'switchtodom', value: domInfo.traversal.join(' -> ') });
                    }
                    return;
                }
                if (domInfo.traversal.length) {
                    inFrameTokens.push({ name: 'switchtodom', value: domInfo.traversal.join(' -> ') });
                }
            }
        });
        return { stages: stages, inFrame: inFrameTokens };
    }

    function frameMatches(payload, plan, info) {
        if (!info) return false;
        var chain = Array.isArray(info.chain) ? info.chain : [];
        if (plan.stages.length) {
            if (chain.length !== plan.stages.length) return false;
            for (var i = 0; i < plan.stages.length; i += 1) {
                var stage = plan.stages[i];
                var desc = chain[i] || {};
                var gotHosts = Array.isArray(desc.shadowHosts) ? desc.shadowHosts : [];
                if (stage.shadowHosts.length) {
                    if (gotHosts.length !== stage.shadowHosts.length) return false;
                    for (var h = 0; h < stage.shadowHosts.length; h += 1) {
                        if (!shadowHostMatches(stage.shadowHosts[h], gotHosts[h])) return false;
                    }
                } else if (gotHosts.length) {
                    return false;
                }
                if (stage.selector && !selectorMatchesDescriptor(stage.selector, desc)) return false;
            }
            return true;
        }
        var payloadChain = Array.isArray(payload.iframeChain) ? payload.iframeChain : [];
        var expectedDepth = Number(payload.depth != null ? payload.depth : payloadChain.length);
        if (!Number.isFinite(expectedDepth)) expectedDepth = payloadChain.length;
        if (Number(info.depth) !== expectedDepth) return false;
        if (!payloadChain.length) return chain.length === expectedDepth;
        if (payloadChain.length !== chain.length) return false;
        for (var k = 0; k < payloadChain.length; k += 1) {
            var expected = payloadChain[k] || {};
            var token = expected.selector || expected.cssSelector || '';
            if (!selectorMatchesDescriptor(token, chain[k])) return false;
        }
        return true;
    }

    // ---------- DOM lookup ----------

    function evalXpath(doc, scope, xpath) {
        var matches = [];
        var contextNodes = [];
        if (!scope || scope.nodeType === 9) contextNodes = [doc];
        else if (scope.nodeType === 11) contextNodes = scope.firstElementChild ? [scope.firstElementChild] : [];
        else contextNodes = [scope];
        for (var i = 0; i < contextNodes.length; i += 1) {
            try {
                var result = doc.evaluate(xpath, contextNodes[i], null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
                for (var j = 0; j < result.snapshotLength; j += 1) {
                    var node = result.snapshotItem(j);
                    if (node && node.nodeType === 1 && matches.indexOf(node) < 0) matches.push(node);
                }
            } catch (_) {}
            if (matches.length) break;
        }
        return matches;
    }

    function queryCssAll(scope, selector) {
        try {
            if (!scope || typeof scope.querySelectorAll !== 'function') return [];
            return Array.prototype.slice.call(scope.querySelectorAll(selector));
        } catch (_) {
            return [];
        }
    }

    function queryRoot(root, rawSelector) {
        var text = String(rawSelector == null ? '' : rawSelector).trim();
        if (!text) return [];
        var scope = root || document;
        var doc = scope.nodeType === 9 ? scope : (scope.ownerDocument || document);
        var stripQuotes = function (value) { return String(value || '').trim().replace(/^["']|["']$/g, ''); };
        try {
            if (/^id=/i.test(text)) {
                var id = stripQuotes(text.slice(3));
                var byId = null;
                try { byId = scope.getElementById ? scope.getElementById(id) : null; } catch (_) { byId = null; }
                if (!byId && doc.getElementById && scope === document) byId = doc.getElementById(id);
                if (!byId) byId = queryCssAll(scope, '[id="' + attrEscape(id) + '"]')[0] || null;
                return byId ? [byId] : [];
            }
            if (/^name=/i.test(text)) {
                return queryCssAll(scope, '[name="' + attrEscape(stripQuotes(text.slice(5))) + '"]');
            }
            if (/^css=/i.test(text)) {
                return queryCssAll(scope, text.slice(4).trim());
            }
            if (/^xpath=/i.test(text)) {
                return evalXpath(doc, scope, text.slice(6).trim());
            }
            if (/^tagName=/i.test(text)) {
                return queryCssAll(scope, stripQuotes(text.slice(8)));
            }
            if (/^className=/i.test(text)) {
                var classes = stripQuotes(text.slice(10)).split(/\s+/).filter(Boolean);
                return classes.length ? queryCssAll(scope, '.' + classes.map(cssEscape).join('.')) : [];
            }
            if (/^linkText=/i.test(text) || /^partialLinkText=/i.test(text)) {
                var isPartial = /^partialLinkText=/i.test(text);
                var wanted = normalizeText(stripQuotes(text.slice(text.indexOf('=') + 1)));
                return queryCssAll(scope, 'a').filter(function (anchor) {
                    var anchorText = normalizeText(anchor.innerText || anchor.textContent || '');
                    return isPartial ? anchorText.indexOf(wanted) >= 0 : anchorText === wanted;
                });
            }
            if (/^(\/\/|\/|\(|\.\.?\/)/.test(text)) return evalXpath(doc, scope, text);
            var cssMatches = queryCssAll(scope, text);
            if (cssMatches.length) return cssMatches;
            return evalXpath(doc, scope, text);
        } catch (_) {
            return [];
        }
    }

    async function collectMatches(ctx, locator) {
        var text = String(locator == null ? '' : locator).trim();
        if (!text) return [];
        var root = ctx.root || document;
        try {
            if (typeof window.__qaSpyLiteResolveLocator === 'function') {
                var resolved = window.__qaSpyLiteResolveLocator(root, text);
                if (resolved && !resolved.error && Array.isArray(resolved.matches) && resolved.matches.length) {
                    return resolved.matches.filter(isElement);
                }
            }
        } catch (_) {}
        return queryRoot(root, text).filter(isElement);
    }

    async function requireElement(ctx, locator, index) {
        var target = String(locator == null ? '' : locator).trim() || ctx.mainLocator;
        var matches = await collectMatches(ctx, target);
        ctx.lastCount = matches.length;
        if (!matches.length) {
            throw new Error("Element not found using expression '" + target + "'");
        }
        var resolvedIndex = Number.isFinite(Number(index)) ? Math.max(0, Number(index)) : 0;
        return matches[Math.min(resolvedIndex, matches.length - 1)] || matches[0];
    }

    function isVisible(el) {
        try {
            var rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return false;
            var style = window.getComputedStyle(el);
            if (!style) return true;
            return style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0';
        } catch (_) {
            return false;
        }
    }

    function requireVisible(el) {
        if (!isVisible(el)) throw new Error('Element is not visible on the page.');
    }

    function isEnabled(el) {
        try {
            if (el.disabled) return false;
            if (el.getAttribute && el.getAttribute('aria-disabled') === 'true') return false;
        } catch (_) {}
        return true;
    }

    function isSelected(el) {
        try {
            if (el.checked != null) return !!el.checked;
            if (el.selected != null) return !!el.selected;
        } catch (_) {}
        return false;
    }

    function elementText(el) {
        try {
            var text = el.innerText != null ? el.innerText : (el.textContent || '');
            return String(text == null ? '' : text);
        } catch (_) {
            return '';
        }
    }

    function scrollCenter(el) {
        try { el.scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
    }

    function focusElement(el) {
        try { el.focus({ preventScroll: true }); } catch (_) {
            try { el.focus(); } catch (_) {}
        }
    }

    // ---------- events ----------

    function fire(el, type, init) {
        try {
            el.dispatchEvent(new Event(type, Object.assign({ bubbles: true, cancelable: true }, init || {})));
        } catch (_) {}
    }

    function fireMouse(el, type, init) {
        try {
            el.dispatchEvent(new MouseEvent(type, Object.assign({
                bubbles: true, cancelable: true, view: window, button: 0, buttons: 1,
            }, init || {})));
        } catch (_) {}
    }

    function fireKey(el, key, extra) {
        var init = Object.assign({ key: key, code: key, bubbles: true, cancelable: true }, extra || {});
        var notCancelled = true;
        try { notCancelled = el.dispatchEvent(new KeyboardEvent('keydown', init)); } catch (_) {}
        try { el.dispatchEvent(new KeyboardEvent('keypress', init)); } catch (_) {}
        try { el.dispatchEvent(new KeyboardEvent('keyup', init)); } catch (_) {}
        return notCancelled;
    }

    function setNativeValue(el, value, tag) {
        try {
            var proto = tag === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
            var descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
            if (descriptor && typeof descriptor.set === 'function') {
                descriptor.set.call(el, value);
                return;
            }
        } catch (_) {}
        try { el.value = value; } catch (_) {}
    }

    function fireInputOn(el, data) {
        try {
            el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: data }));
        } catch (_) {
            fire(el, 'input');
        }
        fire(el, 'change');
    }

    function submitFormIfTextInput(el) {
        try {
            var tag = tagOf(el);
            if (tag !== 'input' || !el.form) return;
            var type = String(el.getAttribute('type') || 'text').toLowerCase();
            if (type !== 'text' && type !== 'search' && type !== 'email' && type !== 'password' && type !== 'number' && type !== 'tel' && type !== 'url') return;
            if (typeof el.form.requestSubmit === 'function') el.form.requestSubmit();
            else if (typeof el.form.submit === 'function') el.form.submit();
        } catch (_) {}
    }

    function markFullSelection(el, value) {
        try {
            pendingFullSelection.set(el, { value: String(value == null ? '' : value), at: Date.now() });
        } catch (_) {}
    }

    function clearFullSelection(el) {
        try { pendingFullSelection.delete(el); } catch (_) {}
    }

    function consumeFullSelection(el, currentValue) {
        try {
            var entry = pendingFullSelection.get(el);
            if (!entry) return false;
            pendingFullSelection.delete(el);
            if (Date.now() - entry.at > FULL_SELECTION_TTL_MS) return false;
            return entry.value === String(currentValue == null ? '' : currentValue);
        } catch (_) {
            return false;
        }
    }

    // ---------- main actions ----------

    async function actClick(ctx, locator, index) {
        var el = await requireElement(ctx, locator, index);
        clearFullSelection(el);
        if (!isEnabled(el)) throw new Error('Element is disabled.');
        requireVisible(el);
        scrollCenter(el);
        focusElement(el);
        try {
            if (typeof el.click === 'function') el.click();
            else fireMouse(el, 'click');
        } catch (error) {
            throw new Error(String(error && error.message || error));
        }
        return { ok: true, action: 'click', tag: tagOf(el), count: ctx.lastCount };
    }

    async function actType(ctx, locator, text, index) {
        var el = await requireElement(ctx, locator, index);
        requireVisible(el);
        var tag = tagOf(el);
        var contentEditable = !!el.isContentEditable || (el.getAttribute && el.getAttribute('contenteditable') === 'true');
        var editable = tag === 'input' || tag === 'textarea' || contentEditable;
        if (!editable) throw new Error('This element is not an input, textarea or contenteditable. Use Click instead.');
        if (el.disabled || el.readOnly) throw new Error('This field is disabled or read-only.');
        scrollCenter(el);
        focusElement(el);
        var value = String(text == null ? '' : text);
        if (contentEditable) {
            var current = String(el.textContent || '');
            if (consumeFullSelection(el, current)) {
                el.textContent = value;
                fire(el, 'input');
                fire(el, 'change');
                return { ok: true, action: 'type', tag: tag, typed: value.length, count: ctx.lastCount };
            }
            var inserted = false;
            try { inserted = document.execCommand('insertText', false, value); } catch (_) { inserted = false; }
            if (!inserted) el.textContent = current + value;
            fire(el, 'input');
            fire(el, 'change');
            return { ok: true, action: 'type', tag: tag, count: ctx.lastCount };
        }
        var currentValue = typeof el.value === 'string' ? el.value : '';
        var replaceAll = consumeFullSelection(el, currentValue);
        var startRaw = null;
        var endRaw = null;
        try { startRaw = el.selectionStart; endRaw = el.selectionEnd; } catch (_) {}
        var start = typeof startRaw === 'number' ? startRaw : currentValue.length;
        var end = typeof endRaw === 'number' ? endRaw : start;
        var nextValue;
        var caret;
        if (replaceAll) {
            nextValue = value;
            caret = value.length;
        } else if (start !== end) {
            nextValue = currentValue.slice(0, start) + value + currentValue.slice(end);
            caret = start + value.length;
        } else {
            nextValue = currentValue + value;
            caret = nextValue.length;
        }
        setNativeValue(el, nextValue, tag);
        try { el.selectionStart = caret; el.selectionEnd = caret; } catch (_) {}
        fireInputOn(el, value);
        return { ok: true, action: 'type', tag: tag, typed: value.length, count: ctx.lastCount };
    }

    async function actClear(ctx, locator, index) {
        var el = await requireElement(ctx, locator, index);
        clearFullSelection(el);
        requireVisible(el);
        var tag = tagOf(el);
        var contentEditable = !!el.isContentEditable || (el.getAttribute && el.getAttribute('contenteditable') === 'true');
        focusElement(el);
        if (contentEditable) el.textContent = '';
        else setNativeValue(el, '', tag);
        try { el.selectionStart = 0; el.selectionEnd = 0; } catch (_) {}
        fireInputOn(el, '');
        return { ok: true, action: 'clear', tag: tag, count: ctx.lastCount };
    }

    async function actDoubleClick(ctx, locator, index) {
        var el = await requireElement(ctx, locator, index);
        requireVisible(el);
        scrollCenter(el);
        fireMouse(el, 'mousedown');
        fireMouse(el, 'mouseup');
        fireMouse(el, 'click');
        fireMouse(el, 'mousedown', { detail: 2 });
        fireMouse(el, 'mouseup', { detail: 2 });
        fireMouse(el, 'click', { detail: 2 });
        fireMouse(el, 'dblclick', { detail: 2 });
        return { ok: true, action: 'doubleClick', tag: tagOf(el), count: ctx.lastCount };
    }

    async function actRightClick(ctx, locator, index) {
        var el = await requireElement(ctx, locator, index);
        requireVisible(el);
        scrollCenter(el);
        fireMouse(el, 'mousedown', { button: 2, buttons: 2 });
        fireMouse(el, 'mouseup', { button: 2, buttons: 0 });
        fireMouse(el, 'contextmenu', { button: 2, buttons: 0 });
        return { ok: true, action: 'rightClick', tag: tagOf(el), count: ctx.lastCount };
    }

    async function actHover(ctx, locator, index) {
        var el = await requireElement(ctx, locator, index);
        requireVisible(el);
        scrollCenter(el);
        ['mouseover', 'mouseenter', 'mousemove'].forEach(function (type) {
            try {
                el.dispatchEvent(new MouseEvent(type, {
                    bubbles: type !== 'mouseenter',
                    cancelable: true,
                    view: window,
                }));
            } catch (_) {}
        });
        return { ok: true, action: 'hover', tag: tagOf(el), count: ctx.lastCount };
    }

    function parseSelectValue(rawValue) {
        var text = String(rawValue == null ? '' : rawValue).trim();
        var equalsIndex = text.indexOf('=');
        if (equalsIndex > 0) {
            var method = text.slice(0, equalsIndex).trim().toLowerCase();
            if (['text', 'value', 'index', 'multiple'].indexOf(method) >= 0) {
                return { method: method, value: text.slice(equalsIndex + 1) };
            }
        }
        return { method: 'text', value: text };
    }

    function findOptionForSelect(options, parsed) {
        if (parsed.method === 'index') {
            var index = parseInt(parsed.value, 10);
            if (Number.isNaN(index) || index < 0 || index >= options.length) return null;
            return options[index];
        }
        if (parsed.method === 'value') {
            var wantedValue = String(parsed.value == null ? '' : parsed.value);
            return options.filter(function (opt) { return String(opt.value) === wantedValue; })[0] || null;
        }
        var wantedText = normalizeText(parsed.value);
        var exact = options.filter(function (opt) { return normalizeText(opt.textContent || opt.text || '') === wantedText; })[0];
        if (exact) return exact;
        var insensitive = options.filter(function (opt) {
            return normalizeText(opt.textContent || opt.text || '').toLowerCase() === wantedText.toLowerCase();
        })[0];
        return insensitive || null;
    }

    async function actSelect(ctx, locator, rawValue, index) {
        var el = await requireElement(ctx, locator, index);
        var tag = tagOf(el);
        if (tag !== 'select') throw new Error('Element is not a select element.');
        if (el.disabled) throw new Error('Select is disabled.');
        var parsed = parseSelectValue(rawValue);
        var options = Array.prototype.slice.call(el.options || []);
        var option = findOptionForSelect(options, parsed);
        if (!option) throw new Error('Option not found for select value "' + String(rawValue == null ? '' : rawValue) + '".');
        if (!el.multiple) {
            options.forEach(function (opt) { opt.selected = opt === option; });
        } else {
            option.selected = true;
        }
        try { el.value = option.value; } catch (_) {}
        fire(el, 'input');
        fire(el, 'change');
        return {
            ok: true,
            action: 'select',
            selected: normalizeText(option.textContent || option.text || ''),
            count: ctx.lastCount,
        };
    }

    async function actSelectAll(ctx, locator, index) {
        var el = await requireElement(ctx, locator, index);
        var tag = tagOf(el);
        focusElement(el);
        if (tag === 'input' || tag === 'textarea') {
            var currentValue = String(el.value == null ? '' : el.value);
            try { el.select(); } catch (_) {}
            var nativeStart = null;
            var nativeEnd = null;
            try { nativeStart = el.selectionStart; nativeEnd = el.selectionEnd; } catch (_) {}
            var selected = typeof nativeStart === 'number' && typeof nativeEnd === 'number'
                && nativeStart === 0 && nativeEnd === currentValue.length;
            if (!selected) {
                try { document.execCommand('selectAll'); } catch (_) {}
                try {
                    selected = typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number'
                        && el.selectionStart === 0 && el.selectionEnd === currentValue.length;
                } catch (_) {}
            }
            if (!selected) markFullSelection(el, currentValue);
        } else if (el.isContentEditable) {
            var currentText = String(el.textContent || '');
            var textSelected = false;
            try {
                var range = document.createRange();
                range.selectNodeContents(el);
                var selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                textSelected = !!(selection && selection.rangeCount);
            } catch (_) { textSelected = false; }
            if (!textSelected) markFullSelection(el, currentText);
        } else {
            try { if (typeof el.select === 'function') el.select(); } catch (_) {}
        }
        fireKey(el, 'a', { keyCode: 65, which: 65, ctrlKey: true });
        return { ok: true, action: 'selectAll', tag: tag, count: ctx.lastCount };
    }

    async function actCopy(ctx, locator, index) {
        var el = await requireElement(ctx, locator, index);
        focusElement(el);
        var copied = false;
        try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
        return { ok: true, action: 'copy', copied: copied, count: ctx.lastCount };
    }

    async function actPaste(ctx, locator, index) {
        var el = await requireElement(ctx, locator, index);
        focusElement(el);
        var pasted = false;
        try { pasted = document.execCommand('paste'); } catch (_) { pasted = false; }
        if (!pasted) throw new Error('Paste was blocked by the browser in replay mode.');
        return { ok: true, action: 'paste', count: ctx.lastCount };
    }

    async function actNavigate(rawValue) {
        var url = String(rawValue == null ? '' : rawValue).trim();
        if (!url) throw new Error('navigate requires a URL.');
        var resolved;
        try {
            resolved = new URL(url, window.location.href).href;
        } catch (_) {
            throw new Error('navigate: invalid URL "' + url + '".');
        }
        // Defer the navigation so this replay call can return its result first.
        setTimeout(function () {
            try { window.location.href = resolved; } catch (_) {}
        }, 20);
        return { ok: true, action: 'navigate', url: resolved };
    }

    async function actScrollToElement(ctx, locator, index) {
        var el = await requireElement(ctx, locator, index);
        try { el.scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
        return { ok: true, action: 'scrollToElement', tag: tagOf(el), count: ctx.lastCount };
    }

    async function actScrollToText(ctx, rawValue) {
        var text = String(rawValue == null ? '' : rawValue).trim();
        if (!text) throw new Error('scrollToText requires text.');
        var scope = ctx.root || document;
        var candidates = queryCssAll(scope, '*');
        var match = null;
        for (var i = 0; i < candidates.length; i += 1) {
            if (String(candidates[i].textContent || '').trim() === text) {
                match = candidates[i];
                break;
            }
        }
        if (!match) throw new Error('Text not found for scrollToText: ' + text);
        try { match.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
        return { ok: true, action: 'scrollToText', tag: tagOf(match) };
    }

    async function actWait(ctx, rawValue) {
        var ms = Number(String(rawValue == null ? '' : rawValue).trim());
        if (!Number.isFinite(ms) || ms < 0) ms = 0;
        await sleep(ms);
        return { ok: true, action: 'wait', waited: ms };
    }

    async function actExist(ctx, locator, index) {
        var target = String(locator == null ? '' : locator).trim() || ctx.mainLocator;
        var matches = await collectMatches(ctx, target);
        ctx.lastCount = matches.length;
        if (!matches.length) throw new Error("Element not found using expression '" + target + "'");
        return { ok: true, action: 'exist', count: matches.length };
    }

    function resolveWaitForElementConfig(rawValue, fallbackTarget) {
        var config = { state: '', timeout: DEFAULT_TIMEOUT, target: String(fallbackTarget || '').trim() };
        parseNamedHelperValue(rawValue).forEach(function (entry) {
            if (!entry.key) {
                config.state = String(entry.value || '').toLowerCase();
                return;
            }
            switch (entry.key) {
                case 'state':
                    config.state = String(entry.value || '').toLowerCase();
                    break;
                case 'timeout': {
                    var parsed = Number(entry.value);
                    if (!Number.isNaN(parsed) && parsed > 0) config.timeout = parsed;
                    break;
                }
                case 'target':
                case 'scope':
                case 'xpath':
                    config.target = String(entry.value || '').trim();
                    break;
                default:
                    throw new Error('Unknown waitForElement option: ' + entry.key);
            }
        });
        return config;
    }

    function resolveWaitForTextConfig(rawValue) {
        var config = { text: '', scope: '', match: 'contains', state: 'exist', timeout: DEFAULT_TIMEOUT };
        parseNamedHelperValue(rawValue).forEach(function (entry) {
            if (!entry.key) {
                config.text = entry.value;
                return;
            }
            switch (entry.key) {
                case 'text':
                    config.text = entry.value;
                    break;
                case 'scope':
                case 'target':
                case 'xpath':
                    config.scope = entry.value;
                    break;
                case 'state':
                    config.state = String(entry.value || '').toLowerCase();
                    break;
                case 'match':
                    config.match = String(entry.value || '').toLowerCase();
                    break;
                case 'timeout': {
                    var parsed = Number(entry.value);
                    if (!Number.isNaN(parsed) && parsed > 0) config.timeout = parsed;
                    break;
                }
                default:
                    throw new Error('Unknown waitForText option: ' + entry.key);
            }
        });
        return config;
    }

    function waitStateSatisfied(matches, state) {
        if (state === 'exist') return matches.length > 0;
        if (state === 'notexist') return matches.length === 0;
        if (state === 'hidden') return matches.every(function (el) { return !isVisible(el); });
        if (state === 'disabled') return matches.length > 0 && matches.every(function (el) { return !isEnabled(el); });
        if (state === 'notselected') return matches.length > 0 && matches.every(function (el) { return !isSelected(el); });
        if (state === 'visible') return matches.some(function (el) { return isVisible(el); });
        if (state === 'enabled') return matches.some(function (el) { return isEnabled(el); });
        if (state === 'selected') return matches.some(function (el) { return isSelected(el); });
        throw new Error('Unsupported waitForElement state: ' + state);
    }

    async function waitForElementState(ctx, config) {
        var target = String(config.target || '').trim() || ctx.mainLocator;
        var state = String(config.state || '').trim().toLowerCase();
        if (!target) throw new Error('waitForElement requires a target XPath or the step XPath.');
        if (!state) throw new Error('waitForElement requires a state value.');
        var timeout = Number(config.timeout) > 0 ? Number(config.timeout) : DEFAULT_TIMEOUT;
        var deadline = Date.now() + timeout;
        for (;;) {
            var matches = await collectMatches(ctx, target);
            ctx.lastCount = matches.length;
            if (waitStateSatisfied(matches, state)) {
                return { ok: true, action: 'waitForElement', state: state, count: matches.length };
            }
            if (Date.now() >= deadline) {
                throw new Error('waitForElement timed out waiting for ' + state + ' on ' + target);
            }
            await sleep(POLL_MS);
        }
    }

    function contextText(ctx) {
        try {
            var scope = ctx.root || document;
            if (scope === document || scope.nodeType === 9) {
                return String((document.body && document.body.innerText) || (document.documentElement && document.documentElement.textContent) || '');
            }
            if (scope.nodeType === 11) {
                var parts = [];
                Array.prototype.forEach.call(scope.childNodes || [], function (node) {
                    parts.push(node.textContent || '');
                });
                return parts.join(' ');
            }
            return String(scope.innerText || scope.textContent || '');
        } catch (_) {
            return '';
        }
    }

    async function waitForTextState(ctx, config) {
        var text = String(config.text == null ? '' : config.text);
        if (!text.trim()) throw new Error('waitForText requires text.');
        var state = String(config.state || 'exist').toLowerCase();
        if (state !== 'exist' && state !== 'notexist') throw new Error('Unsupported waitForText state: ' + state);
        var match = String(config.match || 'contains').toLowerCase();
        var exactMatch = match === 'equal' || match === 'equals' || match === 'exact';
        var timeout = Number(config.timeout) > 0 ? Number(config.timeout) : DEFAULT_TIMEOUT;
        var deadline = Date.now() + timeout;
        var needle = normalizeText(text).toLowerCase();
        var scopeLocator = String(config.scope || '').trim();
        for (;;) {
            var haystackRaw = '';
            if (scopeLocator) {
                var scopeMatches = await collectMatches(ctx, scopeLocator);
                haystackRaw = scopeMatches.map(elementText).join(' ');
            } else {
                haystackRaw = contextText(ctx);
            }
            var haystack = normalizeText(haystackRaw).toLowerCase();
            var found = exactMatch ? haystack === needle : haystack.indexOf(needle) >= 0;
            if ((state === 'exist' && found) || (state === 'notexist' && !found)) {
                return { ok: true, action: 'waitForText', state: state, text: text };
            }
            if (Date.now() >= deadline) {
                throw new Error('waitForText timed out waiting for ' + state + ' text "' + text + '"');
            }
            await sleep(POLL_MS);
        }
    }

    function normalizeValidationValue(value) {
        return String(value == null ? '' : value)
            .replace(/\u00a0/g, ' ')
            .replace(/[\n\r]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function parseValidationRule(rawValue, contains) {
        var rawText = String(rawValue == null ? '' : rawValue);
        var modeMatch = rawText.match(/^\s*(contains)\s*:(.*)$/is);
        var normalizedText = modeMatch ? modeMatch[2] : rawText;
        var separatorIndex = normalizedText.indexOf('=');
        var attr = separatorIndex >= 0 ? normalizedText.slice(0, separatorIndex).trim() : 'innerText';
        var expectedRaw = separatorIndex >= 0 ? normalizedText.slice(separatorIndex + 1) : normalizedText;
        var expectedValue = String(expectedRaw == null ? '' : expectedRaw).trim().toLowerCase() === 'null' ? '' : expectedRaw;
        return {
            attr: attr,
            attrKey: attr.toLowerCase(),
            expected: normalizeValidationValue(expectedValue),
            contains: contains || !!modeMatch,
        };
    }

    function readValidationValue(el, rule) {
        switch (rule.attrKey) {
            case 'isselected':
                return isSelected(el);
            case 'isenabled':
                return isEnabled(el);
            case 'isdisplayed':
                return isVisible(el);
            case 'gettext':
            case 'innertext':
            case 'text':
                return elementText(el);
            case 'selection': {
                var checked = null;
                try { checked = el.querySelector ? el.querySelector('option:checked') : null; } catch (_) { checked = null; }
                return checked ? elementText(checked) : '';
            }
            default:
                return el.getAttribute ? el.getAttribute(rule.attr) : null;
        }
    }

    async function actValidateElement(ctx, locator, rawValue, index) {
        var el = await requireElement(ctx, locator, index);
        var rule = parseValidationRule(rawValue, false);
        var rawActual = readValidationValue(el, rule);
        if (rawActual === null || rawActual === undefined) {
            throw new Error('Attribute "' + rule.attr + '" was not found on ' + (locator || ctx.mainLocator || 'the target element'));
        }
        var actual = normalizeValidationValue(rawActual);
        var matched = rule.contains ? actual.indexOf(rule.expected) >= 0 : actual === rule.expected;
        if (!matched) {
            var comparison = rule.contains ? 'did not contain' : 'did not match';
            throw new Error(rule.attr + ' value ' + comparison + '. Expected: "' + rule.expected + '" | Actual: "' + actual + '"');
        }
        return {
            ok: true,
            action: 'validateElement',
            attr: rule.attr,
            expected: rule.expected,
            actual: actual,
            count: ctx.lastCount,
        };
    }

    function readElementValue(el, rawAttr) {
        var attr = String(rawAttr == null ? '' : rawAttr).trim();
        switch (attr.toLowerCase()) {
            case 'isselected':
                return String(isSelected(el));
            case 'isenabled':
                return String(isEnabled(el));
            case 'isdisplayed':
                return String(isVisible(el));
            case 'gettext':
            case 'innertext':
            case 'text':
                return elementText(el);
            case 'selection': {
                var checked = null;
                try { checked = el.querySelector ? el.querySelector('option:checked') : null; } catch (_) { checked = null; }
                return checked ? elementText(checked) : '';
            }
            default:
                if (!attr) return '';
                var value = el.getAttribute ? el.getAttribute(attr) : null;
                if (value == null) return '';
                return String(value).replace(/[\n\r]/g, '');
        }
    }

    async function actGetElementValue(ctx, locator, rawAttr, index) {
        var el = await requireElement(ctx, locator, index);
        var attr = String(rawAttr == null ? '' : rawAttr).trim();
        var value = readElementValue(el, attr);
        return { ok: true, action: 'getElementValue', attr: attr, value: value, count: ctx.lastCount };
    }

    async function actFocusOut(ctx, rawValue) {
        var value = String(rawValue == null ? '' : rawValue).trim();
        var matches = [];
        if (value && /^(locator|target|scope|xpath)=/i.test(value)) {
            var explicit = '';
            parseNamedHelperValue(value).forEach(function (entry) {
                if (['locator', 'target', 'scope', 'xpath'].indexOf(entry.key) >= 0 && String(entry.value || '').trim()) {
                    explicit = String(entry.value).trim();
                }
            });
            if (explicit) matches = await collectMatches(ctx, explicit);
        } else if (value) {
            matches = await collectMatches(ctx, '//*[contains(text(),' + quoteXpath(value) + ')]');
            if (!matches.length) matches = await collectMatches(ctx, value);
        }
        var target = matches[0] || null;
        if (target) {
            try { target.click(); } catch (_) {}
            fireKey(target, 'Escape');
            try { if (typeof target.blur === 'function') target.blur(); } catch (_) {}
            return { ok: true, action: 'focusOut', tag: tagOf(target) };
        }
        var active = null;
        try { active = document.activeElement; } catch (_) { active = null; }
        if (active && active !== document.body && typeof active.blur === 'function') {
            fireKey(active, 'Escape');
            try { active.blur(); } catch (_) {}
            return { ok: true, action: 'focusOut', tag: tagOf(active) };
        }
        return { ok: true, action: 'focusOut', note: 'no focused element to release.' };
    }

    // ---------- sendKey ----------

    function resolveSendKeyConfig(rawValue, fallbackTarget) {
        var config = { action: '', target: String(fallbackTarget || '').trim() };
        parseNamedHelperValue(rawValue).forEach(function (entry) {
            if (!entry.key) {
                if (!config.action) config.action = String(entry.value || '').toLowerCase().replace(/^:+/, '');
                return;
            }
            if (['locator', 'target', 'scope', 'xpath'].indexOf(entry.key) >= 0 && String(entry.value || '').trim()) {
                config.target = String(entry.value).trim();
            }
        });
        return config;
    }

    async function actSendKey(ctx, options) {
        var config = resolveSendKeyConfig(options.rawValue, options.target);
        var target = String(config.target || '').trim() || ctx.mainLocator;
        var action = String(config.action || '').trim();
        if (!action) throw new Error('sendKey requires an action (e.g. enter, selectall, click, hover).');
        switch (action) {
            case 'selectall':
                return await actSelectAll(ctx, target, 0);
            case 'clear':
                return await actClear(ctx, target, 0);
            case 'click':
                return await actClick(ctx, target, 0);
            case 'hover':
                return await actHover(ctx, target, 0);
            case 'focusout':
                return await actFocusOut(ctx, options.rawValue);
            case 'tab': {
                var tabEl = await requireElement(ctx, target, 0);
                focusElement(tabEl);
                fireKey(tabEl, 'Tab', { keyCode: 9, which: 9 });
                return { ok: true, action: 'sendKey:tab' };
            }
            case 'escape':
            case 'esc': {
                var escEl = await requireElement(ctx, target, 0);
                focusElement(escEl);
                fireKey(escEl, 'Escape', { keyCode: 27, which: 27 });
                return { ok: true, action: 'sendKey:escape' };
            }
            case 'home': {
                var homeEl = await requireElement(ctx, target, 0);
                focusElement(homeEl);
                fireKey(homeEl, 'Home', { keyCode: 36, which: 36 });
                return { ok: true, action: 'sendKey:home' };
            }
            case 'keyup':
            case 'arrowup': {
                var upEl = await requireElement(ctx, target, 0);
                focusElement(upEl);
                fireKey(upEl, 'ArrowUp', { keyCode: 38, which: 38 });
                return { ok: true, action: 'sendKey:arrowup' };
            }
            case 'keydown':
            case 'arrowdown': {
                var downEl = await requireElement(ctx, target, 0);
                focusElement(downEl);
                fireKey(downEl, 'ArrowDown', { keyCode: 40, which: 40 });
                return { ok: true, action: 'sendKey:arrowdown' };
            }
            case 'enter': {
                var enterEl = await requireElement(ctx, target, 0);
                focusElement(enterEl);
                var notCancelled = fireKey(enterEl, 'Enter', { keyCode: 13, which: 13 });
                if (notCancelled) submitFormIfTextInput(enterEl);
                return { ok: true, action: 'sendKey:enter' };
            }
            case 'backspace': {
                var backEl = await requireElement(ctx, target, 0);
                focusElement(backEl);
                var tag = tagOf(backEl);
                if (tag === 'input' || tag === 'textarea') {
                    var current = String(backEl.value || '');
                    var start = typeof backEl.selectionStart === 'number' ? backEl.selectionStart : current.length;
                    var end = typeof backEl.selectionEnd === 'number' ? backEl.selectionEnd : start;
                    var next;
                    var caret;
                    if (start !== end) {
                        next = current.slice(0, start) + current.slice(end);
                        caret = start;
                    } else if (start > 0) {
                        next = current.slice(0, start - 1) + current.slice(start);
                        caret = start - 1;
                    } else {
                        next = current;
                        caret = 0;
                    }
                    setNativeValue(backEl, next, tag);
                    try { backEl.selectionStart = caret; backEl.selectionEnd = caret; } catch (_) {}
                    fireInputOn(backEl, '');
                } else {
                    fireKey(backEl, 'Backspace', { keyCode: 8, which: 8 });
                }
                return { ok: true, action: 'sendKey:backspace' };
            }
            case 'dismissalert':
            case 'acceptalert':
                throw new Error('Native browser dialogs cannot be replayed from the extension.');
            default:
                throw new Error('Unknown sendkey action: ' + options.rawValue);
        }
    }

    // ---------- context helpers ----------

    function enterShadowHost(root, selectorToken) {
        var text = String(selectorToken == null ? '' : selectorToken).trim();
        if (!text) throw new Error('switchToDom: empty shadow host selector.');
        var scope = root || document;
        var indexed = text.match(/^(.*)\[(\d+)\]$/);
        var lookup = indexed ? indexed[1].trim() : text;
        var matches = queryRoot(scope, lookup);
        if (!matches.length) throw new Error('switchToDom: shadow host not found for selector ' + text);
        var host = matches[0];
        if (indexed) {
            var index = parseInt(indexed[2], 10);
            host = matches[index] || matches[0];
        }
        var nextRoot = null;
        try { nextRoot = host.shadowRoot; } catch (_) { nextRoot = null; }
        if (!nextRoot) {
            try {
                var registry = window.__qaClosedShadowRoots;
                nextRoot = registry && typeof registry.get === 'function' ? registry.get(host) : null;
            } catch (_) { nextRoot = null; }
        }
        if (!nextRoot) {
            throw new Error('switchToDom: shadow root unavailable for selector ' + text + '. For closed shadow roots enable closed-shadow capture first.');
        }
        return nextRoot;
    }

    async function applyShadowTraversal(startRoot, parts) {
        var root = startRoot || document;
        for (var i = 0; i < (parts || []).length; i += 1) {
            var part = String(parts[i] == null ? '' : parts[i]).trim();
            if (!part) continue;
            if (/^iframe($|\()/i.test(part) || /^iframe-depth:/i.test(part)) continue;
            var chain = splitTopLevelSegments(part, '>>');
            for (var j = 0; j < chain.length; j += 1) {
                var segment = String(chain[j] || '').trim();
                if (!segment) continue;
                if (/^iframe($|\()/i.test(segment) || /^iframe-depth:/i.test(segment)) continue;
                var hostMatch = segment.match(/^shadow\(host=(.+)\)$/i);
                root = enterShadowHost(root, hostMatch ? hostMatch[1].trim() : segment);
            }
        }
        return root;
    }

    function helperSwitchToDom(ctx, rawValue) {
        var info = parseSwitchToDomValue(rawValue);
        if (info.reset) {
            ctx.root = document;
            return Promise.resolve({ ok: true, note: 'default DOM context' });
        }
        if (!info.traversal.length) {
            if (info.frameSelection) {
                return Promise.resolve({ ok: true, note: 'shadow-hosted iframe context matched by frame routing' });
            }
            return Promise.reject(new Error('switchToDom: traversal string is required.'));
        }
        return applyShadowTraversal(ctx.root, info.traversal).then(function (nextRoot) {
            ctx.root = nextRoot;
            return { ok: true, note: 'shadow context entered' };
        });
    }

    function helperSwitchToIframe(ctx, rawValue) {
        var value = String(rawValue == null ? '' : rawValue).trim();
        if (!value || value.toLowerCase() === 'default') {
            ctx.root = document;
            return Promise.resolve({ ok: true, note: 'default content' });
        }
        return Promise.resolve({ ok: true, note: 'iframe context matched by frame routing' });
    }

    async function actSwitchToIframe(ctx, rawValue) {
        var value = String(rawValue == null ? '' : rawValue).trim();
        if (!value || value.toLowerCase() === 'default') {
            ctx.root = document;
            return { ok: true, action: 'switchToIframe', note: 'default content' };
        }
        var parts = splitTopLevelSegments(value, '>>');
        var scope = document;
        var lastFrame = null;
        for (var i = 0; i < parts.length; i += 1) {
            var matches = queryRoot(scope, parts[i]);
            if (!matches.length) throw new Error('switchToIframe: iframe not found for selector ' + parts[i]);
            lastFrame = matches[0];
            if (i < parts.length - 1) {
                var nextScope = null;
                try { nextScope = lastFrame.contentDocument || null; } catch (_) { nextScope = null; }
                if (!nextScope) {
                    throw new Error('switchToIframe: cannot descend into iframe ' + parts[i] + ' (frame is cross-origin or not loaded).');
                }
                scope = nextScope;
            }
        }
        var accessible = false;
        try { accessible = !!(lastFrame && lastFrame.contentDocument && lastFrame.contentDocument.documentElement); } catch (_) { accessible = false; }
        return {
            ok: true,
            action: 'switchToIframe',
            note: accessible
                ? 'iframe chain resolved (' + parts.length + ' level' + (parts.length === 1 ? '' : 's') + ')'
                : 'iframe chain resolved; target frame is cross-origin and is entered by before_step routing on its own step',
        };
    }

    async function actSwitchToDom(ctx, rawValue) {
        var info = parseSwitchToDomValue(rawValue);
        if (info.reset) {
            ctx.root = document;
            return { ok: true, action: 'switchToDom', note: 'default DOM context' };
        }
        if (!info.traversal.length) throw new Error('switchToDom: traversal string is required.');
        ctx.root = await applyShadowTraversal(ctx.root, info.traversal);
        return { ok: true, action: 'switchToDom', note: 'shadow context entered' };
    }

    // ---------- helper dispatch ----------

    function looksLikeSelector(value) {
        var text = String(value == null ? '' : value).trim();
        if (!text) return false;
        if (/^(css|id|name|xpath|linktext|partiallinktext|tagname|classname)=/i.test(text)) return true;
        if (/^(\/\/|\/|\(|\.[./]|#|\[)/.test(text)) return true;
        return /[\[\]\/#>.]/.test(text);
    }

    function helperLocator(ctx, rawValue) {
        var text = String(rawValue == null ? '' : rawValue).trim();
        if (!text) return ctx.mainLocator;
        var explicit = '';
        parseNamedHelperValue(text).forEach(function (entry) {
            if (['locator', 'target', 'scope', 'xpath'].indexOf(entry.key) >= 0 && String(entry.value || '').trim()) {
                explicit = String(entry.value).trim();
            }
        });
        if (explicit) return explicit;
        if (text.indexOf('>>') < 0 && looksLikeSelector(text)) return text;
        return ctx.mainLocator;
    }

    async function dispatchHelper(ctx, name, token, phase) {
        switch (name) {
            case 'switchtoiframe':
                return await helperSwitchToIframe(ctx, token.value);
            case 'switchtodom':
            case 'switchdom':
            case 'switchdom1':
            case 'switchtocontext':
            case 'switchtopath':
                return await helperSwitchToDom(ctx, token.value);
            case 'defaultcontext':
                ctx.root = document;
                return { ok: true, note: 'default context' };
            case 'ifexist':
                return await actExist(ctx, helperLocator(ctx, token.value), 0);
            case 'sendkey':
                return await actSendKey(ctx, { rawValue: token.value, target: helperLocator(ctx, token.value) });
            case 'click':
                return await actClick(ctx, helperLocator(ctx, token.value), 0);
            case 'doubleclick':
                return await actDoubleClick(ctx, helperLocator(ctx, token.value), 0);
            case 'rightclick':
                return await actRightClick(ctx, helperLocator(ctx, token.value), 0);
            case 'hover':
            case 'hoverelement':
                return await actHover(ctx, helperLocator(ctx, token.value), 0);
            case 'clearinput':
            case 'clear':
                return await actClear(ctx, helperLocator(ctx, token.value), 0);
            case 'selectall':
                return await actSelectAll(ctx, helperLocator(ctx, token.value), 0);
            case 'select':
                return await actSelect(ctx, helperLocator(ctx, token.value), token.value, 0);
            case 'exist':
                return await actExist(ctx, helperLocator(ctx, token.value), 0);
            case 'waitforelement':
                return await waitForElementState(ctx, resolveWaitForElementConfig(token.value, ctx.mainLocator));
            case 'waitfortext':
                return await waitForTextState(ctx, resolveWaitForTextConfig(token.value));
            case 'wait':
                return await actWait(ctx, token.value);
            case 'scrollelement':
            case 'scrolltoelement':
                return await actScrollToElement(ctx, helperLocator(ctx, token.value), 0);
            case 'scrolltotext':
                return await actScrollToText(ctx, token.value);
            case 'focusout':
                return await actFocusOut(ctx, token.value);
            case 'getelementvalue': {
                var attr = String(token.value || '').trim();
                var locator = looksLikeSelector(attr) ? attr : ctx.mainLocator;
                var readAttr = looksLikeSelector(attr) ? '' : attr;
                var reading = await actGetElementValue(ctx, locator, readAttr, 0);
                ctx.captured = reading.value;
                return reading;
            }
            case 'copy':
                return await actCopy(ctx, helperLocator(ctx, token.value), 0);
            case 'paste':
                return await actPaste(ctx, helperLocator(ctx, token.value), 0);
            case 'setsecure':
                return await actType(ctx, helperLocator(ctx, token.value), String(token.value || ''), 0);
            case 'visible':
                return { ok: true, note: 'visible helper is a no-op in replay (runner parity).' };
            case 'maxbrowser':
            case 'minbrowser':
            case 'closebrowser':
            case 'switchbrowser':
            case 'openwindow':
            case 'opentab':
            case 'closetab':
            case 'capture':
            case 'chainaction':
            case 'launchbrowser':
            case 'connectbrowser':
            case 'applyinfuncwait':
            case 'infuncwait':
                return { ok: true, note: 'browser-level helper ' + token.name + ' has no DOM effect in replay.' };
            case 'alertaccept':
            case 'alertdismiss':
            case 'alertsettext':
            case 'verifytextonalert':
                throw new Error('Native browser dialogs cannot be replayed from the extension.');
            case 'mobileclear':
            case 'mobiletapoffset':
            case 'mobiletoastexist':
            case 'mobilescroll':
            case 'mobilescrolltotext':
            case 'mobilescrolltotextup':
            case 'mobilescrolltotextdown':
                throw new Error('Mobile helpers are not supported in browser replay.');
            default:
                throw new Error('Unsupported helper "' + token.name + '" in replay.');
        }
    }

    async function runHelperToken(ctx, token, phase) {
        var name = normalizeName(token.name);
        try {
            var result = await dispatchHelper(ctx, name, token, phase);
            if (result && result.note) ctx.warnings.push(token.name + ': ' + result.note);
            return result;
        } catch (error) {
            ctx.warnings.push(phase + ' helper ' + token.name + ' failed: ' + String(error && error.message || error));
            return null;
        }
    }

    // ---------- main action dispatch ----------

    var BROWSER_LEVEL_KEYWORDS = {
        maxbrowser: 1, minbrowser: 1, closebrowser: 1, switchbrowser: 1, openwindow: 1,
        opentab: 1, closetab: 1, launchbrowser: 1, launchdebugbrowser: 1, debugbrowser: 1,
        connectbrowser: 1, multikeyboardactions: 1, applyinfuncwait: 1, infuncwait: 1,
        capture: 1, chainaction: 1,
    };

    var DIALOG_KEYWORDS = {
        alertaccept: 1, alertdismiss: 1, alertsettext: 1, verifytextonalert: 1,
    };

    async function runMainAction(ctx, payload) {
        var keyword = normalizeName(payload.keyword);
        var locator = String(payload.locator == null ? '' : payload.locator).trim();
        var value = payload.value == null ? '' : String(payload.value);
        var index = Number.isFinite(Number(payload.matchIndex)) ? Math.max(0, Number(payload.matchIndex)) : 0;
        if (BROWSER_LEVEL_KEYWORDS[keyword]) {
            ctx.warnings.push(payload.keyword + ' has no DOM effect in replay.');
            return { ok: true, action: keyword, note: 'browser-level keyword acknowledged.' };
        }
        if (DIALOG_KEYWORDS[keyword]) {
            throw new Error('Native browser dialogs cannot be replayed from the extension yet.');
        }
        switch (keyword) {
            case 'click':
                return await actClick(ctx, locator, index);
            case 'doubleclick':
                return await actDoubleClick(ctx, locator, index);
            case 'rightclick':
                return await actRightClick(ctx, locator, index);
            case 'hover':
            case 'hoverelement':
                return await actHover(ctx, locator, index);
            case 'sendkeys':
            case 'setsecure':
                return await actType(ctx, locator, value, index);
            case 'clearinput':
                return await actClear(ctx, locator, index);
            case 'select':
                return await actSelect(ctx, locator, value, index);
            case 'selectall':
                return await actSelectAll(ctx, locator, index);
            case 'copy':
                return await actCopy(ctx, locator, index);
            case 'paste':
                return await actPaste(ctx, locator, index);
            case 'sendkey':
                return await actSendKey(ctx, { rawValue: value, target: locator });
            case 'navigate':
                return await actNavigate(value);
            case 'scrolltoelement':
            case 'scrollelement':
                return await actScrollToElement(ctx, locator, index);
            case 'scrolltotext':
                return await actScrollToText(ctx, value);
            case 'wait':
                return await actWait(ctx, value);
            case 'waitforelement':
                return await waitForElementState(ctx, resolveWaitForElementConfig(value, locator));
            case 'waitfortext':
                return await waitForTextState(ctx, resolveWaitForTextConfig(value));
            case 'exist':
                return await actExist(ctx, locator, index);
            case 'validateelement':
                return await actValidateElement(ctx, locator, value, index);
            case 'getelementvalue':
                return await actGetElementValue(ctx, locator, value, index);
            case 'switchtoiframe':
                return await actSwitchToIframe(ctx, value);
            case 'switchtodom':
                return await actSwitchToDom(ctx, value);
            case 'focusout':
                return await actFocusOut(ctx, value);
            case 'ifexist':
                return await actExist(ctx, value || locator, index);
            default:
                throw new Error('Replay is not available for ' + (payload.keyword || 'this keyword') + ' yet.');
        }
    }

    // ---------- entry point ----------

    function applyShadowChainFallback(ctx, shadowChain) {
        var chain = Array.isArray(shadowChain) ? shadowChain : [];
        if (!chain.length) return;
        try {
            var root = document;
            chain.forEach(function (item) {
                var selector = String((item && (item.selector || item.cssSelector)) || '').trim();
                if (selector) root = enterShadowHost(root, selector);
            });
            ctx.root = root;
        } catch (error) {
            ctx.warnings.push('shadowChain fallback failed: ' + String(error && error.message || error));
        }
    }

    async function runInternal(payload) {
        var data = payload || {};
        if (!data.keyword) return { ok: false, error: 'Replay payload is missing a keyword.' };
        var beforeTokens = parseHelperList(data.before_step);
        var afterTokens = parseHelperList(data.after_step);
        var plan = deriveFramePlan(beforeTokens);
        var info = await waitForFrameInfo();
        if (!info) return { ok: false, skipped: true };
        if (!frameMatches(data, plan, info)) return { ok: false, skipped: true };
        broadcastFrameDescriptors();

        var ctx = {
            root: document,
            payload: data,
            mainLocator: String(data.locator == null ? '' : data.locator).trim(),
            warnings: [],
            lastCount: 0,
            captured: null,
        };

        // Older drafts carried shadow context only as metadata; honour it when no context helpers exist.
        var contextHelperNames = ['switchtoiframe', 'switchtodom', 'switchdom', 'switchdom1', 'switchtocontext', 'switchtopath', 'defaultcontext'];
        var hasContextHelpers = beforeTokens.some(function (token) {
            return contextHelperNames.indexOf(normalizeName(token.name)) >= 0;
        });
        if (!hasContextHelpers) applyShadowChainFallback(ctx, data.shadowChain);

        // before_step helpers
        var gateSkipped = false;
        for (var i = 0; i < beforeTokens.length; i += 1) {
            var token = beforeTokens[i];
            if (normalizeName(token.name) === 'ifexist') {
                var gateLocator = helperLocator(ctx, token.value);
                var gateMatches = [];
                try {
                    gateMatches = await collectMatches(ctx, gateLocator);
                } catch (_) {
                    gateMatches = [];
                }
                ctx.lastCount = gateMatches.length;
                if (!gateMatches.length) {
                    gateSkipped = true;
                    break;
                }
                continue;
            }
            await runHelperToken(ctx, token, 'before');
        }

        if (gateSkipped) {
            return {
                ok: true,
                action: normalizeName(data.keyword),
                skipped: true,
                skipReason: 'ifExist',
                note: 'ifExist condition not met; step skipped.',
                frameDepth: info.depth,
                warnings: ctx.warnings,
            };
        }

        var mainResult = null;
        var mainError = null;
        try {
            mainResult = await runMainAction(ctx, data);
        } catch (error) {
            mainError = String(error && error.message || error);
        }

        // after_step helpers run even when the main action failed (runner parity)
        for (var j = 0; j < afterTokens.length; j += 1) {
            if (normalizeName(afterTokens[j].name) === 'ifexist') continue;
            await runHelperToken(ctx, afterTokens[j], 'after');
        }

        if (mainError) {
            return {
                ok: false,
                error: mainError,
                action: normalizeName(data.keyword),
                count: ctx.lastCount,
                frameDepth: info.depth,
                warnings: ctx.warnings,
            };
        }

        var summary = Object.assign({ ok: true }, mainResult || { action: normalizeName(data.keyword) });
        if (!Number.isFinite(Number(summary.count)) && ctx.lastCount) summary.count = ctx.lastCount;
        summary.frameDepth = info.depth;
        summary.warnings = ctx.warnings;
        if (ctx.captured != null) summary.captured = ctx.captured;
        return summary;
    }

    async function run(payload) {
        var previousBusy = window.__qaReplayBusy === true;
        window.__qaReplayBusy = true;
        try {
            return await runInternal(payload);
        } finally {
            window.__qaReplayBusy = previousBusy;
        }
    }

    window.__qaReplay = {
        loaded: true,
        version: REPLAY_ENGINE_VERSION,
        run: run,
        syncFrameInfo: syncFrameInfo,
        frameInfo: function () { return currentFrameInfo(); },
    };
})();
