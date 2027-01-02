/* QA FastTrack shared DOM context helpers.
 * Single source of truth for frame/shadow descriptors, traversal/helper strings,
 * and replay frame matching used by Spy, Recorder, Page Scan, Drag/Drop and Replay.
 */
(function (root, factory) {
    var api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) {
        root.qaDomContext = api;
        root.__qaDomContext = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function (root) {
    'use strict';

    function normalizeName(value) {
        return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    }

    function normalizeText(value) {
        return String(value == null ? '' : value).trim().replace(/\s+/g, ' ');
    }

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

    function isElement(node) {
        return !!node && node.nodeType === 1;
    }

    function tagOf(element) {
        return String(element && element.tagName || '').toLowerCase();
    }

    function rootFor(node) {
        try {
            var rootNode = node && node.getRootNode && node.getRootNode();
            if (rootNode && typeof rootNode.querySelectorAll === 'function') return rootNode;
        } catch (_) {}
        return typeof document !== 'undefined' ? document : null;
    }

    function uniqueInRoot(selector, element) {
        try {
            var scope = rootFor(element);
            if (!scope) return false;
            var matches = Array.prototype.slice.call(scope.querySelectorAll(selector));
            return matches.length === 1 && matches[0] === element;
        } catch (_) {
            return false;
        }
    }

    function buildCss(element) {
        if (!isElement(element)) return '';
        var tag = tagOf(element);
        if (!tag) return '';
        var id = String(element.id || '').trim();
        if (id) return '#' + cssEscape(id);
        var name = String(element.getAttribute && element.getAttribute('name') || '').trim();
        if (name) return tag + '[name="' + cssEscape(name) + '"]';
        var classes = Array.prototype.filter.call(element.classList || [], Boolean).slice(0, 2);
        var part = tag;
        if (classes.length) part += '.' + classes.map(cssEscape).join('.');
        return part;
    }

    // Canonical selector builder: stable attributes first, then non-volatile id, then structural path.
    function cssSelectorFor(element) {
        if (!isElement(element)) return '';
        var tag = tagOf(element);
        if (!tag) return '';
        var attrs = ['data-test-id', 'data-testid', 'slot', 'aria-label', 'name', 'placeholder', 'title', 'role'];
        for (var i = 0; i < attrs.length; i += 1) {
            var attr = attrs[i];
            var value = String(element.getAttribute && element.getAttribute(attr) || '').trim();
            if (!value) continue;
            var candidate = tag + '[' + attr + '="' + attrEscape(value) + '"]';
            if (uniqueInRoot(candidate, element)) return candidate;
        }
        var id = String(element.id || '').trim();
        if (id && !isVolatileId(id)) {
            var idCandidate = '#' + cssEscape(id);
            if (uniqueInRoot(idCandidate, element)) return idCandidate;
        }
        var parts = [];
        var node = element;
        while (node && node.nodeType === 1 && parts.length < 12) {
            parts.unshift(cssSegment(node));
            var path = parts.join(' > ');
            if (uniqueInRoot(path, element)) return path;
            node = node.parentElement;
        }
        return parts.join(' > ') || buildCss(element);
    }

    function isVolatileId(id) {
        var text = String(id || '').trim();
        if (!text) return true;
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) return true;
        if (/^[0-9a-f]{10,}$/i.test(text)) return true;
        return /^\d{6,}$/.test(text);
    }

    function cssSegment(node) {
        var segment = tagOf(node);
        var classes = Array.prototype.filter.call(node.classList || [], Boolean).slice(0, 2);
        if (classes.length) segment += '.' + classes.map(cssEscape).join('.');
        if (node.parentElement) {
            var sameTag = Array.prototype.filter.call(node.parentElement.children || [], function (sibling) {
                return sibling.tagName === node.tagName;
            });
            if (sameTag.length > 1) segment += ':nth-of-type(' + (sameTag.indexOf(node) + 1) + ')';
        }
        return segment;
    }

    function getShadowHosts(element) {
        var hosts = [];
        var current = element;
        while (current) {
            var rootNode = null;
            try { rootNode = current.getRootNode && current.getRootNode(); } catch (_) { rootNode = null; }
            var host = rootNode && rootNode.host;
            if (!host || host === current) break;
            hosts.unshift(host);
            current = host;
        }
        return hosts;
    }

    function shadowHostsFor(element) {
        return getShadowHosts(element).map(cssSelectorFor).filter(Boolean);
    }

    function shadowChainFor(element) {
        return shadowHostsFor(element).map(function (selector) {
            return { kind: 'css', selector: selector };
        });
    }

    function frameDescriptor(frameElement) {
        var id = String(frameElement && frameElement.id || '').trim();
        var name = String(frameElement && frameElement.getAttribute ? (frameElement.getAttribute('name') || '') : '').trim();
        var css = cssSelectorFor(frameElement) || buildCss(frameElement);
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
            shadowHosts: shadowHostsFor(frameElement),
        };
    }

    function collectFrameElements(scope) {
        var frames = [];
        var visited = new Set();
        var visitRoot = function (target) {
            if (!target || visited.has(target)) return;
            visited.add(target);
            var elements = [];
            try {
                elements = Array.prototype.slice.call(target.querySelectorAll ? target.querySelectorAll('*') : []);
            } catch (_) {
                elements = [];
            }
            elements.forEach(function (element) {
                var tag = String(element && element.tagName || '').toUpperCase();
                if (tag === 'IFRAME' || tag === 'FRAME') frames.push(element);
                var shadow = null;
                try { shadow = element && element.shadowRoot; } catch (_) { shadow = null; }
                if (shadow) visitRoot(shadow);
            });
        };
        var start = scope || (typeof document !== 'undefined' ? document : null);
        visitRoot(start);
        try {
            var closedRoots = (root && root.__qaClosedShadowRoots)
                || (typeof window !== 'undefined' && window.__qaClosedShadowRoots);
            if (closedRoots && typeof closedRoots.forEach === 'function') closedRoots.forEach(visitRoot);
        } catch (_) {}
        return frames;
    }

    function formatFrameSegment(item) {
        var selector = String(item && item.selector || '').trim();
        if (!selector) return '';
        var isCss = String(item && item.kind || '').toLowerCase() === 'css';
        return isCss && !/^css=/.test(selector) ? 'css=' + selector : selector;
    }

    function formatShadowHostToken(selector) {
        var text = String(selector || '').trim();
        if (!text) return '';
        if (/^(css|id|name|xpath)=/.test(text)) return 'shadow(host=' + text + ')';
        return 'shadow(host=css=' + text + ')';
    }

    function buildShadowTraversal(shadowChain) {
        var chain = Array.isArray(shadowChain) ? shadowChain : [];
        if (!chain.length) return '';
        if (chain.length === 1) return formatShadowHostToken(chain[0] && chain[0].selector);
        return chain.map(function (item) { return String(item && item.selector || '').trim(); }).filter(Boolean).join(' >> ');
    }

    function buildShadowHostedTraversal(iframeChain, shadowChain) {
        var steps = [];
        (iframeChain || []).forEach(function (item) {
            (Array.isArray(item && item.shadowHosts) ? item.shadowHosts : []).forEach(function (host) {
                var token = formatShadowHostToken(host);
                if (token) steps.push(token);
            });
            var selector = String(item && (item.cssSelector || item.selector) || '').trim();
            if (!selector) return;
            var frameSelector = /^(css|id|name|xpath|tagName|linkText|partialLinkText)=/.test(selector)
                ? selector
                : 'css=' + selector;
            steps.push('iframe(selector=' + frameSelector + ')');
        });
        (shadowChain || []).forEach(function (item) {
            var token = formatShadowHostToken(item && item.selector);
            if (token) steps.push(token);
        });
        return steps.join(' -> ');
    }

    function buildTraversalValue(iframeChain, shadowChain) {
        var frames = Array.isArray(iframeChain) ? iframeChain : [];
        var shadows = Array.isArray(shadowChain) ? shadowChain : [];
        if (frames.some(function (item) { return Array.isArray(item && item.shadowHosts) && item.shadowHosts.length > 0; })) {
            return buildShadowHostedTraversal(frames, shadows);
        }
        if (shadows.length === 0) {
            if (frames.length === 1) return formatFrameSegment(frames[0]);
            if (frames.length > 1) return frames.map(formatFrameSegment).filter(Boolean).join(' >> ');
            return '';
        }
        var shadowPath = buildShadowTraversal(shadows);
        if (frames.length === 0) return shadowPath;
        var iframePath = frames.map(formatFrameSegment).filter(Boolean).join(' >> ');
        return 'Step 1=switchToIframe=' + iframePath + ' || Step 2=switchToDom=' + shadowPath;
    }

    function buildContextHelpers(raw) {
        var source = raw || {};
        var frames = Array.isArray(source.iframeChain)
            ? source.iframeChain
            : (Array.isArray(source.frameChain) ? source.frameChain : []);
        var shadows = Array.isArray(source.shadowChain) ? source.shadowChain : [];
        var before = [];
        var after = [];
        var hasShadowHostedFrame = frames.some(function (item) {
            return Array.isArray(item && item.shadowHosts) && item.shadowHosts.length > 0;
        });
        if (hasShadowHostedFrame) {
            var traversal = buildShadowHostedTraversal(frames, shadows);
            if (traversal) before.push('switchToDom=:' + traversal);
            if (before.length) after.push('switchToDom=:default');
            return { before: before, after: after };
        }
        if (frames.length) {
            var framePath = frames.map(formatFrameSegment).filter(Boolean).join(' >> ');
            if (framePath) before.push('switchToIframe=:' + framePath);
        }
        if (shadows.length) {
            var shadowPath = buildShadowTraversal(shadows);
            if (shadowPath) before.push('switchToDom=:' + shadowPath);
        }
        if (frames.length) after.push('switchToIframe=:default');
        else if (shadows.length) after.push('switchToDom=:default');
        return { before: before, after: after };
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
        var host = String(hostSelector == null ? '' : hostSelector).trim().replace(/^(css|id|name|xpath)=/i, '').trim();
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
        (beforeTokens || []).forEach(function (token) {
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

    return {
        normalizeName: normalizeName,
        normalizeText: normalizeText,
        cssEscape: cssEscape,
        attrEscape: attrEscape,
        quoteXpath: quoteXpath,
        rootFor: rootFor,
        uniqueInRoot: uniqueInRoot,
        buildCss: buildCss,
        cssSelectorFor: cssSelectorFor,
        getShadowHosts: getShadowHosts,
        shadowHostsFor: shadowHostsFor,
        shadowChainFor: shadowChainFor,
        frameDescriptor: frameDescriptor,
        collectFrameElements: collectFrameElements,
        formatFrameSegment: formatFrameSegment,
        formatShadowHostToken: formatShadowHostToken,
        buildShadowTraversal: buildShadowTraversal,
        buildShadowHostedTraversal: buildShadowHostedTraversal,
        buildTraversalValue: buildTraversalValue,
        buildContextHelpers: buildContextHelpers,
        splitTopLevelSegments: splitTopLevelSegments,
        selectorMatchesDescriptor: selectorMatchesDescriptor,
        shadowHostMatches: shadowHostMatches,
        parseSwitchToDomValue: parseSwitchToDomValue,
        deriveFramePlan: deriveFramePlan,
        frameMatches: frameMatches,
    };
});
