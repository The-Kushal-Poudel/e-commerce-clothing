import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {imageDimensions} from '../src/lib/media-validation.ts';
import {publicOrigin,validOrigin,safeJson} from '../src/lib/site-config.ts';
process.env.RUNWAY_DB_PATH=':memory:';
process.env.RUNWAY_ADMIN_PASSWORD='local-test-password-only';
const {products,collections,catalog,product,saveProduct,saveMedia,getMedia,login,authenticated,logout}=await import('../src/lib/db.ts');
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2uoAAAAASUVORK5CYII=';

test('joined catalogue matches direct reads and preserves all sizes and stock',()=>{
 const c=catalog();assert.equal(c.products.length,15);assert.deepEqual(c.products,products());assert.deepEqual(c.collections,collections());
 for(const p of c.products){assert.deepEqual(product(p.id),p);assert.equal(p.sizes.length,Object.keys(p.stock).length);assert.equal(Object.getPrototypeOf(p.stock),Object.prototype);}
 assert.equal(product('missing'),undefined);
 const p=c.products[0];saveProduct({...p,active:false,variants:p.sizes.map(size=>({size,stock:p.stock[size]}))},p.id);
 assert.equal(product(p.id),undefined);assert.equal(products(true,p.id).length,1);assert.ok(!catalog().collections.flatMap(l=>l.pieces).some(q=>q.id===p.id));
});
test('all bundled WebP images pass structural and dimension checks',()=>{
 for(const f of readdirSync(new URL('../public/images/',import.meta.url))){const dimensions=imageDimensions(readFileSync(new URL(`../public/images/${f}`,import.meta.url)),'image/webp');assert.ok(dimensions,f);}
});
test('image uploads reject truncated, forged, oversized and mislabeled images',()=>{
 const b=Buffer.from(png,'base64');assert.deepEqual(imageDimensions(b,'image/png'),{width:1,height:1});
 const path=saveMedia({mime:'image/png',base64:png});assert.deepEqual(Buffer.from(getMedia(path.split('/').pop()!)!.content),b);
 const tooWide=Buffer.from(b);tooWide.writeUInt32BE(8193,16);const tooMany=Buffer.from(b);tooMany.writeUInt32BE(8192,16);tooMany.writeUInt32BE(8192,20);
 for(const invalid of [b.subarray(0,30),b.subarray(0,b.length-4),tooWide,tooMany,Buffer.concat([b,Buffer.from('trailing')])])assert.throws(()=>saveMedia({mime:'image/png',base64:invalid.toString('base64')}));
 assert.throws(()=>saveMedia({mime:'image/jpeg',base64:png}));
 assert.throws(()=>saveMedia({mime:'image/svg+xml',base64:png}));
 const webp=readFileSync(new URL('../public/images/look-1.webp',import.meta.url));assert.equal(imageDimensions(webp.subarray(0,20),'image/webp'),null);
});
test('same-origin rules reject missing, forged and cross-scheme origins',()=>{
 assert.equal(publicOrigin('https://store.example/'),'https://store.example');for(const invalid of ['bad','javascript:alert(1)','https://user:pass@store.example','https://store.example/path','https://store.example?x=1'])assert.equal(publicOrigin(invalid),undefined);
 assert.ok(validOrigin('http://localhost:3000','localhost:3000','http:',''));
 assert.ok(validOrigin('https://store.example','127.0.0.1:3000','http:','https://store.example'));
 for(const origin of [null,'null','https://localhost:3000','http://localhost:3000.evil.test','http://localhost:3000/path','http://localhost:3001'])assert.equal(validOrigin(origin,'localhost:3000','http:',''),false);
 assert.equal(validOrigin('http://localhost:3000','localhost:3000','http:','bad'),false);
});
test('structured data safely serializes hostile text without closing a script element',()=>{
 const text='</script><script>alert(1)</script>\u2028\u2029';const serialized=safeJson({text});assert.ok(!serialized.includes('<'));assert.deepEqual(JSON.parse(serialized),{text});
});
test('session tokens must match the server-generated format and logout revokes them',()=>{
 for(const token of [undefined,'x','a'.repeat(65),'G'.repeat(64)])assert.equal(authenticated(token),false);
 assert.throws(()=>login('a'.repeat(1025)),{status:401});const token=login('local-test-password-only');assert.match(token,/^[a-f0-9]{64}$/);assert.ok(authenticated(token));logout(token);assert.equal(authenticated(token),false);
});
