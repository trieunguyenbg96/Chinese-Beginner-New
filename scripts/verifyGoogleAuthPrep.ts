import fs from 'fs';
import path from 'path';
import {
  evaluateGoogleAuthReadiness,
  GOOGLE_AUTH_PHASE,
  GOOGLE_INITIAL_IDENTITY_SCOPES,
  isValidGoogleClientIdFormat,
  looksLikeGoogleClientSecret,
  maskGoogleClientId,
} from '../src/config/googleAuthConfig';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

function walkFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, acc);
    } else {
      acc.push(full);
    }
  }
  return acc;
}

function runVerification(): void {
  const rootDir = process.cwd();

  // 1. Missing VITE_GOOGLE_CLIENT_ID -> unconfigured, safe Guest Mode fallback
  const unconfigured = evaluateGoogleAuthReadiness('');
  assert(
    unconfigured.phase === GOOGLE_AUTH_PHASE,
    'Unexpected auth preparation phase.'
  );
  assert(
    unconfigured.status === 'unconfigured' &&
      !unconfigured.hasClientId &&
      !unconfigured.isClientIdFormatValid &&
      unconfigured.clientId === null &&
      unconfigured.loginEnabled === false &&
      unconfigured.driveSyncEnabled === false &&
      unconfigured.guestModeActive === true,
    'Missing Client ID must fall back cleanly to Guest Mode without enabling login or Drive.'
  );

  // 2. Malformed & placeholder Client IDs -> safely rejected, Guest Mode preserved
  const invalidSamples = [
    'abc123',
    'YOUR_CLIENT_ID.apps.googleusercontent.com',
    '12345-short.apps.googleusercontent.com',
    'https://accounts.google.com',
    '123456789012-validhash1234567890.example.com',
  ];
  for (const sample of invalidSamples) {
    assert(
      !isValidGoogleClientIdFormat(sample),
      `Invalid sample "${sample}" should fail format validation.`
    );
    const report = evaluateGoogleAuthReadiness(sample);
    assert(
      report.status === 'invalid_format' &&
        report.clientId === null &&
        report.loginEnabled === false &&
        report.guestModeActive === true,
      `Invalid Client ID "${sample}" must stay in safe Guest Mode.`
    );
  }

  // 3. Accidental OAuth Client Secret paste -> detected & never echoed
  const fakeSecretLike = 'GOCSPX-TestSecretValueNeverExpose1234';
  assert(
    looksLikeGoogleClientSecret(fakeSecretLike),
    'Client Secret pattern should be detected.'
  );
  const secretReport = evaluateGoogleAuthReadiness(fakeSecretLike);
  assert(
    secretReport.status === 'invalid_format' &&
      secretReport.clientId === null &&
      secretReport.maskedClientId === null &&
      secretReport.warnings.length > 0 &&
      !JSON.stringify(secretReport).includes(fakeSecretLike),
    'Accidental Client Secret must be rejected with warning and never echoed.'
  );

  // 4. Syntactically valid Web Client ID -> unverified status, still Guest Mode (no fake login)
  const validSample =
    '123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com';
  assert(
    isValidGoogleClientIdFormat(validSample),
    'Valid Google Web Client ID sample should pass syntax check.'
  );
  const configuredReport = evaluateGoogleAuthReadiness(validSample);
  assert(
    configuredReport.status === 'client_id_configured_unverified' &&
      configuredReport.isClientIdFormatValid &&
      configuredReport.clientId === validSample &&
      configuredReport.maskedClientId === maskGoogleClientId(validSample) &&
      configuredReport.loginEnabled === false &&
      configuredReport.driveSyncEnabled === false &&
      configuredReport.guestModeActive === true &&
      configuredReport.warnings.length > 0,
    'Valid Client ID syntax must NOT enable fake login or claim Google Cloud verification.'
  );

  // 5. Least-privilege scope verification
  assert(
    GOOGLE_INITIAL_IDENTITY_SCOPES.length === 3 &&
      GOOGLE_INITIAL_IDENTITY_SCOPES[0] === 'openid' &&
      GOOGLE_INITIAL_IDENTITY_SCOPES[1] === 'email' &&
      GOOGLE_INITIAL_IDENTITY_SCOPES[2] === 'profile',
    'Initial scopes must strictly be openid, email, profile.'
  );

  // 6. .env.example verification (preserves VITE_FEEDBACK_URL, adds empty VITE_GOOGLE_CLIENT_ID, zero secrets)
  const envExample = fs.readFileSync(path.join(rootDir, '.env.example'), 'utf8');
  assert(
    envExample.includes('VITE_FEEDBACK_URL=""'),
    '.env.example must preserve VITE_FEEDBACK_URL.'
  );
  assert(
    envExample.includes('VITE_GOOGLE_CLIENT_ID=""'),
    '.env.example must declare empty VITE_GOOGLE_CLIENT_ID="".'
  );
  assert(
    !/VITE_GOOGLE_CLIENT_SECRET|GOCSPX-[A-Za-z0-9_-]{8,}/.test(envExample),
    '.env.example must never include Client Secret variables or real secrets.'
  );

  // 7. Frontend security hygiene scan (no Client Secret, no legacy gapi.auth2, no GIS auto-init in Phase 02)
  const srcFiles = walkFiles(path.join(rootDir, 'src'));
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert(
    !indexHtml.includes('accounts.google.com/gsi/client') &&
      !indexHtml.includes('gapi.auth2') &&
      !indexHtml.includes('apis.google.com/js/platform.js'),
    'index.html must not auto-load GIS or deprecated Google Sign-In scripts in Phase 02.'
  );

  for (const filePath of srcFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert(
      !content.includes('VITE_GOOGLE_CLIENT_SECRET'),
      `Frontend file ${filePath} must never reference VITE_GOOGLE_CLIENT_SECRET.`
    );
    assert(
      !content.includes('gapi.auth2'),
      `Frontend file ${filePath} must never use deprecated gapi.auth2.`
    );
    assert(
      !content.includes('accounts.google.com/gsi/client'),
      `Frontend file ${filePath} must not initialize GIS in Phase 02.`
    );
    assert(
      !/GOCSPX-[A-Za-z0-9_-]{10,}/.test(content),
      `Frontend file ${filePath} must never contain a literal Google Client Secret.`
    );
  }

  // 8. Legal routes & documentation verification
  const appTsx = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
  assert(
    appTsx.includes("'/privacy'") &&
      appTsx.includes("'/terms'") &&
      appTsx.includes('PrivacyPolicyView') &&
      appTsx.includes('TermsOfServiceView'),
    'src/App.tsx must wire /privacy and /terms routes.'
  );

  const setupDoc = fs.readFileSync(
    path.join(rootDir, 'docs/GOOGLE_CLOUD_SETUP.md'),
    'utf8'
  );
  const roadmapDoc = fs.readFileSync(
    path.join(rootDir, 'docs/AUTHENTICATION_ROADMAP.md'),
    'utf8'
  );
  assert(
    setupDoc.includes('chinese-beginner-auth') &&
      setupDoc.includes('Chinese Beginner — Web') &&
      setupDoc.includes('drive.appdata') &&
      setupDoc.includes('drive.file') &&
      setupDoc.includes('VITE_GOOGLE_CLIENT_ID'),
    'docs/GOOGLE_CLOUD_SETUP.md missing required Phase 02 guidance.'
  );
  assert(
    roadmapDoc.includes('Phase 01') &&
      roadmapDoc.includes('Phase 02') &&
      roadmapDoc.includes('Phase 03') &&
      roadmapDoc.includes('Phase 04') &&
      roadmapDoc.includes('Phase 05') &&
      roadmapDoc.includes('Phase 06'),
    'docs/AUTHENTICATION_ROADMAP.md must document all 6 phases.'
  );

  // 9. Vercel SPA rewrite verification for /privacy and /terms
  const vercelConfigPath = path.join(rootDir, 'vercel.json');
  assert(
    fs.existsSync(vercelConfigPath),
    'vercel.json must exist at project root for /privacy and /terms direct access.'
  );
  const vercelConfig = JSON.parse(
    fs.readFileSync(vercelConfigPath, 'utf8')
  ) as { rewrites?: Array<{ source?: string; destination?: string }> };
  const rewrites = vercelConfig.rewrites || [];
  assert(
    rewrites.some(
      (r) => r.source === '/privacy' && r.destination === '/index.html'
    ) &&
      rewrites.some(
        (r) => r.source === '/terms' && r.destination === '/index.html'
      ),
    'vercel.json must rewrite /privacy and /terms to /index.html.'
  );
  assert(
    !rewrites.some((r) => r.source === '/(.*)' || r.source?.startsWith('/api')),
    'vercel.json must not use a catch-all rewrite that interferes with static assets or future /api/* endpoints.'
  );

  console.log('✅ Google Auth Phase 02 Preparation Verification PASSED');
  console.log({
    phase: GOOGLE_AUTH_PHASE,
    guestModePreserved: unconfigured.guestModeActive,
    loginEnabledInPhase02: configuredReport.loginEnabled,
    driveSyncEnabledInPhase02: configuredReport.driveSyncEnabled,
    plannedInitialScopes: GOOGLE_INITIAL_IDENTITY_SCOPES,
    scannedSourceFiles: srcFiles.length,
    legalRoutesVerified: ['/privacy', '/terms'],
    vercelRewritesVerified: rewrites.map((r) => `${r.source} -> ${r.destination}`),
    docsVerified: [
      'docs/GOOGLE_CLOUD_SETUP.md',
      'docs/AUTHENTICATION_ROADMAP.md',
    ],
  });
}

runVerification();
