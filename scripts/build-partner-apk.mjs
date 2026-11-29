import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {isAbsolute, join, resolve} from 'node:path';
import {buildTool, flutter, mobile, mobileEnv, root, runTool} from './mobile-tools.mjs';

const apiUrl = process.argv[2] ?? process.env.SIHHAT_RELEASE_API_URL ?? 'https://sihhat.uz/api';
const url = new URL(apiUrl);
if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || /["%&|<>^!\s]/.test(apiUrl)) {
  throw new Error('Release API oddiy HTTPS manzili bo‘lishi kerak; login, query va fragment kiritmang.');
}
const baseUrl = url.href.replace(/\/$/, '');
const skipBuild = process.argv.includes('--skip-build');
const version = /^version:\s*(\d+\.\d+\.\d+)\+(\d+)\s*$/m.exec(readFileSync(join(mobile, 'pubspec.yaml'), 'utf8'));
if (!version) throw new Error('pubspec.yaml da versiya va build raqami kerak.');

const keyPropsPath = join(mobile, 'android/key.properties');
if (!existsSync(keyPropsPath)) {
  throw new Error('Avval npm run mobile:signing:init buyrug‘ini bajaring yoki mavjud key.properties ni sozlang.');
}

const apk = join(mobile, 'build/app/outputs/flutter-apk/app-release.apk');
if (!skipBuild || !existsSync(apk)) {
  runTool(flutter, [
    'build', 'apk', '--release',
    '--target=lib/partner_main.dart',
    '--target-platform=android-arm,android-arm64,android-x64',
    `--dart-define=API_BASE_URL=${baseUrl}`,
    '--dart-define=APP_FLAVOR=partner',
  ]);
}

const keyProps = Object.fromEntries(
  readFileSync(keyPropsPath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#') && line.includes('='))
    .map((line) => {
      const idx = line.indexOf('=');
      return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    }),
);
const storeFileRaw = (keyProps.storeFile ?? '').replace(/\\:/g, ':').replace(/\\\\/g, '\\');
const storeFilePath = isAbsolute(storeFileRaw) ? storeFileRaw : resolve(join(mobile, 'android'), storeFileRaw);
const apksignerPath = buildTool('apksigner');
runTool(
  apksignerPath,
  [
    'sign',
    '--min-sdk-version', '21',
    '--ks', storeFilePath,
    '--ks-key-alias', keyProps.keyAlias,
    '--ks-pass', 'env:SIHHAT_KS_PASS',
    '--key-pass', 'env:SIHHAT_KEY_PASS',
    '--v1-signing-enabled', 'true',
    '--v2-signing-enabled', 'true',
    '--v3-signing-enabled', 'true',
    apk,
  ],
  {
    env: {
      ...mobileEnv,
      SIHHAT_KS_PASS: keyProps.storePassword,
      SIHHAT_KEY_PASS: keyProps.keyPassword,
    },
  },
);

const signature = runTool(apksignerPath, ['verify', '--min-sdk-version', '21', '--verbose', '--print-certs', apk], {capture: true, includeStderr: true});
const certificate = /(?:Signer #\d+|V[\d.]+ Signer:)\s*certificate SHA-256 digest:\s*([0-9a-f]{64})/i.exec(signature)?.[1]
  ?? /certificate SHA-256 digest:\s*([0-9a-f]{64})/i.exec(signature)?.[1];
if (!certificate || /Android Debug/i.test(signature)) {
  const summary = signature.split(/\r?\n/).slice(0, 15).join('\n');
  throw new Error(`APK release kaliti bilan imzolanmagan (${apksignerPath}).\n${summary}`.trim());
}
if (!/Verified using v1 scheme \(JAR signing\):\s*true/i.test(signature) || !/Verified using v2 scheme \(APK Signature Scheme v2\):\s*true/i.test(signature)) {
  throw new Error(`APK universal v1+v2 imzo tekshiruvidan o‘tmadi.\n${signature}`.trim());
}

const manifest = runTool(buildTool('aapt'), ['dump', 'xmltree', apk, 'AndroidManifest.xml'], {capture: true});
const debuggable = /android:debuggable[^\n]*\(type 0x12\)(0x[0-9a-f]+)/i.exec(manifest)?.[1];
const cleartext = /android:usesCleartextTraffic[^\n]*\(type 0x12\)(0x[0-9a-f]+)/i.exec(manifest)?.[1];
if (!manifest.includes('uz.sihhat.partner') || (debuggable && Number(debuggable) !== 0) || cleartext === undefined || Number(cleartext) !== 0) {
  throw new Error('Partner Release manifesti uz.sihhat.partner emas yoki debuggable/HTTPga ruxsat bergan.');
}

const releaseDir = join(root, '.local/releases');
const apkDir = join(root, 'apk');
const adminsApkDir = join(root, 'admins apk');
mkdirSync(releaseDir, {recursive: true});
mkdirSync(apkDir, {recursive: true});
mkdirSync(adminsApkDir, {recursive: true});

const outRelease = join(releaseDir, 'sihhat-hamkor-t6.apk');
const outApkDir = join(apkDir, 'sihhat-hamkor-t6.apk');
const outAdminsDir = join(adminsApkDir, 'sihhat-hamkor-t6.apk');

copyFileSync(apk, outRelease);
copyFileSync(apk, outApkDir);
copyFileSync(apk, outAdminsDir);

const sha256 = createHash('sha256').update(readFileSync(outRelease)).digest('hex');
writeFileSync(
  join(releaseDir, 'android-partner-release.json'),
  JSON.stringify(
    {
      created_at: new Date().toISOString(),
      package_name: 'uz.sihhat.partner',
      app_label: 'Sihhat Hamkor',
      ui_theme: 'T6 Tungi Aurora + Y6 Kunduzgi (Lucide Pro Icons)',
      api_base_url: baseUrl,
      version_name: version[1],
      version_code: Number(version[2]),
      apk_sha256: sha256,
      certificate_sha256: certificate,
      signature_verified: true,
      debuggable: false,
      cleartext_allowed: false,
    },
    null,
    2,
  ) + '\n',
);

console.log(`Imzolangan Hamkorlar APK tayyor:`);
console.log(`  - admins apk/sihhat-hamkor-t6.apk`);
console.log(`  - apk/sihhat-hamkor-t6.apk`);
console.log(`  - .local/releases/sihhat-hamkor-t6.apk`);
console.log(`SHA-256: ${sha256}`);
