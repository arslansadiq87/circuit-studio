import {openDB} from 'idb';
const assetBaseUrl=(import.meta as ImportMeta & {env:{BASE_URL:string}}).env.BASE_URL;
// Resolve bundled public assets against Vite's deployment base at request time.
// Keep the source URLs unchanged so saved project references stay portable.
export function resolveAssetUrl(url:string){
 if(!url.startsWith('/models/')&&!url.startsWith('/fonts/'))return url;
 return `${assetBaseUrl}${url.slice(1)}`;
}
const database=openDB('circuit-studio-assets',1,{upgrade(db){db.createObjectStore('blobs');db.createObjectStore('urls')}});
const SHA256_K=new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
export function sha256HexFallback(input:ArrayBuffer){
 const bytes=new Uint8Array(input),bitLength=bytes.length*8,paddedLength=Math.ceil((bytes.length+9)/64)*64,padded=new Uint8Array(paddedLength);padded.set(bytes);padded[bytes.length]=0x80;
 const view=new DataView(padded.buffer);view.setUint32(paddedLength-8,Math.floor(bitLength/0x100000000),false);view.setUint32(paddedLength-4,bitLength>>>0,false);
 const h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]),w=new Uint32Array(64),rotr=(n:number,bits:number)=>(n>>>bits)|(n<<(32-bits));
 for(let offset=0;offset<paddedLength;offset+=64){for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4,false);for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2],s0=rotr(a,7)^rotr(a,18)^(a>>>3),s1=rotr(b,17)^rotr(b,19)^(b>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0}
  let [a,b,c,d,e,f,g,x]=h;for(let i=0;i<64;i++){const s1=rotr(e,6)^rotr(e,11)^rotr(e,25),choose=(e&f)^(~e&g),t1=(x+s1+choose+SHA256_K[i]+w[i])>>>0,s0=rotr(a,2)^rotr(a,13)^rotr(a,22),majority=(a&b)^(a&c)^(b&c),t2=(s0+majority)>>>0;[a,b,c,d,e,f,g,x]=[(t1+t2)>>>0,a,b,c,(d+t1)>>>0,e,f,g]}h[0]=(h[0]+a)>>>0;h[1]=(h[1]+b)>>>0;h[2]=(h[2]+c)>>>0;h[3]=(h[3]+d)>>>0;h[4]=(h[4]+e)>>>0;h[5]=(h[5]+f)>>>0;h[6]=(h[6]+g)>>>0;h[7]=(h[7]+x)>>>0
 }
 return [...h].map(value=>value.toString(16).padStart(8,'0')).join('');
}
async function sha256Hex(bytes:ArrayBuffer){const subtle=globalThis.crypto?.subtle;if(subtle)return Array.from(new Uint8Array(await subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');return sha256HexFallback(bytes)}
export async function putAsset(blob:Blob){const bytes=await blob.arrayBuffer(),hash=await sha256Hex(bytes);const db=await database;if(!await db.getKey('blobs',hash))await db.put('blobs',blob,hash);return hash}
export async function readAsset(hash:string):Promise<Blob|undefined>{return (await database).get('blobs',hash)}
export async function linkAssetUrl(url:string,hash:string){await (await database).put('urls',hash,url);requests.delete(url)}
const requests=new Map<string,Promise<{blob:Blob;hash:string}>>();
export async function assetFromUrl(url:string,expectedHash?:string){const requestUrl=resolveAssetUrl(url),cacheKey=expectedHash?`${requestUrl}#${expectedHash}`:requestUrl;let request=requests.get(cacheKey);if(!request){request=(async()=>{const db=await database,known=await db.get('urls',requestUrl);if(known&&(!expectedHash||known===expectedHash)){const blob=await readAsset(known);if(blob)return {blob,hash:known}}const response=await fetch(requestUrl,expectedHash?{cache:'reload'}:undefined);if(!response.ok)throw new Error(`Model request failed (${response.status}): ${requestUrl}`);const blob=await response.blob();const hash=await putAsset(blob);if(expectedHash&&hash!==expectedHash)throw new Error(`Asset integrity mismatch: ${requestUrl}`);await linkAssetUrl(requestUrl,hash);return {blob,hash}})();requests.set(cacheKey,request);request.catch(()=>requests.delete(cacheKey))}return request}
export function fromBase64(value:string){const raw=atob(value),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return new Blob([bytes])}
export async function toBase64(blob:Blob):Promise<string>{if(typeof FileReader==='undefined'){const bytes=new Uint8Array(await blob.arrayBuffer()),chunks:string[]=[];for(let offset=0;offset<bytes.length;offset+=32768)chunks.push(String.fromCharCode(...bytes.subarray(offset,offset+32768)));return btoa(chunks.join(''))}return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)})}
