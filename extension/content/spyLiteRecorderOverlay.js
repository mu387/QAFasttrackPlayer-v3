(function () {
    if (window.__qaSpyLiteRecorderOverlayLoaded) return;
    window.__qaSpyLiteRecorderOverlayLoaded = true;

    let active = false;
    let options = { pointer: 'ring', ripple: true };
    let layer = null;
    let ring = null;
    let dot = null;
    let spotlight = null;
    let moveHandler = null;
    let downHandler = null;
    let lastX = -1000;
    let lastY = -1000;

    const ensureLayer = () => {
        if (layer && layer.isConnected) return;
        layer = document.createElement('div');
        layer.id = '__qaf-spy-rec-layer';
        layer.setAttribute('aria-hidden', 'true');
        layer.style.cssText = [
            'position:fixed',
            'inset:0',
            'pointer-events:none',
            'z-index:2147483646',
            'overflow:hidden',
        ].join(';');
        const root = document.documentElement || document.body;
        if (!root) return;

        if (options.pointer === 'spotlight') {
            spotlight = document.createElement('div');
            spotlight.className = 'qaf-rec-spotlight';
            spotlight.style.cssText = [
                'position:fixed', 'left:0', 'top:0', 'width:260px', 'height:260px', 'margin:0',
                'border-radius:50%', 'pointer-events:none',
                'box-shadow:0 0 0 9999px rgba(2,6,23,0.46)',
                'border:1px solid rgba(125,211,252,0.28)',
                'transform:translate(-50%,-50%)',
            ].join(';');
            layer.appendChild(spotlight);
        }
        if (options.pointer === 'ring') {
            ring = document.createElement('div');
            ring.className = 'qaf-rec-ring';
            ring.style.cssText = [
                'position:fixed', 'left:0', 'top:0', 'width:34px', 'height:34px', 'margin:0',
                'border-radius:50%', 'border:2.5px solid #22d3ee',
                'background:rgba(34,211,238,0.14)',
                'box-shadow:0 0 0 2px rgba(15,23,42,0.45),0 0 16px rgba(34,211,238,0.85)',
                'transform:translate(-50%,-50%)', 'pointer-events:none',
            ].join(';');
            layer.appendChild(ring);
        }
        if (options.pointer === 'dot') {
            dot = document.createElement('div');
            dot.className = 'qaf-rec-dot';
            dot.style.cssText = [
                'position:fixed', 'left:0', 'top:0', 'width:14px', 'height:14px', 'margin:0',
                'border-radius:50%', 'background:#22d3ee',
                'box-shadow:0 0 0 3px rgba(34,211,238,0.35),0 0 0 1.5px rgba(15,23,42,0.55)',
                'transform:translate(-50%,-50%)', 'pointer-events:none',
            ].join(';');
            layer.appendChild(dot);
        }
        root.appendChild(layer);
    };

    const movePointer = (x, y) => {
        lastX = Number(x) || 0;
        lastY = Number(y) || 0;
        const transform = `translate3d(${lastX}px, ${lastY}px, 0) translate(-50%, -50%)`;
        if (ring) ring.style.transform = transform;
        if (dot) dot.style.transform = transform;
        if (spotlight) spotlight.style.transform = transform;
    };

    const ripple = (x, y) => {
        if (!options.ripple || !layer || !layer.isConnected) return;
        const el = document.createElement('span');
        el.className = 'qaf-rec-ripple';
        el.style.cssText = [
            'position:fixed',
            `left:${Number(x) || 0}px`,
            `top:${Number(y) || 0}px`,
            'width:18px', 'height:18px', 'margin:0',
            'border-radius:50%', 'border:2.5px solid #22d3ee',
            'background:rgba(34,211,238,0.22)',
            'transform:translate(-50%,-50%) scale(0.4)',
            'opacity:0.95',
            'pointer-events:none',
        ].join(';');
        layer.appendChild(el);
        const remove = () => { try { el.remove(); } catch (_) {} };
        const keyframes = [
            { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0.95 },
            { transform: 'translate(-50%, -50%) scale(4.2)', opacity: 0 },
        ];
        try {
            if (typeof el.animate === 'function') {
                const animation = el.animate(keyframes, { duration: 650, easing: 'ease-out', fill: 'forwards' });
                animation.onfinish = remove;
                setTimeout(remove, 900);
                return;
            }
        } catch (_) {}
        setTimeout(remove, 720);
    };

    const removeLayer = () => {
        if (layer) {
            try { layer.remove(); } catch (_) {}
        }
        layer = null;
        ring = null;
        dot = null;
        spotlight = null;
    };

    const stop = () => {
        active = false;
        if (moveHandler) {
            window.removeEventListener('pointermove', moveHandler, true);
            window.removeEventListener('mousemove', moveHandler, true);
        }
        if (downHandler) {
            window.removeEventListener('pointerdown', downHandler, true);
        }
        moveHandler = null;
        downHandler = null;
        removeLayer();
        return true;
    };

    const start = opts => {
        const next = Object.assign({ pointer: 'ring', ripple: true }, opts || {});
        const pointer = ['ring', 'dot', 'spotlight', 'none'].includes(next.pointer) ? next.pointer : 'ring';
        options = { pointer, ripple: next.ripple !== false };
        const wasActive = active;
        if (wasActive) {
            removeLayer();
        }
        active = true;
        ensureLayer();
        if (lastX > -999 && lastY > -999) movePointer(lastX, lastY);
        if (!moveHandler) {
            moveHandler = event => movePointer(event.clientX, event.clientY);
            window.addEventListener('pointermove', moveHandler, true);
            window.addEventListener('mousemove', moveHandler, true);
        }
        if (!downHandler) {
            downHandler = event => {
                movePointer(event.clientX, event.clientY);
                ripple(event.clientX, event.clientY);
            };
            window.addEventListener('pointerdown', downHandler, true);
        }
        return true;
    };

    window.__qaSpyLiteRecorderOverlay = { start, stop };
})();
