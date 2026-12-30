/* Registro operativo locale: non altera le quantità e gli alert dell'Engine. */
(function(root,factory){
 if(typeof module==="object"&&module.exports)module.exports=factory();
 else root.Operations=factory();
})(typeof self!=="undefined"?self:this,function(){
 "use strict";
 const KEY="ar_operations_v1";
 const SCOPES={riordino:"Riordino",anticipare:"Anticipo",sollecitare:"Sollecito",sovrascorta:"Sovrascorta",anagrafica:"Anagrafica / assegnazione"};
 const clean=v=>String(v==null?"":v).trim();
 const pad=v=>String(v).padStart(2,"0");
 const day=(now=new Date())=>now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());
 const clock=(now=new Date())=>pad(now.getHours())+":"+pad(now.getMinutes());
 const dateValid=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+"T12:00:00"))&&day(new Date(v+"T12:00:00"))===v;
 const plusDays=(value,n)=>{const d=new Date(value+"T12:00:00");d.setDate(d.getDate()+n);return day(d)};
 const fresh=()=>({version:1,seq:0,records:{},reminders:[],browserNotifications:false});
 const read=raw=>{
  if(raw==null||raw==="")return fresh();
  const s=JSON.parse(raw);
  if(!s||s.version!==1||!Number.isSafeInteger(s.seq)||s.seq<0||!s.records||typeof s.records!=="object"||Array.isArray(s.records)||!Array.isArray(s.reminders))throw Error("Archivio attività non valido");
  for(const record of Object.values(s.records))if(!record||!record.ref||!Array.isArray(record.events)||!record.statuses)throw Error("Registro attività non valido");
  return s;
 };
 const ref=row=>({supplier:clean(row.C),supplierName:clean(row.D),product:clean(row.I),description:clean(row.J),dept:clean(row.E)});
 const key=row=>keyRef(ref(row));
 const keyRef=r=>JSON.stringify([r.supplier,r.product,r.dept]);
 const get=(state,row)=>state.records[key(row)]||null;
 const nextId=s=>String(++s.seq);
 const stamp=(now)=>({day:day(now),at:now.toISOString()});
 function record(s,row){
  const k=key(row);if(!s.records[k])s.records[k]={ref:ref(row),events:[],statuses:{}};
  s.records[k].ref=ref(row);return s.records[k];
 }
 const scopeLabel=k=>SCOPES[k]||k;
 function scopeFor(row){
  if(row.AD==="DA ANNULLARE"||row.AD==="A FINIRE"||row.AD==="NESSUN CONSUMO")return "anagrafica";
  if(row.AD==="SOVRASCORTA"&&!(row.AQ>0))return "sovrascorta";
  return "riordino";
 }
 function scopesFor(row){
  const result=[];
  if(row.AD==="RIORDINA"||row.AQ>0||String(row.AO||"").startsWith("TREND +"))result.push("riordino");
  if(row.anticipate)result.push("anticipare");
  if(row.solicit)result.push("sollecitare");
  if(row.AD==="SOVRASCORTA")result.push("sovrascorta");
  if(["DA ANNULLARE","A FINIRE","NESSUN CONSUMO"].includes(row.AD))result.push("anagrafica");
  return result.length?result:["riordino"];
 }
 function status(s,row,scope,today=day()){
  const st=get(s,row)?.statuses[scope];
  return st&&st.until>today?st:null;
 }
 const pending=(s,row,scope,today=day())=>!status(s,row,scope,today);
 function reminder(s,{title,date,time="",note="",reference=null,supplier="",source=null},now=new Date()){
  title=clean(title);date=clean(date);time=clean(time);note=clean(note);
  if(!title||title.length>240)throw Error("Inserisci un titolo (massimo 240 caratteri).");
  if(!dateValid(date))throw Error("Inserisci una data valida.");
  if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error("Inserisci un orario valido.");
  if(note.length>4000)throw Error("La nota supera 4.000 caratteri.");
  const item={id:nextId(s),title,date,time,note,ref:reference,supplier:clean(supplier),source,done:false,notified:false,createdAt:now.toISOString()};
  s.reminders.unshift(item);return item;
 }
 const findReminder=(s,id)=>s.reminders.find(r=>r.id===String(id));
 function changeReminder(s,id,action,payload={},now=new Date()){
  const r=findReminder(s,id);if(!r)throw Error("Promemoria non trovato.");
  if(action==="done"){r.done=true;r.doneAt=now.toISOString()}
  else if(action==="reopen"){r.done=false;r.doneAt=null;r.notified=false}
  else if(action==="tomorrow"){r.date=plusDays(day(now),1);r.done=false;r.doneAt=null;r.notified=false}
  else if(action==="edit"){
   const title=clean(payload.title),date=clean(payload.date),time=clean(payload.time),note=clean(payload.note);
   if(!title||title.length>240||!dateValid(date)||time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||note.length>4000)throw Error("Controlla titolo, data, orario e nota.");
   Object.assign(r,{title,date,time,note,supplier:clean(payload.supplier),notified:false});
  }else throw Error("Azione non valida.");
  return r;
 }
 const due=(r,now=new Date())=>!r.done&&(r.date<day(now)||r.date===day(now)&&(!r.time||r.time<=clock(now)));
 const sortedReminders=s=>s.reminders.slice().sort((a,b)=>(a.date+" "+a.time).localeCompare(b.date+" "+b.time)||Number(b.id)-Number(a.id));
 function closeLinked(s,kind,k,scope,eventId,now){
  for(const r of s.reminders)if(!r.done&&r.source?.kind===kind&&r.source.key===k&&(!scope||r.source.scope===scope)&&(!eventId||r.source.eventId===eventId)){r.done=true;r.doneAt=now.toISOString()}
 }
 function activate(s,row,r,scope,ev,until,kind,now){
  closeLinked(s,"defer",key(row),scope,null,now);
  r.statuses[scope]={kind,until,eventId:ev.id,day:ev.day};
 }
 function log(s,row,input,now=new Date()){
  if(!row||!clean(row.I))throw Error("Referenza non disponibile.");
  const kind=input.kind,scope=input.scope||"riordino",note=clean(input.note),today=day(now);
  if(!["note","handled","defer","reopen","order"].includes(kind)||!Object.hasOwn(SCOPES,scope))throw Error("Azione non valida.");
  if(note.length>4000)throw Error("La nota supera 4.000 caratteri.");
  if(kind==="note"&&!note)throw Error("Scrivi una nota.");
  if(kind==="defer"&&(!dateValid(input.until)||input.until<=today))throw Error("Scegli una data successiva a oggi.");
  const no=clean(input.orderNo),qty=Number(input.qty),arrival=clean(input.arrival);
  if(kind==="order"){
   if(!no||no.length>80||!Number.isSafeInteger(qty)||qty<=0)throw Error("Inserisci numero d’ordine e quantità intera positiva.");
   if(arrival&&(!dateValid(arrival)||arrival<today))throw Error("La consegna prevista deve essere oggi o successiva.");
   const old=get(s,row);
   if(old?.events.some(e=>e.kind==="order"&&!e.cancelled&&e.orderNo===no))throw Error("Questo numero è già registrato per la referenza.");
  }
  const r=record(s,row),ev={id:nextId(s),kind,scope:kind==="order"?"riordino":scope,note,...stamp(now)};
  if(kind==="handled")activate(s,row,r,scope,ev,plusDays(today,1),"handled",now);
  if(kind==="defer"){
   ev.until=input.until;activate(s,row,r,scope,ev,input.until,"defer",now);
   reminder(s,{title:("Riprendi "+scopeLabel(scope).toLowerCase()+" – "+r.ref.description).slice(0,240),date:input.until,note,reference:r.ref,source:{kind:"defer",key:key(row),scope,eventId:ev.id}},now);
  }
  if(kind==="reopen"){delete r.statuses[scope];closeLinked(s,"defer",key(row),scope,null,now)}
  if(kind==="order"){
   Object.assign(ev,{orderNo:no,qty,arrival,pallet:row.BJ>0?row.BJ:null,observedOn:null,cancelled:false,markHandled:input.markHandled!==false});
   if(ev.markHandled)activate(s,row,r,"riordino",ev,plusDays(today,1),"handled",now);
   // La verifica non implica avvenuta consegna. L'Engine conta solo il report.
   reminder(s,{title:"Verifica ordine "+no+" nel prossimo report",date:plusDays(today,1),note:qty+" colli – "+r.ref.description,reference:r.ref,source:{kind:"orderCheck",key:key(row),eventId:ev.id}},now);
   if(arrival)reminder(s,{title:"Verifica consegna ordine "+no,date:arrival,note:qty+" colli – "+r.ref.description,reference:r.ref,source:{kind:"delivery",key:key(row),eventId:ev.id}},now);
  }
  r.events.unshift(ev);return ev;
 }
 function cancelOrder(s,row,eventId,now=new Date()){
  const r=get(s,row),ev=r?.events.find(e=>e.id===String(eventId)&&e.kind==="order"&&!e.cancelled);
  if(!ev)throw Error("Registrazione non trovata.");
  ev.cancelled=true;
  if(r.statuses.riordino?.eventId===ev.id)delete r.statuses.riordino;
  closeLinked(s,"orderCheck",key(row),null,ev.id,now);closeLinked(s,"delivery",key(row),null,ev.id,now);
  r.events.unshift({id:nextId(s),kind:"cancelOrder",scope:"riordino",note:"Registrazione locale annullata: "+ev.orderNo,...stamp(now)});
 }
 function reconcile(s,rows,now=new Date()){
  let changed=false;
  for(const row of rows||[]){
   const r=get(s,row);if(!r)continue;
   for(const e of r.events){
    if(e.kind!=="order"||e.cancelled||e.observedOn)continue;
    if([row.order1,row.order2].some(v=>clean(v)===e.orderNo)){
     e.observedOn=day(now);changed=true;closeLinked(s,"orderCheck",key(row),null,e.id,now);
    }
   }
  }
  return changed;
 }
 function orderStatus(e,row){
  if(e.cancelled)return "Registrazione annullata";
  if(row&&[row.order1,row.order2].some(v=>clean(v)===e.orderNo))return "Presente nel report";
  if(e.observedOn)return "Già rilevato nel report";
  return "Da verificare nel prossimo report";
 }
 const eventLabel=e=>({note:"Nota",handled:"Gestito oggi",defer:"Rinviato",reopen:"Riaperto",order:"Ordine registrato",cancelOrder:"Registrazione annullata"}[e.kind]||e.kind);
 function allEvents(s){return Object.entries(s.records).flatMap(([k,r])=>r.events.map(e=>({key:k,ref:r.ref,event:e}))).sort((a,b)=>Number(b.event.id)-Number(a.event.id))}
 function activeStatuses(s,today=day()){
  return Object.entries(s.records).flatMap(([k,r])=>Object.entries(r.statuses).filter(([,st])=>st.until>today).map(([scope,st])=>({key:k,ref:r.ref,scope,status:st,event:r.events.find(e=>e.id===st.eventId)})));
 }
 return {KEY,SCOPES,day,clock,plusDays,dateValid,fresh,read,ref,key,keyRef,get,status,pending,scopeLabel,scopeFor,scopesFor,reminder,changeReminder,due,sortedReminders,log,cancelOrder,reconcile,orderStatus,eventLabel,allEvents,activeStatuses};
});
