import {initializeApp} from 'firebase/app';
import {getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut} from 'firebase/auth';
import {getFirestore,setLogLevel} from 'firebase/firestore/lite';
import {firebaseConfig} from './config';
import {socialStore} from './social';
import {storage} from './store';

setLogLevel('silent');
const app=initializeApp(firebaseConfig,'yunxiu');
const auth=getAuth(app);
auth.languageCode='zh-CN';
const provider=new GoogleAuthProvider();
provider.setCustomParameters({prompt:'select_account'});
const store=getFirestore(app);
const db=storage(store,()=>auth.currentUser?.uid);
export function social(uid:string){return socialStore(store,uid,()=>auth.currentUser?.uid)}
// Avoid opening a dead popup on a new host. Firebase Auth still verifies the
// origin itself. If the advisory check fails, let the SDK handle the attempt.
export async function authorized(){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),4800);
  try{
    const response=await fetch('https://identitytoolkit.googleapis.com/v1/projects?key='+encodeURIComponent(firebaseConfig.apiKey),
      {signal:controller.signal,cache:'no-store'});
    if(!response.ok)return;
    const {authorizedDomains}=await response.json();
    if(Array.isArray(authorizedDomains)){
      return authorizedDomains.some((name:string)=>location.hostname===name||location.hostname.endsWith('.'+name));
    }
  }catch{/* Optional status check. */}
  finally{clearTimeout(timeout)}
}
export const read=db.read, write=db.write;
export function watch(callback:(account:{uid:string;name:string}|null)=>void){
  return onAuthStateChanged(auth,user=>callback(user?.providerData.some(p=>p.providerId==='google.com')?{uid:user.uid,name:user.email||user.displayName||'Google 用户'}:null));
}
export function login(){return signInWithPopup(auth,provider)}
export function logout(){return signOut(auth)}
