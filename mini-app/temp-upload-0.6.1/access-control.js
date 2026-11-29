import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
const DATA_DIR=path.resolve(process.env.YUGORNO_DATA_DIR||path.join(process.cwd(),"data"));
const ACCESS_FILE=path.join(DATA_DIR,"access-control.json");
const OWNER_ID=String(process.env.YUGORNO_OWNER_TELEGRAM_ID||"").trim();
let writeQueue=Promise.resolve();
function validId(value){const id=String(value??"");return /^[1-9]\d{0,19}$/.test(id)?id:""}
function clean(value,max=128){return typeof value==="string"?value.trim().replace(/[\u0000-\u001f\u007f]/g,"").slice(0,max):""}
async function readState(){
 try{const p=JSON.parse(await readFile(ACCESS_FILE,"utf8"));return{users:p.users&&typeof p.users==="object"&&!Array.isArray(p.users)?p.users:{},admins:Array.isArray(p.admins)?p.admins.map(validId).filter(Boolean):[],audit:Array.isArray(p.audit)?p.audit.slice(-100):[]}}
 catch(e){if(e.code==="ENOENT")return{users:{},admins:[],audit:[]};throw e}
}
async function updateState(change){
 const op=writeQueue.then(async()=>{const state=await readState();const result=change(state);await mkdir(DATA_DIR,{recursive:true});const tmp=ACCESS_FILE+"."+randomUUID()+".tmp";await writeFile(tmp,JSON.stringify(state,null,2),{encoding:"utf8",mode:0o600,flag:"wx"});await rename(tmp,ACCESS_FILE);return result});
 writeQueue=op.catch(()=>{});return op;
}
export async function resolveUserRole(value){const id=validId(value);if(!id)return"user";if(OWNER_ID&&id===OWNER_ID)return"owner";await writeQueue;const state=await readState();return state.admins.includes(id)?"admin":"user"}
export async function registerKnownUser(user){
 const id=validId(user?.id);if(!id)return false;
 await updateState(state=>{const old=state.users[id]||{};state.users[id]={id,firstName:clean(user?.first_name)||old.firstName||"",lastName:clean(user?.last_name)||old.lastName||"",username:clean(user?.username,64)||old.username||"",lastSeenAt:new Date().toISOString()}});
 return true;
}
export async function listKnownUsers(){
 await writeQueue;const state=await readState();const ids=new Set([...Object.keys(state.users),...(OWNER_ID?[OWNER_ID]:[])]);
 return [...ids].map(id=>{const u=state.users[id]||{};return{id,name:[u.firstName,u.lastName].filter(Boolean).join(" ")||(u.username?"@"+u.username:"Пользователь"),username:u.username||"",lastSeenAt:u.lastSeenAt||null,role:OWNER_ID&&id===OWNER_ID?"owner":state.admins.includes(id)?"admin":"user"}})
 .sort((a,b)=>{const rank=r=>r==="owner"?0:r==="admin"?1:2;return rank(a.role)-rank(b.role)||a.name.localeCompare(b.name,"ru")});
}
export async function setUserRole(actorId,targetId,role){
 const actor=validId(actorId),target=validId(targetId);
 if(!OWNER_ID||actor!==OWNER_ID)throw new Error("owner_required");
 if(!target||target===OWNER_ID)throw new TypeError("invalid_target_user");
 if(role!=="admin"&&role!=="user")throw new TypeError("invalid_role");
 return updateState(state=>{if(!state.users[target])return null;const previousRole=state.admins.includes(target)?"admin":"user";state.admins=state.admins.filter(id=>id!==target);if(role==="admin")state.admins.push(target);state.audit.push({id:randomUUID(),actorId:actor,targetId:target,previousRole,newRole:role,at:new Date().toISOString()});state.audit=state.audit.slice(-100);return{id:target,previousRole,role}});
}
export function configuredOwnerId(){return OWNER_ID}
