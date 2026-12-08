import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const baseURL = process.env.HMS_BASE_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

const today = (() => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10); })();
const passphrase = 'HMS-browser-test-2026-Strong!';

async function openModule(key, advanced = true) {
  if (await page.evaluate(()=>innerWidth<=720) && !(await page.locator('#sidebar').evaluate(el=>el.classList.contains('open')))) await page.locator('#menuBtn').click();
  const selector = advanced ? '#advancedNav button[data-page="' + key + '"]' : '#nav button[data-page="' + key + '"]';
  await page.locator(selector).click();
  await page.locator('#content h1').waitFor();
}
async function createRecord(key, advanced = true) {
  await openModule(key, advanced);
  await page.locator('#content button[data-action="add:' + key + '"], #content button[data-adv-action="add:' + key + '"]').click();
  await page.locator('#recordForm').waitFor();
  const fields = page.locator('#formFields input, #formFields select, #formFields textarea');
  const n = await fields.count();
  for (let i=0;i<n;i++) {
    const field=fields.nth(i);
    if (!(await field.evaluate(el=>el.required))) continue;
    const tag=await field.evaluate(el=>el.tagName.toLowerCase());
    const type=await field.getAttribute('type') || '';
    if(tag==='select') {
      const options=await field.locator('option').evaluateAll(os=>os.map(o=>({value:o.value,disabled:o.disabled})));
      const choice=options.find((o,j)=>j>0 && !o.disabled && o.value!=='');
      assert.ok(choice, 'Required select has no usable option in '+key);
      await field.selectOption(choice.value);
    } else if(tag==='textarea') {
      await field.fill('Browser test record');
    } else if(type==='date') {
      await field.fill(today);
    } else if(type==='datetime-local') {
      await field.fill(today+'T09:30');
    } else if(type==='time') {
      await field.fill('09:30');
    } else if(type==='number') {
      await field.fill('1');
    } else if(type==='email') {
      await field.fill('hms-test@example.invalid');
    } else if(type==='tel') {
      await field.fill('9999999999');
    } else {
      const name=await field.getAttribute('name');
      await field.fill(name==='name'?'Browser Test '+key:'Test '+key);
    }
  }
  await page.locator('#recordForm button[type="submit"]').click();
  await page.locator('#modalback').waitFor({state:'hidden'});
  await page.waitForTimeout(150);
  assert.ok(await page.locator('#content h1').count(), 'Page should remain rendered after save: '+key);
}

