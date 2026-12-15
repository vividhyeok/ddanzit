import {chromium} from 'playwright';
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext();const page=await context.newPage();
page.on('pageerror',e=>console.log('ERROR',e.message));page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text());});page.on('requestfailed',r=>console.log('FAILED',r.url(),r.failure()));
await page.goto('http://127.0.0.1:4173');await page.evaluate(async()=>{await navigator.serviceWorker.ready;});await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
console.log('CACHE',await page.evaluate(async()=>{const keys=await caches.keys();return await Promise.all(keys.map(async key=>({key,urls:(await (await caches.open(key)).keys()).map(r=>r.url)})));}));
await context.setOffline(true);await page.reload();await page.waitForTimeout(1000);console.log('OFFLINE',await page.title(),(await page.content()).slice(0,1500));await browser.close();
