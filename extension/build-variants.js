// Builds extension variants from the source extension folder:
//   lite     - public Chrome Web Store build without the debugger permission/feature
//   advanced - full build with opt-in closed-shadow capture (debugger permission)
// Usage: node extension/build-variants.js [lite|advanced|all]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const sourceDir = __dirname;
const distDir = path.join(sourceDir, 'dist');
const variantArg = String(process.argv[2] || 'all').toLowerCase();
const variants = variantArg === 'all'
    ? ['lite', 'advanced']
    : [variantArg];
const allowed = new Set(['lite', 'advanced', 'all']);
if (!allowed.has(variantArg)) {
    console.error('Usage: node extension/build-variants.js [lite|advanced|all]');
    process.exit(1);
}

const excludeNames = new Set([
    'dist',
    'README.md',
    'build-spy-core.js',
    'build-variants.js',
    '.DS_Store',
]);

const LITE_DESCRIPTION =
    'Advanced spy and recorder for Salesforce, ServiceNow and any website. Capture elements inside open shadow DOM and frames, verify locators, try click/type in context, record screens with voice and pointer effects, and export locator bundles/Page Objects. Page data stays local unless you explicitly export or save it.';

function copyDir(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
        if (excludeNames.has(entry.name)) continue;
        const from = path.join(src, entry.name);
        const to = path.join(dest, entry.name);
        if (entry.isDirectory()) copyDir(from, to);
        else if (entry.isFile()) fs.copyFileSync(from, to);
    }
}

function buildVariant(variant) {
    const outName = variant === 'lite' ? 'qa-fasttrack-spy-lite' : 'qa-fasttrack-advanced-spy';
    const outDir = path.join(distDir, outName);
    fs.rmSync(outDir, { recursive: true, force: true });
    copyDir(sourceDir, outDir);

    const manifestPath = path.join(outDir, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (variant === 'lite') {
        manifest.permissions = (manifest.permissions || []).filter(p => p !== 'debugger');
        delete manifest.optional_permissions;
        manifest.description = LITE_DESCRIPTION;
    }
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

    let zipPath = null;
    if (process.platform === 'win32') {
        zipPath = path.join(distDir, outName + '.zip');
        if (fs.existsSync(zipPath)) fs.rmSync(zipPath, { force: true });
        const srcEsc = outDir.replace(/'/g, "''");
        const dstEsc = zipPath.replace(/'/g, "''");
        const ps = [
            '$ErrorActionPreference="Stop"',
            'Add-Type -AssemblyName System.IO.Compression.FileSystem',
            `$src='${srcEsc}'`,
            `$dst='${dstEsc}'`,
            'if (Test-Path -LiteralPath $dst) { Remove-Item -Force -LiteralPath $dst }',
            '$zip=[System.IO.Compression.ZipFile]::Open($dst,"Create")',
            '$sep=[string][char]92',
            '$slash=[string][char]47',
            'try { $root=(Resolve-Path -LiteralPath $src).Path.TrimEnd($sep.ToCharArray()); Get-ChildItem -LiteralPath $src -Recurse -File | ForEach-Object { $rel=$_.FullName.Substring($root.Length).TrimStart($sep.ToCharArray()).Replace($sep,$slash); [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$_.FullName,$rel) | Out-Null } } finally { $zip.Dispose() }',
        ].join('; ');
        execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], { stdio: 'ignore' });
    }
    console.log(`Built ${variant}: ${outDir}${zipPath ? ' -> ' + zipPath : ''}`);
}

fs.mkdirSync(distDir, { recursive: true });
for (const variant of variants) buildVariant(variant);
