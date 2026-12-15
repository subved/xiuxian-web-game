import {doc, getDoc, runTransaction, serverTimestamp, type Firestore, type DocumentData} from 'firebase/firestore/lite';

export type CloudSave = {format:1;revision:number;payload:string;history:string[]};
const validText=(s:unknown):s is string=>typeof s==='string' && !!s && new TextEncoder().encode(s).length<=153600;
function fail(code:string):never {throw Object.assign(new Error(code),{code});}

export function unpack(data?:DocumentData):CloudSave|null {
  if(!data)return null;
  if(data.format!==1 || !Number.isSafeInteger(data.revision) || data.revision<1 ||
     !validText(data.payload) || !Array.isArray(data.history) || data.history.length>5 ||
     !data.history.every(validText))fail('save/incompatible');
  return {format:1,revision:data.revision,payload:data.payload,history:data.history};
}

export function nextSave(previous:CloudSave|null,base:number,payload:string):CloudSave {
  if((previous?.revision??0)!==base)fail('save/conflict');
  if(!validText(payload))fail('save/size');
  return {format:1,revision:base+1,payload,
    history:previous?[previous.payload,...previous.history.slice(0,4)]:[]};
}

// The caller captures the player's last accepted revision, never the revision
// from the latest retry. A competing device forces an explicit resolution.
export function storage(db:Firestore,current:()=>string|undefined){
  function own(uid:string){
    if(!uid || current()!==uid)fail('save/account');
    return doc(db,'yunxiuSaves',uid);
  }
  return {
    async read(uid:string){
      const snap=await getDoc(own(uid));
      own(uid);
      return unpack(snap.data());
    },
    async write(uid:string,base:number,payload:string){
      const ref=own(uid);
      return runTransaction(db,async tx=>{
        const snap=await tx.get(ref);
        const next=nextSave(unpack(snap.data()),base,payload);
        own(uid);
        tx.set(ref,{...next,updatedAt:serverTimestamp()});
        return next;
      }).catch(async (err:unknown)=>{
        // The rules may reject a stale revision before the transaction retries.
        // Only classify a denial as a conflict if this same account can read a newer head.
        if((err as {code?:string})?.code==='permission-denied'){
          const current=unpack((await getDoc(own(uid))).data());
          if((current?.revision??0)!==base)fail('save/conflict');
        }
        throw err;
      });
    }
  };
}
