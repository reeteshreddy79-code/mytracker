const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','GoalTrack.html'),'utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
scripts.forEach(s=>new Function(s));
const nodes=new Map(),messages=[];
function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:"",textContent:"",className:"",classList:{add(){},remove(){},toggle(){}},addEventListener(){},focus(){},setAttribute(){},removeAttribute(){}});return nodes.get(id)}
const ctx=vm.createContext({console,crypto:require('node:crypto').webcrypto,window:{webkit:{messageHandlers:{goalStore:{postMessage:m=>messages.push(m)}}},addEventListener(){},scrollTo(){}},document:{querySelector:node,getElementById:id=>node("#"+id),querySelectorAll:()=>[],addEventListener(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0});
vm.runInContext(scripts[0],ctx);
const C=vm.runInContext('Core',ctx),start='2026-11-01',today='2026-12-01';
const s=C.create(['Read, "20 minutes"','Exercise','=SUM(1,2)','Journal','Hydrate','Learn','Sleep'],start,80);
for(const day of C.days(start,'2026-11-04'))for(const g of C.active(s,day))C.toggle(s,day,g.id,true,today);
C.add(s,'Meditate','2026-11-05');
const id=C.active(s,'2026-11-15').find(g=>g.name==='Exercise').id;
C.rename(s,id,'Walk','2026-11-15');
C.retire(s,C.active(s,'2026-11-21').find(g=>g.name==='Meditate').id,'2026-11-21');
C.setTarget(s,70,'2026-11-21');
for(const day of C.days('2026-11-05','2026-11-20'))for(const g of C.active(s,day).slice(0,7))C.toggle(s,day,g.id,true,today);
for(const day of C.days('2026-11-21','2026-11-30'))for(const g of C.active(s,day).slice(0,5))C.toggle(s,day,g.id,true,today);
const daily=C.csvReport(s,'daily',today),detail=C.csvReport(s,'goals',today),backupBefore=JSON.stringify(s);
assert.equal(daily.charCodeAt(0),0xfeff);
assert.equal(detail.charCodeAt(0),0xfeff);
assert.equal(daily.split('\r\n').length,33);
const totals=C.aggregate(s,start,today,today);assert.equal(totals.total,233);
assert.equal(totals.done,190);
assert.equal(JSON.stringify(s),backupBefore);
function parseCSV(csv){
 const rows=[];let row=[],value="",quoted=false;
 for(let i=1;i<csv.length;i++){
  const c=csv[i];
  if(c==='"'){
   if(quoted&&csv[i+1]==='"'){value+='"';i++}
   else quoted=!quoted;
  }else if(c===','&&!quoted){row.push(value);value=""}
  else if(c==="\r"&&!quoted&&csv[i+1]==="\n"){row.push(value);rows.push(row);row=[];value="";i++}
  else value+=c;
 }
 const header=rows.shift();
 return rows.map(r=>Object.fromEntries(header.map((h,i)=>[h,r[i]])));
}
const records=parseCSV(detail), summaries=parseCSV(daily);
assert.equal(records.length,233);assert.equal(summaries.length,31);
for(const row of summaries){
 const assigned=records.filter(r=>r.Date===row.Date);
 assert.equal(assigned.length,Number(row["Goals assigned"]));
 assert.equal(assigned.reduce((n,r)=>n+Number(r["Points earned"]),0),Number(row["Goals completed"]));
 assert(assigned.every(r=>r["Daily target (%)"]===row["Target (%)"]));
}
assert(records.filter(r=>r.Goal==="Exercise").every(r=>r.Date<"2026-11-15"));
assert(records.filter(r=>r.Goal==="Walk").every(r=>r.Date>="2026-11-15"));
assert(records.filter(r=>r.Goal==="Meditate").every(r=>r.Date<"2026-11-21"));

assert.match(detail,/"'\=SUM\(1,2\)"/);
assert.match(detail,/"Read, ""20 minutes"""/);
assert.equal(C.csvReport(s,'daily','2026-10-31').split('\r\n').length,2);
vm.runInContext(scripts[1],ctx);
ctx.window.nativeLoad(JSON.stringify(s));
vm.runInContext("view='progress';rangeMode='1';render();exportDialog()",ctx);
assert.match(node('#main').innerHTML,/Download data/);
assert.match(node('#modal-root').innerHTML,/entire history/);
assert.match(node('#modal-root').innerHTML,/All goal records/);
vm.runInContext("exportData('goals');exportData('daily');exportData()",ctx);
assert.equal(messages.length,3);
assert.equal(messages[0].format,'csv');
assert.equal(messages[0].kind,'goals');
assert.equal(messages[1].kind,'daily');
assert.equal(messages[2].format,'json');
assert.equal(JSON.parse(messages[2].data).goals.length,s.goals.length);
console.log('PASS: 31-day reports, goal changes, threshold changes, safe CSV escaping, read-only state, full export regardless of range, native export message types.');
