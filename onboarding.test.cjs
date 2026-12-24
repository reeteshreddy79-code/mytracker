const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','GoalTrack.html'),'utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const nodes=new Map(), names=[], local=new Map();
class Element{
 constructor(id='',tagName='DIV'){this.id=id;this.tagName=tagName;this.value='';this.textContent='';this.className='';this.listeners={};this.classList={add(){},remove(){},toggle(){}};this._html='';}
 addEventListener(name,fn){this.listeners[name]=fn}
 focus(){}
 setAttribute(){}
 removeAttribute(){}
 get innerHTML(){return this._html}
 set innerHTML(value){this._html=value;if(this.id==='modal-root'||this.id==='main'){
  if(this.id==='modal-root') names.length=0;
  for(const m of value.matchAll(/<([a-z]+)\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
   const n=new Element(m[2],m[1].toUpperCase());const v=m[0].match(/\bvalue="([^"]*)"/);n.value=v?.[1]||'';nodes.set(m[2],n)
  }
  if(this.id==='modal-root') for(const m of value.matchAll(/<input class="input setup-name"[^>]*>/g)){let n=new Element('','INPUT');n.value=m[0].match(/\bvalue="([^"]*)"/)?.[1]||'';names.push(n)}
 }}
 click(){this.listeners.click?.({preventDefault(){}});this.onclick?.()}
}
for(const id of ['main','modal-root','toast','import-file','storage-label'])nodes.set(id,new Element(id));
const document={getElementById:id=>nodes.get(id)||null,querySelector:s=>s==='.setup-name'?names[0]:nodes.get(s.slice(1)),querySelectorAll:s=>s==='.setup-name'?names:[],addEventListener(){}};
let context=vm.createContext({console,document,window:{addEventListener(){},scrollTo(){}},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,crypto:require('node:crypto').webcrypto});
scripts.forEach(s=>vm.runInContext(s,context));
const get=id=>nodes.get(id), click=id=>get(id).click();
assert.match(get('modal-root').innerHTML,/How many daily goals/);
assert.doesNotMatch(get('modal-root').innerHTML,/<form|type="submit"/);
get('setup-count').value='0';click('setup-continue');assert.match(get('setup-count-error').textContent,/whole number/);
get('setup-count').value='7';get('setup-target').value='80';get('setup-start').value='today';
click('setup-continue');
assert.match(get('modal-root').innerHTML,/Name your 7 goals/);assert.equal(names.length,7);
click('setup-start-tracking');assert.match(get('setup-goals-error').textContent,/name every goal/);
names[0].value='Exercise';click('setup-back');assert.match(get('modal-root').innerHTML,/How many daily goals/);
get('setup-count').value='7';get('setup-target').value='80';get('setup-start').value='today';
// Keyboard should invoke precisely the same transition.
get('setup-count-form').listeners.keydown({key:'Enter',target:get('setup-count'),isComposing:false,preventDefault(){}});
assert.equal(names.length,7);assert.equal(names[0].value,'Exercise');
names.forEach((x,i)=>x.value='Goal '+(i+1));click('setup-start-tracking');
assert.match(get('main').innerHTML,/Daily check-in/);
assert.equal(JSON.parse(local.get('goaltrack.data.v1')).goals.length,7);
vm.runInContext("view='goals';render()",context);
get('add-goal-input').value='Meditate';click('add-goal-submit');
assert.equal(JSON.parse(local.get('goaltrack.data.v1')).goals.length,8);
vm.runInContext("goalDialog()",context);get('goal-name').value='Read';click('goal-dialog-submit');
assert.equal(JSON.parse(local.get('goaltrack.data.v1')).goals.length,9);
assert(!/<form\b|type="submit"/.test(html));
console.log('PASS: no form submissions; direct click Continue, validation, Back, keyboard Enter, naming goals, start tracking, and both Add Goal paths.');