try {
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('#landing').isVisible(), true, 'Landing page must open first');
  await page.locator('#launchWorkspace').click();
  await page.locator('#authOverlay:not([hidden])').waitFor();
  await page.locator('#authPassword').fill(passphrase);
  await page.locator('#authConfirm').fill(passphrase);
  await page.locator('#authSubmit').click();
  await page.locator('#authOverlay').waitFor({state:'hidden',timeout:30000});
  assert.equal(await page.locator('#appShell.active').count(), 1, 'Workspace should unlock');

  await createRecord('patients', false);
  assert.equal(await page.locator('#content tbody tr').count(), 1, 'Patient record should save');
  const storedPatient = await page.evaluate(()=>JSON.parse(localStorage.getItem('hospital_hms_v1')));
  assert.equal(storedPatient.format, 'HMS-LOCAL-ENCRYPTED', 'Primary LocalStorage payload must be encrypted');
  assert.ok(!JSON.stringify(storedPatient).includes('Browser Test patients'), 'Patient name must not appear in plaintext encrypted payload');
  const backup = await page.evaluate(()=>JSON.parse(localStorage.getItem('hospital_hms_auto_backup_v1')));
  assert.equal(backup.envelope.format, 'HMS-AUTO-ENCRYPTED-BACKUP', 'Automatic backup must be encrypted');
  const migration=await page.evaluate(()=>{const d=window.HMSApp.normalizeData({patients:[]});return Object.entries(d).every(([k,v])=>Array.isArray(v))&&['nursing','emergency','ot','maternity','vaccinations','birthDeath','housekeeping','maintenance','ambulance','diet','attendance','equipment','users','reminders','certificates','auditLogs'].every(k=>Array.isArray(d[k]))});
  assert.equal(migration,true,'Legacy dataset normalization should add all new module arrays');
  const apiCrud=await page.evaluate(async()=>{const c=await HMSMockAPI.request('POST','/api/equipment',{id:'API-TEST-1',name:'API Test'});const g=await HMSMockAPI.request('GET','/api/equipment/API-TEST-1');const u=await HMSMockAPI.request('PUT','/api/equipment/API-TEST-1',{name:'API Updated'});const d=await HMSMockAPI.request('DELETE','/api/equipment/API-TEST-1');return [c.status,g.status,u.status,d.status]});
  assert.deepEqual(apiCrud,[201,200,200,200],'Mock API record CRUD routes should work');
  const validation=await page.evaluate(()=>{const d=HMSApp.normalizeData({patients:[{id:'PAT-1'}]});HMSApp.validateBackupData(d);d.patients.push({id:'PAT-1'});let duplicate=false;try{HMSApp.validateBackupData(d)}catch{duplicate=true}const missing=HMSApp.normalizeData({patients:[{name:'No ID'}]});let missingId=false;try{HMSApp.validateBackupData(missing)}catch{missingId=true}return {duplicate,missingId}});
  assert.deepEqual(validation,{duplicate:true,missingId:true},'Backup validation must reject duplicate and missing record IDs');
  const integrity=await page.evaluate(()=>HMSAdvanced.inspectIntegrity({patients:[{id:'PAT-1'}],appointments:[{id:'APT-1',patientId:'MISSING-PATIENT'}]}));
  assert.equal(integrity.errors.length,0,'Integrity scanner should distinguish relationship warnings from structural errors');
  assert.equal(integrity.warnings.length,1,'Integrity scanner should identify an orphaned patient reference');

  await createRecord('staff', false);
  const advancedModules = ['nursing','emergency','ot','maternity','vaccinations','birthDeath','housekeeping','maintenance','ambulance','diet','attendance','equipment','users','reminders','certificates'];
  for (const key of advancedModules) await createRecord(key, true);
  const certificatePopupPromise=page.waitForEvent('popup');
  await page.locator('[data-adv-action^="printCertificate:"]').click();
  const certificatePopup=await certificatePopupPromise;
  await certificatePopup.waitForLoadState();
  assert.ok((await certificatePopup.locator('body').innerText()).includes('MEDICAL CERTIFICATE'), 'Certificate print template should render');
  await certificatePopup.close();
  await page.evaluate(async()=>{await window.HMSApp.save()});

  await openModule('globalSearch');
  await page.locator('#advQuery').fill('Browser Test patients');
  await page.locator('#advResults table tbody tr').first().waitFor();
  assert.ok(await page.locator('#advResults').innerText().then(t=>t.includes('Patients')), 'Global search should find the test patient');

  await openModule('analytics');
  assert.ok((await page.locator('#content').innerText()).includes('Module volume'), 'Advanced analytics should render');

  await openModule('customReports');
  await page.locator('#reportModule').selectOption('nursing');
  await page.locator('#reportFrom').fill(today);
  await page.locator('#reportTo').fill(today);
  await page.locator('[data-adv-action="buildReport"]').click();
  await page.locator('#reportPreview table tbody tr').first().waitFor();
  assert.ok((await page.locator('#reportPreview').innerText()).includes('Test nursing'), 'Custom report should include created record');
  const reportPopupPromise=page.waitForEvent('popup');
  await page.locator('[data-adv-action="printReport"]').click();
  const reportPopup=await reportPopupPromise;
  await reportPopup.waitForLoadState();
  assert.ok((await reportPopup.locator('body').innerText()).includes('Nursing management'), 'Report print template should render');
  await reportPopup.close();

  await openModule('notifications');
  assert.ok((await page.locator('#content').innerText()).includes('Test reminders'), 'Reminder should appear in notifications');

  await openModule('auditLogs');
  assert.ok((await page.locator('#content').innerText()).includes('create'), 'Audit log should record creates');

  await openModule('security');
  const popupPromise=page.waitForEvent('popup');
  await page.locator('[data-adv-action="runSecurityTests"]').click();
  const popup=await popupPromise;
  await popup.waitForLoadState();
  const securityReport=await popup.locator('body').innerText();
  assert.ok(securityReport.includes('6/6 checks passed'), 'Security self-tests should all pass. Report: '+securityReport);
  await popup.close();

  let dialogMessage='';
  page.once('dialog', async dialog=>{dialogMessage=dialog.message();await dialog.accept()});
  await page.locator('[data-adv-action="verifyBackup"]').click();
  await page.waitForTimeout(500);
  assert.ok(dialogMessage.includes('Backup verified'), 'Backup integrity verification should succeed');
  const originalBackup=await page.evaluate(()=>localStorage.getItem('hospital_hms_auto_backup_v1'));
  await page.evaluate(()=>{const x=JSON.parse(localStorage.getItem('hospital_hms_auto_backup_v1'));x.envelope.digest='0'.repeat(64);localStorage.setItem('hospital_hms_auto_backup_v1',JSON.stringify(x))});
  const modifiedBackupRejected=await page.evaluate(async()=>{try{await window.HMSAdvanced.verifyBackup();return false}catch{return true}});
  assert.equal(modifiedBackupRejected,true,'Integrity verification should reject a changed checksum');
  await page.evaluate(raw=>localStorage.setItem('hospital_hms_auto_backup_v1',raw),originalBackup);

  let confirmSeen=false;
  page.once('dialog', async dialog=>{confirmSeen=dialog.type()==='confirm';await dialog.accept()});
  await page.locator('[data-adv-action="recoverBackup"]').click();
  await page.waitForTimeout(700);
  assert.ok(confirmSeen, 'Recovery should require explicit confirmation');
  await openModule('settings',false);
  const exportPromise=page.waitForEvent('download');
  await page.locator('#content button[data-action="export"]').first().click();
  const encryptedDownload=await exportPromise;
  assert.ok(encryptedDownload.suggestedFilename().endsWith('.hmsx'),'Backup download should use the encrypted .hmsx format');
  const encryptedPath=await encryptedDownload.path();
  const importDialogs=[];
  const importDialogHandler=async dialog=>{importDialogs.push(dialog.type());if(dialog.type()==='prompt')await dialog.accept(passphrase);else await dialog.accept()};
  page.on('dialog',importDialogHandler);
  const chooserPromise=page.waitForEvent('filechooser');
  await page.locator('#content button[data-action="import"]').first().click();
  const chooser=await chooserPromise;
  await chooser.setFiles(encryptedPath);
  await page.waitForFunction(()=>document.getElementById('toast').textContent.includes('imported successfully'),null,{timeout:30000});
  page.off('dialog',importDialogHandler);
  assert.deepEqual(importDialogs,['prompt','confirm'],'Encrypted backup import must request its passphrase and confirmation');
  await openModule('patients',false);
  assert.ok((await page.locator('#content').innerText()).includes('Browser Test patients'),'Encrypted backup import should restore patient records');
  await openModule('dataHealth',true);
  assert.ok((await page.locator('#content').innerText()).includes('Data integrity'),'Data integrity workspace should render');
  await openModule('security',true);
  await page.locator('#roleSelect').selectOption('Nurse');
  await page.evaluate(async()=>{await HMSApp.save()});
  const roleAudit=await page.evaluate(()=>HMSApp.store.auditLogs.some(x=>x.action==='role-switch'));
  assert.equal(roleAudit,true,'Role changes should be recorded in the local audit history');
  await page.locator('#content h1').filter({hasText:'Hospital overview'}).waitFor();
  await page.locator('#advancedNav button[data-page="ot"]').click();
  assert.ok((await page.locator('#content h1').innerText()).includes('Hospital overview'), 'The Nurse workflow must not open OT management');

  await page.reload({waitUntil:'networkidle'});
  await page.locator('#launchWorkspace').click();
  await page.locator('#authTitle').waitFor();
  assert.ok((await page.locator('#authTitle').innerText()).includes('Unlock'), 'Reload should require passphrase unlock');
  await page.locator('#authPassword').fill(passphrase);
  await page.locator('#authSubmit').click();
  await page.locator('#authOverlay').waitFor({state:'hidden',timeout:30000});
  await openModule('patients', false);
  assert.ok((await page.locator('#content').innerText()).includes('Browser Test patients'), 'Encrypted data must persist across reload');
  await openModule('nursing', true);
  assert.ok((await page.locator('#content').innerText()).includes('Test nursing'), 'Recovered nursing records must persist after reload');

  await page.locator('#sidebarHomeLogo').click();
  assert.equal(await page.locator('#landing').isVisible(), true, 'Logo should return to landing page');
  await page.locator('#launchWorkspace').click();
  await page.locator('#authOverlay').waitFor({state:'hidden',timeout:30000});
  await page.setViewportSize({width:390,height:844});
  await openModule('emergency');
  assert.ok(await page.locator('#content h1').isVisible(), 'Advanced module should render on mobile viewport');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);
  assert.equal(overflow,false,'Mobile viewport must not have horizontal page overflow');

  const swReady=await page.evaluate(async()=>{if(!('serviceWorker'in navigator))return false;await navigator.serviceWorker.ready;return !!navigator.serviceWorker.controller});
  assert.equal(swReady,true,'PWA service worker should control the app after reload');
  await page.context().setOffline(true);
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('#landing').isVisible(),true,'Offline reload should show cached landing page');
  await page.locator('#launchWorkspace').click();
  await page.locator('#authOverlay:not([hidden])').waitFor();
  await page.locator('#authPassword').fill(passphrase);
  await page.locator('#authSubmit').click();
  await page.locator('#authOverlay').waitFor({state:'hidden',timeout:30000});
  await openModule('patients',false);
  assert.ok((await page.locator('#content').innerText()).includes('Browser Test patients'),'Encrypted patient data should open offline');
  await page.context().setOffline(false);

  assert.deepEqual(errors, [], 'No uncaught browser or console errors');
  console.log('PASS: landing, AES-encrypted persistence, 17 record workflows, global search, analytics, reports, reminders, audit, security tests, backup verify/recovery, reload unlock, logo navigation and mobile layout.');
} catch (error) {
  console.error('FAIL:', error);
  if (page) {
    try { await page.screenshot({path:'hms-browser-failure.png',fullPage:true}); } catch {}
  }
  process.exitCode=1;
} finally {
  await browser.close();
}
