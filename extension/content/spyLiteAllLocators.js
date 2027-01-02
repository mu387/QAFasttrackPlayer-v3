/* QA FastTrack Advanced Spy — Lite: extension-only all-locators generator.
 * Builds every practical selector family for a captured element and validates each
 * candidate against the element's live context (document, iframe or shadow root).
 */
(function () {
    var ALL_LOCATORS_VERSION = '1.1.0';
    if (window.__qaSpyLiteAllLocatorsVersion === ALL_LOCATORS_VERSION) return;
    window.__qaSpyLiteAllLocatorsVersion = ALL_LOCATORS_VERSION;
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

    var textFragmentForXpath = function (text, maxLength) {
        var clean = normalizeText(text);
        if (!clean) return '';
        var limit = maxLength || 48;
        if (clean.length <= limit) return clean;
        var sliced = clean.slice(0, limit);
        var lastSpace = sliced.lastIndexOf(' ');
        return (lastSpace > 20 ? sliced.slice(0, lastSpace) : sliced).trim();
    };

    var stableClassTokens = function (element) {
        return Array.prototype.slice.call((element && element.classList) || [])
            .map(function (token) { return String(token || '').trim(); })
            .filter(function (token) {
                return token.length > 2 && !/^(ng-|css-|sc-|jsx-|is-|has-)/i.test(token);
            });
    };

    var findScopedAnchors = function (element, scope, maxDepth) {
        var anchors = [];
        var seen = {};
        var current = element && element.parentElement;
        var depth = 0;
        var limit = maxDepth || 6;
        while (current && depth < limit) {
            var tag = String(current.tagName || '').toLowerCase();
            var id = String(current.id || '').trim();
            var testIdAttr = null;
            ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-action'].forEach(function (attr) {
                if (!testIdAttr && String(current.getAttribute && current.getAttribute(attr) || '').trim()) {
                    testIdAttr = attr;
                }
            });
            var testId = testIdAttr ? String(current.getAttribute(testIdAttr) || '').trim() : '';
            var name = String(current.getAttribute && current.getAttribute('name') || '').trim();
            var aria = String(current.getAttribute && current.getAttribute('aria-label') || '').trim();
            var anchor = '';
            var label = '';
            if (id) {
                anchor = '//*[@id=' + quoteXpath(id) + ']';
                label = '#' + id;
            } else if (testId) {
                anchor = '//*[@' + testIdAttr + '=' + quoteXpath(testId) + ']';
                label = '[' + testIdAttr + ']';
            } else if (aria) {
                anchor = '//*[@aria-label=' + quoteXpath(aria) + ']';
                label = 'aria-label';
            } else if (name && tag !== 'body') {
                anchor = '//' + tag + '[@name=' + quoteXpath(name) + ']';
                label = tag + '[name]';
            }
            if (anchor && !seen[anchor]) {
                seen[anchor] = true;
                var nodes = queryXpath(scope, element, anchor);
                if (nodes.length === 1 && nodes[0] === current) {
                    anchors.push({ anchor: anchor, label: label, tag: tag, depth: depth, node: current });
                }
            }
            current = current.parentElement;
            depth += 1;
        }
        return anchors;
    };

    var buildScopedRelativeXpaths = function (element, scope) {
        var results = [];
        var seen = {};
        var add = function (candidate, reason) {
            var value = String(candidate || '').trim();
            if (!value || seen[value]) return;
            seen[value] = true;
            var info = matchInfo(queryXpath(scope, element, value), element);
            if (info.count === 1 && info.matched) results.push({ selector: value, reason: reason });
        };
        var tag = String(element.tagName || '').toLowerCase();
        if (!tag) return results;
        var classTokens = stableClassTokens(element);
        var firstClass = classTokens[0] || '';
        var classPred = firstClass
            ? "contains(concat(' ', normalize-space(@class), ' '), " + quoteXpath(' ' + firstClass + ' ') + ')'
            : '';
        var rawClass = String((element.getAttribute && element.getAttribute('class')) || '').trim().replace(/\s+/g, ' ');
        var rawClassTokens = rawClass ? rawClass.split(' ') : [];
        var exactClassPred = rawClassTokens.length > 0 && rawClassTokens.length === classTokens.length
            ? '@class=' + quoteXpath(rawClass)
            : '';
        var text = normalizeText(element.innerText || element.textContent || '');
        var textFragment = text && text.length <= 100 ? textFragmentForXpath(text, 48) : '';
        var textPred = textFragment ? 'contains(normalize-space(.),' + quoteXpath(textFragment) + ')' : '';
        var href = String(element.getAttribute && element.getAttribute('href') || '').trim();
        if (/^javascript:/i.test(href) || href.length > 180 || /[?#]/.test(href)) href = '';
        var hrefPred = href ? '@href=' + quoteXpath(href) : '';
        var scopes = findScopedAnchors(element, scope, 6);
        scopes.forEach(function (entry) {
            var scopeLabel = 'scoped by ' + entry.label;
            if (classPred && textPred) add(entry.anchor + '//' + tag + '[' + classPred + ' and ' + textPred + ']', scopeLabel + ' + class + text');
            if (classPred && hrefPred) add(entry.anchor + '//' + tag + '[' + classPred + ' and ' + hrefPred + ']', scopeLabel + ' + class + href');
            if (textPred) add(entry.anchor + '//' + tag + '[' + textPred + ']', scopeLabel + ' + text');
            if (classPred) add(entry.anchor + '//' + tag + '[' + classPred + ']', scopeLabel + ' + class');
            if (hrefPred) add(entry.anchor + '//' + tag + '[' + hrefPred + ']', scopeLabel + ' + href');
        });
        var parent = element.parentElement;
        if (parent) {
            var parentTag = String(parent.tagName || '').toLowerCase();
            var parentClass = stableClassTokens(parent)[0] || '';
            if (parentTag && parentClass) {
                var parentClassPred = "contains(concat(' ', normalize-space(@class), ' '), " + quoteXpath(' ' + parentClass + ' ') + ')';
                if (classPred && textPred) add('//' + parentTag + '[' + parentClassPred + ']//' + tag + '[' + classPred + ' and ' + textPred + ']', 'parent class + class + text');
                if (textPred) add('//' + parentTag + '[' + parentClassPred + ']//' + tag + '[' + textPred + ']', 'parent class + text');
                if (classPred && hrefPred) add('//' + parentTag + '[' + parentClassPred + ']//' + tag + '[' + classPred + ' and ' + hrefPred + ']', 'parent class + class + href');
                if (hrefPred) add('//' + parentTag + '[' + parentClassPred + ']//' + tag + '[' + hrefPred + ']', 'parent class + href');
            }
        }
        var ownAttrPreds = [];
        ['placeholder', 'name', 'aria-label', 'title', 'data-testid', 'data-test-id', 'data-qa', 'data-cy', 'data-action'].forEach(function (attr) {
            var value = String((element.getAttribute && element.getAttribute(attr)) || '').trim();
            if (value && value.length <= 80) ownAttrPreds.push({ attr: attr, value: value });
        });
        var ownType = String((element.getAttribute && element.getAttribute('type')) || '').trim();
        if (ownType && ownType.length <= 40) ownAttrPreds.push({ attr: 'type', value: ownType });
        var uniqueClassScopes = [];
        var genericClassScopes = [];
        var ancestor = element.parentElement;
        var ancestorDepth = 0;
        while (ancestor && ancestorDepth < 8) {
            var ancestorTag = String(ancestor.tagName || '').toLowerCase();
            var ancestorClasses = stableClassTokens(ancestor);
            var ancestorClass = ancestorClasses[0] || '';
            if (ancestorTag && ancestorClass && ancestorTag !== 'body' && ancestorTag !== 'html') {
                var rawAncestorClass = String((ancestor.getAttribute && ancestor.getAttribute('class')) || '').trim().replace(/\s+/g, ' ');
                var classScope = ancestorClasses.length === 1 && rawAncestorClass === ancestorClass
                    ? '//' + ancestorTag + '[@class=' + quoteXpath(ancestorClass) + ']'
                    : '//' + ancestorTag + "[contains(concat(' ', normalize-space(@class), ' '), " + quoteXpath(' ' + ancestorClass + ' ') + ')]';
                var scopeMatches = queryXpath(scope, element, classScope);
                if (scopeMatches.length === 1 && scopeMatches[0] === ancestor) uniqueClassScopes.push(classScope);
                else genericClassScopes.push(classScope);
            }
            ancestor = ancestor.parentElement;
            ancestorDepth += 1;
        }
        var findWrappingLabelText = function (el) {
            var labelNode = el && el.closest ? el.closest('label') : null;
            if (labelNode) {
                var labelText = String(labelNode.innerText || labelNode.textContent || '').trim().replace(/\s+/g, ' ');
                if (labelText && labelText.length <= 60) return labelText;
            }
            var elId = String(el && el.id || '').trim();
            if (elId) {
                var labelNodes = Array.prototype.slice.call((scope || document).querySelectorAll('label[for]'));
                var match = labelNodes.filter(function (label) {
                    return String(label.getAttribute('for') || '').trim() === elId;
                })[0];
                if (match) {
                    var matchedText = String(match.innerText || match.textContent || '').trim().replace(/\s+/g, ' ');
                    if (matchedText && matchedText.length <= 60) return matchedText;
                }
            }
            return '';
        };
        var labelText = findWrappingLabelText(element);
        var addLabelContextCandidates = function (scopePrefix) {
            if (!labelText) return;
            var labelExpr = scopePrefix + '//label[normalize-space(.)=' + quoteXpath(labelText) + ']';
            var direct = element.parentElement && String(element.parentElement.tagName || '').toLowerCase() === 'label' ? '/' : '//';
            add(labelExpr + direct + tag, 'scoped by label text');
            add(labelExpr + '//' + tag, 'scoped by label text');
            if (exactClassPred) add(labelExpr + '//' + tag + '[' + exactClassPred + ']', 'scoped by label text + class');
            ownAttrPreds.forEach(function (pair) {
                add(labelExpr + '//' + tag + '[@' + pair.attr + '=' + quoteXpath(pair.value) + ']', 'scoped by label text + ' + pair.attr);
            });
        };
        addLabelContextCandidates('');
        uniqueClassScopes.concat(genericClassScopes).forEach(function (classScope) {
            addLabelContextCandidates(classScope);
            ownAttrPreds.forEach(function (pair) {
                add(classScope + '//' + tag + '[@' + pair.attr + '=' + quoteXpath(pair.value) + ']', 'scoped by ancestor class + ' + pair.attr);
                if (exactClassPred) add(classScope + '//' + tag + '[' + exactClassPred + ' and @' + pair.attr + '=' + quoteXpath(pair.value) + ']', 'scoped by ancestor class + class + ' + pair.attr);
            });
            if (exactClassPred) add(classScope + '//' + tag + '[' + exactClassPred + ']', 'scoped by ancestor class + class');
            if (classPred) add(classScope + '//' + tag + '[' + classPred + ']', 'scoped by ancestor class + class');
            if (exactClassPred && textPred) add(classScope + '//' + tag + '[' + exactClassPred + ' and ' + textPred + ']', 'scoped by ancestor class + class + text');
            if (classPred && textPred) add(classScope + '//' + tag + '[' + classPred + ' and ' + textPred + ']', 'scoped by ancestor class + class + text');
            if (textPred) add(classScope + '//' + tag + '[' + textPred + ']', 'scoped by ancestor class + text');
            if (exactClassPred && hrefPred) add(classScope + '//' + tag + '[' + exactClassPred + ' and ' + hrefPred + ']', 'scoped by ancestor class + class + href');
            if (classPred && hrefPred) add(classScope + '//' + tag + '[' + classPred + ' and ' + hrefPred + ']', 'scoped by ancestor class + class + href');
            if (hrefPred) add(classScope + '//' + tag + '[' + hrefPred + ']', 'scoped by ancestor class + href');
        });
        if (hrefPred) add('//' + tag + '[' + hrefPred + ']', 'link href');
        return results;
    };

    var buildDescendantAnchoredXpaths = function (element, scope) {
        var results = [];
        var seen = {};
        if (!element || element.nodeType !== 1) return results;
        var targetTag = String(element.tagName || '').toLowerCase();
        if (!targetTag) return results;
        var classTokens = stableClassTokens(element);
        var firstClass = classTokens[0] || '';
        var classPred = firstClass
            ? "contains(concat(' ', normalize-space(@class), ' '), " + quoteXpath(' ' + firstClass + ' ') + ')'
            : '';
        var scopes = findScopedAnchors(element, scope, 6);
        var add = function (candidate, reason) {
            var value = String(candidate || '').trim();
            if (!value || seen[value] || value.length > 320 || results.length >= 8) return;
            seen[value] = true;
            var info = matchInfo(queryXpath(scope, element, value), element);
            if (info.count === 1 && info.matched) results.push({ selector: value, reason: reason });
        };
        var ancestorOrdinal = function (descendant, target) {
            var node = descendant && descendant.parentElement;
            var count = 0;
            while (node) {
                if (node.tagName === target.tagName) count += 1;
                if (node === target) return count;
                node = node.parentElement;
            }
            return 0;
        };
        var xpathMatchesNode = function (xpath, node) {
            var nodes = queryXpath(scope, element, xpath);
            return nodes.length === 1 && nodes[0] === node;
        };
        var climb = function (anchorExpr, descendant, reason) {
            var ordinal = ancestorOrdinal(descendant, element);
            if (classPred) {
                add(anchorExpr + '/ancestor::' + targetTag + '[' + classPred + '][1]', reason + ' → ancestor class');
            }
            if (ordinal > 0) {
                add(anchorExpr + '/ancestor::' + targetTag + '[' + ordinal + ']', reason + ' → ancestor');
            }
        };
        var descendants = Array.prototype.slice.call(element.querySelectorAll ? element.querySelectorAll('*') : [])
            .filter(function (node) {
                var tag = String(node.tagName || '').toLowerCase();
                return !!tag && ['script', 'style', 'noscript', 'template'].indexOf(tag) < 0;
            })
            .sort(function (a, b) { return (a.children ? a.children.length : 0) - (b.children ? b.children.length : 0); })
            .slice(0, 160);
        descendants.forEach(function (node) {
            if (results.length >= 8) return;
            var tag = String(node.tagName || '').toLowerCase();
            var isLeaf = !node.children || node.children.length === 0;
            var text = isLeaf ? normalizeText(node.innerText || node.textContent || '') : '';
            if (text && text.length <= 60 && !/^[\d\s.,:;%$€£+\-()/]+$/.test(text)) {
                var textAnchor = '//' + tag + '[normalize-space(.)=' + quoteXpath(text) + ']';
                if (xpathMatchesNode(textAnchor, node)) climb(textAnchor, node, 'text anchor "' + text + '"');
                scopes.forEach(function (entry) {
                    var scopedAnchor = entry.anchor + '//' + tag + '[normalize-space(.)=' + quoteXpath(text) + ']';
                    if (xpathMatchesNode(scopedAnchor, node)) {
                        climb(scopedAnchor, node, entry.label + ' + text anchor "' + text + '"');
                        if (classPred) {
                            add(entry.anchor + '//' + targetTag + '[' + classPred + '][.//' + tag
                                + '[normalize-space(.)=' + quoteXpath(text) + ']]', entry.label + ' + class + descendant text');
                        }
                    }
                });
            }
            [['alt', 'image alt'], ['title', 'title'], ['aria-label', 'aria-label'], ['data-testid', 'test id']].forEach(function (entry) {
                var attrName = entry[0];
                var attrValue = String(node.getAttribute && node.getAttribute(attrName) || '').trim();
                if (!attrValue || attrValue.length > 100) return;
                var anchor = '//' + tag + '[@' + attrName + '=' + quoteXpath(attrValue) + ']';
                if (xpathMatchesNode(anchor, node)) climb(anchor, node, entry[1] + ' anchor');
            });
            if (tag === 'a') {
                var href = String(node.getAttribute('href') || '').trim();
                if (/^javascript:/i.test(href) || href.length > 180 || /[?#]/.test(href)) href = '';
                if (href) {
                    var hrefAnchor = '//a[@href=' + quoteXpath(href) + ']';
                    if (xpathMatchesNode(hrefAnchor, node)) climb(hrefAnchor, node, 'link anchor');
                }
            }
        });
        return results;
    };

    var buildScopedPositionalXpaths = function (element, scope) {
        var results = [];
        var seen = {};
        findScopedAnchors(element, scope, 8).forEach(function (entry) {
            if (!entry.node || typeof entry.node.contains !== 'function' || !entry.node.contains(element)) return;
            var segments = [];
            var node = element;
            while (node && node !== entry.node && node.nodeType === 1 && segments.length < 14) {
                var tag = String(node.tagName || '').toLowerCase();
                if (!tag) return;
                var index = 1;
                var sibling = node.previousElementSibling;
                while (sibling) {
                    if (sibling.tagName === node.tagName) index += 1;
                    sibling = sibling.previousElementSibling;
                }
                segments.unshift(tag + '[' + index + ']');
                node = node.parentElement;
            }
            if (!segments.length || node !== entry.node) return;
            var candidate = entry.anchor + '/' + segments.join('/');
            if (seen[candidate]) return;
            seen[candidate] = true;
            var info = matchInfo(queryXpath(scope, element, candidate), element);
            if (info.count === 1 && info.matched) {
                results.push({ selector: candidate, reason: 'scoped positional under ' + entry.label });
            }
        });
        return results;
    };

    var buildScopedPositionalCss = function (element, scope) {
        var results = [];
        if (!element || element.nodeType !== 1) return results;
        var current = element.parentElement;
        var depth = 0;
        while (current && depth < 6) {
            var anchor = '';
            var id = String(current.id || '').trim();
            if (id && !isVolatileToken(id)) {
                anchor = '#' + cssEscape(id);
            } else {
                var testAttrs = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-action'];
                for (var t = 0; t < testAttrs.length; t += 1) {
                    var value = String(current.getAttribute && current.getAttribute(testAttrs[t]) || '').trim();
                    if (value) {
                        anchor = '[' + testAttrs[t] + '="' + attrEscape(value) + '"]';
                        break;
                    }
                }
            }
            if (anchor) {
                var anchorInfo = matchInfo(queryCss(scope, anchor), current);
                if (anchorInfo.count === 1 && anchorInfo.matched) {
                    var parts = [];
                    var node = element;
                    while (node && node !== current && node.nodeType === 1 && parts.length < 14) {
                        var segment = String(node.tagName || '').toLowerCase();
                        if (!segment) return results;
                        if (node.parentElement) {
                            var sameTag = Array.prototype.slice.call(node.parentElement.children || [])
                                .filter(function (sib) { return sib.tagName === node.tagName; }).length;
                            if (sameTag > 1) {
                                var index = 1;
                                var prev = node.previousElementSibling;
                                while (prev) {
                                    if (prev.tagName === node.tagName) index += 1;
                                    prev = prev.previousElementSibling;
                                }
                                segment += ':nth-of-type(' + index + ')';
                            }
                        }
                        parts.unshift(segment);
                        node = node.parentElement;
                    }
                    if (parts.length && node === current) {
                        var candidate = anchor + ' > ' + parts.join(' > ');
                        var info = matchInfo(queryCss(scope, candidate), element);
                        if (info.count === 1 && info.matched) {
                            results.push({ selector: candidate, reason: 'scoped positional under ' + anchor });
                        }
                    }
                }
            }
            current = current.parentElement;
            depth += 1;
        }
        return results;
    };

    var buildScopedCssSelectors = function (element, scope) {
        var results = [];
        var seen = {};
        var add = function (selector, reason) {
            var value = String(selector || '').trim();
            if (!value || seen[value]) return;
            seen[value] = true;
            var info = matchInfo(queryCss(scope, value), element);
            if (info.count === 1 && info.matched) results.push({ selector: value, reason: reason });
        };
        var tag = String(element.tagName || '').toLowerCase();
        if (!tag) return results;
        var classes = Array.prototype.slice.call(element.classList || [])
            .filter(function (cls) { return !hashedClass(cls); })
            .slice(0, 2);
        if (!classes.length) {
            classes = Array.prototype.slice.call(element.classList || []).slice(0, 2);
        }
        var base = tag + classes.map(function (cls) { return '.' + cssEscape(cls); }).join('');
        var href = String(element.getAttribute && element.getAttribute('href') || '').trim();
        var hrefAttr = href && !/^javascript:/i.test(href) && href.length <= 180 && !/[?#]/.test(href)
            ? '[href="' + attrEscape(href) + '"]'
            : '';
        var attrSelectors = ['placeholder', 'name', 'aria-label', 'title', 'data-testid', 'data-test-id', 'data-qa', 'data-cy', 'data-action']
            .map(function (attr) {
                var value = String((element.getAttribute && element.getAttribute(attr)) || '').trim();
                return value && value.length <= 80 ? '[' + attr + '="' + attrEscape(value) + '"]' : '';
            })
            .filter(Boolean);
        var current = element.parentElement;
        var depth = 0;
        while (current && depth < 6) {
            var scopeAnchor = '';
            var scopeLabel = '';
            var id = String(current.id || '').trim();
            if (id && !isVolatileToken(id)) {
                scopeAnchor = '#' + cssEscape(id);
                scopeLabel = scopeAnchor;
            } else {
                var testAttrs = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-action'];
                for (var t = 0; t < testAttrs.length; t += 1) {
                    var attr = testAttrs[t];
                    var value = String(current.getAttribute && current.getAttribute(attr) || '').trim();
                    if (value) {
                        scopeAnchor = '[' + attr + '="' + attrEscape(value) + '"]';
                        scopeLabel = scopeAnchor;
                        break;
                    }
                }
            }
            if (scopeAnchor) {
                var scopeInfo = matchInfo(queryCss(scope, scopeAnchor), current);
                if (scopeInfo.count === 1 && scopeInfo.matched) {
                    if (hrefAttr) {
                        add(scopeAnchor + ' ' + base + hrefAttr, 'scoped by ' + scopeLabel + ' + class + href');
                        add(scopeAnchor + ' ' + tag + hrefAttr, 'scoped by ' + scopeLabel + ' + href');
                    }
                    add(scopeAnchor + ' ' + base, 'scoped by ' + scopeLabel + ' + class');
                }
            }
            var ancestorClass = stableClassTokens(current)[0] || '';
            if (ancestorClass) {
                var classScopeAnchor = String(current.tagName || '').toLowerCase() + '.' + cssEscape(ancestorClass);
                attrSelectors.forEach(function (attrSelector) {
                    add(classScopeAnchor + ' ' + tag + attrSelector, 'scoped by ancestor class + attribute');
                });
            }
            current = current.parentElement;
            depth += 1;
        }
        if (hrefAttr) add(base + hrefAttr, 'class + href');
        add(base, 'class selector');
        return results;
    };

    var isAbsoluteLocatorValue = function (value, reason) {
        var selector = String(value || '').replace(/^xpath=/i, '').trim();
        if (/^\/html(\[|\/|$)/i.test(selector)) return true;
        if (/^\/[a-z0-9_-]+\[[0-9]+\]\//i.test(selector)) return true;
        return /absolute/i.test(String(reason || ''));
    };

    var scoreLabelFor = function (score) {
        if (score >= 85) return 'CI-safe';
        if (score >= 65) return 'Good';
        if (score >= 45) return 'Risky';
        return 'Brittle';
    };

    var dynamicTokenPenalty = function (selector) {
        var text = String(selector || '');
        var penalty = 0;
        if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(text)) penalty += 18;
        if (/:r[0-9a-z]+:/i.test(text)) penalty += 18;
        if (/\b(?:css|sc|emotion|styled|svelte|jsx)-[a-z0-9_-]{3,}\b/i.test(text)) penalty += 12;
        if (/\b[a-z][a-z0-9_-]*-\d{5,}\b/i.test(text)) penalty += 6;
        if (/\b\d{6,}\b/.test(text)) penalty += 8;
        return penalty;
    };

    var scoreLocator = function (item) {
        var score = 0;
        var matches = Number(item.matchCount || 0);
        if (matches === 1) score += 45;
        else if (matches > 1) score += 8;
        var stability = item.stability || (matches === 1 ? 'stable' : 'ok');
        if (stability === 'stable') score += 30;
        else if (stability === 'ok') score += 15;
        var selector = String(item.selector || '');
        var lower = selector.toLowerCase();
        var reason = String(item.reason || '');
        if (item.type === 'semantic') {
            if (/^getbytestid\(/.test(lower)) score += 24;
            else if (/^getby(?:role|label)\(/.test(lower)) score += 22;
            else if (/^getby(?:placeholder|alttext|title)\(/.test(lower)) score += 18;
            else if (/^getbytext\(/.test(lower)) score += 14;
            else score += 12;
        } else if (/data-(?:testid|test-id|test|qa|cy|automation-id|action)\b/.test(lower)) {
            score += 20;
        } else if (item.type === 'id' || /^#/.test(selector.replace(/^css=/i, '')) || /\[@id=/.test(lower)) {
            score += 18;
        } else if (/(?:[@\[]|\b)(?:name|aria-label|placeholder|title|alt|for|formcontrolname|role)=/.test(lower)) {
            score += 14;
        } else if (item.type === 'sel') {
            score += 8;
        } else if (item.type === 'xpath') {
            score += 6;
        } else {
            score += 4;
        }
        if (/absolute|index-based/i.test(reason)) score -= 25;
        if (/dynamic|hashed|volatile/i.test(reason)) score -= 12;
        score -= dynamicTokenPenalty(selector);
        if ((selector.match(/>/g) || []).length > 3) score -= 6;
        if (matches > 1) score -= 15;
        if (selector.length > 72) score -= Math.min(4, Math.ceil((selector.length - 72) / 40));
        return Math.max(0, Math.min(100, Math.round(score)));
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
            var entry = {
                group: group,
                type: item.type,
                selector: item.selector,
                highlightLocator: item.highlightLocator || item.selector,
                matchCount: item.matchCount,
                unique: item.matchCount === 1,
                stability: item.stability || (item.matchCount === 1 ? 'stable' : 'ok'),
                reason: item.reason || '',
                recommended: false,
            };
            entry.score = scoreLocator(entry);
            entry.scoreLabel = scoreLabelFor(entry.score);
            items.push(entry);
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

        var addSemantic = function (selector, reason, stability) {
            var value = String(selector || '').trim();
            if (!value) return;
            var resolver = window.__qaSpyLiteResolveLocator;
            if (typeof resolver !== 'function') return;
            var matches = [];
            try {
                var resolved = resolver(scope, value);
                matches = (resolved && resolved.matches) || [];
            } catch (_) {
                return;
            }
            if (!matches.length || matches.indexOf(element) < 0) return;
            var unique = matches.length === 1;
            pushItem('semantic', {
                type: 'semantic',
                selector: value,
                highlightLocator: value,
                matchCount: matches.length,
                stability: unique ? (stability || 'stable') : 'fragile',
                reason: reason + (unique ? '' : ' (multiple matches)'),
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

        var semanticAttrs = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-cy', 'data-automation-id', 'data-action', 'aria-label', 'name', 'placeholder', 'title', 'role', 'alt', 'for', 'type', 'formcontrolname'];
        var testAttrs = ['data-testid', 'data-test-id', 'data-test', 'data-qa', 'data-cy', 'data-automation-id', 'data-action'];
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

        // Semantic / Playwright locators
        var semanticTestId = String(element.getAttribute && element.getAttribute('data-testid') || '').trim();
        if (semanticTestId && semanticTestId.length <= 100) {
            addSemantic('getByTestId(' + quotePlaywrightString(semanticTestId) + ')', 'semantic test id', 'stable');
        }
        var semanticRole = roleForElement(element);
        if (semanticRole) {
            var semanticAccessible = accessibleNameFor(element);
            if (semanticAccessible && semanticAccessible.length <= 80) {
                addSemantic('getByRole(' + quotePlaywrightString(semanticRole) + ', { name: ' + quotePlaywrightString(semanticAccessible) + ', exact: true })', 'semantic role + name', 'stable');
            }
        }
        var semanticLabel = labelTextForElement(element);
        if (semanticLabel && semanticLabel.length <= 80) {
            var semanticLabelRole = roleForElement(element);
            var labelEligible = ['input', 'textarea', 'select', 'button', 'meter', 'output', 'progress'].indexOf(tag) >= 0
                || ['textbox', 'checkbox', 'radio', 'combobox', 'searchbox', 'slider', 'spinbutton', 'switch', 'button'].indexOf(semanticLabelRole) >= 0;
            if (labelEligible) {
                addSemantic('getByLabel(' + quotePlaywrightString(semanticLabel) + ', { exact: true })', 'semantic label', 'stable');
            }
        }
        var semanticPlaceholder = String(element.getAttribute && element.getAttribute('placeholder') || '').trim();
        if (semanticPlaceholder && semanticPlaceholder.length <= 80) {
            addSemantic('getByPlaceholder(' + quotePlaywrightString(semanticPlaceholder) + ', { exact: true })', 'semantic placeholder', 'stable');
        }
        var semanticAlt = String(element.getAttribute && element.getAttribute('alt') || '').trim();
        if (semanticAlt && semanticAlt.length <= 80) {
            addSemantic('getByAltText(' + quotePlaywrightString(semanticAlt) + ', { exact: true })', 'semantic alt text', 'stable');
        }
        var semanticTitle = String(element.getAttribute && element.getAttribute('title') || '').trim();
        if (semanticTitle && semanticTitle.length <= 80) {
            addSemantic('getByTitle(' + quotePlaywrightString(semanticTitle) + ', { exact: true })', 'semantic title', 'stable');
        }
        if (text && text.length <= 80 && !/^[\d\s.,:;%$€£+\-()/]+$/.test(text)) {
            addSemantic('getByText(' + quotePlaywrightString(text) + ', { exact: true })', 'semantic text', 'ok');
        }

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
        buildScopedCssSelectors(element, scope).forEach(function (entry) {
            addCss('css', entry.selector, 'css=' + entry.selector, {
                type: 'css',
                stability: 'stable',
                reason: entry.reason,
            });
        });
        buildScopedPositionalCss(element, scope).forEach(function (entry) {
            addCss('css', entry.selector, 'css=' + entry.selector, {
                type: 'css',
                stability: 'fragile',
                reason: entry.reason,
            });
        });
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
            var exactTextXpath = '//' + tag + '[normalize-space(.)=' + quoteXpath(text) + ']';
            var exactTextMatches = queryXpath(scope, element, exactTextXpath);
            var exactTextIndex = exactTextMatches.indexOf(element) + 1;
            if (exactTextMatches.length && exactTextIndex > 0) {
                addXpath('xpath', exactTextXpath, {
                    stability: exactTextMatches.length === 1 ? 'stable' : 'ok',
                    reason: exactTextMatches.length === 1 ? 'visible text' : 'visible text (multiple matches)',
                });
                if (exactTextMatches.length > 1) {
                    addXpath('xpath', '(' + exactTextXpath + ')[' + exactTextIndex + ']', {
                        stability: 'fragile',
                        reason: 'index-based (text)',
                    });
                }
            }
        }
        var anchorRelative = buildAnchorRelativeXpath(element, scope);
        if (anchorRelative) {
            addXpath('xpath', anchorRelative, { stability: 'ok', reason: 'relative to anchor' });
        }
        buildScopedRelativeXpaths(element, scope).forEach(function (entry) {
            addXpath('xpath', entry.selector, {
                stability: 'stable',
                reason: entry.reason,
            });
        });
        buildDescendantAnchoredXpaths(element, scope).forEach(function (entry) {
            addXpath('xpath', entry.selector, {
                stability: 'ok',
                reason: entry.reason,
            });
        });
        buildScopedPositionalXpaths(element, scope).forEach(function (entry) {
            addXpath('xpath', entry.selector, {
                stability: 'fragile',
                reason: entry.reason,
            });
        });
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
                    var payloadAbsolute = isAbsoluteLocatorValue(raw);
                    pushItem('xpath', {
                        type: 'xpath',
                        selector: raw,
                        highlightLocator: 'xpath=' + raw,
                        matchCount: xInfo.count,
                        stability: payloadAbsolute ? 'fragile' : (xInfo.count === 1 ? 'stable' : 'ok'),
                        reason: payloadAbsolute ? 'absolute path (spy fallback)' : 'spy recommendation',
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
        var payloadItem = items.find(matchesPayload) || null;
        var isRunnerCompatibleItem = function (item) {
            return !!(item && item.selector && item.type !== 'semantic' && !/^getBy/i.test(String(item.selector)));
        };
        var compareRanked = function (a, b) {
            var scoreDiff = (b.score || 0) - (a.score || 0);
            if (scoreDiff) return scoreDiff;
            var lengthDiff = String(a.selector || '').length - String(b.selector || '').length;
            if (lengthDiff) return lengthDiff;
            if (a.unique !== b.unique) return a.unique ? -1 : 1;
            return 0;
        };
        var rankedForRecommendation = items.slice().sort(compareRanked);
        var runnerRanked = rankedForRecommendation.filter(isRunnerCompatibleItem);
        var topItem = rankedForRecommendation[0] || null;
        var recommended = runnerRanked.find(function (item) {
            return item.unique && !isAbsoluteLocatorValue(item.selector, item.reason);
        }) || runnerRanked.find(function (item) { return item.unique; })
            || runnerRanked[0]
            || payloadItem
            || topItem
            || items[0]
            || null;
        if (recommended) recommended.recommended = true;

        var groupMeta = [
            { key: 'id', title: 'ID · Name · Test attributes', note: 'most stable' },
            { key: 'semantic', title: 'Semantic (Playwright)', note: 'role, label, testid, text' },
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

        var ranked = items.slice().sort(compareRanked);
        var bundleSeen = new Set();
        var alternatives = [];
        ranked.forEach(function (item) {
            if (!isRunnerCompatibleItem(item)) return;
            if (recommended && item.selector === recommended.selector) return;
            if (bundleSeen.has(item.selector)) return;
            bundleSeen.add(item.selector);
            alternatives.push({
                selector: item.selector,
                highlightLocator: item.highlightLocator || item.selector,
                type: item.type,
                group: item.group,
                score: item.score,
                scoreLabel: item.scoreLabel,
                stability: item.stability,
                matchCount: item.matchCount,
                unique: item.unique,
                reason: item.reason,
            });
        });
        var bundlePrimary = recommended ? {
            selector: recommended.selector,
            type: recommended.type,
            group: recommended.group,
            score: recommended.score,
            scoreLabel: recommended.scoreLabel,
            stability: recommended.stability,
            matchCount: recommended.matchCount,
            unique: recommended.unique,
            reason: recommended.reason,
        } : null;

        return {
            tag: tag,
            label: label,
            total: items.length,
            groups: groups,
            score: recommended ? recommended.score : 0,
            scoreLabel: recommended ? recommended.scoreLabel : '',
            bundle: {
                primary: bundlePrimary,
                alternatives: alternatives,
            },
        };
    };

    var parseJsStringAt = function (text, index) {
        var raw = String(text || '');
        var quote = raw.charAt(index);
        if (quote !== "'" && quote !== '"') return null;
        var value = '';
        var i = index + 1;
        while (i < raw.length) {
            var ch = raw.charAt(i);
            if (ch === '\\') {
                var next = raw.charAt(i + 1);
                if (next === 'n') value += '\n';
                else if (next === 't') value += '\t';
                else if (next === 'r') value += '\r';
                else value += next;
                i += 2;
                continue;
            }
            if (ch === quote) return { value: value, end: i + 1 };
            value += ch;
            i += 1;
        }
        return null;
    };

    var parseSemanticCall = function (rawInput) {
        var raw = String(rawInput == null ? '' : rawInput).trim();
        var match = /^(getBy(?:TestId|Role|Label|Placeholder|Text|AltText|Title))\s*\(([\s\S]*)\)\s*$/i.exec(raw);
        if (!match) return null;
        var body = match[2].trim();
        var first = parseJsStringAt(body, 0);
        if (!first) return null;
        var rest = body.slice(first.end).trim();
        var options = { name: '', exact: false };
        if (rest.charAt(0) === ',') {
            var opts = rest.slice(1).trim();
            var nameMatch = /\bname\s*:\s*/.exec(opts);
            if (nameMatch) {
                var parsedName = parseJsStringAt(opts, nameMatch.index + nameMatch[0].length);
                if (parsedName) options.name = parsedName.value;
            }
            if (/\bexact\s*:\s*true\b/.test(opts)) options.exact = true;
        }
        return { method: match[1].toLowerCase(), value: first.value, name: options.name, exact: options.exact };
    };

    var quotePlaywrightString = function (value) {
        return "'" + String(value == null ? '' : value)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/\r/g, '\\r')
            .replace(/\n/g, '\\n') + "'";
    };

    var labelTextForElement = function (element) {
        if (!element || !element.getAttribute) return '';
        var aria = element.getAttribute('aria-label');
        if (aria && String(aria).trim()) return normalizeText(aria);
        var labelledby = element.getAttribute('aria-labelledby');
        if (labelledby) {
            var doc = element.ownerDocument || document;
            var parts = String(labelledby).split(/\s+/).map(function (id) {
                var node = doc.getElementById(id);
                return node ? normalizeText(node.innerText || node.textContent || '') : '';
            }).filter(Boolean);
            if (parts.length) return parts.join(' ');
        }
        var tag = String(element.tagName || '').toLowerCase();
        var formControl = ['input', 'textarea', 'select', 'button', 'meter', 'output', 'progress'].indexOf(tag) >= 0;
        if (formControl) {
            var id = String(element.id || '').trim();
            if (id) {
                try {
                    var doc2 = element.ownerDocument || document;
                    var labels = doc2.querySelectorAll('label');
                    for (var i = 0; i < labels.length; i += 1) {
                        if (String(labels[i].getAttribute('for') || '') === id) {
                            var text = normalizeText(labels[i].innerText || labels[i].textContent || '');
                            if (text) return text;
                        }
                    }
                } catch (_) {}
            }
            try {
                var closest = element.closest ? element.closest('label') : null;
                if (closest) {
                    var text2 = normalizeText(closest.innerText || closest.textContent || '');
                    if (text2) return text2;
                }
            } catch (_) {}
        }
        return '';
    };

    var accessibleNameFor = function (element) {
        if (!element || !element.getAttribute) return '';
        var labelled = labelTextForElement(element);
        if (labelled) return labelled;
        var tag = String(element.tagName || '').toLowerCase();
        var type = String(element.getAttribute('type') || '').toLowerCase();
        if (tag === 'input' && ['button', 'submit', 'reset'].indexOf(type) >= 0) {
            var val = element.getAttribute('value');
            if (val && String(val).trim()) return normalizeText(val);
        }
        if (tag === 'img') {
            var alt = element.getAttribute('alt');
            if (alt && String(alt).trim()) return normalizeText(alt);
        }
        var text = normalizeText(element.innerText || element.textContent || '');
        if (text) return text;
        var title = element.getAttribute('title');
        if (title && String(title).trim()) return normalizeText(title);
        var placeholder = element.getAttribute('placeholder');
        if (placeholder && String(placeholder).trim()) return normalizeText(placeholder);
        return '';
    };

    var roleForElement = function (element) {
        if (!element || !element.getAttribute) return '';
        var explicit = String(element.getAttribute('role') || '').trim().toLowerCase();
        if (explicit) return explicit.split(/\s+/)[0];
        var tag = String(element.tagName || '').toLowerCase();
        var type = String(element.getAttribute('type') || '').trim().toLowerCase();
        if (tag === 'button') return 'button';
        if (tag === 'a' && element.hasAttribute && element.hasAttribute('href')) return 'link';
        if (tag === 'textarea') return 'textbox';
        if (tag === 'select') return 'combobox';
        if (tag === 'input') {
            if (['button', 'submit', 'reset', 'image'].indexOf(type) >= 0) return 'button';
            if (type === 'checkbox') return 'checkbox';
            if (type === 'radio') return 'radio';
            if (type === 'search') return 'searchbox';
            if (type === 'range') return 'slider';
            if (type === 'number') return 'spinbutton';
            return 'textbox';
        }
        if (tag === 'img') return 'img';
        if (/^h[1-6]$/.test(tag)) return 'heading';
        if (tag === 'ul' || tag === 'ol') return 'list';
        if (tag === 'li') return 'listitem';
        if (tag === 'nav') return 'navigation';
        if (tag === 'main') return 'main';
        if (tag === 'form') return 'form';
        var editable = element.getAttribute('contenteditable');
        if (editable === '' || editable === 'true') return 'textbox';
        return '';
    };

    var semanticTextMatchesValue = function (candidate, expected, exact, caseInsensitive) {
        var current = normalizeText(candidate);
        var target = normalizeText(expected);
        if (!target) return false;
        if (exact) return current === target;
        if (caseInsensitive) return current.toLowerCase().indexOf(target.toLowerCase()) >= 0;
        return current.indexOf(target) >= 0;
    };

    var resolveSemanticMatches = function (scope, parsed) {
        var strategy = parsed.strategy;
        var expected = String(parsed.selector || '');
        var insensitive = !parsed.exact;
        if (strategy === 'testid') {
            return queryCss(scope, '[data-testid="' + attrEscape(expected) + '"]');
        }
        if (strategy === 'placeholder') {
            return queryCss(scope, '[placeholder]').filter(function (el) {
                return semanticTextMatchesValue(el.getAttribute('placeholder'), expected, parsed.exact, insensitive);
            });
        }
        if (strategy === 'alt') {
            return queryCss(scope, '[alt]').filter(function (el) {
                return semanticTextMatchesValue(el.getAttribute('alt'), expected, parsed.exact, insensitive);
            });
        }
        if (strategy === 'title') {
            return queryCss(scope, '[title]').filter(function (el) {
                return semanticTextMatchesValue(el.getAttribute('title'), expected, parsed.exact, insensitive);
            });
        }
        if (strategy === 'label') {
            var labelCandidates = queryCss(scope, 'input, textarea, select, button, meter, output, progress, [role], [aria-label], [aria-labelledby]');
            return labelCandidates.filter(function (el) {
                var name = labelTextForElement(el);
                return name && semanticTextMatchesValue(name, expected, parsed.exact, insensitive);
            });
        }
        if (strategy === 'role') {
            var role = expected.toLowerCase();
            var roleName = String(parsed.name || '');
            var roleCandidates = queryCss(scope, 'button, a[href], input, textarea, select, img, h1, h2, h3, h4, h5, h6, [role], [aria-label], [contenteditable="true"]');
            return roleCandidates.filter(function (el) {
                if (roleForElement(el) !== role) return false;
                if (!roleName) return true;
                var name = accessibleNameFor(el);
                return name && semanticTextMatchesValue(name, roleName, parsed.exact, insensitive);
            });
        }
        if (strategy === 'text') {
            var textExpected = normalizeText(expected);
            var all = queryCss(scope, '*');
            var matched = all.filter(function (el) {
                var text = normalizeText(el.innerText || el.textContent || '');
                if (!text) return false;
                return semanticTextMatchesValue(text, textExpected, parsed.exact, insensitive);
            });
            return matched.filter(function (el) {
                return !matched.some(function (other) {
                    return other !== el && el.contains && el.contains(other);
                });
            });
        }
        return [];
    };

    var parseLocator = function (rawInput) {
        var raw = String(rawInput == null ? '' : rawInput).trim();
        if (!raw) return null;
        var semantic = parseSemanticCall(raw);
        if (semantic) {
            if (semantic.method === 'getbytestid') return { strategy: 'testid', selector: semantic.value, exact: true };
            if (semantic.method === 'getbyrole') return { strategy: 'role', selector: semantic.value, name: semantic.name, exact: semantic.exact };
            if (semantic.method === 'getbylabel') return { strategy: 'label', selector: semantic.value, exact: semantic.exact };
            if (semantic.method === 'getbyplaceholder') return { strategy: 'placeholder', selector: semantic.value, exact: semantic.exact };
            if (semantic.method === 'getbytext') return { strategy: 'text', selector: semantic.value, exact: semantic.exact };
            if (semantic.method === 'getbyalttext') return { strategy: 'alt', selector: semantic.value, exact: semantic.exact };
            if (semantic.method === 'getbytitle') return { strategy: 'title', selector: semantic.value, exact: semantic.exact };
        }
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
            } else if (['testid', 'label', 'role', 'placeholder', 'text', 'alt', 'title'].indexOf(parsed.strategy) >= 0) {
                matches = resolveSemanticMatches(scope, parsed);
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

    window.__qaSpyLiteExposeTarget = async function(scope, payload) {
        var chain = payload && Array.isArray(payload.exposureChain) ? payload.exposureChain : [];
        var resolver = window.__qaSpyLiteResolveLocator;
        if (typeof resolver !== 'function') return { ok: false, error: 'Locator helper unavailable.' };
        var doc = (scope && scope.ownerDocument) || document;
        var wait = function(ms) { return new Promise(function(resolve) { setTimeout(resolve, ms); }); };
        var isVisible = function(el) {
            try {
                if (!el || !el.isConnected) return false;
                var rect = el.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return false;
                var style = (doc.defaultView || window).getComputedStyle(el);
                return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
            } catch (_) {
                return false;
            }
        };
        var targetVisible = function() {
            var resolved = resolver(scope, payload.locator);
            var matches = (resolved && resolved.matches) || [];
            return matches.some(isVisible);
        };
        var fire = function(el, type) {
            if (!el) return;
            var bubbles = !/(enter|leave)$/.test(type);
            var init = { bubbles: bubbles, cancelable: true, view: doc.defaultView || window };
            try {
                var Ctor = /^pointer/.test(type) && typeof window.PointerEvent === 'function'
                    ? window.PointerEvent
                    : window.MouseEvent;
                el.dispatchEvent(new Ctor(type, init));
            } catch (_) {
                try { el.dispatchEvent(new window.Event(type, { bubbles: bubbles, cancelable: true })); } catch (_) {}
            }
        };
        var hover = function(el) {
            ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointermove', 'mousemove'].forEach(function(type) {
                fire(el, type);
            });
        };
        var click = function(el) {
            var blockNavigation = function(event) {
                try { event.preventDefault(); } catch (_) {}
            };
            try { el.addEventListener('click', blockNavigation, true); } catch (_) {}
            ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function(type) {
                fire(el, type);
            });
            try { el.removeEventListener('click', blockNavigation, true); } catch (_) {}
        };
        var forceRevealTarget = function() {
            try {
                var resolved = resolver(scope, payload.locator);
                var target = ((resolved && resolved.matches) || [])[0];
                if (!target) return false;
                var node = target;
                var depth = 0;
                while (node && node.nodeType === 1 && depth < 16) {
                    var style = (doc.defaultView || window).getComputedStyle(node);
                    var rect = node.getBoundingClientRect ? node.getBoundingClientRect() : { width: 1, height: 1 };
                    var hidden = style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0'
                        || rect.width <= 0 || rect.height <= 0 || node === target;
                    if (hidden) {
                        var tag = String(node.tagName || '').toLowerCase();
                        var inlineTag = ['span', 'a', 'button', 'strong', 'em', 'b', 'i', 'label'].indexOf(tag) >= 0;
                        node.style.setProperty('display', style.display === 'none' ? (inlineTag ? 'inline-block' : 'block') : style.display, 'important');
                        node.style.setProperty('visibility', 'visible', 'important');
                        node.style.setProperty('opacity', '1', 'important');
                        node.style.setProperty('pointer-events', 'auto', 'important');
                        node.style.setProperty('height', 'auto', 'important');
                        node.style.setProperty('max-height', 'none', 'important');
                        node.style.setProperty('overflow', 'visible', 'important');
                        node.style.setProperty('clip', 'auto', 'important');
                        node.style.setProperty('clip-path', 'none', 'important');
                        node.setAttribute('data-qaf-exposure-revealed', '1');
                    }
                    node = node.parentElement;
                    depth += 1;
                }
                return true;
            } catch (_) {
                return false;
            }
        };
        var discoverTrigger = function(target) {
            if (!target) return null;
            var current = target;
            for (var depth = 0; current && current.nodeType === 1 && depth < 16; depth += 1) {
                var labelledby = String(current.getAttribute && current.getAttribute('aria-labelledby') || '').trim();
                if (labelledby) {
                    var ids = labelledby.split(/\s+/).filter(Boolean);
                    for (var i = 0; i < ids.length; i += 1) {
                        var labelNode = doc.getElementById(ids[i]);
                        if (labelNode && labelNode !== target && !labelNode.contains(target) && !target.contains(labelNode)) {
                            var isControl = /^(button|a)$/i.test(labelNode.tagName || '')
                                || (labelNode.matches && labelNode.matches('[role="button"], [aria-haspopup], [aria-controls], [aria-expanded]'));
                            if (isControl) return labelNode;
                        }
                    }
                }
                var currentId = String(current.id || '').trim();
                if (currentId) {
                    try {
                        var controls = Array.prototype.slice.call(doc.querySelectorAll('[aria-controls], [aria-owns]'))
                            .filter(function(node) {
                                if (!node || node === target || node.contains(target) || target.contains(node)) return false;
                                var tokens = ((node.getAttribute('aria-controls') || '') + ' ' + (node.getAttribute('aria-owns') || '')).split(/\s+/);
                                return tokens.indexOf(currentId) >= 0;
                            });
                        if (controls.length) return controls[0];
                    } catch (_) {}
                }
                var role = String(current.getAttribute && current.getAttribute('role') || '').toLowerCase();
                var tag = String(current.tagName || '').toLowerCase();
                if (tag === 'li' || role === 'menuitem' || role === 'listitem') {
                    try {
                        var control = Array.prototype.slice.call(current.querySelectorAll('button, a, [role="button"], [aria-haspopup], [aria-controls]'))
                            .find(function(node) { return node !== target && !node.contains(target); });
                        if (control) return control;
                    } catch (_) {}
                }
                current = current.parentElement;
            }
            return null;
        };
        var attempted = 0;
        try {
            var resolvedTarget = resolver(scope, payload.locator);
            var targetEl = ((resolvedTarget && resolvedTarget.matches) || [])[0];
            if (!targetEl) return { ok: true, skipped: true, exposed: false };
            if (targetVisible()) return { ok: true, skipped: true, exposed: false };
            var steps = chain.slice(0, 4).map(function(item) { return { item: item }; });
            if (!steps.length) {
                var discovered = discoverTrigger(targetEl);
                if (discovered) {
                    steps = [{ element: discovered, raw: { action: 'hover', fallbackAction: 'click' } }];
                }
            }
            if (!steps.length) return { ok: true, skipped: true, exposed: false };
            for (var i = 0; i < steps.length; i += 1) {
                var entry = steps[i] || {};
                var step = entry.raw || entry.item || {};
                var trigger = entry.element || null;
                if (!trigger && step.locator) {
                    var resolvedTrigger = resolver(scope, step.locator);
                    trigger = ((resolvedTrigger && resolvedTrigger.matches) || [])[0];
                }
                if (!trigger) continue;
                attempted += 1;
                hover(trigger);
                await wait(110);
                if (targetVisible()) break;
                var action = String(step.action || 'hover').toLowerCase();
                var fallback = String(step.fallbackAction || 'click').toLowerCase();
                if (action === 'click' || fallback === 'click') {
                    click(trigger);
                    await wait(170);
                    if (targetVisible()) break;
                }
            }
            if (!targetVisible()) forceRevealTarget();
            await wait(40);
        } catch (error) {
            return { ok: false, error: String((error && error.message) || error), attempted: attempted, exposed: targetVisible() };
        }
        return { ok: true, attempted: attempted, exposed: targetVisible() };
    };
})();
