import {defineConfig,devices} from '@playwright/test';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const origin='http://127.0.0.1:3100';
const isolatedDatabase=join(mkdtempSync(join(tmpdir(),'runway-e2e-')),'runway.sqlite');
export default defineConfig({
 testDir:'./e2e',fullyParallel:false,workers:1,retries:0,reporter:'list',
 use:{baseURL:origin,trace:'retain-on-failure',screenshot:'only-on-failure',...devices['Desktop Chrome']},
 webServer:{command:'npm run start -- --hostname 127.0.0.1 --port 3100',url:origin,reuseExistingServer:false,timeout:60000,
  env:{RUNWAY_DB_PATH:isolatedDatabase,RUNWAY_ADMIN_PASSWORD:'runway-e2e-test-only',RUNWAY_PUBLIC_URL:origin,RUNWAY_ALLOW_INDEXING:'false'}},
});
