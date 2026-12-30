window.DEFAULT_SETTINGS={params:{weekend:"SI",settCorso:"C-1",sogliaTrend:.3,minTrend:3,filtri:"SI",sovrascorta:21,scortaArrivo:10,minGgProiezione:3},categorie:["1909","BBB","SSS","sd","spct"],fornitori:[],leadTimeRef:{}};
;
(function(p,L){typeof module=="object"&&module.exports?module.exports=L():p.Engine=L()})(typeof self!="undefined"?self:this,function(){"use strict";const p=Date.UTC(1899,11,30),L=["LUN","MAR","MER","GIO","VEN","SAB","DOM"],g=e=>typeof e=="number"&&isFinite(e),a=e=>g(e)?e:0,s=e=>g(e)?e:typeof e=="string"&&e.trim()!==""&&isFinite(Number(e.replace(",",".")))?Number(e.replace(",",".")):0,h=e=>e==null||e==="",v=e=>{const A=new Date(p+Math.floor(e)*864e5).getUTCDay();return A===0?7:A},B=(e,A)=>{let N=Math.floor(e);if(A===0)return N;const f=A>0?1:-1;let i=Math.abs(A);for(;i>0;)N+=f,v(N)<6&&i--;return N},x=e=>{const A=e||new Date;return Math.floor((Date.UTC(A.getFullYear(),A.getMonth(),A.getDate())-p)/864e5)},nn=e=>new Date(p+e*864e5),y=e=>{if(g(e))return e;if(e instanceof Date)return(Date.UTC(e.getFullYear(),e.getMonth(),e.getDate())-p)/864e5;if(typeof e=="string"){const A=e.trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);if(A){let N=+A[3];return N<100&&(N+=2e3),(Date.UTC(N,+A[2]-1,+A[1])-p)/864e5}}return 0},R=e=>h(e)?"":String(e).trim(),ln=(e,A)=>Math.ceil(e/A-1e-12)*A,b=e=>Math.ceil(e-1e-12),o={A:0,B:1,C:2,D:3,E:4,H:7,I:8,J:9,K:10,L:11,N:13,O:14,P:15,U:20,W:22,X:23,Y:24,AA:26,AB:27,AC:28,AE:30,AF:31,AG:32,AH:33,AI:34,AJ:35,AK:36,BH:59},W={usaLTFornitore:"SI",weekend:"SI",settCorso:"C-1",sogliaTrend:.3,minTrend:3,filtri:"SI",sovrascorta:21,scortaArrivo:10,minGgProiezione:3};function tn(e){for(let A=0;A<Math.min(e.length,30);A++){const N=e[A]||[],f=String(N[o.K]||"").replace(/\s+/g," ").toLowerCase(),i=String(N[o.C]||"").replace(/\s+/g,"").toLowerCase();if(f.indexOf("prodotto")===0&&i.indexOf("fornitore")>=0)return A}return-1}
const BUFFER=10;
const validDate=value=>{
 const date=y(value);
 return date>0&&Number.isFinite(date)?Math.floor(date):null;
};
const orderCode=value=>value==null||String(value).trim()===""||String(value).trim()==="0"?"":String(value).trim();
const workingOnOrAfter=day=>v(day)<6?day:B(day,1);
const workingOnOrBefore=day=>v(day)<6?day:B(day,-1);
const arrivalDate=(day,lt,weekdays)=>weekdays?B(workingOnOrAfter(day),Math.ceil(lt)):day+Math.ceil(lt);
const orderDeadline=(day,lt,weekdays)=>weekdays?B(workingOnOrBefore(day),-Math.ceil(lt)):day-Math.ceil(lt);
// Prefer arrival at least one calendar day before depletion. Respect the existing
// working-day setting, but never silently propose a date that has already passed.
const safeDelivery=(stockout,today,weekdays)=>{
 if(stockout===null)return {date:null,limit:null,missed:false};
 const marginDay=stockout-1;
 const limit=weekdays?workingOnOrBefore(marginDay):marginDay;
 const firstPossible=weekdays?workingOnOrAfter(today):today;
 return {date:Math.max(limit,firstPossible),limit,missed:limit<firstPossible};
};

// Demand is in calendar days (weekly consumption / 7); lead time retains the configured working-day convention.
// Receipts scheduled before today or without a reliable date are open orders, not immediately available stock.
function project(stock,daily,orders,today){
 const valid=orders.filter(order=>order.qty>0&&order.date!==null&&order.date>=today)
   .slice().sort((a,b)=>a.date-b.date||a.slot-b.slot);
 let balance=Math.max(0,stock),previous=today,firstGap=null,totalGap=0,steps=[];
 for(const order of valid){
  const gap=daily>0?Math.max(0,order.date-previous-balance/daily):0;
  if(gap>1e-9){
   const start=previous+balance/daily;
   if(!firstGap)firstGap={start,end:order.date,days:gap,missing:Math.ceil(gap*daily-1e-9),order};
   totalGap+=gap;
  }
  balance=Math.max(0,balance-daily*(order.date-previous))+order.qty;
  previous=order.date;
  steps.push({order,day:order.date-today,balance,gap});
 }
 const finalExpiry=daily>0?previous+balance/daily:null;
 return {valid,steps,firstGap,totalGap,finalExpiry,continuous:daily>0?(firstGap?firstGap.start:finalExpiry)-today:null};
}
// The purchase decision uses inventory position, not physical availability.
// All quantities still open count exactly once; timing exceptions are handled by separate alerts.
function inventoryNeed(position,daily,leadDays){
 if(!(daily>0)||leadDays===null)return null;
 return Math.max(0,b(Math.max(0,daily*(leadDays+BUFFER)-position)));
}
function gcd(a,b){while(b){[a,b]=[b,a%b]}return a}
function roundPallet(qty,pallet,supplier,hasConstraint){
 if(qty===null||qty<=0)return qty;
 if(!(Number.isInteger(pallet)&&pallet>0))return null;
 const multiple=hasConstraint&&supplier?Math.ceil(s(supplier.multiplo)):0;
 const step=multiple>0?pallet/gcd(pallet,multiple)*multiple:pallet;
 const minRef=hasConstraint&&supplier&&String(supplier.minRef||"").toUpperCase()==="SI"?s(supplier.palletMin)*pallet:0;
 const minColli=hasConstraint&&supplier?s(supplier.minColli):0;
 return ln(Math.max(qty,minRef,minColli),step);
}
function en(e,A,N){const f=Object.assign({},W,A.params||{}),i=N,P=f.weekend==="SI",F=A.fornitori||[],w=new Map;F.forEach((l,t)=>{const r=R(l.code);r&&!w.has(r)&&w.set(r,t)});const on=new Set((A.categorie||[]).map(l=>R(l).toLowerCase()).filter(Boolean)),An=A.leadTimeRef||{},J=[];for(let l=0;l<e.length;l++){const t=e[l],r=R(t[o.K]);if(r===""||r==="SPEARCT")continue;const n={_src:l};n.A=t[o.A],n.B=t[o.B],n.C=t[o.C],n.D=t[o.D],n.E=t[o.E],n.F=t[o.H],n.K=t[o.H],n.G=t[o.I],n.H=h(t[o.J])?0:t[o.J];const D=String(h(t[o.J])?"":t[o.J]).trim().toUpperCase();n.stato=D==="A"?"A":D==="F"?"F":"0",n.I=r,n.J=h(t[o.L])?"":String(t[o.L]);const m=s(t[o.O]);n.L=m;const O=s(t[o.AE]);n.M=O,n.Nn=h(t[o.BH])?0:t[o.BH];const Z=An[r];if(n.O=g(Z)&&Z>0?Z:null,n.ltFonte=n.O!==null?"referenza":"",n.O===null&&f.usaLTFornitore!=="NO"){const u=w.get(R(t[o.C])),c=u===void 0?0:s(F[u].lt);c>0&&(n.O=c,n.ltFonte="fornitore")}const d=Math.max(0,s(t[o.X])),E=Math.max(0,s(t[o.AB]));
n.P=d;n.Q=validDate(t[o.Y]);n.R=E;n.S=validDate(t[o.AC]);
n.order1=orderCode(t[o.W]);n.order2=orderCode(t[o.AA]);
n.orderCount=Math.max(0,s(t[o.U]));
n.T=Math.max(0,s(t[o.P])-d-E);
n.orders=[{slot:1,id:n.order1,qty:d,date:n.Q},{slot:2,id:n.order2,qty:E,date:n.S}].filter(order=>order.qty>0||order.id);
const k=Math.max(0,m)+d+E+n.T,S=O/7;
n.U=k;n.V=i;
n.W=O<=0?null:Math.max(0,m)/S;
n.X=O<=0?null:(Math.max(0,m)+d)/S;
n.Y=O<=0?null:(Math.max(0,m)+d+E)/S;
n.inventoryCoverage=O<=0?null:k/S;
n.finalCoverage=n.inventoryCoverage; // alignment and order quantities use open inventory position
n.overdueOrders=n.orders.filter(order=>order.qty>0&&order.date!==null&&order.date<i);
n.undatedOrders=n.orders.filter(order=>order.qty>0&&order.date===null);
n.followupOrders=[...n.overdueOrders,...n.undatedOrders];
if(n.T>0)n.followupOrders.push({slot:0,id:"",qty:n.T,date:null,aggregate:true});
n.overdueQty=n.overdueOrders.reduce((sum,order)=>sum+order.qty,0);
n.undatedQty=n.undatedOrders.reduce((sum,order)=>sum+order.qty,0)+n.T;
n.solicit=n.stato==="0"&&n.followupOrders.length>0;
n.solicitType=n.overdueQty>0?"Consegna scaduta":"Data da confermare";
// Conservative physical timeline: only dated receipts that are not overdue.
const proj=project(m,S,n.orders,i);
n.scheduledCoverage=proj.continuous;
// Hypothetical best case, never displayed as physical stock: all unresolved open orders arrive today.
// If even this scenario leaves a gap, future scheduled deliveries also need anticipation.
const bestOrders=n.orders.map(order=>order.date===null||order.date<i?{...order,date:i}:order);
if(n.T>0)bestOrders.push({slot:0,id:"",qty:n.T,date:i,aggregate:true});
const best=project(m,S,bestOrders,i);
n.bestCoverage=best.continuous;
const first=proj.steps[0],second=proj.steps[1];
n.AR=first?first.day:0;n.AS=first?first.order.qty:0;n.AT=second?second.day:n.AR;n.AU=second?second.order.qty:0;
n.AV=O>0?(first?first.balance:Math.max(0,m)):null;
n.AW=O>0?(second?second.balance:n.AV):null;
n.AH=O>0?(first?first.gap:0):null;n.AI=O>0?(second?second.gap:0):null;
n.stockoutCurrent=n.W===null?null:i+Math.floor(n.W+1e-9);
n.stockoutProjected=n.scheduledCoverage===null?null:i+Math.floor(n.scheduledCoverage+1e-9);
n.stockoutIfFollowup=n.bestCoverage===null?null:i+Math.floor(n.bestCoverage+1e-9);
n.Z=n.O===null?null:arrivalDate(i,n.O,P);
const I=n.Z===null?null:n.Z-i;
n.AA=n.W===null||I===null?null:n.W-I;
n.AB=n.X===null||I===null?null:n.X-I;
n.AC=n.Y===null||I===null?null:n.Y-I;
n.reorderMargin=n.inventoryCoverage===null||I===null?null:n.inventoryCoverage-I;
n.earliestOrder=P?workingOnOrAfter(i):i;
n.deadline=n.inventoryCoverage===null||n.O===null?null:orderDeadline(i+Math.floor(n.inventoryCoverage+1e-9)-BUFFER,n.O,P);
n.reorderReceipt=n.Z;
n.rawNeed=inventoryNeed(k,S,I);
const strictGap=proj.firstGap;
const strictLeadGap=n.scheduledCoverage!==null&&I!==null&&n.scheduledCoverage<I-1e-9;
n.solicitRisk=n.solicit&&O>0&&(!!strictGap||strictLeadGap);
n.solicitRiskDate=n.solicitRisk?n.stockoutProjected:null;
n.solicitGapDays=n.solicitRisk?(strictGap?strictGap.days:I-n.scheduledCoverage):0;
n.solicitGapColli=n.solicitRisk?(strictGap?strictGap.missing:b(n.solicitGapDays*S)):0;
const gap=best.firstGap;
const leadGap=n.bestCoverage!==null&&I!==null&&n.bestCoverage<I-1e-9;
const safetyRed=n.AA!==null&&n.AA<BUFFER;
// Low stock caused by unresolved receipts belongs to the follow-up queue, not a duplicate advance alert.
// Actual residual timing risks after granting all open orders the best case may coexist with a follow-up.
n.anticipate=n.stato==="0"&&O>0&&(!!gap||leadGap||(!n.solicit&&safetyRed));
n.anticipationType=gap?"Inevaso previsto":leadGap?"Scopertura prima del lead time":!n.solicit&&safetyRed?"Soglia di scorta rossa":"";
n.urgent=!!gap||leadGap;
n.anticipatedOrder=gap?gap.order:null;
n.nextOrder=proj.valid[0]||null;
n.gapDays=gap?gap.days:leadGap?I-n.bestCoverage:0;
n.gapColli=gap?gap.missing:leadGap?b((I-n.bestCoverage)*S):0;
n.riskDate=gap?i+Math.floor(gap.start-i+1e-9):n.stockoutIfFollowup;
// For a pre-alert, evaluate the stock immediately before the first scheduled receipt,
// not the eventual expiry after that same receipt has already replenished inventory.
n.advanceOrder=n.anticipatedOrder||(!n.urgent?n.nextOrder:null);
const advanceExpiry=n.urgent?n.riskDate:n.stockoutCurrent;
const advance=safeDelivery(advanceExpiry,i,P);
n.anticipateBy=n.anticipate?advance.limit:null;
n.anticipateRecommended=n.anticipate?advance.date:null;
n.anticipateMissed=n.anticipate&&advance.missed;
n.advanceAlreadyTimely=!!(n.anticipate&&n.advanceOrder&&advance.limit!==null&&n.advanceOrder.date<=advance.limit);
// No need to pull a timely delivery forward just because its referenza is in pre-alert.
if(n.advanceAlreadyTimely)n.anticipateRecommended=n.advanceOrder.date;
const followup=safeDelivery(n.stockoutProjected,i,P);
n.solicitBy=n.solicit?followup.limit:null;
n.solicitRecommended=n.solicit?(n.solicitRisk?followup.date:n.overdueQty>0?n.earliestOrder:followup.date):null;
n.solicitMissed=n.solicit&&n.solicitRisk&&followup.missed;
if(O<=0)n.AD="NESSUN CONSUMO";
else if(n.reorderMargin===null)n.AD="";
else if(n.reorderMargin<BUFFER&&n.rawNeed>0)n.AD="RIORDINA";
else if(n.reorderMargin>f.sovrascorta&&n.scheduledCoverage-I>f.sovrascorta)n.AD="SOVRASCORTA";
else n.AD="OK";
n.ADx=n.AD;
if(n.stato==="F"){n.AD=m<=0?"DA ANNULLARE":"A FINIRE";n.ADx=n.AD;n.inArrivo=n.P+n.R+n.T}
else if(n.stato==="A"){n.AD="ANNULLATO";n.ADx=n.AD}
else if(n.AD==="NESSUN CONSUMO")n.ADx=m>0?"NESSUN CONSUMO · GIACENZA "+Math.round(m):"NESSUN CONSUMO · GIACENZA 0";
n.AE=n.AD==="RIORDINA"?n.rawNeed:null;
n.AF=n.AD==="RIORDINA"?n.deadline:null;
n.AG=n.AD==="RIORDINA"?n.Z:null;
const X=f.settCorso==="C-1";n.AJ=Math.max(0,a(s(t[X?o.AK:o.AF]))),n.AK=Math.max(0,a(s(t[X?o.AJ:o.AG]))),n.AL=Math.max(0,a(s(t[X?o.AI:o.AH])));const z=Math.min(5.5,v(i)-1);n.AM=z>=f.minGgProiezione?(n.AK+n.AL+n.AJ/z*5.5)/3:(n.AK+n.AL)/2,n.AN=O<=0?null:n.AM/O-1,n.AP=n.Z===null||n.AM<=0?null:k/(n.AM/7)-I,O<=0?n.AO=n.AM>=f.minTrend?"CONSUMO NUOVO":"":Math.max(O,n.AM)<f.minTrend?n.AO="":n.AN>=f.sogliaTrend?n.AO=(n.AD==="OK"||n.AD==="SOVRASCORTA")&&n.AP!==null&&n.AP<BUFFER?"TREND + ANTICIPA RIORDINO":"TREND + AUMENTO":n.AN<=-f.sogliaTrend?n.AO="TREND - CALO":n.AO="STABILE",(n.stato==="F"||n.stato==="A")&&(n.AO="");const j=n.AO.slice(0,7)==="TREND +";if(n.AQ=!j||n.AP===null?null:n.AP<BUFFER?inventoryNeed(k,n.AM/7,I):null,n.BE=null,n.BF=null,n.BC=null,n.BD=null,n.AD==="SOVRASCORTA"&&!j&&O>0&&!n.urgent&&!n.solicit){const u=c=>P?B(i+Math.floor(c-f.scortaArrivo)+1,-1):i+Math.floor(c-f.scortaArrivo);if(a(n.AS)>0){const c=u(Math.max(0,m)/S);n.BE=c>i+n.AR?c:null}if(a(n.AU)>0){const c=u(n.AR+n.AV/S);n.BF=c>i+n.AT?c:null}a(n.AS)+a(n.AU)===0&&(n.BC=u(n.Y),n.BD=P?B(n.BC,-n.O):n.BC-n.O)}n.AY=n.BE!==null?i+n.AR:n.BF!==null?i+n.AT:null,n.AZ=n.BE!==null?n.BE:n.BF!==null?n.BF:null,n.BA=n.AZ===null?null:n.AZ-n.AY,n.BB=n.BE!==null?n.AS:n.BF!==null?n.AU:null;const q=R(n.C),U=w.has(q)?w.get(q):null;n.BP=U;const rn=R(n.K)!==""&&on.has(R(n.K).toLowerCase()),un=n.stato==="0"&&(h(n.H)||g(n.H)&&n.H===0)&&rn;n.BG=f.filtri==="NO"||U!==null&&(un||n.stato==="F")?1:0;let Q="";if(U!==null){const u=F[U];if(!h(u.vincolo)){const c=h(u.kw1)?"":String(u.kw1).toLowerCase(),G=h(u.kw2)?"":String(u.kw2).toLowerCase(),$=n.J.toLowerCase();(c===""&&G===""||c!==""&&$.indexOf(c)>=0||G!==""&&$.indexOf(G)>=0)&&(Q=u.vincolo)}}n.BI=Q,n.BO=Q!==""?1:0,n.BJ=a(s(t[o.N]));const C=U===null?null:F[U];
n.rawTrendNeed=n.AQ;
if(n.stato==="0"&&n.AD!=="RIORDINA"&&n.rawTrendNeed>0&&n.O!==null){
 const recentCoverage=n.AM>0?k/(n.AM/7):null;
 if(recentCoverage!==null){n.AF=orderDeadline(i+Math.floor(recentCoverage+1e-9)-BUFFER,n.O,P);n.AG=n.Z}
}
n.AE=roundPallet(n.AE,n.BJ,C,n.BO===1);
n.AQ=roundPallet(n.AQ,n.BJ,C,n.BO===1);
n.palletMissing=(n.AD==="RIORDINA"&&n.rawNeed>0||n.rawTrendNeed>0)&&!(Number.isInteger(n.BJ)&&n.BJ>0);
n.BL=n.AE;n.BK=n.BL===null||n.BJ<=0?null:n.BL/n.BJ;
J.push(n)}const T=F.map((l,t)=>({i:t,f:l,O:0,P:null,Q:null,R:null,S:0,T:0,U:null,V:""}));J.forEach(l=>{if(l.BP===null)return;const t=T[l.BP];t.O++,l.AZ!==null&&l.AZ>0&&(t.P=t.P===null?l.AZ:Math.min(t.P,l.AZ)),l.BO===1&&l.AD==="RIORDINA"&&l.BK!==null&&(t.S+=l.BK)});const K=l=>h(l.gruppo)?"":String(l.gruppo).trim();T.forEach(l=>{const t=K(l.f);if(t==="")l.Q=l.P;else{const r=T.filter(n=>K(n.f)===t&&n.P!==null).map(n=>n.P);l.Q=r.length?Math.min.apply(null,r):null}if(l.R=null,l.Q!==null){const r=n=>{const D=L.indexOf(String(n).toUpperCase());return D<0?null:Math.floor(l.Q)-((v(l.Q)-(D+1))%7+7)%7};if(h(l.f.giorno1))l.R=l.Q;else{const n=r(l.f.giorno1),D=h(l.f.giorno2)?0:r(l.f.giorno2);l.R=n===null?null:Math.max(n,D===null?0:D)}}}),T.forEach(l=>{const t=K(l.f);l.T=t===""?l.S:T.filter(O=>K(O.f)===t).reduce((O,Z)=>O+Z.S,0);const r=a(s(l.f.palletCamion)),n=a(s(l.f.palletAlt)),D=a(s(l.f.palletMin));l.U=r>0?n>0&&l.T>r?n:r:null;const m=O=>O.toFixed(1);l.U!==null?l.V=l.T<=0?"Nessun ordine da fare":l.T>=l.U?"Camion completo (+"+m(l.T-l.U)+" pallet)":"Mancano "+m(l.U-l.T)+" pallet al camion da "+l.U:D>0&&(l.V=l.T<=0?"Nessun ordine da fare":l.T>=D?"Minimo raggiunto":"Sotto il minimo: mancano "+m(D-l.T)+" pallet")}),J.forEach(l=>{if(l.BM=null,l.BN=null,l.AZ===null)return;const t=l.BP===null?null:T[l.BP].R;l.BM=t===null?l.AZ:t,l.BN=l.BM-l.AY});const _=new Intl.Collator("it",{sensitivity:"base"}),H=J.slice().sort((l,t)=>t.BG-l.BG||_.compare(String(l.D||""),String(t.D||""))||_.compare(l.J,t.J)||l._src-t._src);H.forEach((l,t)=>{l._pos=t+2}),H.forEach(l=>{l.AX=l.BG!==1?null:l.AD==="DA ANNULLARE"?l._pos/1e6:l.AD==="RIORDINA"||l.AO==="TREND + ANTICIPA RIORDINO"?(l.AD==="RIORDINA"?l.AF:1e6+a(l.AP))+l._pos/1e6:null});const M=H.filter(l=>l.BG===1),solicitations=M.filter(l=>l.solicit).sort((a,b)=>Number(b.solicitRisk)-Number(a.solicitRisk)||(a.solicitRiskDate??Infinity)-(b.solicitRiskDate??Infinity)||Number(b.overdueQty>0)-Number(a.overdueQty>0)||a._src-b._src),anticipation=M.filter(l=>l.anticipate).sort((a,b)=>Number(b.urgent)-Number(a.urgent)||(a.riskDate??Infinity)-(b.riskDate??Infinity)||String(a.C).localeCompare(String(b.C))||a._src-b._src),sn=M.filter(l=>l.AX!==null).sort((l,t)=>l.AX-t.AX),an={righe:M.length,daSollecitare:solicitations.length,sollecitiRischio:solicitations.filter(l=>l.solicitRisk).length,daAnticipare:anticipation.length,inevasoPrevisto:anticipation.filter(l=>l.urgent).length,riordina:M.filter(l=>l.AD==="RIORDINA").length,sovrascorta:M.filter(l=>l.AD==="SOVRASCORTA").length,trendPiu:M.filter(l=>l.AO==="TREND + ANTICIPA RIORDINO"||l.AO==="TREND + AUMENTO").length,nessunConsumo:M.filter(l=>l.AD==="NESSUN CONSUMO").length,nessunConsumoGiac:M.filter(l=>l.AD==="NESSUN CONSUMO"&&l.L>0).length,nessunConsumoZero:M.filter(l=>l.AD==="NESSUN CONSUMO"&&!(l.L>0)).length,daAnnullare:M.filter(l=>l.AD==="DA ANNULLARE").length,aFinire:M.filter(l=>l.AD==="A FINIRE").length,ok:M.filter(l=>l.AD==="OK").length,totale:J.length,senzaLT:M.filter(l=>l.O===null).length};return{all:H,included:M,summary:sn,anticipation,solicitations,suppliers:T,counts:an,today:i}}return{compute:en,locateTable:tn,todaySerial:x,serialToDate:nn,toSerial:y,workday:B,DAYS:L,DEFAULT_PARAMS:W,REORDER_BUFFER:BUFFER,C:o,isNum:g,key:R}});
;
(function(h,d){typeof module=="object"&&module.exports?module.exports=d():h.Planner=d()})(typeof self!="undefined"?self:this,function(){"use strict";const h=l=>String(l==null?"":l).normalize("NFD").replace(/[\u0300-\u036f]/g,""),d=l=>l==null||String(l).trim()===""?"":String(l).trim().replace(/\.0+$/,""),L=[["LUNEDI","LUN"],["MARTEDI","MAR"],["MERCOLEDI","MER"],["GIOVEDI","GIO"],["GIOV","GIO"],["VENERDI","VEN"]],P=new Set(["ORDINE","ORDINI","SEPARATO","SEPARATI","MISTO","MINIMO","CONSEGNA","REFERENZA","MARCHIO","CARICO","PARTE","ANCHE","MULTIPLI","COLLI","STRATI","CAMBIO"]);function p(l){let r=h(l).toLowerCase().replace(/\s+/g," ").trim();return r=r.replace(/(\d)\s*plt/g,"$1 pallet").replace(/\bplt\b/g,"pallet").replace(/\s*\/\s*/g," / ").replace(/\s+-\s*/g," - "),r.charAt(0).toUpperCase()+r.slice(1)}function b(l,r){const e={vincolo:null,palletCamion:null,palletAlt:null,palletMin:null,minRef:null,multiplo:null,minColli:null,kw1:null,kw2:null,giorno1:null,giorno2:null,groupPhrase:null,conf:"vuoto",notes:[],leftover:[]},a=l==null?"":String(l).trim();if(!a)return e.notes.push("nessun vincolo: minimo 1 pallet per referenza"),e;e.vincolo=p(a);let t=" "+h(a).toUpperCase().replace(/\bPALLETS?\b|\bBANCALI\b/g,"PLT").replace(/(\d)\s*PLT/g,"$1 PLT").replace(/\s+/g," ")+" ",o=!1;const m=(s,I)=>{const A=t.match(s);return A?(I(A),t=t.replace(s," "),!0):!1};m(/\bORDINE\s+MISTO\s+CON\s+([A-Z.\s']+?)(?=\s*\d|\s*$)/,s=>{e.groupPhrase=s[1].trim()}),m(/PLT\s+DA\s+(\d+)\s+MULTIPL\w*/,s=>{e.multiplo=Number(s[1]),e.notes.push("ordina a multipli di "+s[1]+" colli"),o=!0}),m(/(\d+)\s*COLLI\s+(?:PER|A)\s+REFERENZA(?:\s+A\s+MARCHIO)?/,s=>{e.minColli=Number(s[1]),e.notes.push("minimo "+s[1]+" colli per referenza"),o=!0});const u=[];t=t.replace(/\b(LUNEDI|MARTEDI|MERCOLEDI|GIOVEDI|GIOV|VENERDI)\b\.?/g,(s,I)=>{const A=L.find(n=>n[0]===I)[1];return u.includes(A)||u.push(A)," "}),u.length&&(e.giorno1=u[0],e.giorno2=u[1]||null,e.notes.push("consegna "+u.join(" / ")));const g=/\b(A|PER)\s+REFERENZA\b/.test(t),N=/\bMIN(IMO)?\b/.test(t);let C=-1,c;if(c=t.match(/(\d+)\s*\/\s*(\d+)\s*PLT/))e.palletCamion=Number(c[1]),e.palletAlt=Number(c[2]),e.notes.push("camion da "+c[1]+" o "+c[2]+" pallet"),C=c.index,t=t.replace(c[0]," ");else if(c=t.match(/(\d+)\s*PLT/)){const s=Number(c[1]);C=c.index,g?(e.palletMin=s,e.minRef="SI",e.notes.push("minimo "+s+" pallet per referenza")):N||s<16?(e.palletMin=s,e.notes.push("minimo ordine "+s+" pallet"),N||(o=!0,e.notes.push("numero piccolo: controlla se è un minimo per referenza"))):(e.palletCamion=s,e.notes.push("camion da "+s+" pallet")),t=t.replace(c[0]," ")}if(C>=0&&(e.palletCamion||e.palletMin)){const s=(" "+h(a).toUpperCase().replace(/\bPALLETS?\b/g,"PLT").replace(/(\d)\s*PLT/g,"$1 PLT").replace(/\s+/g," ")).replace(/\bORDINE\s+MISTO\s+CON\s+[A-Z.\s']+?(?=\s*\d|\s*$)/," "),I=s.match(/(?:^|[\s-])([A-Z]{5,})(?:\s+E\s+([A-Z]{5,}))?\s*[-\s]*\d+\s*(?:\/\s*\d+\s*)?PLT/),A=s.match(/\d+\s*PLT\s+([A-Z]{5,})/),n=[];I&&[I[1],I[2]].forEach(i=>{i&&!P.has(i)&&n.push(i)}),!n.length&&A&&!P.has(A[1])&&n.push(A[1]);const f=n.map(i=>i.slice(0,6)),E=(r||[]).map(i=>h(i).toUpperCase()),O=f.filter(i=>!E.length||E.some(T=>T.indexOf(i)>=0));f.length&&E.length&&!O.length&&(e.notes.push("parola chiave "+n.join("/")+" non trovata nei prodotti: vincolo valido per tutto il fornitore"),o=!0),O.length&&(e.kw1=O[0],e.kw2=O[1]||null,e.notes.push("solo prodotti con «"+O.join("» o «")+"»"),o=!0,t=t.replace(new RegExp("\\b("+n.join("|")+")\\b","g")," "))}const M=t.replace(/\b(CONSEGNA|MIN|MINIMO|ORDINE|ORDINI|SEPARATO|SEPARATI|CARICO|PLT|A|PER|REFERENZA|DA|CON|E)\b/g," ").replace(/[^A-Z0-9.\s]/g," ").split(/\s+/).filter(s=>s.replace(/[^A-Z]/g,"").length>=4);return e.leftover=M,M.length&&(o=!0,e.notes.push("nota libera: "+M.join(" ").toLowerCase())),!e.palletCamion&&!e.palletMin&&!e.multiplo&&!e.minColli&&(e.notes.push("nessun vincolo numerico: minimo 1 pallet per referenza"),o=o||!1),e.conf=o||e.groupPhrase?"verifica":"ok",e}function R(l,r,e){const a=[];for(let t=r+1;t<l.length;t++){const o=l[t]||[],m=d(o[e.forn]),u=e.forn2>=0?d(o[e.forn2]):"";if(!m&&!u)continue;const g=e.lt>=0?o[e.lt]:null;let N=null;if(typeof g=="number")N=g>0&&g<=365?Math.round(g):null;else if(g!=null){const C=String(g).replace(",",".").match(/\d+/);if(C){const c=Number(C[0]);N=c>0&&c<=365?c:null}}a.push({line:t+1,codes:[m,u].filter(Boolean),desc:e.desc>=0&&o[e.desc]!=null?String(o[e.desc]).trim():"",text:e.vinc>=0&&o[e.vinc]!=null?String(o[e.vinc]).trim():"",lt:N,ltRaw:g})}return a}function S(l){l.forEach(r=>{r.group=null}),l.forEach(r=>{if(!r.parsed||!r.parsed.groupPhrase)return;const e=r.parsed.groupPhrase.split(/[^A-Z]+/).filter(t=>t.length>=5),a=l.find(t=>t!==r&&e.some(o=>h(t.desc).toUpperCase().indexOf(o)>=0));if(a){const t=[r.codes[0],a.codes[0]].sort().join("+");r.group=t,a.group=t,r.parsed.notes.push("ordine misto con "+a.codes[0]+" (stesso camion)")}else r.parsed.notes.push("non trovo il fornitore dell’ordine misto ("+r.parsed.groupPhrase.toLowerCase()+")")})}return{parseVincolo:b,readRows:R,linkGroups:S,display:p,code:d}}),(function(h,d){typeof module=="object"&&module.exports?module.exports=d():h.Riall=d()})(typeof self!="undefined"?self:this,function(){"use strict";const h=p=>{const b=typeof p=="number"?p:Number(String(p==null?"":p).replace(",","."));return isFinite(b)?b:0},d=p=>p==null||p===""?"":String(p).trim(),L={k:2,minGap:1,rounding:"vicino",camions:[32,33,66],targets:{}};function P(p,b){const R=Object.assign({},L,b.riall||{}),S=new Set((R.camions||[]).map(Number)),l=new Map;(b.fornitori||[]).forEach(e=>{const a=h(e.palletCamion),t=h(e.palletAlt);if(!(S.has(a)||S.has(t)))return;const o=d(e.gruppo),m=o?"G:"+o:"S:"+d(e.code);l.has(m)||l.set(m,{key:m,gruppo:o||null,codes:[],camion:0,alt:0});const u=l.get(m);u.codes.push(d(e.code)),u.camion=Math.max(u.camion,a),u.alt=Math.max(u.alt,t)});const r=[];return l.forEach(e=>{const a=new Set(e.codes),t=p.included.filter(n=>a.has(d(n.C))&&n.stato==="0"&&n.BO===1&&n.M>0&&n.finalCoverage!==null);if(!t.length)return;const o=t.slice().sort((n,f)=>f.finalCoverage-n.finalCoverage),m=Math.max(0,Math.min(Number(R.k)||0,o.length-1)),u=o[m].finalCoverage,g=R.targets&&R.targets[e.key]>0?Number(R.targets[e.key]):null,N=g!==null?g:u,C=o[m],c=t.map(n=>{const f=n.M/7,E=N-n.finalCoverage,O=h(n.BJ),i={r:n,giorni:n.finalCoverage,delta:E,colliTeorici:0,pallet:null,colli:0,giorniDopo:n.finalCoverage,nota:""};if(g===null&&n===C)return i.nota="riferimento",i;if(E<(Number(R.minGap)||0)||E<=0)return i.nota=E<0?"resta sopra":"allineata",i;if(i.colliTeorici=f*E,O>0){const T=i.colliTeorici/O,D=R.rounding==="eccesso"?Math.ceil(T-1e-9):T<.5?0:Math.max(1,Math.round(T));i.pallet=D,i.colli=D*O}else return i.nota="colli/pallet mancanti",i;return i.giorniDopo=n.finalCoverage+i.colli/f,i.nota=i.colli>0?"ordina":"allineata (meno di mezzo pallet)",i}).sort((n,f)=>f.giorni-n.giorni),M=c.reduce((n,f)=>n+(f.pallet||0),0),s=c.reduce((n,f)=>n+f.colli,0),I=e.camion||e.alt,A=p.included.find(n=>a.has(d(n.C)));r.push({key:e.key,gruppo:e.gruppo,codes:e.codes,nome:e.codes.map(n=>{const f=p.all.find(E=>d(E.C)===n);return n+" "+(f&&f.D||"")}),camion:I,alt:e.alt,target:N,auto:u,manual:g,anchor:C.I,k:m,items:c,totPal:M,totColli:s,nOrdina:c.filter(n=>n.colli>0).length,nSopra:c.filter(n=>n.delta<0).length,nTot:c.length,mancanti:I-M})}),r.sort((e,a)=>e.nome[0].localeCompare(a.nome[0],"it"))}return{plan:P,DEFAULTS:L}});
;
const EPOCH=Date.UTC(1899,11,30),NAVY="FF1F3864",ALERT_COLORS={RIORDINA:["FFF8CBAD","FF9C0006"],OK:["FFC6EFCE","FF006100"],"NESSUN CONSUMO":["FFE7E6E6","FF595959"],SOVRASCORTA:["FFD9C3F0","FF3F1F6B"],"TREND + ANTICIPA RIORDINO":["FFFFC000","FF7F3F00"],"TREND + AUMENTO":["FFFFF2CC","FF7F6000"],"TREND - CALO":["FFDDEBF7","FF1F4E78"],"TREND +":["FFFFC000","FF7F3F00"]},alertColor=a=>{if(ALERT_COLORS[a])return ALERT_COLORS[a];const F=String(a);return F==="DA ANNULLARE"?["FFC00000","FFFFFFFF"]:F==="A FINIRE"?["FFDDEBF7","FF1F4E78"]:F.indexOf("NESSUN CONSUMO")===0?/GIACENZA 0$/.test(F)?["FFE7E6E6","FF595959"]:["FFFFE699","FF7F6000"]:null},toDate=a=>new Date(EPOCH+Math.round(a*864e5));async function buildXlsx(a){const F=new ExcelJS.Workbook;F.creator="Alert Riordino",F.created=new Date;for(const e of a.sheets){const o=F.addWorksheet(e.name,{views:[{state:"frozen",xSplit:e.freezeCols||0,ySplit:4,showGridLines:!0}],pageSetup:{orientation:"landscape",fitToPage:!0,fitToWidth:1,fitToHeight:0}}),u=o.getCell("A1");u.value=e.title,u.font={name:"Cambria",size:14,bold:!0},o.getRow(1).height=18;const g=n=>{const t=toDate(n);return String(t.getUTCDate()).padStart(2,"0")+"/"+String(t.getUTCMonth()+1).padStart(2,"0")+"/"+t.getUTCFullYear()},C=o.getCell("A2");C.value=e.counters.map(([n,t,r])=>n+" "+(r==="d"?g(t):t)).join("     |     "),C.font={name:"Cambria",size:11,bold:!0};const E=e.columns.length;e.columns.forEach((n,t)=>{o.getColumn(t+1).width=n.w;const r=o.getCell(4,t+1);r.value=n.h,r.font={name:"Cambria",size:11,bold:!0,color:{argb:"FFFFFFFF"}},r.fill={type:"pattern",pattern:"solid",fgColor:{argb:NAVY}},r.alignment={horizontal:"center",vertical:"middle",wrapText:!0}}),o.getRow(4).height=e.headerHeight||57.75,e.rows.forEach((n,t)=>{const r=o.getRow(5+t);n.forEach((l,f)=>{const s=e.columns[f],i=r.getCell(f+1);if(l==null||l===""){i.font={name:"Calibri",size:11};return}i.value=s.k==="d"?toDate(l):l,i.font={name:"Calibri",size:11},s.f&&(i.numFmt=s.f);const c=s.al?alertColor(l):null;c&&(i.fill={type:"pattern",pattern:"solid",fgColor:{argb:c[0]}},i.font={name:"Calibri",size:11,color:{argb:c[1]}})})}),o.autoFilter={from:{row:4,column:1},to:{row:4+Math.max(e.rows.length,1),column:E}}}return F.xlsx.writeBuffer()}window.buildXlsx=buildXlsx;
;
(function(){"use strict";const n={get(t){try{return localStorage.getItem(t)}catch{return null}},set(t,e){try{return localStorage.setItem(t,e),!0}catch{return!1}},del(t){try{localStorage.removeItem(t)}catch{}}},m=(t,e)=>Promise.race([t,new Promise(s=>setTimeout(()=>s(null),e))]);let d={mode:"local",detail:""};const i=(t,e)=>{d={mode:t,detail:e||""},window.dispatchEvent(new Event("ar-sync"))},u=t=>{try{return window.claude&&window.claude.use?window.claude.use(t):Promise.resolve(null)}catch{return Promise.resolve(null)}};let o=null,r=Number(n.get("ar_settings_at")||0);const g=t=>{const e=JSON.parse(JSON.stringify(t)),s=e.ui;return delete e.ui,{shared:e,ui:s}};window.api={platform:"web",onTestFile(){},reveal:async()=>!0,syncInfo:()=>d.mode==="shared"?"Impostazioni condivise: uguali su tutti i dispositivi":d.mode==="readonly"?"Impostazioni condivise in sola lettura (serve accesso in modifica per salvarle)":"Impostazioni salvate solo su questo browser",async loadSettings(){let t=null;try{t=JSON.parse(n.get("ar_settings")||"null")}catch{}let e=null;try{e=JSON.parse(n.get("ar_ui")||"null")}catch{}return t?t.ui=Object.assign({theme:"sistema"},e||{}):e&&(window.__arUi=e),t},async saveSettings(t){const{shared:e,ui:s}=g(t);if(n.set("ar_ui",JSON.stringify(s||{})),r=Date.now(),n.set("ar_settings",JSON.stringify(e)),n.set("ar_settings_at",String(r)),!o)return!0;try{await o.set({at:r,json:JSON.stringify(e)}),d.mode!=="shared"&&i("shared")}catch{i("readonly")}return!0},async syncSettings(t,e){const s=await m(u("db"),2e4);if(!s){i("local");return}o=s.doc("config/alert-riordino"),i("shared");let a=!0;o.onSnapshot(l=>{if(!(l.metadata&&l.metadata.hasPendingWrites)){if(l.exists){const c=l.data()||{};if(Number(c.at)>r&&typeof c.json=="string")try{const w=JSON.parse(c.json);r=Number(c.at),n.set("ar_settings",c.json),n.set("ar_settings_at",String(r)),e(w)}catch{}else a&&Number(c.at)<r&&o.set({at:r,json:n.get("ar_settings")}).catch(()=>i("readonly"))}else a&&!l.metadata.fromCache&&r>0&&o.set({at:r,json:n.get("ar_settings")}).catch(()=>i("readonly"));l.metadata.fromCache||(a=!1)}},()=>i("local"))},async loadLast(){try{return JSON.parse(n.get("ar_last")||"null")}catch{return null}},async saveLast(t){return n.set("ar_last",JSON.stringify(t))||n.del("ar_last"),!0},async clearLast(){return n.del("ar_last"),!0},async saveFile(t,e){if(!window.claude){const a=document.createElement("a");return a.href=URL.createObjectURL(new Blob([e])),a.download=t,document.body.appendChild(a),a.click(),setTimeout(()=>{URL.revokeObjectURL(a.href),a.remove()},1500),t}const s=await u("downloads");if(!s)return window.dispatchEvent(new CustomEvent("ar-toast",{detail:{msg:"Il download dei file non è disponibile in questa vista.",kind:"err"}})),null;try{return await s.save({filename:t,data:e}),t}catch(a){return(!a||a.code!=="declined")&&window.dispatchEvent(new CustomEvent("ar-toast",{detail:{msg:"Salvataggio non riuscito"+(a&&a.message?": "+a.message:""),kind:"err"}})),null}},async exportXlsx(t,e){const s=await window.buildXlsx(t);return this.saveFile(e,new Uint8Array(s))}},window.addEventListener("ar-toast",t=>{window.App&&window.App.toast&&window.App.toast(t.detail.msg,t.detail.kind)})})();
