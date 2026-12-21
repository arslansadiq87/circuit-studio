import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdirSync,writeFileSync} from 'node:fs';

const baseUrl=process.env.CIRCUIT_BASE_URL??'http://localhost:5187/';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});await page.locator('.asset-card').first().waitFor();
 const rows=await page.locator('.asset-card').evaluateAll(cards=>cards.map(card=>({name:card.querySelector('.asset-name')?.textContent?.trim()??'',category:card.querySelector('.asset-meta')?.textContent?.trim()??'',id:[...card.querySelector('.part-thumb').classList].find(c=>c.startsWith('thumb-'))?.slice(6)??'',svg:card.querySelector('.part-thumb svg')?.outerHTML??''})));
 assert.equal(rows.length,28,`Expected 28 current built-ins, got ${rows.length}`);
 assert(rows.every(r=>r.svg.includes('width="56"')&&r.svg.includes('height="56"')), 'Every card must have a 56px SVG');
 const legacy=(id)=>{
  if(id==='electrolytic-capacitor')return '<div class="old-cap"></div>';
  if(['arduino-uno-r3','esp32-30pin','esp32-c3-zero','esp32-c6-supermini','esp32-wroom','yd-esp32-s3-v34'].includes(id)||id==='dvr8825')return '<div class="old-board"><i></i></div>';
  if(id==='ic-sop')return '<span class="old-text">IC</span>';
  if(id==='usb-a-female')return '<div class="old-usb"></div>';
  if(id==='breadboard')return '<div class="old-bread"></div>';
  if(id==='led'||id==='ldr')return '<span class="old-bulb">♧</span>';
  if(id==='stepper-24byj-48')return '<span class="old-text">M</span>';
  if(id==='sonoff-cam-s3w')return '<span class="old-camera">◉</span>';
  if(id==='resistor')return '<div class="old-resistor"></div>';
  if(id==='buzzer-3-3v-5v')return '<span class="old-text">BZ</span>';
  return '<div class="old-pcb"></div>';
 };
 const css=`*{box-sizing:border-box}body{margin:0;padding:20px;font:12px Arial;background:var(--page);color:var(--ink)}h1{font-size:18px;margin:0 0 14px}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}.item{display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:7px;border:1px solid var(--border);border-radius:5px;background:var(--card)}.name{grid-column:1/-1;font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cap{height:56px;width:59px;display:grid;place-items:center;background:var(--thumb);border-radius:4px;position:relative}.cap:before{content:'OLD';position:absolute;left:3px;top:2px;font:7px monospace;color:var(--muted)}.new{height:56px;width:59px;display:grid;place-items:center;background:var(--thumb);border-radius:4px;overflow:hidden}.new:before{content:'NEW';position:absolute;left:3px;top:2px;font:7px monospace;color:var(--muted)}.new{position:relative}.old-board{height:41px;width:25px;background:#237758;border:1px solid #4a9776;border-radius:2px;position:relative}.old-board:before,.old-board:after{content:'';position:absolute;top:5px;left:-4px;width:3px;height:30px;background:repeating-linear-gradient(to bottom,#bc9f5b 0 1px,transparent 1px 4px)}.old-board:after{left:auto;right:-4px}.old-board i{position:absolute;left:5px;top:8px;width:15px;height:13px;background:#aaa;border-radius:2px}.old-pcb{height:31px;width:37px;background:#23694f;border-radius:2px}.old-cap{height:38px;width:27px;border-radius:11px 11px 8px 8px;background:linear-gradient(90deg,#090b0d 0 22%,#282b2e 22% 87%,#dad9cf 87%)}.old-resistor{height:9px;width:35px;border-radius:5px;background:#c6a671}.old-usb{height:25px;width:32px;border:4px solid #969995;border-radius:6px;position:relative}.old-usb:after{content:'';position:absolute;inset:4px;background:#35383a}.old-bread{width:43px;height:24px;border-radius:3px;background:#d0cec4;position:relative}.old-bread:after{content:'';position:absolute;inset:5px;background:radial-gradient(circle,#85877f 1px,transparent 1.3px);background-size:5px 5px}.old-text{font:20px monospace;color:#d1ae62}.old-bulb{font:27px Arial;color:#bfc2b9}.old-camera{font-size:23px;color:#bfc2b9}:root{--page:#1a1c1f;--ink:#e5e6df;--card:#232528;--thumb:#292b2e;--border:#3a3c40;--muted:#868982}`;
 const makeSheet=theme=>`<!doctype html><meta charset="utf-8"><style>${css}${theme==='light'?':root{--page:#f3f2ee;--ink:#202321;--card:#fff;--thumb:#f2f3ef;--border:#d7dad4;--muted:#737a74}':''}</style><h1>Parts Bin icons · old and redesigned · ${theme} theme · 56 px</h1><main class="grid">${rows.map(r=>`<section class="item"><div class="name">${r.name}</div><div class="cap">${legacy(r.id)}</div><div class="new">${r.svg}</div></section>`).join('')}</main>`;
 mkdirSync('artifacts/component-icon-review',{recursive:true});
 for(const theme of ['dark','light']){const html=makeSheet(theme);writeFileSync(`artifacts/component-icon-review/contact-sheet-${theme}.html`,html);const sheet=await browser.newPage({viewport:{width:1480,height:1100},deviceScaleFactor:1});await sheet.setContent(html);await sheet.screenshot({path:`artifacts/component-icon-review/contact-sheet-${theme}.png`,fullPage:true});await sheet.close()}
 const search=page.getByPlaceholder('Find a component...');
 for(const row of rows){await search.fill(row.name);const exactCard=page.locator('.asset-card').filter({has:page.locator('.asset-name').getByText(row.name,{exact:true})});await exactCard.waitFor({state:'visible'});assert.equal(await exactCard.count(),1,`Search should expose one exact card for ${row.name}`);await exactCard.click();await page.locator('.selected-object strong').waitFor({state:'visible'});await page.getByRole('button',{name:/Remove component/}).click();}
 assert.deepEqual(errors,[]);console.log(JSON.stringify({icons:rows.length,searchAndPlacement:'passed for every Parts Bin entry',screenshots:'artifacts/component-icon-review/contact-sheet-{dark,light}.png',errors},null,2));
}finally{await browser.close()}
