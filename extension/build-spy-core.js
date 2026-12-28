// Regenerates extension/content/spyLiteCore.js from the Electron classic spy script so the
// extension selector engine stays identical to the product spy. Run: node extension/build-spy-core.js
const fs = require('fs');
const path = require('path');
const srcPath = path.join(__dirname, '..', 'src', 'ui', 'automation', 'spyHookScripts.js');
const outPath = path.join(__dirname, 'content', 'spyLiteCore.js');
const src = fs.readFileSync(srcPath, 'utf8');
const startMarker = 'const injectXPathRecorderHooksScript = function';
const endMarker = 'const injectAdvancedSpyHooksScript = function';
const start = src.indexOf(startMarker);
const end = src.indexOf(endMarker);
if (start < 0 || end < 0 || end <= start) {
    throw new Error('Could not locate classic spy hook function in spyHookScripts.js');
}
const classic = src.slice(start, end).trim();
// Extension-only hook: the classic spy clears its last target during click deactivation,
// so keep the clicked element for the all-locators generator on the next poll.
const captureCall = 'blockNextClick();';
if (classic.split(captureCall).length !== 2) {
    throw new Error('Could not locate blockNextClick() call in classic spy hook');
}
const patchedClassic = classic.replace(
    captureCall,
    'blockNextClick();\n                    window.__qaSpyLiteCapturedElement = element;'
).replace(
    /(\? 'Locked' : 'Hover'\} )\u00c3\u00a2\u00e2\u201a\u00ac\u00c2\u00a2( \$\{formatTip\(element\)\})/,
    '$1\u2022$2'
);
const out = [
    '/* eslint-disable */',
    '// GENERATED FILE — do not edit by hand. Source: electron-v3/src/ui/automation/spyHookScripts.js (classic spy only).',
    '// Regenerate: node extension/build-spy-core.js',
    '(function () {',
    patchedClassic,
    '    window.__qaSpyLiteRunHook = injectXPathRecorderHooksScript;',
    '})();',
    '',
].join('\n');
fs.writeFileSync(outPath, out, 'utf8');
console.log('Wrote', outPath, '(' + out.length + ' bytes)');
