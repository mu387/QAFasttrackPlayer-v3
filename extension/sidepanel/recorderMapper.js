(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.qaRecorderMapper = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const RUNNER_HELPER_NAMES = new Set([
        'switchtoiframe', 'switchtodom', 'sendkey', 'waitforelement', 'waitfortext',
        'getelementvalue', 'ifexist', 'mobileclear', 'mobiletapoffset', 'mobiletoastexist',
        'mobilescroll', 'mobilescrolltotext', 'mobilescrolltotextup', 'mobilescrolltotextdown',
        'scrolltotext', 'click', 'exist', 'alertaccept', 'alertdismiss', 'clearinput',
        'scrollelement', 'maxbrowser', 'minbrowser', 'closebrowser', 'wait', 'selectall',
        'capture', 'focusout', 'switchbrowser', 'chainaction', 'visible', 'switchdom',
        'switchdom1', 'switchtocontext', 'switchtopath', 'defaultcontext',
    ]);

    const VALUE_REQUIRED_KEYWORDS = new Set(['sendkeys', 'navigate', 'select', 'scrolltotext']);

    const LOCATOR_OPTIONAL_KEYWORDS = new Set([
        'navigate', 'wait', 'scrolltotext', 'switchtoiframe', 'switchtodom', 'ifexist',
        'maxbrowser', 'minbrowser', 'closebrowser', 'switchbrowser', 'openwindow', 'opentab', 'closetab',
    ]);

    function normalizeName(value) {
        return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    }

    function normalizeText(value) {
        return String(value == null ? '' : value).trim().replace(/\s+/g, ' ');
    }

    function resolveActionProfile(raw) {
        const action = normalizeName(raw && raw.action);
        if (action === 'click') return { names: ['click'], valueMode: 'none' };
        if (action === 'doubleclick' || action === 'dblclick') return { names: ['doubleClick'], valueMode: 'none' };
        if (action === 'rightclick' || action === 'contextmenu') return { names: ['rightClick'], valueMode: 'none' };
        if (action === 'type' || action === 'input' || action === 'sendkeys' || action === 'fill') {
            return { names: ['sendKeys'], valueMode: 'text' };
        }
        if (action === 'clear' || action === 'clearinput') return { names: ['sendKey', 'clearInput'], valueMode: 'clear' };
        if (action === 'select') return { names: ['select'], valueMode: 'select' };
        if (action === 'hover' || action === 'hoverelement' || action === 'mouseover') {
            return { names: ['hoverElement'], valueMode: 'none' };
        }
        if (action === 'navigate' || action === 'goto' || action === 'openurl') {
            return { names: ['navigate'], valueMode: 'url' };
        }
        if (action === 'scrolltotext') return { names: ['scrollToText'], valueMode: 'text' };
        if (action === 'scroll' || action === 'scrollelement' || action === 'scrolltoelement') {
            return raw && raw.text
                ? { names: ['scrollToText', 'scrollToElement'], valueMode: 'text' }
                : { names: ['scrollToElement'], valueMode: 'none' };
        }
        if (action === 'wait') return { names: ['wait'], valueMode: 'optional' };
        if (action === 'exist') return { names: ['exist'], valueMode: 'none' };
        if (action === 'validateelement' || action === 'verify') return { names: ['validateElement'], valueMode: 'none' };
        return { names: [], valueMode: 'none' };
    }

    function findKeyword(keywords, candidateNames) {
        const list = Array.isArray(keywords) ? keywords : [];
        for (const name of candidateNames) {
            const normalized = normalizeName(name);
            const match = list.find(keyword => normalizeName(keyword && keyword.name) === normalized);
            if (match) return match;
        }
        return null;
    }

    function computeValue(raw, profile, keywordName) {
        const source = raw || {};
        if (profile.valueMode === 'clear') {
            return { value: normalizeName(keywordName) === 'sendkey' ? 'clear' : '', required: false };
        }
        if (profile.valueMode === 'select') {
            const explicit = normalizeText(source.value);
            if (/^(text|value|index|multiple)=/.test(explicit)) {
                return { value: explicit, required: true };
            }
            const text = normalizeText(source.selectText != null ? source.selectText : source.value);
            const optionValue = normalizeText(source.optionValue != null ? source.optionValue : source.selectValue);
            if (text) return { value: `text=${text}`, required: true };
            if (optionValue) return { value: `value=${optionValue}`, required: true };
            return { value: '', required: true };
        }
        if (profile.valueMode === 'text' || profile.valueMode === 'url') {
            const value = source.value == null ? '' : String(source.value);
            return { value, required: true };
        }
        if (profile.valueMode === 'optional') {
            return { value: source.value == null ? '' : String(source.value), required: false };
        }
        return { value: '', required: false };
    }

    function formatFrameSegment(item) {
        const selector = String(item && item.selector || '').trim();
        if (!selector) return '';
        const isCss = String(item && item.kind || '').toLowerCase() === 'css';
        return isCss && !/^css=/.test(selector) ? `css=${selector}` : selector;
    }

    function formatShadowHostToken(selector) {
        const text = String(selector || '').trim();
        if (!text) return '';
        if (/^(css|id|name|xpath)=/.test(text)) return `shadow(host=${text})`;
        return `shadow(host=css=${text})`;
    }

    function buildShadowTraversal(shadowChain) {
        const chain = Array.isArray(shadowChain) ? shadowChain : [];
        if (!chain.length) return '';
        if (chain.length === 1) return formatShadowHostToken(chain[0] && chain[0].selector);
        return chain.map(item => String(item && item.selector || '').trim()).filter(Boolean).join(' >> ');
    }

    function buildShadowHostedTraversal(iframeChain, shadowChain) {
        const steps = [];
        (iframeChain || []).forEach(item => {
            const hosts = Array.isArray(item && item.shadowHosts) ? item.shadowHosts : [];
            hosts.forEach(host => {
                const token = formatShadowHostToken(host);
                if (token) steps.push(token);
            });
            const selector = String(item && (item.cssSelector || item.selector) || '').trim();
            if (!selector) return;
            const frameSelector = /^(css|id|name|xpath|tagName|linkText|partialLinkText)=/.test(selector)
                ? selector
                : `css=${selector}`;
            steps.push(`iframe(selector=${frameSelector})`);
        });
        (shadowChain || []).forEach(item => {
            const token = formatShadowHostToken(item && item.selector);
            if (token) steps.push(token);
        });
        return steps.join(' -> ');
    }

    function buildContextHelpers(raw) {
        const source = raw || {};
        const iframeChain = Array.isArray(source.iframeChain)
            ? source.iframeChain
            : (Array.isArray(source.frameChain) ? source.frameChain : []);
        const shadowChain = Array.isArray(source.shadowChain) ? source.shadowChain : [];
        const before = [];
        const after = [];
        const hasShadowHostedFrame = iframeChain.some(item =>
            Array.isArray(item && item.shadowHosts) && item.shadowHosts.length > 0);
        if (hasShadowHostedFrame) {
            const traversal = buildShadowHostedTraversal(iframeChain, shadowChain);
            if (traversal) before.push(`switchToDom=:${traversal}`);
            if (before.length) after.push('switchToDom=:default');
            return { before, after };
        }
        if (iframeChain.length) {
            const path = iframeChain.map(formatFrameSegment).filter(Boolean).join(' >> ');
            if (path) before.push(`switchToIframe=:${path}`);
        }
        if (shadowChain.length) {
            const path = buildShadowTraversal(shadowChain);
            if (path) before.push(`switchToDom=:${path}`);
        }
        if (iframeChain.length) after.push('switchToIframe=:default');
        else if (shadowChain.length) after.push('switchToDom=:default');
        return { before, after };
    }

    function buildExposureHelpers(raw, targetLocator) {
        const chain = Array.isArray(raw && raw.exposureChain) ? raw.exposureChain : [];
        const helpers = [];
        chain.slice(0, 4).forEach(item => {
            const locator = String(item && (item.locator || item.selector) || '').trim();
            if (!locator || locator === targetLocator) return;
            const action = String(item && item.action || 'hover').toLowerCase() === 'click' ? 'click' : 'hover';
            const token = `sendKey=:${action}>>locator=${locator}`;
            if (!helpers.includes(token)) helpers.push(token);
        });
        if (helpers.length && targetLocator) {
            helpers.push(`waitForElement=:visible>>target=${targetLocator}`);
        }
        return helpers;
    }

    function parseHelperToken(token) {
        const text = String(token || '').trim();
        const equalsIndex = text.indexOf('=');
        if (equalsIndex <= 0) return null;
        const name = text.slice(0, equalsIndex).trim();
        let valueStart = equalsIndex + 1;
        if (text[valueStart] === ':') valueStart += 1;
        return { name, value: text.slice(valueStart).trim() };
    }

    function buildHelperAllowlist(catalogs) {
        const allow = new Set(RUNNER_HELPER_NAMES);
        const steps = catalogs && Array.isArray(catalogs.beforeAfterSteps) ? catalogs.beforeAfterSteps : [];
        steps.forEach(item => {
            const name = typeof item === 'string' ? item : item && item.name;
            if (name) allow.add(normalizeName(name));
        });
        return allow;
    }

    function validateHelperList(list, allow, fieldName) {
        const errors = [];
        const tokens = Array.isArray(list) ? list : (list ? [list] : []);
        tokens.forEach((token, index) => {
            const parsed = parseHelperToken(token);
            if (!parsed) {
                errors.push(`${fieldName}[${index}] must use name=:value.`);
                return;
            }
            if (!allow.has(normalizeName(parsed.name))) {
                errors.push(`${fieldName}[${index}] helper "${parsed.name}" is not supported by the runner.`);
            }
        });
        return errors;
    }

    function describeStep(raw, keywordName, value) {
        const target = raw && raw.target && typeof raw.target === 'object' ? raw.target : {};
        const label = normalizeText(target.label || target.text || target.placeholder || target.ariaLabel
            || target.name || target.id || target.tagName || 'element').slice(0, 80);
        const keyword = normalizeName(keywordName);
        let description = '';
        if (keyword === 'click') description = `Click ${label}`;
        else if (keyword === 'doubleclick') description = `Double click ${label}`;
        else if (keyword === 'rightclick') description = `Right click ${label}`;
        else if (keyword === 'sendkeys') description = `Enter "${String(value || '').slice(0, 100)}" in ${label}`;
        else if (keyword === 'clearinput') description = `Clear ${label}`;
        else if (keyword === 'sendkey' && normalizeName(value) === 'clear') description = `Clear ${label}`;
        else if (keyword === 'sendkey') description = `Send key "${String(value || '').slice(0, 60)}" to ${label}`;
        else if (keyword === 'select') description = `Select ${String(value || '').replace(/^[^=]+=/, '').slice(0, 80)} in ${label}`;
        else if (keyword === 'hoverelement') description = `Hover ${label}`;
        else if (keyword === 'navigate') description = `Navigate to ${String(value || '').slice(0, 120)}`;
        else if (keyword === 'scrolltotext') description = `Scroll to text "${String(value || '').slice(0, 80)}"`;
        else if (keyword === 'scrollelement') description = `Scroll to ${label}`;
        else description = `${keywordName} ${label}`;
        return description.slice(0, 255);
    }

    function validateMappedStep(step, catalogs) {
        const errors = [];
        const item = step || {};
        const keywordName = String(item.keywordName || '').trim();
        if (!keywordName) errors.push('Keyword name is required.');
        if (!item.keyword_ref || !/^[gc]:\d+$/.test(String(item.keyword_ref))) {
            errors.push('keyword_ref must use g:<id> or c:<id>.');
        }
        const keywords = catalogs && Array.isArray(catalogs.keywords) ? catalogs.keywords : [];
        if (keywords.length && keywordName && !findKeyword(keywords, [keywordName])) {
            errors.push(`Keyword "${keywordName}" is not in the QA FastTrack catalog.`);
        }
        const normalizedKeyword = normalizeName(keywordName);
        if (!LOCATOR_OPTIONAL_KEYWORDS.has(normalizedKeyword) && !String(item.xpath || '').trim()) errors.push('Locator is required.');
        if (VALUE_REQUIRED_KEYWORDS.has(normalizedKeyword) && !String(item.value == null ? '' : item.value).trim()) {
            errors.push(`Value is required for ${keywordName}.`);
        }
        const allow = buildHelperAllowlist(catalogs);
        errors.push(...validateHelperList(item.before_step || [], allow, 'before_step'));
        errors.push(...validateHelperList(item.after_step || [], allow, 'after_step'));
        if (Array.isArray(item.before_step) && String(item.before_step.join(';')).includes(';;')) {
            errors.push('before_step contains an empty helper token.');
        }
        if (Array.isArray(item.after_step) && String(item.after_step.join(';')).includes(';;')) {
            errors.push('after_step contains an empty helper token.');
        }
        return { ok: errors.length === 0, errors };
    }

    function mapRawActionToStep(raw, catalogs) {
        const errors = [];
        const input = raw || {};
        const profile = resolveActionProfile(input);
        if (!profile.names.length) {
            errors.push(`Unsupported recorded action "${String(input.action || '')}".`);
        }
        const keyword = findKeyword(catalogs && catalogs.keywords, profile.names);
        if (!keyword && profile.names.length) {
            errors.push(`Keyword "${profile.names[0]}" is not in the QA FastTrack catalog.`);
        }
        const locator = String(input.locator || input.xpath || '').trim();
        if (!locator && !LOCATOR_OPTIONAL_KEYWORDS.has(normalizeName(profile.names[0] || ''))) {
            errors.push('Recorded element locator is missing.');
        }
        const valueInfo = computeValue(input, profile, keyword && keyword.name);
        if (valueInfo.required && !String(valueInfo.value || '').trim()) {
            errors.push(`Value is required for ${keyword ? keyword.name : profile.names[0] || 'this action'}.`);
        }
        // Only context helpers (switchToIframe / switchToDom) are auto-added; exposure helpers stay manual.
        const contextHelpers = buildContextHelpers(input);
        const beforeStep = contextHelpers.before.slice();
        const afterStep = contextHelpers.after.slice();
        const keywordName = keyword ? String(keyword.name) : (profile.names[0] || '');
        const step = {
            id: input.id || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            rawAction: input.action || '',
            keywordName,
            keyword_ref: keyword ? keyword.ref : '',
            description: describeStep(input, keywordName, valueInfo.value),
            expected_output: '',
            xpath: locator,
            locatorKind: input.locatorKind || '',
            locatorScore: Number(input.locatorScore) || 0,
            locatorUnique: input.locatorUnique === true,
            locatorMatchCount: Number(input.locatorMatchCount) || 0,
            locatorType: input.locatorType || '',
            locatorReason: input.locatorReason || '',
            locatorFallback: input.locatorFallback === true,
            locatorEdited: input.locatorEdited === true,
            locatorVerified: input.locatorVerified === true,
            value: valueInfo.value,
            hasValue: valueInfo.value !== '' && valueInfo.value != null,
            before_step: beforeStep,
            after_step: afterStep,
            iframeChain: Array.isArray(input.iframeChain) ? input.iframeChain : (Array.isArray(input.frameChain) ? input.frameChain : []),
            shadowChain: Array.isArray(input.shadowChain) ? input.shadowChain : [],
            exposureChain: Array.isArray(input.exposureChain) ? input.exposureChain : [],
            alternatives: Array.isArray(input.alternatives) ? input.alternatives : [],
            target: input.target && typeof input.target === 'object' ? input.target : {},
            url: input.url || '',
            title: input.title || '',
            timestamp: Number(input.timestamp) || 0,
        };
        const validation = validateMappedStep(step, catalogs);
        if (validation.errors.length) errors.push(...validation.errors);
        return { ok: errors.length === 0, step, errors };
    }

    function mapRawActions(rawActions, catalogs) {
        const list = Array.isArray(rawActions) ? rawActions.slice() : [];
        if (list.some(item => Number(item && item.timestamp) > 0)) {
            list.sort((a, b) => (Number(a.timestamp) || 0) - (Number(b.timestamp) || 0));
        }
        const steps = [];
        const errors = [];
        list.forEach((raw, index) => {
            const result = mapRawActionToStep(raw, catalogs);
            if (result.ok) steps.push(result.step);
            else {
                steps.push(result.step);
                errors.push({ index, id: raw && raw.id || '', errors: result.errors });
            }
        });
        return { ok: errors.length === 0, steps, errors };
    }

    function toComponentSteps(steps) {
        return (Array.isArray(steps) ? steps : []).map((step, index) => {
            const item = {
                description: String(step.description || '').trim().slice(0, 255),
                expected_output: step.expected_output == null ? '' : String(step.expected_output),
                keyword_ref: step.keyword_ref || '',
                xpath: step.xpath || '',
                before_step: Array.isArray(step.before_step) ? step.before_step.slice() : [],
                after_step: Array.isArray(step.after_step) ? step.after_step.slice() : [],
            };
            if (step.componentStepId) item.id = Number(step.componentStepId);
            if (step.display_id != null) item.display_id = Number(step.display_id);
            else item.display_id = index + 1;
            if (step.keyword_id != null) item.keyword_id = Number(step.keyword_id);
            if (step.keyword_source) item.keyword_source = step.keyword_source;
            return item;
        });
    }

    function toDatasetSteps(steps, savedComponentSteps) {
        const saved = Array.isArray(savedComponentSteps) ? savedComponentSteps : [];
        return (Array.isArray(steps) ? steps : []).map((step, index) => {
            const savedStep = saved[index] || {};
            const id = Number(savedStep.id != null ? savedStep.id : step.componentStepId);
            return {
                display_id: Number(savedStep.display_id != null ? savedStep.display_id : (index + 1)),
                id,
                value: step.value == null ? '' : String(step.value),
            };
        }).filter(item => Number.isInteger(item.id) && item.id > 0);
    }

    const REPLAYABLE_KEYWORDS = new Set([
        'click', 'doubleclick', 'rightclick', 'hover', 'hoverelement', 'sendkeys', 'setsecure',
        'clearinput', 'select', 'selectall', 'copy', 'paste', 'sendkey', 'navigate',
        'scrolltoelement', 'scrollelement', 'scrolltotext', 'wait', 'waitforelement', 'waitfortext',
        'exist', 'validateelement', 'getelementvalue', 'switchtoiframe', 'switchtodom', 'focusout', 'ifexist',
        'maxbrowser', 'minbrowser', 'closebrowser', 'switchbrowser', 'openwindow', 'opentab', 'closetab',
    ]);

    function buildReplayPayload(step) {
        const item = step || {};
        const keywordName = String(item.keywordName || item.keyword || '').trim();
        const keyword = normalizeName(keywordName);
        if (!keyword) {
            return { ok: false, error: 'Replay requires a keyword.' };
        }
        if (!REPLAYABLE_KEYWORDS.has(keyword)) {
            return { ok: false, error: `Replay is not available for ${keywordName || 'this action'} yet.` };
        }
        const iframeChain = Array.isArray(item.iframeChain) ? item.iframeChain : [];
        return {
            ok: true,
            payload: {
                keyword: keywordName,
                locator: String(item.xpath == null ? '' : item.xpath),
                value: item.value == null ? '' : String(item.value),
                before_step: Array.isArray(item.before_step) ? item.before_step.slice() : [],
                after_step: Array.isArray(item.after_step) ? item.after_step.slice() : [],
                depth: iframeChain.length,
                iframeChain,
                shadowChain: Array.isArray(item.shadowChain) ? item.shadowChain : [],
                matchIndex: 0,
            },
        };
    }

    return {
        RUNNER_HELPER_NAMES,
        normalizeName,
        buildContextHelpers,
        buildExposureHelpers,
        buildHelperAllowlist,
        validateMappedStep,
        mapRawActionToStep,
        mapRawActions,
        toComponentSteps,
        toDatasetSteps,
        buildReplayPayload,
    };
});
