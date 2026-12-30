const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ctx={Intl,Date,Map,Set,Math,Number,String,Array,Object};
ctx.window=ctx;ctx.self=ctx;ctx.addEventListener=()=>{};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../lib.js'),'utf8'),ctx);
const E=ctx.Engine;
const today=E.todaySerial(new Date(2026,11,30)); // Wednesday
function fixture({stock=100,weekly=70,lt=7,weekend='NO',pallet=80,pc1=0,dt1=null,pc2=0,dt2=null,order1='',order2='',total=pc1+pc2,status='',supplier={},trend=weekly}={}){
 const row=Array(69).fill(null);
 Object.entries({2:'F001',3:'Fornitore test',7:'BBB',9:status,10:'P001',11:'Prodotto test',13:pallet,14:stock,15:total,20:(pc1>0?1:0)+(pc2>0?1:0),22:order1,23:pc1,24:dt1,26:order2,27:pc2,28:dt2,30:weekly,35:trend,34:trend}).forEach(([i,val])=>row[i]=val);
 const settings={params:{weekend,filtri:'NO',minGgProiezione:3},categorie:['BBB'],fornitori:[{code:'F001',lt,...supplier}],leadTimeRef:{}};
 return E.compute([row],settings,today);
}
const item=opts=>fixture(opts).all[0];
test('threshold moves from seven to ten days beyond lead time',()=>{
 const r=item({stock:150});assert.equal(r.AA,8);assert.equal(r.AD,'RIORDINA');assert.equal(r.rawNeed,20);assert.equal(r.AE,80);assert.equal(r.BK,1);
 assert.equal(item({stock:170}).AD,'OK');assert.equal(E.REORDER_BUFFER,10);
});
test('positive demand rounds up to full pallet; multiple and minimum honored',()=>{
 const r=item({stock:164});assert.equal(r.rawNeed,6);assert.equal(r.AE,80);
 const b=item({stock:164,supplier:{vincolo:'multiplo',multiplo:120,minColli:300}});assert.equal(b.AE,480);assert.equal(b.BK,6);
});
test('missing pallet information never falls back to loose cases',()=>{
 const r=item({stock:164,pallet:0});assert.equal(r.rawNeed,6);assert.equal(r.AE,null);assert.equal(r.palletMissing,true);
});
test('late receipt cannot hide first stockout; actual scheduled order identified',()=>{
 const r=item({stock:40,pc1:100,dt1:today+9,order1:'69272'});
 assert.equal(r.W,4);assert.equal(r.Y,4);assert.equal(r.riskDate,today+4);assert.equal(r.gapDays,5);assert.equal(r.gapColli,50);
 assert.equal(r.anticipatedOrder.id,'69272');assert.equal(r.anticipateBy,today+4);assert.equal(r.order1,'69272');
});
test('timely delivery avoids projected shortage, but low current coverage is flagged separately',()=>{
 const res=fixture({stock:40,pc1:200,dt1:today+3,order1:'00123'});
 const r=res.all[0];assert.equal(r.Y,24);assert.equal(r.urgent,false);assert.equal(r.anticipate,true);
 assert.equal(r.anticipationType,'Soglia di scorta rossa');assert.equal(res.counts.daAnticipare,1);
 assert.equal(res.counts.inevasoPrevisto,0);assert.equal(r.AD,'OK');assert.equal(r.order1,'00123');
});
test('out-of-order PC2 sorted chronologically, gap tied to correct order',()=>{
 const r=item({stock:40,pc1:100,dt1:today+15,order1:1,pc2:80,dt2:today+2,order2:2});
 assert.equal(r.nextOrder.id,'2');assert.equal(r.anticipatedOrder.id,'1');
 assert.equal(r.riskDate,today+12);assert.equal(r.gapDays,3);
});
test('undated and overdue orders cannot cover current inventory',()=>{
 const r=item({stock:40,pc1:500,dt1:today-1,pc2:500,dt2:null,order1:'OLD',order2:'UNKNOWN'});
 assert.equal(r.Y,4);assert.equal(r.undatedOrders.length,2);assert.equal(r.urgent,true);assert.equal(r.gapDays,3);
});
test('missing date never becomes 1900; text date recognized',()=>{
 const r=item({stock:40,pc1:10,dt1:0,pc2:20,dt2:'02/01/2027'});
 assert.equal(r.Q,null);assert.equal(r.S,today+3);
});
test('lead time respects workdays and date for earliest realistic receipt is separate from missed deadline',()=>{
 const r=item({stock:40,lt:7,weekend:'SI'});
 assert.equal(r.Z,E.workday(today,7));assert(r.AF<today);assert.equal(r.AG,r.Z);assert.equal(r.earliestOrder,today);
});
test('no reorder for discontinued/zero-consumption products',()=>{
 assert.equal(item({stock:0,status:'F'}).AD,'DA ANNULLARE');
 assert.equal(item({stock:0,status:'F'}).anticipate,false);
 assert.equal(item({stock:0,weekly:0,trend:0}).anticipate,false);
});
test('confirmed receipt just before stock exhaustion is credited; far future stock is never credited in reorder horizon',()=>{
 const a=item({stock:40,pc1:500,dt1:today+30});
 assert.equal(a.rawNeed,100);assert.equal(a.AE,160);assert.equal(a.Y,4);
 const b=item({stock:100,pc1:100,dt1:today+9});
 assert.equal(b.urgent,false);assert.equal(b.AD,'OK');
});
test('gap from existing order can be resolved by advancing rather than creating duplicate reorder',()=>{
 const r=item({stock:30,pc1:500,dt1:today+5});
 assert.equal(r.gapDays,2);assert.equal(r.rawNeed,0);assert.equal(r.AE,null);assert.equal(r.urgent,true);
});
