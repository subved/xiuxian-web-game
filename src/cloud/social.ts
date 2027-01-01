// Public handles are independent of Google IDs and of the save document.
// Each relationship occupies one document. Both slot counters move with it.
import {
  collection, doc, getDoc, getDocs, increment, limit, query, serverTimestamp,
  startAfter, where, writeBatch, updateDoc, setDoc, deleteDoc, runTransaction,
  type DocumentData, type Firestore, type QueryDocumentSnapshot, Timestamp
} from 'firebase/firestore/lite';

type Card={name:string;sex:string;lv:number;sect:number;open:boolean};
type Note={post:string;tea:number;back:number;reply:string;seq:number;at:Timestamp;card:Card};
type Pair={members:[string,string];stage:'ask'|'ok';left:Note;right:Note|null;created:Timestamp;target:Card};
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function handle(){
  return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n&31]).join('');
}
function sameRole(a:Card,b:Card){
  return a.name===b.name&&a.sex===b.sex&&a.lv===b.lv&&a.sect===b.sect;
}
function side(card:Card){
  return {post:'',tea:0,back:0,reply:'',seq:0,at:serverTimestamp(),card};
}
export function socialStore(db:Firestore,uid:string,current:()=>string|undefined){
  function check(){
    if(!uid||current()!==uid)throw Object.assign(new Error('账号已变化'),{code:'save/account'});
  }
  const key=doc(db,'socialKeys',uid);
  const card=(code:string)=>doc(db,'cards',code);
  const cap=(code:string)=>doc(db,'caps',code);
  const block=(code:string,peer:string)=>doc(db,'blocks',code,'peers',peer);
  const pair=(a:string,b:string)=>doc(db,'pairs',a+'_'+b);
  async function page(me:string){
    // At most 20 friends, 10 received and 5 sent. One array index, no fan-out.
    let cursor:QueryDocumentSnapshot<DocumentData>|undefined;
    const rows:Pair[]=[];
    for(let n=0;n<4;n++){
      check();
      const result=await getDocs(query(collection(db,'pairs'),where('members','array-contains',me),
        ...(cursor?[startAfter(cursor)]:[]),limit(10)));
      check();
      rows.push(...result.docs.map(s=>s.data() as Pair));
      if(result.size<10)break;
      cursor=result.docs[result.size-1];
    }
    return rows;
  }
  function change(a:string,b:string,action:'ask'|'ok'|'cancel'|'remove'|'expire',data?:Card,target?:Card,ban?:string,old?:Pair){
    check();
    const ref=pair(a,b);
    return runTransaction(db,async batch=>{
      check();
      if(old){
        const live=(await batch.get(ref)).data() as Pair|undefined;
        check();
        if(!live||live.stage!==old.stage||!live.created.isEqual(old.created))
          throw Object.assign(Error('过期'),{code:'social/stale'});
      }
      const pending=action==='ask'?1:action==='ok'||action==='cancel'||action==='expire'?-1:0;
      const friends=action==='ok'?1:action==='remove'?-1:0;
      const update={friends:increment(friends),edge:ref.id,op:action,stamp:serverTimestamp()};
      batch.update(cap(a),{...update,outbox:increment(pending),...(action==='ask'?{last:serverTimestamp()}:{})});
      batch.update(cap(b),{...update,inbox:increment(pending)});
      if(action==='ask')batch.set(ref,{members:[a,b],stage:'ask',created:serverTimestamp(),target,left:side(data!),right:null});
      else if(action==='ok')batch.update(ref,{stage:'ok',right:side(data!)});
      else batch.delete(ref);
      if(ban)batch.set(block(ban,ban===a?b:a),{at:serverTimestamp()});
    });
  }
  return {
    async self(){
      check();
      const snap=await getDoc(key);
      check();
      if(!snap.exists())return null;
      const code=snap.get('code') as string;
      const portrait=await getDoc(card(code));
      check();
      return {code,card:portrait.data() as Card};
    },
    async register(data:Card){
      check();
      const code=handle(),batch=writeBatch(db);
      batch.set(key,{code});
      batch.set(card(code),data);
      batch.set(cap(code),{friends:0,inbox:0,outbox:0,last:null,edge:'',op:'',stamp:serverTimestamp()});
      await batch.commit();check();
      return {code,card:data};
    },
    async find(code:string){check();const s=await getDoc(card(code));check();return s.data() as Card|undefined},
    publish(code:string,data:Card){check();return setDoc(card(code),data)},
    privacy(code:string,open:boolean){check();return updateDoc(card(code),{open})},
    async syncCard(code:string,previous:Card,rows:Pair[],local:Card){
      check();
      const {name,sex,lv,sect}=local;
      const role={name,sex,lv,sect},next={...role,open:previous.open};
      const updateProfile=!sameRole(previous,next);
      const stale: {row:Pair;field:'left'|'right'}[]=[];
      for(const row of rows){
        if(row.stage!=='ok'||!row.members.includes(code))continue;
        const field=row.members[0]===code?'left':'right';
        if(!sameRole(row[field]!.card,next))stale.push({row,field});
      }
      if(!updateProfile&&!stale.length)return 0;
      // Reuse the loaded list. Leave room for the personal card and rule reads.
      // A later login can repair an interrupted batch even if the profile is current.
      for(let i=0;i===0||i<stale.length;i+=8){
        check();
        const batch=writeBatch(db);
        if(i===0&&updateProfile)batch.update(card(code),role);
        for(const {row,field} of stale.slice(i,i+8)){
          batch.update(pair(...row.members),{[field+'.card']:next});
        }
        await batch.commit();check();
      }
      return stale.length+Number(updateProfile);
    },
    list:page,
    invite(me:string,other:string,mine:Card,theirs:Card){return change(me,other,'ask',mine,theirs)},
    accept(row:Pair,mine:Card){return change(...row.members,'ok',mine,undefined,undefined,row)},
    expire(row:Pair){return change(...row.members,'expire',undefined,undefined,undefined,row)},
    remove(row:Pair,banBy?:string){
      return change(...row.members,row.stage==='ask'?'cancel':'remove',undefined,undefined,banBy,row);
    },
    async blocked(code:string){
      check();
      const result=await getDocs(collection(db,'blocks',code,'peers'));check();
      return result.docs.map(v=>v.id);
    },
    unblock(code:string,peer:string){check();return deleteDoc(block(code,peer))},
    async note(row:Pair,code:string,mine:Card,kind:string,value=''){
      check();
      const left=row.members[0]===code,prev=left?row.left:row.right,other=left?row.right:row.left;
      if(!prev||!other||row.stage!=='ok'||!row.members.includes(code))throw Error('好友关系已变动');
      const next={...prev,card:mine,seq:prev.seq+1,at:serverTimestamp()};
      if(kind==='tea')next.tea++;
      else if(kind==='back')next.back=other.tea;
      else if(kind==='reply')next.reply=value;
      else if(kind==='post')next.post=value;
      else throw Error('不支持的互动');
      const field=left?'left':'right';
      const ref=pair(...row.members);
      return runTransaction(db,async tx=>{
        check();
        const live=(await tx.get(ref)).data() as Pair|undefined;
        check();
        if(!live||!live.created.isEqual(row.created)||live[field]?.seq!==prev.seq)
          throw Object.assign(Error('过期'),{code:'social/stale'});
        // A friend login on a different device may have updated only the card.
        // Keep that update even if this view still has the previous card.
        const change={...next,card:live[field]!.card};
        tx.update(ref,{[field]:change});
        return {...live,[field]:{...change,at:Timestamp.now()}};
      });
    }
  };
}
