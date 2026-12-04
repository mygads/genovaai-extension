import {BASES,type Account,type Draft,type State,type StudyRequest} from '../shared/v3';
import {assertScope,assertDraft,captureQuery,safeStoredScope,type Scope} from '../shared/scope';
type Auth={account:Account;accessToken:string;refreshToken:string};
type Storage={auth?:Auth;base?:string;sessionId?:string;draft?:Draft;pending?:{sessionId:string;requestId:string}};
const read=async():Promise<Storage>=>safeStoredScope(await chrome.storage.session.get(['auth','base','sessionId','draft','pending']) as Storage,BASES);
const currentBase=(s:Storage)=>BASES.includes(s.base as typeof BASES[number])?s.base!:BASES[0];
const write=(data:Record<string,unknown>)=>chrome.storage.session.set(data);
const scope=(s:Storage):Scope=>({accountId:s.auth?.account.id||'',base:currentBase(s),sessionId:s.sessionId||''});
let accountEpoch=0,sessionEpoch=0;
async function ensureScope(expected:Storage,epoch=accountEpoch,session=sessionEpoch){const latest=await read();if(epoch!==accountEpoch||session!==sessionEpoch)throw Error('SESSION_CHANGED');assertScope(scope(expected),scope(latest));}
const clear=()=>chrome.storage.session.remove(['auth','sessionId','draft','pending','lastError']);
const menuId='genova-study-selection';
chrome.runtime.onInstalled.addListener(()=>{void chrome.contextMenus.removeAll().then(()=>chrome.contextMenus.create({id:menuId,title:'Review selected study text',contexts:['selection']}));void chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true});void chrome.storage.session.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});});
class HttpError extends Error{constructor(public code:string,public status:number){super(code);}}
async function raw<T>(base:string,path:string,method='GET',data?:unknown,access?:string){
 const headers:Record<string,string>={};if(data!==undefined)headers['Content-Type']='application/json';if(access)headers.Authorization='Bearer '+access;
 const response=await fetch(base+'/api/v3/'+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(35000)});
 const body=await response.json().catch(()=>({}));if(!response.ok||!body.success)throw new HttpError(body.error?.code||'SERVER_UNAVAILABLE',response.status);
 return body.data as T;
}
let refreshing:{key:string;promise:Promise<Auth>}|null=null;
async function renew(s:Storage){
 if(!s.auth)throw new Error('UNAUTHORIZED');
 const old=s.auth;
 const key=old.refreshToken,epoch=accountEpoch;
 if(refreshing?.key!==key){const promise=(async()=>{const r=await raw<{accessToken:string;refreshToken:string}>(currentBase(s),'auth/refresh','POST',{client:'extension',refreshToken:old.refreshToken});const latest=await read();if(epoch!==accountEpoch||latest.auth?.refreshToken!==old.refreshToken||currentBase(latest)!==currentBase(s))throw Error('ACCOUNT_CHANGED');const auth={...old,...r};await write({auth});return auth;})().finally(()=>{if(refreshing?.key===key)refreshing=null;});refreshing={key,promise};}
 return refreshing.promise;
}
async function api<T>(path:string,method='GET',data?:unknown,expected?:Storage){
 const s=expected||await read();if(!s.auth)throw Error('UNAUTHORIZED');const epoch=accountEpoch,g=sessionEpoch;await ensureScope(s,epoch,g);
 try{const result=await raw<T>(currentBase(s),path,method,data,s.auth.accessToken);await ensureScope(s,epoch,g);return result;}catch(e){if(!(e instanceof HttpError&&e.status===401))throw e;const latest=await read();if(!latest.auth||latest.auth.account.id!==s.auth.account.id||currentBase(latest)!==currentBase(s))throw Error('ACCOUNT_CHANGED');let auth:Auth;
 try{auth=latest.auth.accessToken!==s.auth.accessToken?latest.auth:await renew(latest);}catch(error){if(error instanceof HttpError&&error.status===401&&epoch===accountEpoch){const latest=await read();if(latest.auth?.account.id===s.auth.account.id&&currentBase(latest)===currentBase(s)){accountEpoch++;sessionEpoch++;await clear();}}throw error;}
 await ensureScope(s,epoch,g);const result=await raw<T>(currentBase(s),path,method,data,auth.accessToken);await ensureScope(s,epoch,g);return result;}
}
async function publicState():Promise<State>{const s=await read();return {account:s.auth?.account||null,base:currentBase(s),sessionId:s.sessionId||'',draft:s.draft&&s.draft.accountId===s.auth?.account.id&&s.draft.sessionId===s.sessionId?s.draft:null,pending:s.auth&&s.pending?.sessionId===s.sessionId?s.pending||null:null};}
async function makeDraft(question:string,tabId?:number,imageData?:string,expected?:Storage,epoch=accountEpoch,g=sessionEpoch){const s=expected||await read();if(!s.auth)throw Error('UNAUTHORIZED');if(!s.sessionId)throw Error('SELECT_SESSION_FIRST');await ensureScope(s,epoch,g);await write({draft:{id:crypto.randomUUID(),question:question.slice(0,16000),tabId,imageData,accountId:s.auth.account.id,sessionId:s.sessionId}});}
async function capture(windowId?:number,expectedTabId?:number){
 const epoch=accountEpoch,g=sessionEpoch,s=await read();if(!s.auth||!s.sessionId)throw Error('SELECT_SESSION_FIRST');
 const tabs=await chrome.tabs.query(captureQuery(windowId));const tab=tabs[0];if(!tab?.id)throw Error('NO_ACTIVE_TAB');
 if(expectedTabId!==undefined&&expectedTabId!==tab.id)throw Error('TAB_CHANGED');
 if(!tab.url||!/^https?:\/\//i.test(tab.url))throw Error('NO_STUDY_PAGE');
 const data=await chrome.tabs.captureVisibleTab(tab.windowId,{format:'jpeg',quality:70});
 if(data.length>2000000)throw Error('IMAGE_TOO_LARGE');
 const [latestTab]=await chrome.tabs.query({active:true,windowId:tab.windowId});if(latestTab?.id!==tab.id)throw Error('TAB_CHANGED');
 await makeDraft('Explain the visible study material and cite relevant session sources when possible.',tab.id,data,s,epoch,g);
}
chrome.contextMenus.onClicked.addListener((info,tab)=>{if(info.menuItemId!==menuId||!tab?.id||!info.selectionText)return;void chrome.sidePanel.open({tabId:tab.id}).catch(()=>{});void makeDraft(info.selectionText,tab.id).catch(e=>write({lastError:e instanceof Error?e.message:'CAPTURE_FAILED'}));});
chrome.commands.onCommand.addListener((command,tab)=>{if(command!=='capture-study-image'||!tab?.id)return;void chrome.sidePanel.open({tabId:tab.id}).catch(()=>{});void capture(tab.windowId,tab.id).catch(e=>write({lastError:e instanceof Error?e.message:'CAPTURE_FAILED'}));});
function object(v:unknown):Record<string,unknown>{return v&&typeof v==='object'?v as Record<string,unknown>:{};}
async function handle(input:unknown){
 const m=object(input),type=m.type;
 if(type==='state')return publicState();
 if(type==='lastError'){const s=await chrome.storage.session.get('lastError');await chrome.storage.session.remove('lastError');return s.lastError||null;}
 if(type==='setBase'){if(!BASES.includes(m.base as typeof BASES[number]))throw Error('INVALID_SERVER');accountEpoch++;sessionEpoch++;await clear();await write({base:m.base});return publicState();}
 if(type==='login'){
  const epoch=++accountEpoch;sessionEpoch++;const s=await read();if(typeof m.email!=='string'||typeof m.password!=='string')throw Error('INVALID_CREDENTIALS');
  const auth=await raw<{user:Account;accessToken:string;refreshToken:string}>(currentBase(s),'auth/login','POST',{client:'extension',email:m.email,password:m.password});
  if(epoch!==accountEpoch)throw Error('ACCOUNT_CHANGED');await clear();if(epoch!==accountEpoch)throw Error('ACCOUNT_CHANGED');await write({auth:{account:auth.user,accessToken:auth.accessToken,refreshToken:auth.refreshToken}});return publicState();
 }
 if(type==='logout'){const epoch=++accountEpoch;sessionEpoch++;try{await api('auth/logout','POST',{})}finally{if(epoch===accountEpoch)await clear()}return publicState();}
 if(type==='sessions')return api('sessions');
 if(type==='provider')return api('provider');
 if(type==='selectSession'){
  if(typeof m.sessionId!=='string')throw Error('SELECT_SESSION_FIRST');
  const epoch=accountEpoch,g=++sessionEpoch,s=await read();await api('sessions/'+encodeURIComponent(m.sessionId),'GET',undefined,s);await ensureScope(s,epoch,g);await write({sessionId:m.sessionId});await chrome.storage.session.remove(['draft','pending']);return publicState();
 }
 if(type==='capture'){await capture();return publicState();}
 if(type==='clearDraft'){await chrome.storage.session.remove('draft');return publicState();}
 if(type==='submit'){
  const epoch=accountEpoch,g=sessionEpoch,s=await read();if(!s.auth||!s.sessionId||m.allowed!==true)throw Error('CONFIRM_PERMITTED_USE');
  if(typeof m.question!=='string'||!m.question.trim()||typeof m.idempotencyKey!=='string')throw Error('INVALID_INPUT');
  const imageData=m.includeImage===true?assertDraft(s.draft,m.draftId,scope(s)):undefined;
  const r=await api<StudyRequest>('sessions/'+s.sessionId+'/requests','POST',{question:m.question,mode:m.mode||'auto',idempotencyKey:m.idempotencyKey,imageData},s);
  await ensureScope(s,epoch,g);const latest=await read();
  await write({pending:{sessionId:s.sessionId,requestId:r.id}});if(latest.draft?.id===s.draft?.id)await chrome.storage.session.remove('draft');return r;
 }
 if(type==='history'){const s=await read();if(!s.sessionId)throw Error('SELECT_SESSION_FIRST');const offset=typeof m.offset==='number'&&Number.isInteger(m.offset)&&m.offset>=0&&m.offset<=100000?m.offset:0;return api('sessions/'+s.sessionId+'/requests?limit=50&offset='+offset,'GET',undefined,s);}
 if(type==='status'||type==='cancel'){
  const s=await read();if(!s.sessionId||typeof m.requestId!=='string')throw Error('SELECT_SESSION_FIRST');
  return api('sessions/'+s.sessionId+'/requests/'+encodeURIComponent(m.requestId)+(type==='cancel'?'/cancel':''),type==='cancel'?'POST':'GET',type==='cancel'?{}:undefined,s);
 }
 // Explicit visible notice only; never inject answer markers or inspect page answers.
 if(type==='showReviewNotice'){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.id)throw Error('NO_ACTIVE_TAB');
  await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>{const id='genova-study-review-notice';document.getElementById(id)?.remove();const el=document.createElement('div');el.id=id;el.setAttribute('role','status');Object.assign(el.style,{position:'fixed',right:'16px',bottom:'16px',zIndex:'2147483647',background:'#fff',color:'#172033',border:'1px solid #dce1ea',borderRadius:'12px',padding:'12px 16px',boxShadow:'0 4px 20px #0002',font:'14px system-ui',display:'flex',gap:'12px',alignItems:'center'});const text=document.createElement('span');text.textContent='GenovaAI study review is available in the side panel.';const close=document.createElement('button');close.textContent='Dismiss';close.addEventListener('click',()=>el.remove());el.append(text,close);document.body.append(el);setTimeout(()=>el.remove(),10000);}});return {};
 }
 throw Error('UNKNOWN_ACTION');
}
chrome.runtime.onMessage.addListener((message,sender,respond)=>{if(sender.id!==chrome.runtime.id||!sender.url?.startsWith(chrome.runtime.getURL('')))return false;handle(message).then(data=>respond({ok:true,data}),error=>respond({ok:false,error:error instanceof Error?error.message:'UNEXPECTED_ERROR'}));return true;});
