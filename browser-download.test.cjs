const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scripts=[...fs.readFileSync(require('node:path').join(__dirname,'..','GoalTrack.html'),'utf8').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const nodes=new Map(),downloads=[],blobs=[];
const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},removeAttribute(){},focus(){}});return nodes.get(id)};
const ctx=vm.createContext({console,Blob,URL:{createObjectURL:b=>{blobs.push(b);return 'blob:mock'},revokeObjectURL(){}},window:{addEventListener(){},scrollTo(){}},document:{querySelector:node,getElementById:id=>node('#'+id),querySelectorAll:()=>[],addEventListener(){},body:{appendChild(){}},createElement:()=>({style:{},click(){downloads.push(this.download)},remove(){}})},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,crypto:require('node:crypto').webcrypto,localStorage:{getItem:()=>null,setItem(){}}});
scripts.forEach(s=>vm.runInContext(s,ctx));
vm.runInContext('state=Core.create(["Read","Exercise"],today());closeModal();exportData("goals");exportData("daily");exportData();',ctx);
assert.equal(downloads.length,3);
assert.match(downloads[0],/^GoalTrack-all-goal-records-.*\.csv$/);
assert.match(downloads[1],/^GoalTrack-daily-summary-.*\.csv$/);
assert.match(downloads[2],/^GoalTrack-backup-.*\.json$/);
assert.equal(blobs[0].type,'text/csv;charset=utf-8');
assert.equal(blobs[2].type,'application/json');
Promise.all(blobs.map(b=>b.text())).then(([detail,daily,json])=>{
 assert.match(detail,/"Read"/);assert.match(daily,/"Goals assigned"/);assert.equal(JSON.parse(json).goals.length,2);
 console.log('PASS: browser export action constructs downloadable CSV and JSON blobs with correct names and contents.');
});
