// Public obfuscation format for browsers, files and Firestore. The checksum
// detects edits and damage. This is not a signature or a client-side secret.
import {sha256} from '@noble/hashes/sha2.js';
import {deflateSync,inflateSync} from 'fflate';

const limit=4*1024*1024;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const domain=encoder.encode('yunxiu/save/1\0');
const digest=(body:Uint8Array)=>sha256.create().update(domain).update(body).digest();
function invalid():never{throw new Error('存档校验失败')}
function base64(bytes:Uint8Array){
  let s='';
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
// Remain JSON for old file pickers. Layout inside data is
// [digest | original UTF-8 byte count (big-endian) | DEFLATE].
function pack(raw:string){
  const input=encoder.encode(raw);
  if(!input.length||input.length>limit)invalid();
  const packed=deflateSync(input,{level:1});
  const bytes=new Uint8Array(36+packed.length);
  new DataView(bytes.buffer).setUint32(32,input.length);
  bytes.set(packed,36);
  bytes.set(digest(bytes.subarray(32)));
  return JSON.stringify({yxSave:1,data:base64(bytes)});
}
function open(envelope:{yxSave:unknown;data:unknown}){
  const {yxSave,data}=envelope;
  if(yxSave!==1||Object.keys(envelope).length!==2||typeof data!=='string'||
     data.length<52||data.length>limit*2||data.length%4!==0)invalid();
  const s=atob(data);
  if(btoa(s)!==data)invalid();
  const bytes=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
  const size=new DataView(bytes.buffer).getUint32(32);
  if(!size||size>limit||!digest(bytes.subarray(32)).every((n,i)=>n===bytes[i]))invalid();
  // Bound output before inflating untrusted files. One extra byte lets us
  // detect data that exceeds the declared length.
  const plain=inflateSync(bytes.subarray(36),{out:new Uint8Array(size+1)});
  if(plain.length!==size)invalid();
  return decoder.decode(plain);
}
Object.assign(globalThis,{YunVault:{pack,open}});
