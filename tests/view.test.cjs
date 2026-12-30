const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
test('anticipation view, drawer, product/supplier copy and export data',async()=>{
 const nodes=new Map(),events={},memory=new Map();let copied='';
 function node(sel){
  if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',textContent:'',style:{},dataset:{},classList:{add(){},remove(){},contains(){return false},toggle(){}},addEventListener(){},appendChild(){},remove(){},focus(){},click(){},scrollTop:0});
  return nodes.get(sel);
 }
 const document={querySelector:node,createElement:()=>node(Symbol()),documentElement:{setAttribute(){}},addEventListener(type,fn){events[type]=fn}};
 const ctx={document,Intl,Date,Map,Set,Math,Number,String,Array,Object,Promise,console,TextEncoder,localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},setTimeout(fn){if(fn&&fn.name===''){}return 1},clearTimeout(){},navigator:{clipboard:{writeText:async text=>{copied=text}}},addEventListener(){},dispatchEvent(){},Event:class{}};
 ctx.window=ctx;ctx.self=ctx;
 vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../lib.js'),'utf8'),ctx);
 const day=ctx.Engine.todaySerial();
 const rows=[['TEST001','69272',100,day+9,40],['TEST002','69273',200,day+3,40],['TEST003','69274',300,day-1,40]].map(([code,id,qty,date,stock])=>{
  const row=Array(69).fill(null);Object.entries({2:'F001',3:'Fornitore di prova',7:'BBB',10:code,11:'Articolo di prova '+code,13:80,14:stock,15:qty,20:1,22:id,23:qty,24:date,30:70,34:70,35:70}).forEach(([i,val])=>row[i]=val);return row;
 });
 // Use the real local persistence API while keeping browser storage mock local and deterministic.
 memory.set('ar_settings',JSON.stringify({params:{weekend:'NO',filtri:'NO'},categorie:['BBB'],fornitori:[{code:'F001',lt:7}],leadTimeRef:{}}));
 memory.set('ar_last',JSON.stringify({v:1,name:'Test sintetico',loadedAt:Date.now(),headerRow:6,rows}));
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../operations.js'),'utf8'),ctx);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),ctx);
 await new Promise(resolve=>setImmediate(resolve));
 vm.runInContext('App.go("anticipare")',ctx);
 let html=node('#content').innerHTML;
 assert.match(html,/Inevaso previsto/);assert.match(html,/Consegna consigliata/);assert.match(html,/Soglia di scorta rossa/);assert.match(html,/69272/);assert.match(html,/69273/);assert.doesNotMatch(html,/69274/);
 const click=(selector,dataset)=>events.click({target:{closest:s=>s===selector?{dataset}:null,classList:{contains:()=>false}},preventDefault(){}});
 click('[data-copy-supplier]',{copySupplier:'F001'});await new Promise(resolve=>setImmediate(resolve));assert.match(copied,/69272/);assert.match(copied,/69273/);assert.match(copied,/richiesta consegna entro il/);
 click('tr[data-row]',{row:'0'});html=node('#drawer').innerHTML;assert.match(html,/69272/);assert.match(html,/Copia numero/);
 click('[data-copy-order]',{copyOrder:'69272'});await new Promise(resolve=>setImmediate(resolve));assert.equal(copied,'69272');
 click('[data-copy-product]',{copyProduct:'0'});await new Promise(resolve=>setImmediate(resolve));assert.match(copied,/69272/);assert.doesNotMatch(copied,/69273/);
 const spec=vm.runInContext('App.buildSpec()',ctx);assert(spec.sheets.some(s=>s.name==='DA ANTICIPARE'&&s.rows.length===2));
 vm.runInContext('App.go("sollecitare")',ctx);html=node('#content').innerHTML;assert.match(html,/69274/);assert.doesNotMatch(html,/69272/);assert.match(html,/Nessun nuovo ordine/);
 click('[data-copy-followup-supplier]',{copyFollowupSupplier:'F001'});await new Promise(resolve=>setImmediate(resolve));assert.match(copied,/69274/);assert.match(copied,/scaduta/);assert.match(copied,/richiesta consegna entro il/);assert.doesNotMatch(copied,/69272/);
 click('tr[data-row]',{row:'2'});assert.match(node('#drawer').innerHTML,/Da sollecitare/);assert.match(node('#drawer').innerHTML,/Nessun nuovo ordine necessario/);
 click('[data-copy-followup-product]',{copyFollowupProduct:'2'});await new Promise(resolve=>setImmediate(resolve));assert.match(copied,/69274/);
 assert(spec.sheets.some(s=>s.name==='DA SOLLECITARE'&&s.rows.length===1&&s.columns.some(c=>c.h==='Consegna consigliata')));
 vm.runInContext('App.go("riordino")',ctx);assert.match(node('#content').innerHTML,/69272/);assert.match(node('#content').innerHTML,/69274/);
});

