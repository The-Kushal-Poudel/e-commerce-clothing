import {test} from 'node:test';
import assert from 'node:assert/strict';
process.env.RUNWAY_DB_PATH=':memory:';
process.env.RUNWAY_ADMIN_PASSWORD='local-test-password-only';
const {products,collections,saveProduct,saveCollection,placeOrder,getOrders,updateOrder,saveMedia,getMedia,deleteCollection,login,authenticated,logout}=await import('../src/lib/db.ts');
const customer={name:'Demo Person',email:'demo@example.test',address:'123 Fictional St',city:'Test City',postal:'12345',country:'Testland'};
test('seed five looks, fifteen products and size inventory',()=>{assert.equal(collections().length,5);assert.equal(products().length,15);assert.equal(products()[0].stock.M,12);});
test('admin product edits immediately reach catalog; products can opt in to runway',()=>{const p=products()[0];saveProduct({...p,name:'Edited blazer',price:200,variants:p.sizes.map(size=>({size,stock:p.stock[size]}))},p.id);assert.equal(collections()[0].pieces[0].price,200);const newP=saveProduct({...p,name:'New piece',featured:false,variants:[{size:'M',stock:2}]});assert.equal(products().length,16);assert.equal(collections()[0].pieces.length,3);saveProduct({...newP,featured:true,hotspot:[30,40],variants:[{size:'M',stock:2}]},newP.id);assert.equal(collections()[0].pieces.length,4);assert.deepEqual(collections()[0].pieces.find(p=>p.id===newP.id)?.hotspot,[30,40]);saveProduct({...newP,active:false,variants:[{size:'M',stock:2}]},newP.id);assert.equal(products().length,15);});
test('collection edit propagates',()=>{const c=collections()[0];saveCollection(c.id,{...c,name:'Edited Form'});assert.equal(collections()[0].name,'Edited Form');});
test('server prices and inventory; insufficient stock rolls back entire order',()=>{const p=products()[0],q=products()[1];const before=p.stock.M;assert.throws(()=>placeOrder({customer,items:[{id:p.id,size:'M',quantity:1},{id:q.id,size:'M',quantity:99}]}),/Not enough stock/);assert.equal(products()[0].stock.M,before);const o=placeOrder({customer,items:[{id:p.id,size:'M',quantity:2,price:1}],total:1});assert.equal(o.total,400);assert.equal(products()[0].stock.M,before-2);assert.equal(getOrders()[0].id,o.id);updateOrder(o.id,'Processing');updateOrder(o.id,'Cancelled');assert.equal(products()[0].stock.M,before);assert.throws(()=>updateOrder(o.id,'Cancelled'));});
test('invalid quantities, sizes and duplicate-line overflow rejected',()=>{const p=products()[0];for(const items of [[{id:p.id,size:'M',quantity:-1}],[{id:p.id,size:'wrong',quantity:1}],[{id:p.id,size:'M',quantity:70},{id:p.id,size:'M',quantity:70}]])assert.throws(()=>placeOrder({customer,items}));});
test('session rejects wrong password, accepts correct password, revokes logout',()=>{assert.throws(()=>login('bad'));const token=login('local-test-password-only');assert.ok(authenticated(token));logout(token);assert.equal(authenticated(token),false);});
test('replayed checkout request does not duplicate orders or reserve inventory twice',()=>{const p=products()[0],before=p.stock.M;const input={customer,items:[{id:p.id,size:'M',quantity:1}],requestId:'retry-unique-1'};const first=placeOrder(input),second=placeOrder(input);assert.equal(first.id,second.id);assert.equal(products()[0].stock.M,before-1);assert.throws(()=>placeOrder({...input,items:[{id:p.id,size:'M',quantity:2}]}),/different details/);});

 test('custom image, new look, ordering, featured products, gallery and safe deletion',()=>{
 const base=collections()[0];const media=saveMedia({mime:'image/png',base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2uoAAAAASUVORK5CYII='});
 assert.equal(getMedia(media.split('/').pop()!)?.mime,'image/png');assert.throws(()=>saveMedia({mime:'image/svg+xml',base64:'PHN2Zz4='}));
 const id=saveCollection(undefined,{...base,name:'New editorial',modelImage:media,position:0});assert.ok(id>5);assert.equal(collections()[0].id,id);
 const p=saveProduct({...products()[0],lookId:id,featured:true,image:media,gallery:['/images/product-01-a.webp'],hotspot:[22.5,80],variants:[{size:'M',stock:4}]});
 assert.equal(collections()[0].modelImage,media);assert.equal(collections()[0].pieces[0].id,p.id);assert.deepEqual(p.gallery,['/images/product-01-a.webp']);assert.throws(()=>deleteCollection(id),/Move products/);
 saveCollection(id,{...collections()[0],runway:false});assert.equal(collections()[0].runway,false);assert.ok(products().some(x=>x.id===p.id));
 assert.throws(()=>saveProduct({...p,hotspot:[101,0],variants:[{size:'M',stock:4}]},p.id),/Hotspot/);
 saveProduct({...p,lookId:base.id,featured:false,active:false,variants:[{size:'M',stock:4}]},p.id);deleteCollection(id);assert.ok(!collections().some(c=>c.id===id));
 });

test('new featured accessories appear first in wardrobe and all featured items appear in lookbook',async()=>{
 const {featuredLookProducts,wardrobeProducts}=await import('../src/lib/editorial.ts');
 const look=collections().find(c=>c.runway)!;
 const base=products().find(p=>p.lookId===look.id)!;
 const before=featuredLookProducts(products(),look.id).length;
 const added=[];
 for(let i=0;i<5;i++) added.push(saveProduct({...base,name:`Accessory ${i}`,active:true,featured:true,variants:[{size:'One size',stock:3}]}));
 const newest=added[4];
 assert.equal(wardrobeProducts(products())[0].id,newest.id);
 assert.equal(wardrobeProducts(products(),look.category,true)[0].id,newest.id);
 assert.equal(featuredLookProducts(products(),look.id).length,before+5);
 assert.ok(added.every(p=>featuredLookProducts(products(),look.id).some(q=>q.id===p.id)));
 const unfeatured=saveProduct({...base,name:'Catalogue accessory',active:true,featured:false,variants:[{size:'One size',stock:3}]});
 assert.equal(wardrobeProducts(products())[0].id,unfeatured.id);
 assert.ok(!wardrobeProducts(products(),'All',true).some(p=>p.id===unfeatured.id));
 assert.ok(!featuredLookProducts(products(),look.id).some(p=>p.id===unfeatured.id));
 saveProduct({...newest,active:false,variants:[{size:'One size',stock:3}]},newest.id);
 assert.ok(!wardrobeProducts(products()).some(p=>p.id===newest.id));
});

 test('featured grid and optional accessory overlay survive edits; unpublished items excluded',async()=>{
 const {featuredProducts}=await import('../src/lib/editorial.ts');
 const base=products()[0];const image=saveMedia({mime:'image/png',base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2uoAAAAASUVORK5CYII='});
 const overlay={image,x:50,y:15,width:28,rotation:5};const variants=[{size:'One size',stock:3}];
 const p=saveProduct({...base,name:'Glorious Necklace Set',featured:true,active:true,overlay,variants});
 assert.equal(featuredProducts(products())[0].id,p.id);assert.deepEqual(collections().find(c=>c.id===p.lookId)?.pieces.find(q=>q.id===p.id)?.overlay,overlay);
 assert.throws(()=>saveProduct({...p,overlay:{...overlay,width:101},variants},p.id),/Invalid accessory/);
 const hidden=saveProduct({...p,active:false,variants},p.id);assert.deepEqual(hidden.overlay,overlay);assert.ok(!featuredProducts(products(true)).some(q=>q.id===p.id));
 const clear=saveProduct({...hidden,active:true,overlay:null,variants},p.id);assert.equal(clear.overlay,null);
 });

test('branding defaults, persistent settings, and strict validation',async()=>{
 const {getBranding,saveBranding}=await import('../src/lib/db.ts');const b=getBranding();assert.equal(b.name,'RUNWAY');assert.equal(b.sections.featured,true);
 const saved=saveBranding({...b,name:'ATELIER',accent:'#112233',typeface:'modern',sections:{...b.sections,featured:false}});assert.deepEqual(getBranding(),saved);assert.equal(getBranding().sections.featured,false);
 assert.throws(()=>saveBranding({...saved,accent:'red'}));assert.throws(()=>saveBranding({...saved,sections:{...saved.sections,story:'false'}}));assert.throws(()=>saveBranding({...saved,name:' '}));assert.deepEqual(getBranding(),saved);saveBranding(b);
});
test('local admin login throttle blocks repeated incorrect guesses then expires',async()=>{
 const {throttledLogin}=await import('../src/lib/db.ts');const time=Date.now();for(let i=0;i<10;i++)assert.throws(()=>throttledLogin('wrong',time),{status:401});assert.throws(()=>throttledLogin('local-test-password-only',time),{status:429});const token=throttledLogin('local-test-password-only',time+600001);assert.ok(authenticated(token));logout(token);
});
