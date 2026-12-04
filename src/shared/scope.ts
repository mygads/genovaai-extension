export type Scope={accountId:string;base:string;sessionId:string};
export function sameScope(a:Scope,b:Scope){return a.accountId===b.accountId&&a.base===b.base&&a.sessionId===b.sessionId;}
export function assertScope(a:Scope,b:Scope){if(!sameScope(a,b))throw Error('SESSION_CHANGED');}
export function assertDraft(draft:{id:string;accountId:string;sessionId:string;imageData?:string}|undefined,expectedId:unknown,scope:Scope){
 if(!draft?.imageData||typeof expectedId!=='string'||draft.id!==expectedId||draft.accountId!==scope.accountId||draft.sessionId!==scope.sessionId)throw Error('DRAFT_CHANGED');
 return draft.imageData;
}

// A concrete window ID must not be combined with currentWindow:false.
export function captureQuery(windowId?:number){return windowId===undefined?{active:true,currentWindow:true}:{active:true,windowId};}

// Never reuse tokens from a development endpoint removed by a store build.
export function safeStoredScope<T extends {base?:string;auth?:unknown;sessionId?:unknown;draft?:unknown;pending?:unknown}>(s:T,bases:readonly string[]):T|{base:string}{return s.base!==undefined&&!bases.includes(s.base)?{base:bases[0]}:s;}