test('legacy saved report warns, re-import reads W/AA, persists both and restores them on refresh',async()=>{
 const memory=new Map();
 const compact=[0,1,2,3,4,7,8,9,10,11,13,14,15,23,24,27,28,30,31,32,33,34,35,36,59,20,22,26];
 const settings={params:{weekend:'NO',filtri:'NO'},categorie:['BBB'],fornitori:[{code:'F001',lt:7}],leadTimeRef:{}};
 memory.set('ar_settings',JSON.stringify(settings));
 const day=Math.floor(Date.now()/86400000)+25569;
 const row=Array(69).fill(null);
 Object.entries({2:'F001',3:'Fornitore di prova',7:'BBB',10:'P001',11:'Prodotto test',13:80,14:40,15:300,20:2,22:69272,23:100,24:day-1,26:'0069273',27:200,28:day+9,30:70,34:70,35:70}).forEach(([i,val])=>row[i]=val);
 // Exact 25-field schema from the original application: W and AA were discarded.
 memory.set('ar_last',JSON.stringify({v:2,name:'Vecchio report',loadedAt:Date.now(),headerRow:6,rows:[compact.slice(0,25).map(i=>row[i])]}));
 const header=Array(69).fill(null);
 Object.entries({0:'Buyer',1:'Riordinatore',2:'Fornitore',3:'Descr. Fornitore',4:'Dep',7:'Cat. Sta',8:'Riforn',9:'Status',10:'Prodotto',11:'Descrizione prodotto',13:'Colli x pall',14:'Esistenza',15:'Ordinato in colli',22:'Num Ord. 1',23:'Colli Ord. 1',24:'Data PC 1',26:'Num Ord. 2',27:'Colli Ord. 2',28:'Data PC 2',30:'Consumo medio',31:'C-6',32:'C-5',33:'C-4',34:'C-3',35:'C-2',36:'C-1',59:'Card Codice ATP'}).forEach(([i,val])=>header[i]=val);
 // Mock the XLSX workbook boundary, then exercise the real report reader and persistence.
 const sheet={'!ref':'A1:BQ7'};
 for(const [r,values] of [[5,header],[6,row]])values.forEach((v,c)=>{if(v!==null)sheet[r+':'+c]={v}});
 async function start(){
  const nodes=new Map(),events={};let copied='';
  const node=sel=>{if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',textContent:'',style:{},dataset:{},classList:{add(){},remove(){},contains(){return false},toggle(){}},addEventListener(){},appendChild(){},remove(){},focus(){},click(){},scrollTop:0});return nodes.get(sel)};
  const document={querySelector:node,createElement:()=>node(Symbol()),documentElement:{setAttribute(){}},addEventListener(type,fn){events[type]=fn}};
  const ctx={document,Intl,Date,Map,Set,Math,Number,String,Array,Object,Promise,console,TextEncoder,localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},setTimeout(fn,ms){if(ms===40)queueMicrotask(fn);return 1},clearTimeout(){},navigator:{clipboard:{writeText:async text=>{copied=text}}},addEventListener(){},dispatchEvent(){},Event:class{},XLSX:{read:()=>({SheetNames:['Sheet0'],Sheets:{Sheet0:sheet}}),utils:{decode_range:()=>({e:{r:6,c:68}}),encode_cell:({r,c})=>r+':'+c,encode_col:c=>String(c)}}};
  ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
  for(const name of ['lib.js','operations.js','app.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+name),'utf8'),ctx);
  await new Promise(resolve=>setImmediate(resolve));
  const click=(selector,dataset)=>events.click({target:{closest:s=>s===selector?{dataset}:null,classList:{contains:()=>false}},preventDefault(){}});
  return {App:vm.runInContext("App",ctx),node,click,getCopied:()=>copied};
 }
 let app=await start();
 assert.equal(app.App.state.data.orderNumbersNeedReload,true);
 assert.match(app.node('#content').innerHTML,/Numeri d’ordine W\/AA non salvati/);
 assert.equal(app.App.state.res.all[0].order1,'');
 await app.App.loadBuffer(new ArrayBuffer(0),'Nuovo report');
 assert.equal(app.App.state.res.all[0].order1,'69272');
 assert.equal(app.App.state.res.all[0].order2,'0069273');
 assert.doesNotMatch(app.node('#content').innerHTML,/non salvati nel vecchio report/);
 const saved=JSON.parse(memory.get('ar_last'));assert.equal(saved.v,3);
 assert.equal(saved.rows[0][26],69272);assert.equal(saved.rows[0][27],'0069273');
 app=await start();
 assert.equal(app.App.state.data.orderNumbersNeedReload,false);
 app.App.go('riordino');
 assert.match(app.node('#content').innerHTML,/69272/);
 app.click('tr[data-row]',{row:'0'});
 const drawer=app.node('#drawer').innerHTML;
 assert.match(drawer,/Numero ordine PC1 \(colonna W\)/);
 assert.match(drawer,/N. ordine PC1 \(W\)/);
 assert.match(drawer,/69272/);assert.match(drawer,/0069273/);
 app.click('[data-copy-order]',{copyOrder:'69272'});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(app.getCopied(),'69272');
 // Recent v2 cache also retained order numbers, so it must not require a report reload.
 memory.set('ar_last',JSON.stringify({...saved,v:2}));
 app=await start();assert.equal(app.App.state.data.orderNumbersNeedReload,false);
 assert.equal(app.App.state.res.all[0].order1,'69272');
});

test('operational workflow: register, independent alerts, defer, reminder, reload and reconciliation',async()=>{
 const memory=new Map(),settings={params:{weekend:'NO',filtri:'NO'},categorie:['BBB'],fornitori:[{code:'F001',lt:7}],leadTimeRef:{}};
 memory.set('ar_settings',JSON.stringify(settings));
 const day=Math.floor(Date.now()/86400000)+25569;
 const rows=[['P001','Ordine critico','69272',50,day-1,30],['P002','Consegna futura','69273',100,day+10,40]].map(([code,desc,id,qty,date,stock])=>{
  const row=Array(69).fill(null);Object.entries({2:'F001',3:'Fornitore dimostrativo',4:'CT',7:'BBB',10:code,11:desc,13:80,14:stock,15:qty,20:1,22:id,23:qty,24:date,30:70,34:70,35:70}).forEach(([i,val])=>row[i]=val);return row;
 });
 memory.set('ar_last',JSON.stringify({v:1,name:'Report dimostrativo',loadedAt:Date.now(),headerRow:6,rows}));
 async function start(){
  const nodes=new Map(),events={};let copied='';
  const node=sel=>{if(!nodes.has(sel))nodes.set(sel,{innerHTML:'',textContent:'',style:{},value:'',checked:false,dataset:{},classList:{add(){},remove(){},contains(){return false},toggle(){}},addEventListener(){},appendChild(child){if(sel==="#toasts")this.lastToast=child.textContent},remove(){},focus(){},click(){},scrollTop:0});return nodes.get(sel)};
  const document={querySelector:node,createElement:()=>node(Symbol()),documentElement:{setAttribute(){}},addEventListener(type,fn){events[type]=fn}};
  const ctx={document,Intl,Date,Map,Set,Math,Number,String,Array,Object,Promise,console,TextEncoder,localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},setTimeout(){return 1},clearTimeout(){},navigator:{clipboard:{writeText:async text=>{copied=text}}},addEventListener(){},dispatchEvent(){},Event:class{}};
  ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
  for(const name of ['lib.js','operations.js','app.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../'+name),'utf8'),ctx);
  await new Promise(resolve=>setImmediate(resolve));
  return {App:vm.runInContext("App",ctx),Ops:ctx.Operations,node,click:(selector,dataset)=>events.click({target:{closest:s=>s===selector?{dataset}:null,classList:{contains:()=>false}},preventDefault(){}}),change:(dataset,checked)=>events.change({target:{dataset,checked}}),copied:()=>copied};
 }
 let a=await start();
 const row0=a.App.state.res.all.find(r=>r._src===0),row1=a.App.state.res.all.find(r=>r._src===1),key0=a.Ops.key(row0),key1=a.Ops.key(row1),baseline=row0.U;
 assert.match(a.node('#content').innerHTML,/La tua giornata/);
 a.click('tr[data-row]',{row:'0'});assert.match(a.node('#drawer').innerHTML,/Gestione operativa/);
 a.click('[data-op-action]',{opAction:'order',opKey:key0});
 a.node('#opOrderNo').value='NEW123';a.node('#opQty').value='160';a.node('#opArrival').value='';a.node('#opMarkHandled').checked=true;a.node('#opNote').value='Ordine emesso oggi – prova';
 a.node('#opSave').onclick();
 assert.match(a.node('#drawer').innerHTML,/Ordine NEW123/,String(a.node('#toasts').lastToast)+' | '+memory.get('ar_operations_v1'));
 assert.doesNotMatch(a.node('#content').innerHTML,/data-row="0"/);
 assert.equal(a.App.state.res.all.find(r=>r._src===0).U,baseline);
 // In the independent follow-up list, the overdue delivery remains actionable.
 a.App.go('sollecitare');assert.match(a.node('#content').innerHTML,/data-row="0"/);
 a.click('tr[data-row]',{row:'0'});
 a.click('[data-op-action]',{opAction:'handled',opScope:'sollecitare',opKey:key0});
 a.node('#opScope').value='sollecitare';a.node('#opNote').value='Sollecito inviato';a.node('#opSave').onclick();
 assert.doesNotMatch(a.node('#content').innerHTML,/data-row="0"/);
 a.change({opShow:''},true);assert.match(a.node('#content').innerHTML,/data-row="0"/);
 a.click('tr[data-row]',{row:'0'});a.click('[data-op-action]',{opAction:'reopen',opScope:'sollecitare',opKey:key0});
 a.change({opShow:''},false);assert.match(a.node('#content').innerHTML,/data-row="0"/);
 // A note itself can select an operational change. Reopening retains the note.
 a.click('tr[data-row]',{row:'0'});a.click('[data-op-action]',{opAction:'note',opKey:key0});
 a.node('#opNoteStatus').value='handled';a.node('#opScope').value='sollecitare';a.node('#opNote').value='Richiamato per conferma';a.node('#opSave').onclick();
 assert.doesNotMatch(a.node('#content').innerHTML,/data-row="0"/);
 a.click('[data-op-action]',{opAction:'reopen',opScope:'sollecitare',opKey:key0});assert.match(a.node('#content').innerHTML,/data-row="0"/);
 a.App.go('anticipare');a.click('tr[data-row]',{row:'1'});
 a.click('[data-op-action]',{opAction:'defer',opScope:'anticipare',opKey:key1});
 a.node('#opScope').value='anticipare';a.node('#opUntil').value=a.Ops.plusDays(a.Ops.day(),2);a.node('#opNote').value='Attesa risposta';a.node('#opSave').onclick();
 assert.doesNotMatch(a.node('#content').innerHTML,/data-row="1"/);
 // Free reminder works independently from product, including notification badge.
 a.App.go('agenda');a.click('[data-op-new-rem]',{});
 a.node('#opRemTitle').value='Richiamare fornitore test';a.node('#opRemDate').value=a.Ops.day();a.node('#opRemTime').value='';a.node('#opRemSupplier').value='Fornitore';a.node('#opRemNote').value='Confermare ordine';a.node('#opSave').onclick();
 assert.match(a.node('#content').innerHTML,/Richiamare fornitore test/);
 assert.match(a.node('#btnAgenda').innerHTML,/op-bell-count">1/);
 let s=JSON.parse(memory.get(a.Ops.KEY));const reminder=s.reminders.find(r=>r.title==='Richiamare fornitore test');
 a.click('[data-op-rem-action]',{opRemAction:'done',opRemId:reminder.id});
 assert.doesNotMatch(a.node('#btnAgenda').innerHTML,/op-bell-count/);
 a=await start();a.App.go('agenda');a.click('[data-op-tab]',{opTab:'register'});
 assert.match(a.node('#content').innerHTML,/NEW123/);assert.match(a.node('#content').innerHTML,/Ordine emesso oggi/);
 // Next report explicitly carries the order in AA (PC2). Inventory changes only by report quantities.
 const report=JSON.parse(memory.get('ar_last'));const r=report.rows[0];r[26]='NEW123';r[27]=160;r[28]=day+5;r[15]=210;r[20]=2;memory.set('ar_last',JSON.stringify(report));
 a=await start();assert.equal(a.App.state.res.all.find(r=>r._src===0).U,240);
 s=JSON.parse(memory.get(a.Ops.KEY));const order=Object.values(s.records).flatMap(r=>r.events).find(e=>e.orderNo==='NEW123');assert(order.observedOn);
 assert(s.reminders.find(r=>r.source?.kind==='orderCheck').done);
 a.App.go('agenda');a.click('[data-op-tab]',{opTab:'register'});assert.match(a.node('#content').innerHTML,/Presente nel report/);
 const sheets=a.App.buildSpec().sheets;assert(sheets.some(s=>s.name==='REGISTRO ATTIVITA'&&s.rows.some(r=>r.includes('NEW123'))));assert(sheets.some(s=>s.name==='PROMEMORIA'));
 // Clearing report does not remove independent agenda.
 memory.delete('ar_last');a=await start();assert.equal(a.App.state.res,null);
 a.App.go('agenda');assert.match(a.node('#content').innerHTML,/Riprendi anticipo/);
});
