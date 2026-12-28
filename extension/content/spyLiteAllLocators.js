/* QA FastTrack Advanced Spy — Lite: extension-only all-locators generator.
 * Builds every practical selector family for a captured element and validates each
 * candidate against the element's live context (document, iframe or shadow root).
 */
(function () {
    if (window.__qaSpyLiteAllLocatorsLoaded) return;
    window.__qaSpyLiteAllLocatorsLoaded = true;

    var quoteXpath = function (value) {
        var text = String(value == null ? '' : value);
        if (text.indexOf("'") < 0) return "'" + text + "'";
        if (text.indexOf('"') < 0) return '"' + text + '"';
        return "concat('" + text.split("'").join("', \"'\", '") + "')";
    };

    var cssEscape = function (value) {
        return String(value == null ? '' : value).replace(/([ !"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
    };

    var attrEscape = function (value) {
        return String(value == null ? '' : value).replace(/["\\]/g, '\\$&');
    };

    var normalizeText = function (value) {
        return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    };

    var isShadowRoot = function (root) {
        if (!root) return false;
        try {
            return String(root) === '[object ShadowRoot]' || (root.nodeType === 11 && !!root.host);
        } catch (_) {
            return false;
        }
    };

    var getScope = function (element) {
        var root = null;
        try { root = element.getRootNode ? element.getRootNode() : null; } catch (_) { root = null; }
        if (root && root.querySelectorAll) return root;
        return element.ownerDocument || document;
    };

    var isVolatileToken = function (value) {
        var text = String(value || '').trim();
        if (!text) return true;
        if (/^:r[0-9a-z]+:$/i.test(text)) return true;
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) return true;
        if (/^[0-9a-f]{10,}$/i.test(text)) return true;
        if (/^\d{6,}$/.test(text)) return true;
        if (/^(css|sc|jsx|emotion|styled|chakra|tw|jss|svelte)-[0-9a-z]{4,}$/i.test(text)) return true;
        return false;
    };

    var hashedClass = function (name) {
        var text = String(name || '');
        if (isVolatileToken(text)) return true;
        var digits = (text.match(/\d/g) || []).length;
        return digits >= 4 && /[a-z]/i.test(text);
    };

    var queryCss = function (scope, selector) {
        try {
            return Array.prototype.slice.call(scope.querySelectorAll(selector));
        } catch (_) {
            return [];
        }
    };

    var queryXpath = function (scope, element, xpath) {
        try {
            var doc = element.ownerDocument || document;
            var contextNode = isShadowRoot(scope) ? (scope.firstElementChild || scope) : doc;
            if (!contextNode) return [];
            var result = doc.evaluate(xpath, contextNode, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
            var out = [];
            for (var i = 0; i < result.snapshotLength; i += 1) {
                var node = result.snapshotItem(i);
                if (node && node.nodeType === 1) out.push(node);
            }
            return out;
        } catch (_) {
            return [];
        }
    };

    var matchInfo = function (matches, element) {
        return {
            count: matches.length,
            matched: matches.some(function (node) { return node === element; }),
        };
    };

    var elementLabel = function (element) {
        var tag = String(element.tagName || '').toLowerCase();
        var text = normalizeText(element.innerText || element.textContent || '');
        var aria = normalizeText(element.getAttribute && element.getAttribute('aria-label') || '');
        var placeholder = normalizeText(element.getAttribute && element.getAttribute('placeholder') || '');
        var id = normalizeText(element.id || '');
        var label = text || aria || placeholder || id || tag;
        if (label.length > 60) label = label.slice(0, 57) + '...';
        return label;
    };

    var buildAbsoluteXpath = function (element) {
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
    };

    var buildUniqueCss = function (element, scope) {
        var escapeAttr = function (value) { return String(value == null ? '' : value).replace(/["\\]/g, '\\$&'); };
        var isUnique = function (selector) {
            var matches = queryCss(scope, selector);
            return matches.length === 1 && matches[0] === element;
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
        if (id && !isVolatileToken(id)) {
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
        while (node && node.nodeType === 1 && parts.length < 12) {
            parts.unshift(segmentFor(node));
            var candidatePath = parts.join(' > ');
            if (isUnique(candidatePath)) return candidatePath;
            node = node.parentElement;
        }
        return parts.join(' > ');
    };

    var buildAnchorRelativeXpath = function (element, scope) {
        var tag = String(element.tagName || '').toLowerCase();
        var current = element.parentElement;
        var depth = 0;
        while (current && depth < 4) {
            var id = String(current.id || '').trim();
            var testId = String(current.getAttribute && current.getAttribute('data-testid') || '').trim();
            var name = String(current.getAttribute && current.getAttribute('name') || '').trim();
            var aria = String(current.getAttribute && current.getAttribute('aria-label') || '').trim();
            var anchor = '';
            if (id) anchor = '//*[@id=' + quoteXpath(id) + ']';
            else if (testId) anchor = '//*[@data-testid=' + quoteXpath(testId) + ']';
            else if (name) anchor = '//*[@name=' + quoteXpath(name) + ']';
            else if (aria) anchor = '//*[@aria-label=' + quoteXpath(aria) + ']';
            if (anchor) {
                var anchorMatches = queryXpath(scope, element, anchor);
                if (anchorMatches.length === 1 && anchorMatches[0] === current) {
                    var siblings = Array.prototype.slice.call(current.querySelectorAll(tag));
                    var index = siblings.indexOf(element) + 1;
                    if (index > 0) {
                        var candidate = anchor + '//' + tag + '[' + index + ']';
                        var res = matchInfo(queryXpath(scope, element, candidate), element);
                        if (res.count === 1 && res.matched) return candidate;
                    }
                }
            }
            current = current.parentElement;
            depth += 1;
        }
        return '';
    };

    window.__qaSpyLiteAllLocators = function (element, payload) {
        if (!element || element.nodeType !== 1) return null;
        var scope = getScope(element);
        var tag = String(element.tagName || '').toLowerCase();
        var id = String(element.id || '').trim();
        var name = String(element.getAttribute && element.getAttribute('name') || '').trim();
        var classList = Array.prototype.slice.call(element.classList || []).filter(Boolean);
        var text = normalizeText(element.innerText || element.textContent || '');
        var label = elementLabel(element);

        var items = [];
        var seen = new Set();

        var pushItem = function (group, item) {
            if (!item || !item.selector) return;
            var key = item.selector;
            if (seen.has(key)) return;
            seen.add(key);
            items.push({
                group: group,
                type: item.type,
                selector: item.selector,
                highlightLocator: item.highlightLocator || item.selector,
                matchCount: item.matchCount,
                unique: item.matchCount === 1,
                stability: item.stability || (item.matchCount === 1 ? 'stable' : 'ok'),
                reason: item.reason || '',
                recommended: false,
            });
        };

        var addCss = function (group, rawSelector, displaySelector, opts) {
            var info = matchInfo(queryCss(scope, rawSelector), element);
            if (!info.count || !info.matched) return;
            opts = opts || {};
            pushItem(group, {
                type: opts.type || 'css',
                selector: displaySelector || ('css=' + rawSelector),
                highlightLocator: opts.highlightLocator || ('css=' + rawSelector),
                matchCount: info.count,
                stability: opts.stability,
                reason: opts.reason,
            });
        };

        var addXpath = function (group, xpath, opts) {
            var info = matchInfo(queryXpath(scope, element, xpath), element);
            if (!info.count || !info.matched) return;
            opts = opts || {};
            pushItem(group, {
                type: 'xpath',
                selector: opts.selector || xpath,
                highlightLocator: /^xpath=/i.test(xpath) ? xpath : ('xpath=' + xpath),
                matchCount: info.count,
                stability: opts.stability,
                reason: opts.reason,
            });
        };

        // 1) ID · Name · Test attributes
        if (id) {
            var volatileId = isVolatileToken(id);
            var idCss = '#' + cssEscape(id);
            addCss('id', idCss, 'css=' + idCss, {
                type: 'id',
                stability: volatileId ? 'fragile' : 'stable',
                reason: volatileId ? 'dynamic id' : 'unique id, no index',
            });
            addCss('id', idCss, 'id=' + id, {
                type: 'id',
                highlightLocator: 'id=' + id,
                stability: volatileId ? 'fragile' : 'stable',
                reason: volatileId ? 'dynamic id (runner)' : 'runner-ready (Selenium)',
            });
        }

        var semanticAttrs = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-action', 'aria-label', 'name', 'placeholder', 'title', 'role', 'alt', 'for', 'type'];
        var testAttrs = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-action'];
        var semanticCount = 0;
        var firstTestAttr = null;
        semanticAttrs.forEach(function (attr) {
            if (semanticCount >= 4) return;
            var value = String((element.getAttribute && element.getAttribute(attr)) || '').trim();
            if (!value || value.length > 80) return;
            if (attr === 'type' && ['input', 'button', 'select', 'textarea'].indexOf(tag) < 0) return;
            var raw = tag + '[' + attr + '="' + attrEscape(value) + '"]';
            var info = matchInfo(queryCss(scope, raw), element);
            if (!info.count || !info.matched) return;
            if (testAttrs.indexOf(attr) >= 0 && !firstTestAttr) firstTestAttr = { attr: attr, value: value };
            semanticCount += 1;
            pushItem('id', {
                type: 'css',
                selector: 'css=' + raw,
                highlightLocator: 'css=' + raw,
                matchCount: info.count,
                stability: 'stable',
                reason: testAttrs.indexOf(attr) >= 0 ? ('test attribute (' + attr + ')') : ('semantic attribute (' + attr + ')'),
            });
        });

        // 2) CSS selectors
        if (classList.length) {
            var classRaw = tag + '.' + classList.slice(0, 2).map(cssEscape).join('.');
            var classHashed = classList.slice(0, 2).some(hashedClass);
            addCss('css', classRaw, 'css=' + classRaw, {
                type: 'css',
                stability: classHashed ? 'fragile' : 'ok',
                reason: classHashed ? 'hashed class' : 'class selector',
            });
        }
        var uniqueCss = buildUniqueCss(element, scope);
        if (uniqueCss) {
            var uniqueInfo = matchInfo(queryCss(scope, uniqueCss), element);
            if (uniqueInfo.count === 1 && uniqueInfo.matched) {
                var deep = uniqueCss.split('>').length > 4;
                addCss('css', uniqueCss, 'css=' + uniqueCss, {
                    type: 'css',
                    stability: deep ? 'fragile' : 'ok',
                    reason: 'structural fallback',
                });
            }
        }
        var tagInfo = matchInfo(queryCss(scope, tag), element);
        if (tagInfo.count === 1 && tagInfo.matched) {
            addCss('css', tag, 'css=' + tag, {
                type: 'css',
                stability: 'ok',
                reason: 'tag only (unique)',
            });
        }

        // 3) XPath
        if (id) {
            var idXpath = '//' + tag + '[@id=' + quoteXpath(id) + ']';
            addXpath('xpath', idXpath, {
                stability: isVolatileToken(id) ? 'fragile' : 'stable',
                reason: isVolatileToken(id) ? 'dynamic id' : 'relative + id',
            });
        }
        if (firstTestAttr) {
            var testXpath = '//' + tag + '[@' + firstTestAttr.attr + '=' + quoteXpath(firstTestAttr.value) + ']';
            addXpath('xpath', testXpath, { stability: 'stable', reason: 'relative + ' + firstTestAttr.attr });
        }
        if (name) {
            addXpath('xpath', '//' + tag + '[@name=' + quoteXpath(name) + ']', { stability: 'stable', reason: 'relative + name' });
        }
        if (text && text.length <= 80 && !/^[\d\s.,:;%$€£+\-()/]+$/.test(text)) {
            addXpath('xpath', '//' + tag + '[normalize-space(.)=' + quoteXpath(text) + ']', {
                stability: 'stable',
                reason: 'visible text',
            });
        }
        var anchorRelative = buildAnchorRelativeXpath(element, scope);
        if (anchorRelative) {
            addXpath('xpath', anchorRelative, { stability: 'ok', reason: 'relative to anchor' });
        }
        var sameTag = queryXpath(scope, element, '//' + tag);
        var tagIndex = sameTag.indexOf(element) + 1;
        if (tagIndex > 0) {
            addXpath('xpath', '(//' + tag + ')[' + tagIndex + ']', {
                stability: 'fragile',
                reason: 'index-based',
            });
        }
        if (classList.length) {
            var idxClass = classList.filter(function (cls) { return !hashedClass(cls); })[0] || classList[0];
            var classPredicate = "contains(concat(' ', normalize-space(@class), ' '), ' " + idxClass + " ')";
            var classFiltered = queryXpath(scope, element, '//' + tag + '[' + classPredicate + ']');
            var classIndex = classFiltered.indexOf(element) + 1;
            if (classIndex > 0 && !hashedClass(idxClass)) {
                var classIndexXpath = '(//' + tag + '[' + classPredicate + '])[' + classIndex + ']';
                addXpath('xpath', classIndexXpath, { stability: 'fragile', reason: 'index-based (class)' });
            }
        }
        var absolute = buildAbsoluteXpath(element);
        if (absolute) {
            addXpath('xpath', absolute, { stability: 'fragile', reason: 'absolute — breaks on layout change' });
        }

        // 4) Selenium / runner
        if (name) {
            var nameInfo = matchInfo(queryCss(scope, '[name="' + attrEscape(name) + '"]'), element);
            if (nameInfo.count && nameInfo.matched) {
                pushItem('selenium', {
                    type: 'sel',
                    selector: 'name=' + name,
                    highlightLocator: 'name=' + name,
                    matchCount: nameInfo.count,
                    stability: 'stable',
                    reason: 'name attribute',
                });
            }
        }
        if (classList.length) {
            var firstClass = classList[0];
            var classSel = '.' + cssEscape(firstClass);
            var clsInfo = matchInfo(queryCss(scope, classSel), element);
            if (clsInfo.count && clsInfo.matched) {
                pushItem('selenium', {
                    type: 'sel',
                    selector: 'className=' + firstClass,
                    highlightLocator: 'css=' + classSel,
                    matchCount: clsInfo.count,
                    stability: hashedClass(firstClass) ? 'fragile' : 'ok',
                    reason: hashedClass(firstClass) ? 'hashed class' : 'class name',
                });
            }
        }
        if (tagInfo.count === 1 && tagInfo.matched) {
            pushItem('selenium', {
                type: 'sel',
                selector: 'tagName=' + tag,
                highlightLocator: 'css=' + tag,
                matchCount: 1,
                stability: 'ok',
                reason: 'tag only (unique)',
            });
        }
        if (tag === 'a' && text && text.length <= 80) {
            var anchors = queryCss(scope, 'a');
            var exact = anchors.filter(function (a) { return normalizeText(a.innerText || a.textContent || '') === text; });
            if (exact.length) {
                pushItem('selenium', {
                    type: 'sel',
                    selector: 'linkText=' + text,
                    highlightLocator: 'xpath=//a[normalize-space(.)=' + quoteXpath(text) + ']',
                    matchCount: exact.length,
                    stability: 'stable',
                    reason: 'visible link text',
                });
            }
            var partial = text.length > 24 ? text.slice(0, 24).trim() : text;
            if (partial && partial !== text) {
                var partialMatches = anchors.filter(function (a) {
                    return normalizeText(a.innerText || a.textContent || '').indexOf(partial) >= 0;
                });
                if (partialMatches.length) {
                    pushItem('selenium', {
                        type: 'sel',
                        selector: 'partialLinkText=' + partial,
                        highlightLocator: 'xpath=//a[contains(normalize-space(.), ' + quoteXpath(partial) + ')]',
                        matchCount: partialMatches.length,
                        stability: 'ok',
                        reason: 'partial link text',
                    });
                }
            }
        }

        // Ensure the spy's own recommended locator is represented and marked.
        var payloadLocator = String(payload && payload.locator || '').trim();
        var matchesPayload = function (item) {
            if (!payloadLocator) return false;
            if (item.selector === payloadLocator || item.highlightLocator === payloadLocator) return true;
            var strip = function (value) { return String(value || '').replace(/^xpath=/i, ''); };
            return strip(item.selector) === strip(payloadLocator);
        };
        if (payloadLocator && !items.some(matchesPayload)) {
            var raw = payloadLocator.replace(/^xpath=/i, '');
            if (/^css=/i.test(payloadLocator)) {
                var cssRaw = payloadLocator.replace(/^css=/i, '');
                var cInfo = matchInfo(queryCss(scope, cssRaw), element);
                if (cInfo.count && cInfo.matched) {
                    pushItem(cssRaw.charAt(0) === '#' ? 'id' : 'css', {
                        type: cssRaw.charAt(0) === '#' ? 'id' : 'css',
                        selector: payloadLocator,
                        highlightLocator: payloadLocator,
                        matchCount: cInfo.count,
                        stability: cInfo.count === 1 ? 'stable' : 'ok',
                        reason: 'spy recommendation',
                    });
                }
            } else if (/^(id|name)=/i.test(payloadLocator)) {
                pushItem('id', {
                    type: /^id=/i.test(payloadLocator) ? 'id' : 'sel',
                    selector: payloadLocator,
                    highlightLocator: payloadLocator,
                    matchCount: 1,
                    stability: 'stable',
                    reason: 'spy recommendation',
                });
            } else if (/^(\/\/|\/|\(|xpath=)/i.test(payloadLocator)) {
                var xInfo = matchInfo(queryXpath(scope, element, raw), element);
                if (xInfo.count && xInfo.matched) {
                    pushItem('xpath', {
                        type: 'xpath',
                        selector: raw,
                        highlightLocator: 'xpath=' + raw,
                        matchCount: xInfo.count,
                        stability: xInfo.count === 1 ? 'stable' : 'ok',
                        reason: 'spy recommendation',
                    });
                }
            } else {
                var fInfo = matchInfo(queryCss(scope, raw), element);
                if (fInfo.count && fInfo.matched) {
                    pushItem('css', {
                        type: 'css',
                        selector: 'css=' + raw,
                        highlightLocator: 'css=' + raw,
                        matchCount: fInfo.count,
                        stability: fInfo.count === 1 ? 'stable' : 'ok',
                        reason: 'spy recommendation',
                    });
                }
            }
        }
        var recommended = items.find(matchesPayload);
        if (!recommended) {
            recommended = items.find(function (item) { return item.unique && item.stability === 'stable'; })
                || items.find(function (item) { return item.unique; })
                || items[0];
        }
        if (recommended) recommended.recommended = true;

        var groupMeta = [
            { key: 'id', title: 'ID · Name · Test attributes', note: 'most stable' },
            { key: 'css', title: 'CSS selectors', note: 'class & structure' },
            { key: 'xpath', title: 'XPath', note: 'relative, text, index, absolute' },
            { key: 'selenium', title: 'Selenium / runner', note: 'links show link text too' },
        ];
        var groups = groupMeta.map(function (meta) {
            return {
                key: meta.key,
                title: meta.title,
                note: meta.note,
                items: items.filter(function (item) { return item.group === meta.key; }),
            };
        }).filter(function (group) { return group.items.length > 0; });

        return {
            tag: tag,
            label: label,
            total: items.length,
            groups: groups,
        };
    };

    var parseLocator = function (rawInput) {
        var raw = String(rawInput == null ? '' : rawInput).trim();
        if (!raw) return null;
        var match = /^css=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'css', selector: match[1].trim() };
        match = /^xpath=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'xpath', selector: match[1].trim() };
        match = /^id=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'id', selector: match[1].trim().replace(/^["']|["']$/g, '') };
        match = /^name=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'name', selector: match[1].trim().replace(/^["']|["']$/g, '') };
        match = /^className=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'className', selector: match[1].trim() };
        match = /^linkText=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'linkText', selector: match[1].trim() };
        match = /^partialLinkText=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'partialLinkText', selector: match[1].trim() };
        match = /^tagName=([\s\S]*)$/i.exec(raw);
        if (match) return { strategy: 'tagName', selector: match[1].trim() };
        if (/^(\/\/|\/|\(|\.\.?\/)/.test(raw)) return { strategy: 'xpath', selector: raw };
        return { strategy: 'css', selector: raw };
    };

    window.__qaSpyLiteParseLocator = parseLocator;

    window.__qaSpyLiteResolveLocator = function (root, rawInput) {
        var parsed = parseLocator(rawInput);
        if (!parsed) return { strategy: '', selector: '', matches: [], error: '' };
        var scope = root && root.querySelectorAll ? root : (root && root.ownerDocument) || document;
        var doc = (scope.ownerDocument) || document;
        var matches = [];
        var error = '';
        try {
            if (parsed.strategy === 'css') {
                matches = queryCss(scope, parsed.selector);
            } else if (parsed.strategy === 'id') {
                matches = queryCss(scope, '[id="' + attrEscape(parsed.selector) + '"]');
            } else if (parsed.strategy === 'name') {
                matches = queryCss(scope, '[name="' + attrEscape(parsed.selector) + '"]');
            } else if (parsed.strategy === 'className') {
                var classes = parsed.selector.split(/\s+/).filter(Boolean);
                matches = queryCss(scope, classes.length ? '.' + classes.map(cssEscape).join('.') : parsed.selector);
            } else if (parsed.strategy === 'tagName') {
                matches = queryCss(scope, parsed.selector);
            } else if (parsed.strategy === 'linkText') {
                var expected = normalizeText(parsed.selector);
                matches = queryCss(scope, 'a').filter(function (anchor) {
                    return normalizeText(anchor.innerText || anchor.textContent || '') === expected;
                });
            } else if (parsed.strategy === 'partialLinkText') {
                var needle = normalizeText(parsed.selector);
                matches = queryCss(scope, 'a').filter(function (anchor) {
                    return normalizeText(anchor.innerText || anchor.textContent || '').indexOf(needle) >= 0;
                });
            } else if (parsed.strategy === 'xpath') {
                var contextNode = isShadowRoot(scope) ? (scope.firstElementChild || scope) : doc;
                if (contextNode) {
                    var result = doc.evaluate(parsed.selector, contextNode, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
                    for (var i = 0; i < result.snapshotLength; i += 1) {
                        var node = result.snapshotItem(i);
                        if (node && node.nodeType === 1) matches.push(node);
                    }
                }
            }
        } catch (_) {
            error = 'Invalid selector syntax.';
            matches = [];
        }
        return {
            strategy: parsed.strategy,
            selector: parsed.selector,
            matches: matches,
            error: error,
        };
    };
})();
