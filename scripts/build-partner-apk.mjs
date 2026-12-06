import {copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname, isAbsolute, join, resolve} from 'node:path';
import {buildTool, mobile, mobileEnv, root, runTool} from './mobile-tools.mjs';

const positionalArgs = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const partnerUrlRaw = positionalArgs[0] ?? process.env.SIHHAT_PARTNER_URL ?? 'https://www.sihhat.uz/hamkorlar';
const url = new URL(partnerUrlRaw);
if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || /["%&|<>^!\s]/.test(partnerUrlRaw)) {
  throw new Error('Hamkorlar APK manzili oddiy HTTPS URL bo‘lishi kerak (masalan https://www.sihhat.uz/hamkorlar).');
}
const partnerUrl = url.href.replace(/\/$/, '');
const skipBuild = process.argv.includes('--skip-build');
const skipTests = process.argv.includes('--skip-tests');

const partnerAndroid = join(root, 'apps/partner-android');
const gradlew = join(partnerAndroid, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');

const keyPropsCandidates = [
  join(partnerAndroid, 'key.properties'),
  join(mobile, 'android/key.properties'),
  join(root, '.local/android-signing/key.properties'),
];
const keyPropsPath = keyPropsCandidates.find((p) => existsSync(p));
if (!keyPropsPath) {
  throw new Error('Avval npm run mobile:signing:init buyrug‘ini bajaring yoki mavjud key.properties ni sozlang.');
}

const buildGradle = readFileSync(join(partnerAndroid, 'app/build.gradle.kts'), 'utf8');
const versionName = /partnerVersionName[\s\S]*?\?:\s*"([^"]+)"/.exec(buildGradle)?.[1] ?? '1.0.0';
const versionCode = Number(/partnerVersionCode[\s\S]*?\?:\s*(\d+)/.exec(buildGradle)?.[1] ?? '14');

const apk = join(partnerAndroid, 'app/build/outputs/apk/release/app-release.apk');
const gradleTasks = [];
if (!skipTests) gradleTasks.push(':app:testDebugUnitTest');
if (!skipBuild || !existsSync(apk)) gradleTasks.push(':app:assembleRelease');
if (gradleTasks.length > 0) {
  runTool(
    gradlew,
    [...gradleTasks, `-PpartnerUrl=${partnerUrl}`],
    {cwd: partnerAndroid},
  );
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
const storeFilePath = isAbsolute(storeFileRaw) ? storeFileRaw : resolve(dirname(keyPropsPath), storeFileRaw);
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
    cwd: partnerAndroid,
    env: {
      ...mobileEnv,
      SIHHAT_KS_PASS: keyProps.storePassword,
      SIHHAT_KEY_PASS: keyProps.keyPassword,
    },
  },
);

const signature = runTool(
  apksignerPath,
  ['verify', '--min-sdk-version', '21', '--verbose', '--print-certs', apk],
  {cwd: partnerAndroid, capture: true, includeStderr: true},
);
const certificate = /(?:Signer #\d+|V[\d.]+ Signer:)\s*certificate SHA-256 digest:\s*([0-9a-f]{64})/i.exec(signature)?.[1]
  ?? /certificate SHA-256 digest:\s*([0-9a-f]{64})/i.exec(signature)?.[1];
if (!certificate || /Android Debug/i.test(signature)) {
  const summary = signature.split(/\r?\n/).slice(0, 15).join('\n');
  throw new Error(`APK release kaliti bilan imzolanmagan (${apksignerPath}).\n${summary}`.trim());
}
if (!/Verified using v1 scheme \(JAR signing\):\s*true/i.test(signature)
  || !/Verified using v2 scheme \(APK Signature Scheme v2\):\s*true/i.test(signature)) {
  throw new Error(`APK universal v1+v2 imzo tekshiruvidan o‘tmadi.\n${signature}`.trim());
}

const manifest = runTool(buildTool('aapt'), ['dump', 'xmltree', apk, 'AndroidManifest.xml'], {cwd: partnerAndroid, capture: true});
const debuggable = /android:debuggable[^\n]*\(type 0x12\)(0x[0-9a-f]+)/i.exec(manifest)?.[1];
const cleartext = /android:usesCleartextTraffic[^\n]*\(type 0x12\)(0x[0-9a-f]+)/i.exec(manifest)?.[1];
const allowBackup = /android:allowBackup[^\n]*\(type 0x12\)(0x[0-9a-f]+)/i.exec(manifest)?.[1];
if (
  !manifest.includes('uz.sihhat.partner')
  || (debuggable && Number(debuggable) !== 0)
  || cleartext === undefined || Number(cleartext) !== 0
  || allowBackup === undefined || Number(allowBackup) !== 0
) {
  throw new Error('Partner Release manifesti uz.sihhat.partner emas yoki debuggable/HTTP/backupga ruxsat bergan.');
}

const releaseDir = join(root, '.local/releases');
const apkDir = join(root, 'apk');
const adminsApkDir = join(root, 'admins apk');
mkdirSync(releaseDir, {recursive: true});
mkdirSync(apkDir, {recursive: true});
mkdirSync(adminsApkDir, {recursive: true});

// Remove stale mock APKs if present so only the real live APK exists.
for (const stale of [
  join(releaseDir, 'sihhat-hamkor-t6.apk'),
  join(apkDir, 'sihhat-hamkor-t6.apk'),
  join(adminsApkDir, 'sihhat-hamkor-t6.apk'),
]) {
  if (existsSync(stale)) rmSync(stale, {force: true});
}

const outRelease = join(releaseDir, 'sihhat-hamkor.apk');
const outApkDir = join(apkDir, 'sihhat-hamkor.apk');
const outAdminsDir = join(adminsApkDir, 'sihhat-hamkor.apk');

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
      architecture: 'Native Android WebView (live sihhat.uz/hamkorlar)',
      partner_url: partnerUrl,
      version_name: versionName,
      version_code: versionCode,
      apk_sha256: sha256,
      certificate_sha256: certificate,
      signature_verified: true,
      debuggable: false,
      cleartext_allowed: false,
      allow_backup: false,
    },
    null,
    2,
  ) + '\n',
);

console.log('Imzolangan real Hamkorlar APK tayyor (sihhat.uz/hamkorlar):');
console.log('  - apk/sihhat-hamkor.apk');
console.log('  - admins apk/sihhat-hamkor.apk');
console.log('  - .local/releases/sihhat-hamkor.apk');
console.log(`Manzil:  ${partnerUrl}`);
console.log(`Versiya: ${versionName} (${versionCode})`);
console.log(`SHA-256: ${sha256}`);
