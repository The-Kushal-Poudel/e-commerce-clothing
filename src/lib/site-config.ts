/** Configure the canonical origin explicitly when deploying behind a reverse proxy. */
export function publicOrigin(value=process.env.RUNWAY_PUBLIC_URL):string|undefined {
 if(!value)return undefined;
 try{const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.pathname!=='/'||url.search||url.hash)return undefined;return url.origin;}catch{return undefined;}
}
export function indexingEnabled(){return !!publicOrigin()&&process.env.RUNWAY_ALLOW_INDEXING==='true';}
export function validOrigin(origin:string|null,host:string|null,protocol:string,configured=process.env.RUNWAY_PUBLIC_URL){
 if(!origin||!host)return false;
 const expected=configured?publicOrigin(configured):publicOrigin(`${protocol}//${host}`);
 return !!expected&&origin===expected;
}
/** JSON for a script element must not allow a closing script tag in admin-entered text. */
export const safeJson=(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
