// Closed shadow roots cannot be reached through element.shadowRoot. The references are
// collected through the DevTools protocol and stored in a per-window registry that the
// page scripts (spy hooks, switchToDom) can read.

const HOOK_SOURCE = `(function () {
    if (window.__qaClosedShadowHookInstalled) return;
    window.__qaClosedShadowHookInstalled = true;
    try {
        const registry = window.__qaClosedShadowRoots || (window.__qaClosedShadowRoots = new Map());
        const originalAttachShadow = Element.prototype.attachShadow;
        if (typeof originalAttachShadow !== 'function') return;
        Element.prototype.attachShadow = function (init) {
            const root = originalAttachShadow.call(this, init);
            try {
                if (init && init.mode === 'closed' && root && root.host === this) {
                    registry.set(this, root);
                }
            } catch (_) {}
            return root;
        };
    } catch (_) {}
})();`;

const hookedDrivers = new WeakSet();

const hasDevToolsCommands = driver =>
    !!driver && typeof driver.sendAndGetDevToolsCommand === 'function';

// Installs the attachShadow hook for future documents (top and frames) so closed roots
// created after this point are registered in window.__qaClosedShadowRoots.
const installClosedShadowHook = async driver => {
    if (!hasDevToolsCommands(driver) || hookedDrivers.has(driver)) return false;
    try {
        await driver.sendAndGetDevToolsCommand('Page.addScriptToEvaluateOnNewDocument', {
            source: HOOK_SOURCE,
        });
        hookedDrivers.add(driver);
        try {
            await driver.executeScript(HOOK_SOURCE);
        } catch (_) {}
        return true;
    } catch (_) {
        return false;
    }
};

// Registers already existing closed shadow roots (top document and frames) with each
// window's __qaClosedShadowRoots registry. Best effort: resolves to 0 when unavailable.
const seedClosedShadowRoots = async driver => {
    if (!hasDevToolsCommands(driver)) return 0;
    try {
        const doc = await driver.sendAndGetDevToolsCommand('DOM.getDocument', { depth: -1, pierce: true });
        const root = doc && doc.root;
        if (!root) return 0;
        const closedNodeIds = [];
        const walk = node => {
            if (!node) return;
            if (Array.isArray(node.shadowRoots)) {
                node.shadowRoots.forEach(shadowRoot => {
                    if (shadowRoot && shadowRoot.shadowRootType === 'closed' && shadowRoot.nodeId) {
                        closedNodeIds.push(shadowRoot.nodeId);
                    }
                    walk(shadowRoot);
                });
            }
            if (Array.isArray(node.children)) node.children.forEach(walk);
            if (node.contentDocument) walk(node.contentDocument);
        };
        walk(root);
        let registered = 0;
        for (const nodeId of closedNodeIds) {
            try {
                const resolved = await driver.sendAndGetDevToolsCommand('DOM.resolveNode', { nodeId });
                const objectId = resolved && resolved.object && resolved.object.objectId;
                if (!objectId) continue;
                const result = await driver.sendAndGetDevToolsCommand('Runtime.callFunctionOn', {
                    objectId,
                    functionDeclaration: 'function () { if (!this || !this.host) return false; const registry = window.__qaClosedShadowRoots || (window.__qaClosedShadowRoots = new Map()); registry.set(this.host, this); return true; }',
                    returnByValue: true,
                });
                if (result && result.result && result.result.value) registered += 1;
            } catch (_) {}
        }
        return registered;
    } catch (_) {
        return 0;
    }
};

// Chromium rejects element.sendKeys with "element not interactable" when the target sits
// inside a closed shadow root, even though focus() and keyboard events work normally.
const sendKeysToElement = async (driver, element, keys) => {
    try {
        return await element.sendKeys(keys);
    } catch (error) {
        if (!/not interactable/i.test(String((error && error.message) || ''))) throw error;
        const focused = await driver.executeScript(function (el) {
            if (!el) return false;
            try {
                el.focus();
            } catch (_) {}
            return true;
        }, element).catch(() => false);
        if (!focused) throw error;
        await driver.actions().sendKeys(keys).perform();
        return undefined;
    }
};

module.exports = {
    HOOK_SOURCE,
    installClosedShadowHook,
    seedClosedShadowRoots,
    sendKeysToElement,
};
