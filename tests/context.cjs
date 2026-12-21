// SPDX-License-Identifier: GPL-3.0-or-later
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const w=__dirname,root=path.resolve(process.env.THROWLINE_TEST_DIR||path.join(__dirname,'../site')),base='https://throwline.test/';
const redirects=new Map(fs.readFileSync(root+'/_redirects','utf8').trim().split('\n').map(line=>line.split(' ')));
const csp=fs.readFileSync(root+'/_headers','utf8').match(/Content-Security-Policy: (.*)/)[1];
async function start(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,headless:true,chromiumSandbox:true,args:['--disable-dev-shm-usage','--disable-background-networking']});
 const c=await browser.newContext({viewport:{width:1480,height:910},serviceWorkers:'block'}),p=await c.newPage(),errors=[],web=[];
 c.setDefaultTimeout(5800);
 p.on('pageerror',e=>{errors.push(e.message);console.log(String(e).slice(0,200))});
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,130))});
 await c.route('**/*',route=>{
  const u=new URL(route.request().url()),part=u.pathname;
  if(u.origin+'/'!==base){errors.push(u.origin);return route.abort()}
  if(redirects.has(part))return route.fulfill({contentType:'text/html',body:'<meta http-equiv="refresh" content="0;url='+redirects.get(part)+'">'});
  let name=part==='/'?'index.html':part.slice(1)+(part.includes('.')?'':'.html');
  const f=path.resolve(root,name);
  if(!f.startsWith(root+'/')||!fs.existsSync(f)){errors.push(name);return route.abort()}
  web.push([name,fs.statSync(f).size]);
  return route.fulfill({path:f,headers:{'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff'}})
 });
 return {p,c,errors,web,w,base,close:()=>browser.close()};
}
module.exports=start;
