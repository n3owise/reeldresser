// Asks an AI agent for one thing: an edit plan as JSON text. The agent gets no tools and no files.
import{spawn}from'child_process';import fs from'fs';import os from'os';import{join,delimiter}from'path';
const home=os.homedir(),DIRS=[...(process.env.PATH||'').split(delimiter),'/opt/homebrew/bin','/usr/local/bin',join(home,'.local/bin'),join(home,'.npm-global/bin'),join(home,'.opencode/bin'),join(home,'bin')];
export const which=c=>{for(const d of DIRS)try{const f=join(d,c);fs.accessSync(f,fs.constants.X_OK);if(fs.statSync(f).isFile())return f}catch{}};
export const env={...process.env,PATH:[...new Set(DIRS)].join(delimiter)};delete env.CLAUDECODE;delete env.CLAUDE_CODE_ENTRYPOINT;
// args get the prompt on stdin unless they use {prompt}; {out} is a file the agent writes its last message to
const CLI=[
 {id:'claude',name:'Claude Code',cmd:'claude',args:['-p','--tools','','--safe-mode','--no-session-persistence']},
 {id:'codex',name:'Codex',cmd:'codex',args:['exec','--skip-git-repo-check','--ephemeral','-s','read-only','--color','never','-o','{out}','-']},
 {id:'antigravity',name:'Antigravity',cmd:'agy',args:['-p','{prompt}','--mode','plan']},
 {id:'gemini',name:'Gemini CLI',cmd:'gemini',args:['-p','','-e','none','--approval-mode','plan']},
 {id:'opencode',name:'OpenCode',cmd:'opencode',args:['run','{prompt}']}];
// Local model servers with an OpenAI-style API
const LOCAL=[{id:'ollama',name:'Ollama',url:'http://127.0.0.1:11434/v1'},{id:'lmstudio',name:'LM Studio',url:'http://127.0.0.1:1234/v1'}];
if(process.env.REELDRESSER_MODEL_URL)LOCAL.push({id:'custom-model',name:'Your model server',url:process.env.REELDRESSER_MODEL_URL.replace(/\/$/,'')});
if(process.env.REELDRESSER_AGENT)CLI.push({id:'custom',name:'Your agent',cmd:'/bin/sh',args:['-c',process.env.REELDRESSER_AGENT]});
const key=()=>process.env.REELDRESSER_MODEL_KEY?{authorization:'Bearer '+process.env.REELDRESSER_MODEL_KEY}:{};
export async function detect(){const o=CLI.filter(a=>a.cmd[0]==='/'||which(a.cmd)).map(a=>({id:a.id,name:a.name}));
 await Promise.all(LOCAL.map(async l=>{try{const r=await fetch(l.url+'/models',{headers:key(),signal:AbortSignal.timeout(1200)});for(const m of(await r.json()).data||[])if(!/embed/i.test(m.id))o.push({id:l.id+':'+m.id,name:l.name+': '+m.id,local:l.id!=='custom-model'})}catch{}}));return o}
const why=t=>/log ?in|sign ?in|auth|api key|credential/i.test(t)?'it is not signed in. Open it once in a terminal, sign in, then try again':/limit|quota/i.test(t)?'its usage limit is reached':(t.replace(/\x1b\[[0-9;]*m/g,'').trim().split('\n').filter(Boolean).at(-1)||'it gave no answer').slice(0,240);
export async function ask(id,prompt,onChild=()=>{}){const i=id.indexOf(':'),l=i>0&&LOCAL.find(x=>x.id===id.slice(0,i));
 if(l){const r=await fetch(l.url+'/chat/completions',{method:'POST',headers:{'content-type':'application/json',...key()},body:JSON.stringify({model:id.slice(i+1),messages:[{role:'user',content:prompt}],temperature:.4,stream:false}),signal:AbortSignal.timeout(300000)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(why(JSON.stringify(j)));return j.choices?.[0]?.message?.content||''}
 const a=CLI.find(x=>x.id===id);if(!a)throw Error('it was not found on this computer');
 const dir=fs.mkdtempSync(join(os.tmpdir(),'reeldresser-')),out=join(dir,'answer.txt'),inArg=a.args.includes('{prompt}');
 try{return await new Promise((ok,no)=>{const c=spawn(a.cmd[0]==='/'?a.cmd:which(a.cmd),a.args.map(x=>x==='{prompt}'?prompt:x==='{out}'?out:x),{cwd:dir,env,stdio:[inArg?'ignore':'pipe','pipe','pipe']});onChild(c);let o='',e='';const t=setTimeout(()=>{c.kill();no(Error('it took longer than 5 minutes'))},300000);
  c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>e+=d);c.on('error',x=>{clearTimeout(t);no(Error(x.message))});c.on('close',code=>{clearTimeout(t);if(code)return no(Error(why(e+'\n'+o)));ok(fs.existsSync(out)?fs.readFileSync(out,'utf8'):o)});if(!inArg){c.stdin.on('error',()=>{});c.stdin.end(prompt)}})}finally{fs.rmSync(dir,{recursive:true,force:true})}}
