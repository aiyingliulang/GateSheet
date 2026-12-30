const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const url=process.argv[2];
 assert.match(url,/^http:\/\/127\.0\.0\.1:\d+\/$/);
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.goto(url);
  assert.equal(await page.textContent('#stats'),'2 new / 3 held / 0 exported');
  if(process.env.DEMO_SHOT){
   await page.getByRole('button',{name:/Missing name/}).click();
   await page.click('#save');
   await page.screenshot({path:process.env.DEMO_SHOT,fullPage:true});
  }
  const observed=await page.evaluate(async()=>{
   const blocked=[];
   document.addEventListener('securitypolicyviolation',e=>blocked.push(e.effectiveDirective));
   const node=document.createElement('script');
   node.textContent='window.extraRan=true';
   document.head.appendChild(node);
   const connected=await fetch('/health.json').then(()=>true,()=>false);
   for(let i=0;i<50 && blocked.length<2;i++)await new Promise(resolve=>setTimeout(resolve,20));
   return {ran:!!window.extraRan,connected,blocked:blocked.sort()};
  });
  console.log('policy experiment',JSON.stringify(observed));
  assert.deepEqual(observed,{ran:false,connected:false,blocked:['connect-src','script-src-elem']});
 }finally{await browser.close()}
})();
