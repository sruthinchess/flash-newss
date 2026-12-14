import { execFileSync } from 'node:child_process';
import path from 'node:path';

const siteUrl = (
  process.env.SITE_URL ||
  process.env.WORKERS_SITE_URL ||
  'https://flash-newss.sandya-designs.workers.dev'
).replace(/\/+$/, '');

execFileSync('node', [path.join(process.cwd(), 'scripts', 'build-cloudflare.mjs')], {
  stdio: 'inherit',
  env: {
    ...process.env,
    STATIC_EXPORT: '1',
    CLOUDFLARE_EXPORT: '1',
    SITE_URL: siteUrl,
    CLOUDFLARE_SITE_URL: siteUrl,
    APP_URL: siteUrl,
    NEXT_PUBLIC_APP_URL: siteUrl,
  },
});
