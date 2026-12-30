/* QA FastTrack Interaction Recorder: isolated-world bridge to the service worker. */
(function () {
    if (window.__qaRecorderBridgeLoaded) return;
    window.__qaRecorderBridgeLoaded = true;

    var bridgeToken = 'bridge-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    try { document.documentElement.setAttribute('data-qa-recorder-bridge-token', bridgeToken); } catch (_) {}

    window.addEventListener('message', function (event) {
        var data = event && event.data;
        if (data && data.__qaPickElement === true && data.metadata) {
            try {
                var picked = chrome.runtime.sendMessage({
                    type: 'recorder:pickElement',
                    metadata: data.metadata,
                });
                if (picked && typeof picked.catch === 'function') picked.catch(function () {});
            } catch (_) {}
            return;
        }
        if (data && data.__qaDragStage === true && data.token) {
            try {
                var staged = chrome.runtime.sendMessage({
                    type: 'recorder:stageDragElement',
                    token: data.token,
                    metadata: data.metadata || null,
                });
                if (staged && typeof staged.catch === 'function') staged.catch(function () {});
            } catch (_) {}
            return;
        }
        if (!data || data.__qaRecorderMessage !== true || !data.action) return;
        try {
            var sent = chrome.runtime.sendMessage({
                type: 'recorder:action',
                action: data.action,
            });
            if (sent && typeof sent.catch === 'function') sent.catch(function () {});
        } catch (_) {}
    });

    // If the extension is reloaded/disabled the isolated context is orphaned; tell the page scripts
    // to remove any injected UI (pick-mode highlight, draggable attributes) so nothing lingers.
    var invalidationTimer = setInterval(function () {
        var alive = false;
        try {
            alive = !!(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
        } catch (_) {
            alive = false;
        }
        if (alive) return;
        clearInterval(invalidationTimer);
        try { window.postMessage({ __qaRecorderBridgeInvalid: true, token: bridgeToken }, '*'); } catch (_) {}
    }, 1500);
})();
