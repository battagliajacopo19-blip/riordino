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
