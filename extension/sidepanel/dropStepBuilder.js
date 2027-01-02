(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.qaDropStepBuilder = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const DROP_TOKEN_PREFIX = 'qaf:element:';

    function normalizeText(value) {
        return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    }

    function lower(value) {
        return String(value == null ? '' : value).trim().toLowerCase();
    }

    function truncate(value, max) {
        const text = normalizeText(value);
        if (!text) return '';
        const limit = Math.max(1, Number(max) || 60);
        return text.length > limit ? `${text.slice(0, limit).trim()}…` : text;
    }

    function xpathLiteral(value) {
        const text = String(value == null ? '' : value);
        if (text.indexOf("'") < 0) return `'${text}'`;
        if (text.indexOf('"') < 0) return `"${text}"`;
        return `concat('${text.split("'").join(`', "'", '`)}')`;
    }

    function attrLiteral(value) {
        return String(value == null ? '' : value).replace(/["\\]/g, '\\$&');
    }

    function parseDropToken(text) {
        const raw = String(text == null ? '' : text).trim();
        if (!raw || raw.indexOf(DROP_TOKEN_PREFIX) !== 0) return '';
        const token = raw.slice(DROP_TOKEN_PREFIX.length).trim();
        return /^[a-z0-9-]+$/i.test(token) ? token : '';
    }

    // ---------- inference ----------

    const CATEGORY_RULES = [
        { key: 'email', pattern: /e[\s_-]?mail/ },
        { key: 'password', pattern: /password|passwd|passphrase|\bpwd\b/ },
        { key: 'card number', pattern: /card[\s_-]?number|credit[\s_-]?card|cc[\s_-]?number|\bcardnumber\b/ },
        { key: 'card expiry', pattern: /expir(y|ation)|cc[\s_-]?exp|exp[\s_-]?date/ },
        { key: 'security code', pattern: /\bcvv\b|\bcvc\b|security[\s_-]?code|card[\s_-]?code/ },
        { key: 'verification code', pattern: /\botp\b|one[\s_-]?time|verification[\s_-]?code|verify[\s_-]?code|pin[\s_-]?code/ },
        { key: 'phone', pattern: /phone|mobile|telephone|\btel\b|cell[\s_-]?phone|msisdn/ },
        { key: 'first name', pattern: /first[\s_-]?name|given[\s_-]?name|\bfname\b/ },
        { key: 'last name', pattern: /last[\s_-]?name|sur[\s_-]?name|family[\s_-]?name|\blname\b/ },
        { key: 'full name', pattern: /full[\s_-]?name|your[\s_-]?name/ },
        { key: 'username', pattern: /user[\s_-]?name|user[\s_-]?id|\busername\b|\buserid\b/ },
        { key: 'zip code', pattern: /zip|postal/ },
        { key: 'country', pattern: /country/ },
        { key: 'state', pattern: /\bstate\b|province|region/ },
        { key: 'city', pattern: /\bcity\b|\btown\b/ },
        { key: 'address', pattern: /address|street/ },
        { key: 'company', pattern: /company|organi[sz]ation|\borg\b/ },
        { key: 'date of birth', pattern: /date[\s_-]?of[\s_-]?birth|\bdob\b|birth[\s_-]?date|birthday/ },
        { key: 'search', pattern: /search|query|keyword/ },
        { key: 'message', pattern: /message|comment|description|notes?\b|remarks?\b|feedback/ },
        { key: 'subject', pattern: /subject/ },
        { key: 'quantity', pattern: /quantity|\bqty\b/ },
        { key: 'amount', pattern: /amount|price|total/ },
        { key: 'website', pattern: /website|web[\s_-]?site|\burl\b/ },
    ];

    const AUTOCOMPLETE_CATEGORIES = {
        email: 'email',
        username: 'username',
        'current-password': 'password',
        'new-password': 'password',
        'one-time-code': 'verification code',
        tel: 'phone',
        'tel-national': 'phone',
        'given-name': 'first name',
        'family-name': 'last name',
        name: 'full name',
        'postal-code': 'zip code',
        'street-address': 'address',
        'address-line1': 'address',
        'address-level2': 'city',
        'address-level1': 'state',
        country: 'country',
        'country-name': 'country',
        organization: 'company',
        bday: 'date of birth',
        'cc-number': 'card number',
        'cc-exp': 'card expiry',
        'cc-csc': 'security code',
        url: 'website',
    };

    const TYPE_FIELDS = {
        email: 'email',
        password: 'password',
        tel: 'phone',
        search: 'search',
        url: 'website',
        number: 'number',
        date: 'date',
        'datetime-local': 'date',
        time: 'time',
        month: 'month',
        week: 'week',
    };

    function collectSignals(element) {
        const el = element || {};
        const attrs = el.attributes && typeof el.attributes === 'object' ? el.attributes : {};
        return [
            el.type, el.id, el.name, el.className, el.placeholder, el.ariaLabel, el.label,
            el.title, el.autocomplete, el.dataTestId, el.role,
            attrs.id, attrs.name, attrs.type, attrs.placeholder, attrs['aria-label'], attrs.title, attrs.autocomplete,
        ].map(value => String(value == null ? '' : value)).join(' ').toLowerCase();
    }

    function categoryFor(element) {
        const el = element || {};
        const type = lower(el.type);
        if (type && TYPE_FIELDS[type]) return TYPE_FIELDS[type];
        const autocomplete = lower(el.autocomplete).split(/\s+/)[0];
        if (autocomplete && AUTOCOMPLETE_CATEGORIES[autocomplete]) return AUTOCOMPLETE_CATEGORIES[autocomplete];
        const signals = collectSignals(el);
        if (!signals) return '';
        for (let i = 0; i < CATEGORY_RULES.length; i += 1) {
            if (CATEGORY_RULES[i].pattern.test(signals)) return CATEGORY_RULES[i].key;
        }
        return '';
    }

    function cleanField(value, options) {
        let text = normalizeText(value)
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .replace(/[_\-]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        text = text.replace(/^[*:]+|[*:]+$/g, '').trim();
        text = text.replace(/^(please\s+)?(enter|type|input|fill(\s+in)?|select)\s+/i, '').trim();
        text = text.replace(/^your\s+/i, '').trim();
        if (!text) return '';
        if (text.length > 42) text = text.slice(0, 42).trim();
        return options && options.preserveCase ? text : text.toLowerCase();
    }

    function fieldLabelFor(element) {
        const el = element || {};
        const placeholder = cleanField(el.placeholder);
        const usablePlaceholder = placeholder && placeholder.indexOf('@') < 0 && !/^e\.?g\.?/.test(placeholder) ? placeholder : '';
        return cleanField(el.label)
            || cleanField(el.ariaLabel)
            || cleanField(el.name)
            || cleanField(el.id)
            || usablePlaceholder
            || cleanField(el.dataTestId)
            || '';
    }

    function clickLabelFor(element) {
        const el = element || {};
        const text = normalizeText(el.text);
        if (text) return text.length > 60 ? `${text.slice(0, 60).trim()}…` : text;
        const keep = { preserveCase: true };
        return cleanField(el.label, keep)
            || cleanField(el.ariaLabel, keep)
            || cleanField(el.title, keep)
            || cleanField(el.placeholder, keep)
            || cleanField(el.name, keep)
            || cleanField(el.id, keep)
            || '';
    }

    function firstOptionText(options) {
        const list = Array.isArray(options) ? options : [];
        for (let i = 0; i < list.length; i += 1) {
            const option = list[i] || {};
            const text = normalizeText(option.text);
            if (!text) continue;
            const value = String(option.value == null ? '' : option.value).trim();
            if (value === '' || /^(select|choose|pick|please|--|none)/i.test(text)) continue;
            return text;
        }
        return '';
    }

    function inferElementAction(element) {
        const el = element || {};
        const tag = lower(el.tag);
        const type = lower(el.type);
        const role = lower(el.role);
        const category = categoryFor(el);
        const field = category || fieldLabelFor(el);

        if (tag === 'select') {
            const optionText = firstOptionText(el.options);
            return {
                action: 'select',
                category: category || '',
                description: `Select ${field || 'option'}`,
                selectText: optionText,
            };
        }
        if (tag === 'textarea' || el.contentEditable === true) {
            return { action: 'type', category: category || '', description: `Enter ${field || 'text'}` };
        }
        if (tag === 'input') {
            const checked = el.checked === true || lower(el.ariaChecked) === 'true' || lower(el.ariaPressed) === 'true';
            if (type === 'checkbox') {
                return { action: 'click', description: `${checked ? 'Uncheck' : 'Check'} ${clickLabelFor(el) || field || 'checkbox'}` };
            }
            if (type === 'radio') {
                return { action: 'click', description: `Select ${clickLabelFor(el) || field || 'option'}` };
            }
            if (['submit', 'button', 'reset', 'image'].indexOf(type) >= 0) {
                return { action: 'click', description: `Click ${clickLabelFor(el) || 'button'}` };
            }
            if (type === 'file') {
                const label = clickLabelFor(el) || field;
                return { action: 'click', description: label ? `Choose file ${label}` : 'Choose file' };
            }
            if (type === 'hidden') return null;
            return { action: 'type', category: category || '', description: `Enter ${field || 'value'}` };
        }
        const hasAriaChecked = el.ariaChecked != null && String(el.ariaChecked) !== '';
        const hasAriaPressed = el.ariaPressed != null && String(el.ariaPressed) !== '';
        if (role === 'switch' || role === 'checkbox' || role === 'radio' || hasAriaChecked || hasAriaPressed) {
            const checked = lower(el.ariaChecked) === 'true' || lower(el.ariaPressed) === 'true' || el.checked === true;
            const label = clickLabelFor(el) || field || role || 'toggle';
            if (role === 'radio') return { action: 'click', description: `Select ${label}` };
            if (role === 'checkbox') return { action: 'click', description: `${checked ? 'Uncheck' : 'Check'} ${label}` };
            return { action: 'click', description: `${checked ? 'Turn off' : 'Turn on'} ${label}` };
        }
        if (role === 'combobox') {
            return { action: 'click', description: `Open ${clickLabelFor(el) || field || 'dropdown'}` };
        }
        if (tag === 'button' || role === 'button' || role === 'menuitem' || role === 'tab' || role === 'link' || tag === 'a' || tag === 'summary') {
            return { action: 'click', description: `Click ${clickLabelFor(el) || 'element'}` };
        }
        const label = clickLabelFor(el) || field;
        return { action: 'click', description: `Click ${label || tag || 'element'}` };
    }

    // ---------- raw action builders ----------

    function buildElementDropRaw(metadata) {
        const meta = metadata || {};
        const locator = String(meta.locator || '').trim();
        if (!locator) return null;
        const element = meta.element && typeof meta.element === 'object' ? meta.element : {};
        const inferred = inferElementAction(element);
        if (!inferred) return null;
        const raw = {
            id: `drop-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            action: inferred.action,
            locator,
            locatorKind: meta.locatorKind || '',
            locatorScore: Number(meta.locatorScore) || 0,
            locatorStability: meta.locatorStability || '',
            locatorUnique: meta.locatorUnique === true,
            locatorMatchCount: Number(meta.locatorMatchCount) || 0,
            locatorType: meta.locatorType || '',
            locatorReason: meta.locatorReason || 'dropped from page',
            locatorFallback: meta.locatorFallback === true,
            iframeChain: Array.isArray(meta.iframeChain) ? meta.iframeChain : [],
            shadowChain: Array.isArray(meta.shadowChain) ? meta.shadowChain : [],
            exposureChain: [],
            alternatives: Array.isArray(meta.alternatives) ? meta.alternatives : [],
            target: meta.target && typeof meta.target === 'object' ? meta.target : {},
            url: meta.url || '',
            title: meta.title || '',
            timestamp: Date.now(),
            source: 'drop',
        };
        if (inferred.action === 'type') {
            raw.value = '';
        } else if (inferred.action === 'select') {
            raw.selectText = inferred.selectText || '';
            raw.value = inferred.selectText ? '' : '';
        }
        return { raw, inferred };
    }

    function buildFallbackDropRaw(data) {
        const input = data || {};
        const html = String(input.html || '').trim();
        const text = normalizeText(input.text || '');
        const uriList = String(input.uriList || '')
            .split(/\r?\n/)
            .map(line => line.trim())
            .filter(line => line && line.charAt(0) !== '#');

        let action = 'click';
        let selector = '';
        let value = '';
        let description = '';
        let targetTag = '';
        let targetText = '';

        if (html) {
            let doc = null;
            try { doc = new DOMParser().parseFromString(html, 'text/html'); } catch (_) { doc = null; }
            const node = doc && doc.body ? (doc.body.firstElementChild || null) : null;
            if (node) {
                const nodeTag = lower(node.tagName);
                const nodeText = normalizeText(node.textContent || '');
                const href = String((node.getAttribute && node.getAttribute('href')) || '').trim();
                const alt = String((node.getAttribute && node.getAttribute('alt')) || '').trim();
                const src = String((node.getAttribute && node.getAttribute('src')) || '').trim();
                const nameAttr = String((node.getAttribute && node.getAttribute('name')) || '').trim();
                const idAttr = String((node.getAttribute && node.getAttribute('id')) || '').trim();
                targetTag = nodeTag;
                targetText = truncate(nodeText || alt || idAttr || nameAttr || '', 60);
                if (nodeTag === 'a' && (nodeText || href)) {
                    if (nodeText && nodeText.length <= 120) {
                        selector = `linkText=${nodeText}`;
                        description = `Click link "${truncate(nodeText, 60)}"`;
                    } else if (href) {
                        selector = `//a[@href=${xpathLiteral(href)}]`;
                        description = `Click link ${truncate(href, 60)}`;
                    }
                } else if (nodeTag === 'img') {
                    if (alt) {
                        selector = `css=img[alt="${attrLiteral(alt)}"]`;
                        description = `Click image "${truncate(alt, 60)}"`;
                    } else if (src) {
                        selector = `css=img[src="${attrLiteral(src)}"]`;
                        description = `Click image ${truncate(src.split('/').pop() || src, 40)}`;
                    }
                } else if (nodeText) {
                    selector = `//${nodeTag || '*'}[normalize-space(.)=${xpathLiteral(nodeText)}]`;
                    description = `Click "${truncate(nodeText, 60)}"`;
                } else if (idAttr) {
                    selector = `id=${idAttr}`;
                    description = `Click ${truncate(idAttr, 60)}`;
                } else if (nameAttr) {
                    selector = `name=${nameAttr}`;
                    description = `Click ${truncate(nameAttr, 60)}`;
                }
            }
        }

        if (!selector && !value) {
            const candidate = text || uriList[0] || '';
            if (candidate && /^https?:\/\//i.test(candidate)) {
                action = 'navigate';
                value = candidate;
                description = `Navigate to ${truncate(candidate, 80)}`;
            } else if (candidate && candidate.length <= 120) {
                selector = `//*[normalize-space(.)=${xpathLiteral(candidate)}]`;
                description = `Click "${truncate(candidate, 60)}"`;
                targetText = truncate(candidate, 60);
            }
        }

        if (!selector && !value) return null;
        if (!description) description = action === 'navigate' ? `Navigate to ${truncate(value, 80)}` : 'Click element';

        const raw = {
            id: `drop-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            action,
            locator: selector,
            locatorKind: !selector || action === 'navigate'
                ? ''
                : (/^(css=|id=|name=|linkText=|partialLinkText=|className=|tagName=)/i.test(selector) ? 'css' : 'xpath'),
            locatorScore: 0,
            locatorUnique: false,
            locatorMatchCount: 0,
            locatorType: '',
            locatorReason: 'dropped text (best effort)',
            value,
            iframeChain: [],
            shadowChain: [],
            exposureChain: [],
            alternatives: [],
            target: {
                tagName: targetTag || (action === 'navigate' ? 'a' : ''),
                tag: targetTag || '',
                text: targetText,
                label: targetText,
            },
            url: '',
            title: '',
            timestamp: Date.now(),
            source: 'drop-fallback',
        };
        return { raw, inferred: { action, description } };
    }

    return {
        DROP_TOKEN_PREFIX,
        parseDropToken,
        inferElementAction,
        buildElementDropRaw,
        buildFallbackDropRaw,
    };
});
