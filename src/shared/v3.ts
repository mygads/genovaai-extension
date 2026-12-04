export type Session={id:string;name:string;knowledgeMode:string};
export type Account={id:string;email:string;name:string|null;role:string};
export type Provider={model:string;vision:boolean};
export type Answer={answer:string;explanation:string;evidenceStatus:string;verificationStatus:string;llmCalls:number;citations:Array<{documentName:string;locator:string;quote:string}>};
export type StudyRequest={id:string;sessionId:string;question:string;status:string;stage:string;answer?:Answer;errorCode?:string};
export type Draft={id:string;question:string;imageData?:string;tabId?:number;accountId:string;sessionId:string};
export type State={account:Account|null;base:string;sessionId:string;draft:Draft|null;pending:{sessionId:string;requestId:string}|null};
export const BASES:readonly string[]=import.meta.env.VITE_GENOVA_STORE_BUILD==='1'?['https://genova.genfity.my.id']:['https://genova.genfity.my.id','http://localhost:8090'];
export async function send<T>(type:string,data:Record<string,unknown>={}):Promise<T>{
 const response=await chrome.runtime.sendMessage({type,...data});
 if(!response?.ok)throw new Error(response?.error||'Extension background unavailable');
 return response.data as T;
}
