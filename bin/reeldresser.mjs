#!/usr/bin/env node
// npx github:n3owise/reeldresser   opens Reeldresser Studio. Works without an AI agent installed.
import fs from'fs';import os from'os';import{join,dirname}from'path';import{fileURLToPath}from'url';
if(process.platform==='win32'){console.error('On Windows, run this inside WSL. To add WSL: wsl --install');process.exit(1)}
const root=join(dirname(fileURLToPath(import.meta.url)),'..'),app=join(os.homedir(),'.reeldresser','app'),v=JSON.parse(fs.readFileSync(join(root,'package.json'),'utf8')).version,mark=join(app,'.version');
// kept outside the npx cache, so the one-time setup survives updates
if(!fs.existsSync(mark)||fs.readFileSync(mark,'utf8')!==v){for(const d of['studio','core','styles','scripts','references'])fs.rmSync(join(app,d),{recursive:true,force:true});fs.cpSync(join(root,'skills/reeldresser'),app,{recursive:true,filter:f=>!/[\\/](\.venv|node_modules)([\\/]|$)/.test(f.slice(root.length))});fs.writeFileSync(mark,v)}
await import(join(app,'studio/server.mjs'));
