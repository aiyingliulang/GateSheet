const {chromium}=require('playwright'), assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
(async()=>{
 const url=process.argv[2];
 assert.match(url,/^http:\/\/127\.0\.0\.1:\d+\/$/);
 const browser=await chromium.launch();
 try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:850},serviceWorkers:'block'});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  let gets=0;
  await page.route('**/*',route=>{
   const r=route.request();
   if(r.url()===url && r.method()==='GET'){gets++;return route.continue()}
   errors.push('unexpected request');return route.abort();
  });
  await page.routeWebSocket('**/*',ws=>{errors.push('websocket');return ws.close()});
  await page.goto(url);
  const stats=async text=>assert.equal(await page.textContent('#stats'),text);
  const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const prompt=accept=>page.once('dialog',d=>accept?d.accept():d.dismiss());
  const file=async(selector,name,body)=>{
   const download=page.waitForEvent('download');
   await page.click(selector);
   const result=await download;
   assert.equal(result.suggestedFilename(),'badges-'+name+'.tsv');
   const bytes=readFileSync(await result.path());
   assert.deepEqual(bytes,Buffer.from(body));
   await result.delete();
   return bytes;
  };
  const downloads=[];
  page.on('download',d=>downloads.push(d.suggestedFilename()));
  const preview=async ids=>{
   await page.click('#save');
   assert(await page.isVisible('#preview'));
   assert.deepEqual(await page.locator('#ids li').allTextContents(),ids);
   await fits();
  };
  const savedJobs=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('gatesheet.event.v1')).jobs);
  const sample=await page.inputValue('#data');
  const fixed=sample.replace('a02','A05').replace('A03\t','A03\tKai');
  await stats('2 new / 3 held / 0 exported');await fits();
  await page.fill('#query','Sam');
  assert.equal(await page.locator('#matches button').count(),0);
  await page.fill('#data',sample.replace('A02\tSam Reed\na02\tAsh Singh','a02\tAsh Singh\nA02\tSam Reed'));
  await stats('2 new / 3 held / 0 exported');
  await preview(['A01','A04']);
  await page.click('#cancel');
  assert(await page.isHidden('#preview'));
  assert.deepEqual(await savedJobs(),[]);
  await stats('2 new / 3 held / 0 exported');
  await preview(['A01','A04']);
  assert.deepEqual(downloads,[]);
  await file('#download','batch-1','A01\tMaya Chen\r\nA04\t林晓');
  assert(await page.isDisabled('#save'));
  await page.fill('#data','B01\t=1\nB02\tSam\textra\nB03\t'+'a'.repeat(23));
  await stats('0 new / 3 held / 0 exported');
  const corrected=fixed.replace('A01','a01');
  await page.fill('#data',corrected);
  await stats('3 new / 0 held / 2 exported');
  const first=await savedJobs();
  assert.equal(first.length,1);
  await preview(['A02','A05','A03']);
  await page.fill('#data',fixed.replace('A05','a02'));
  assert(await page.isHidden('#preview'));
  await stats('1 new / 2 held / 2 exported');
  await preview(['A03']);
  // Simulate a value change without an input event before confirmation.
  await page.evaluate(value=>document.querySelector('#data').value=value,corrected);
  await page.click('#download');
  assert(await page.isHidden('#preview'));
  await stats('3 new / 0 held / 2 exported');
  await preview(['A02','A05','A03']);
  await page.click('#cancel');
  assert.deepEqual(await savedJobs(),first);
  await preview(['A02','A05','A03']);
  assert.deepEqual(downloads,['badges-batch-1.tsv']);
  await file('#download','batch-2','A02\tSam Reed\r\nA05\tAsh Singh\r\nA03\tKai');
  await stats('0 new / 0 held / 5 exported');
  await page.reload();
  await stats('0 new / 0 held / 5 exported');
  await page.fill('#query',' a01 ');
  await page.fill('#data','A01\tOther');
  assert(await page.isDisabled('#matches button'));
  assert(await page.isDisabled('#save'));
  await page.fill('#data','A01\tMaya Chen\na01\tMaya Chen');
  await stats('0 new / 2 held / 0 exported');
  assert(await page.isDisabled('#matches button'));
  await page.fill('#data','');
  await stats('0 new / 0 held / 0 exported');
  await page.fill('#query','mAy');
  prompt(false);await page.click('#matches button');
  assert.equal(await page.locator('#history div').count(),2);
  prompt(true);await file('#matches button','reprint-A01-3','A01\tMaya Chen');
  await page.click('#reset');
  assert(await page.isDisabled('#save'));
  await page.fill('#query','林');
  prompt(true);await file('#matches button','reprint-A04-4','A04\t林晓');
  await page.reload();
  await page.fill('#query','A01');
  assert.match(await page.textContent('#matches'),/Reprints 1/);
  await page.click('#count');
  assert.equal(await page.locator('#history div').count(),4);
  assert.match(await page.textContent('#history'),/#3 Reprint .*A01 Maya Chen/);
  await fits();
  prompt(false);await page.click('#clear');
  assert(await page.isDisabled('#save'));
  prompt(true);await page.click('#clear');
  await page.reload();
  await stats('0 new / 0 held / 0 exported');
  assert.equal(await page.locator('#history div').count(),0);
  await page.click('#reset');await stats('2 new / 3 held / 0 exported');
  assert.deepEqual(downloads,['badges-batch-1.tsv','badges-batch-2.tsv','badges-reprint-A01-3.tsv','badges-reprint-A04-4.tsv']);
  const choose=async(label,lines)=>{
   const button=page.getByRole('button',{name:label,exact:true});
   await button.click();
   assert.deepEqual(await page.locator('#reasons [aria-pressed=true]').allTextContents(),[label]);
   assert.deepEqual(await page.locator('.hold:visible span:first-child').allTextContents(),lines.map(n=>'#'+n));
   await fits();
  };
  const clear=async()=>{
   prompt(true);await page.click('#clear');
   assert(await page.isHidden('#filters'));
   assert.deepEqual(await savedJobs(),[]);
  };
  const roster='Z9\t林晓\nD1\tSam\nd1\t\nA2\tJo\n!\t=bad\textra\nB7\t'+'a'.repeat(23)+'\nK4\tMaya';
  const cases=[
   ['All (4)',[2,3,5,6]],['Duplicate ID (2)',[2,3]],['Missing name (1)',[3]],
   ['Extra columns (1)',[5]],['Invalid ID (1)',[5]],['Check characters (1)',[5]],['Name over 22 (1)',[6]]
  ];
  const digest=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  let baseline;
  for(const [label,lines] of cases){
   await clear();
   await page.fill('#data',roster);
   assert.deepEqual(await page.locator('#reasons button').allTextContents(),cases.map(c=>c[0]));
   const state=()=>page.evaluate(()=>sessionStorage.getItem('gatesheet.event.v1'));
   const before=await state();
   if(!baseline){
    await choose(...cases[1]);await choose(...cases[0]);
   }else await choose(label,lines);
   await stats('3 new / 4 held / 0 exported');
   assert.deepEqual(await page.locator('.item:not(.hold):visible span:first-child').allTextContents(),['#1','#4','#7']);
   if(process.env.SHOTS && (label==='All (4)'||label==='Missing name (1)')){
    await page.screenshot({path:process.env.SHOTS+'/'+width+'-'+(baseline?'missing':'all')+'.png',fullPage:true});
   }
   await preview(['Z9','A2','K4']);
   await choose(label,lines);
   assert(await page.isVisible('#preview'));
   assert.equal(await state(),before);
   const bytes=await file('#download','batch-1','Z9\t林晓\r\nA2\tJo\r\nK4\tMaya');
   if(!baseline)baseline=bytes;
   assert(bytes.equals(baseline));
   console.log(width,label,bytes.length,'bytes',digest(bytes),'PASS');
   assert.equal((await savedJobs()).length,1);
   await stats('0 new / 4 held / 3 exported');
   await choose('Missing name (1)',[3]);
   assert.equal(await page.locator('.item:not(.hold):visible').count(),3);
  }
  let historyBaseline;
  for(const label of ['All (2)','Name differs from export (1)']){
   if(historyBaseline){
    await clear();
    await page.fill('#data',roster);
    await preview(['Z9','A2','K4']);
    await file('#download','batch-1',baseline);
   }
   await page.fill('#data','Z9\tChanged\nX8\tMax\nB1\t\nA1\t杨');
   await page.fill('#query','Z9');
   await choose('Missing name (1)',[3]);
   assert(await page.isDisabled('#matches button'));
   await choose(label,historyBaseline?[1]:[1,3]);
   await preview(['X8','A1']);
   const bytes=await file('#download','batch-2','X8\tMax\r\nA1\t杨');
   if(!historyBaseline)historyBaseline=bytes;
   assert(bytes.equals(historyBaseline));
   console.log(width,label,bytes.length,'bytes',digest(bytes),'PASS');
   assert.equal((await savedJobs()).length,2);
  }
  await page.click('#reset');
  assert.equal(await page.textContent('#reasons [aria-pressed=true]'),'All (3)');
  await clear();
  assert.equal(downloads.length,14);
  console.log(width,'7/7 byte comparisons, 7/7 reasons, no overflow PASS');
  await page.evaluate(()=>Storage.prototype.setItem=()=>{throw Error('quota')});
  await page.fill('#data',fixed);
  assert(await page.isDisabled('#save'));
  assert.deepEqual(errors,[]);
  assert.equal(gets,4);
  await page.close();
  console.log(width,'PASS',gets,'GET',downloads.length,'TSV',errors.length,'errors');
 }
 }finally{await browser.close()}
})();
