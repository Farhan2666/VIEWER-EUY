'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
function createProgressStore(file,validate){
 const backup=file+'.bak';
 let backupMade=false,goodPrimary=false;
 function read(name){try{const row=JSON.parse(fs.readFileSync(name,'utf8'));if(!Number.isSafeInteger(row.version)||row.version<0||!validate(row.state))throw Error('Invalid progress');return {row};}catch(e){return {missing:e.code==='ENOENT',error:e};}}
 function load(){const a=read(file);if(a.row){goodPrimary=true;return a.row;}const b=read(backup);if(b.row)return b.row;if(a.missing&&b.missing)return null;throw Error('Progres lokal rusak; data asli dipertahankan. Periksa progress.json dan .bak.');}
 function atomic(name,content){const temp=name+'.'+randomUUID()+'.tmp';let fd;try{fd=fs.openSync(temp,'wx',0o600);fs.writeFileSync(fd,content,'utf8');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(temp,name);}finally{if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(temp);}catch{}}}
 function save(row){if(!Number.isSafeInteger(row.version)||row.version<0||!validate(row.state))throw Error('Invalid progress');fs.mkdirSync(path.dirname(file),{recursive:true});if(!backupMade&&goodPrimary){atomic(backup,fs.readFileSync(file,'utf8'));backupMade=true;}const content=JSON.stringify(row);atomic(file,content);goodPrimary=true;if(!backupMade){if(!fs.existsSync(backup))atomic(backup,content);backupMade=true;}}
 return {load,save};
}
module.exports={createProgressStore};
