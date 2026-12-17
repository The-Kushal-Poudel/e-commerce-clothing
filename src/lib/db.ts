import {imageDimensions} from './media-validation.ts';
import {defaultBranding,sectionKeys,type Branding} from './branding.ts';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {looks as seeds,type Look,type Piece,type AccessoryOverlay} from '../data/looks.ts';

export type Product = Piece & {lookId:number; category:Look['category']; lookName:string; image:string; stock:Record<string,number>; active:boolean; featured:boolean; addedOrder:number};
export type Line = {id:string;size:string;quantity:number};
export type Customer = {name:string;email:string;address:string;city:string;postal:string;country:string};
export type OrderLine = Line & {name:string;price:number};
export type Order = {id:string;created:string;status:string;customer:Customer;lines:OrderLine[];subtotal:number;shipping:number;total:number};
const path=process.env.RUNWAY_DB_PATH||resolve(process.cwd(),'data/runway.sqlite');
let db:DatabaseSync|undefined;
const images=new Set(seeds.flatMap(l=>[`/images/look-${l.id}.webp`,...l.pieces.map(p=>`/images/product-${p.id}.webp`)]));
function parse<T>(s:unknown):T{return JSON.parse(String(s)) as T;}
export class StoreError extends Error {status:number;constructor(message:string,status=400){super(message);this.status=status;}}
export function database(){
 if(db)return db;
 if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});
 const d=new DatabaseSync(path);d.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS collections(id INTEGER PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,note TEXT NOT NULL,color TEXT NOT NULL,accent TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,look_id INTEGER NOT NULL REFERENCES collections(id),name TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>=0),description TEXT NOT NULL,image TEXT NOT NULL,hotspot TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,featured INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS variants(product_id TEXT NOT NULL REFERENCES products(id),size TEXT NOT NULL,stock INTEGER NOT NULL CHECK(stock>=0),PRIMARY KEY(product_id,size));
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,created TEXT NOT NULL,status TEXT NOT NULL,customer TEXT NOT NULL,lines TEXT NOT NULL,subtotal INTEGER NOT NULL,shipping INTEGER NOT NULL,total INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS checkout_requests(request_id TEXT PRIMARY KEY,fingerprint TEXT NOT NULL,order_id TEXT NOT NULL REFERENCES orders(id));
 CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,mime TEXT NOT NULL,content BLOB NOT NULL);
 `);
 d.exec('BEGIN IMMEDIATE');try{
 // Additive migration keeps existing V6 products, inventory, orders and sessions.
 const columns=(table:string)=>new Set(d.prepare(`PRAGMA table_info(${table})`).all().map(r=>String(r.name)));
 const cs=columns('collections'),ps=columns('products');
 if(!cs.has('model_image')){d.exec("ALTER TABLE collections ADD COLUMN model_image TEXT NOT NULL DEFAULT ''; UPDATE collections SET model_image='/images/look-'||id||'.webp';");}
 if(!cs.has('runway'))d.exec('ALTER TABLE collections ADD COLUMN runway INTEGER NOT NULL DEFAULT 1');
 if(!cs.has('position'))d.exec('ALTER TABLE collections ADD COLUMN position INTEGER NOT NULL DEFAULT 0; UPDATE collections SET position=id');
 if(!ps.has('overlay'))d.exec("ALTER TABLE products ADD COLUMN overlay TEXT NOT NULL DEFAULT 'null'");
 if(!ps.has('gallery'))d.exec("ALTER TABLE products ADD COLUMN gallery TEXT NOT NULL DEFAULT '[]'");
 if(!d.prepare("SELECT 1 FROM settings WHERE key='seeded'").get()){
 const addLook=d.prepare('INSERT INTO collections(id,name,category,note,color,accent,model_image,runway,position) VALUES(?,?,?,?,?,?,?,?,?)');const addProduct=d.prepare('INSERT INTO products(id,look_id,name,price,description,image,hotspot,active,featured) VALUES(?,?,?,?,?,?,?,?,?)');const addSize=d.prepare('INSERT INTO variants VALUES(?,?,?)');
 for(const l of seeds){addLook.run(l.id,l.name,l.category,l.note,l.color,l.accent,`/images/look-${l.id}.webp`,1,l.id);for(const p of l.pieces){addProduct.run(p.id,l.id,p.name,p.price,p.description,`/images/product-${p.id}.webp`,JSON.stringify(p.hotspot),1,1);for(const s of p.sizes)addSize.run(p.id,s,12);}}
 d.prepare("INSERT INTO settings VALUES('seeded','1')").run();}d.exec("CREATE INDEX IF NOT EXISTS products_look_active ON products(look_id,active); CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(expires);");d.exec('COMMIT');}catch(e){d.exec('ROLLBACK');d.close();throw e;}
 db=d;return d;
}
// A catalogue read uses one joined query, instead of one extra query for each product.
export function products(includeInactive=false,id?:string):Product[]{
 const d=database();const rows=d.prepare(`SELECT p.*,p.rowid AS added_order,c.name AS look_name,c.category,v.size AS variant_size,v.stock AS variant_stock FROM products p JOIN collections c ON c.id=p.look_id LEFT JOIN variants v ON v.product_id=p.id WHERE (p.active=1 OR ?=1) AND (? IS NULL OR p.id=?) ORDER BY c.position,c.id,p.id,v.rowid`).all(includeInactive?1:0,id??null,id??null);
 const result=new Map<string,Product>();for(const r of rows){const key=String(r.id);let p=result.get(key);if(!p){p={id:key,lookId:Number(r.look_id),lookName:String(r.look_name),category:r.category as Look['category'],name:String(r.name),price:Number(r.price),description:String(r.description),image:String(r.image),gallery:parse<string[]>(r.gallery),overlay:parse<AccessoryOverlay|null>(r.overlay),hotspot:parse<Piece['hotspot']>(r.hotspot),sizes:[],stock:Object.create(null) as Record<string,number>,active:!!r.active,featured:!!r.featured,addedOrder:Number(r.added_order)};result.set(key,p);}if(r.variant_size!==null){const size=String(r.variant_size);(p.sizes as string[]).push(size);p.stock[size]=Number(r.variant_stock);}}
 // RSC serialization requires plain objects, not null-prototype records.
 return [...result.values()].map(p=>({...p,stock:{...p.stock}}));
}
export function collections(ps=products()):Look[]{const grouped=new Map<number,Product[]>();for(const p of ps){if(!p.active||!p.featured)continue;const list=grouped.get(p.lookId)??[];list.push(p);grouped.set(p.lookId,list);}return database().prepare('SELECT * FROM collections ORDER BY position,id').all().map(r=>({id:Number(r.id),name:String(r.name),category:r.category as Look['category'],note:String(r.note),color:String(r.color),accent:String(r.accent),modelImage:String(r.model_image),runway:!!r.runway,position:Number(r.position),pieces:grouped.get(Number(r.id))??[]}));}
export function product(id:string){return products(false,id)[0];}
export function catalog(){const ps=products();return {products:ps,collections:collections(ps),branding:getBranding()};}
function string(v:unknown,label:string,max=200){if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw new StoreError(`Invalid ${label}.`);return v.trim();}
function integer(v:unknown,label:string,min:number,max:number){if(typeof v!=='number'||!Number.isInteger(v)||v<min||v>max)throw new StoreError(`Invalid ${label}.`);return v;}
// Media is stored in SQLite, not public/ (which can be immutable after build).
export function saveMedia(input:unknown){
 if(!input||typeof input!=='object')throw new StoreError('Invalid image.');
 const {mime,base64}=input as Record<string,unknown>;
 if(typeof base64!=='string'||base64.length>7_000_000||!['image/png','image/jpeg','image/webp'].includes(String(mime))||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64))throw new StoreError('Choose a PNG, JPEG or WebP up to 5 MB.');
 const data=Buffer.from(base64,'base64');
 if(data.length>5*1024*1024||!imageDimensions(data,String(mime)))throw new StoreError('Invalid image, unsupported animation, or dimensions exceed 8192 px / 32 megapixels.');
 const id=randomBytes(16).toString('hex');database().prepare('INSERT INTO media VALUES(?,?,?)').run(id,String(mime),data);return `/api/store/media/${id}`;
}
export function getMedia(id:string){if(!/^[a-f0-9]{32}$/.test(id))return undefined;return database().prepare('SELECT mime,content FROM media WHERE id=?').get(id) as {mime:string;content:Uint8Array}|undefined;}
function imagePath(v:unknown){const path=string(v,'image');if(images.has(path))return path;const m=/^\/api\/store\/media\/([a-f0-9]{32})$/.exec(path);if(!m||!database().prepare('SELECT 1 FROM media WHERE id=?').get(m[1]))throw new StoreError('Upload or choose a valid image.');return path;}
function hotspot(v:unknown):[number,number]{if(!Array.isArray(v)||v.length!==2||v.some(n=>typeof n!=='number'||!Number.isFinite(n)||n<0||n>100))throw new StoreError('Hotspot must be inside the model preview.');return [v[0],v[1]];}
export function saveProduct(input:unknown,id?:string){if(!input||typeof input!=='object')throw new StoreError('Invalid product.');const x=input as Record<string,unknown>;const d=database();const old=id?products(true,id)[0]:undefined;if(id&&!old)throw new StoreError('Product not found.',404);
 const name=string(x.name,'name',90),description=string(x.description,'description',1200),price=integer(x.price,'price',0,100000),lookId=integer(x.lookId,'collection',1,Number.MAX_SAFE_INTEGER),image=imagePath(x.image);if(!d.prepare('SELECT 1 FROM collections WHERE id=?').get(lookId))throw new StoreError('Collection not found.');if(typeof x.active!=='boolean'||(x.featured!==undefined&&typeof x.featured!=='boolean'))throw new StoreError('Invalid visibility.');
 const featured=x.featured??old?.featured??false,point=hotspot(x.hotspot??old?.hotspot??[50,50]);
 const rawOverlay=x.overlay===undefined?old?.overlay??null:x.overlay;
 let overlay:AccessoryOverlay|null=null;
 if(rawOverlay!==null){if(typeof rawOverlay!=='object')throw new StoreError('Invalid accessory overlay.');const o=rawOverlay as Record<string,unknown>;const bounded=(v:unknown,min:number,max:number)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw new StoreError('Invalid accessory position, scale or rotation.');return v;};overlay={image:imagePath(o.image),x:bounded(o.x,0,100),y:bounded(o.y,0,100),width:bounded(o.width,1,100),rotation:bounded(o.rotation,-180,180)};}
 const galleryInput=x.gallery??old?.gallery??[];if(!Array.isArray(galleryInput)||galleryInput.length>6)throw new StoreError('Up to six additional images allowed.');const gallery=[...new Set(galleryInput.map(imagePath))].filter(p=>p!==image);
 if(!Array.isArray(x.variants)||x.variants.length<1||x.variants.length>20)throw new StoreError('Provide 1–20 sizes.');const variants=x.variants.map(v=>{if(!v||typeof v!=='object')throw new StoreError('Invalid variant.');return {size:string(v.size,'size',12),stock:integer(v.stock,'stock',0,100000)};});if(new Set(variants.map(v=>v.size)).size!==variants.length)throw new StoreError('Sizes must be unique.');
 const pid=id??`p-${randomBytes(6).toString('hex')}`;d.exec('BEGIN IMMEDIATE');try{if(old){d.prepare('UPDATE products SET look_id=?,name=?,price=?,description=?,image=?,active=?,featured=?,hotspot=?,gallery=?,overlay=? WHERE id=?').run(lookId,name,price,description,image,x.active?1:0,featured?1:0,JSON.stringify(point),JSON.stringify(gallery),JSON.stringify(overlay),pid);d.prepare('DELETE FROM variants WHERE product_id=?').run(pid);}else d.prepare('INSERT INTO products(id,look_id,name,price,description,image,hotspot,active,featured,gallery,overlay) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(pid,lookId,name,price,description,image,JSON.stringify(point),x.active?1:0,featured?1:0,JSON.stringify(gallery),JSON.stringify(overlay));const add=d.prepare('INSERT INTO variants VALUES(?,?,?)');for(const v of variants)add.run(pid,v.size,v.stock);d.exec('COMMIT');}catch(e){d.exec('ROLLBACK');throw e;}return products(true,pid)[0]!;
}
export function saveCollection(id:number|undefined,input:unknown){if(!input||typeof input!=='object')throw new StoreError('Invalid collection.');const x=input as Record<string,unknown>;const d=database();const old=id===undefined?undefined:collections().find(c=>c.id===id);if(id!==undefined&&!old)throw new StoreError('Collection not found.',404);const name=string(x.name,'name',35),note=string(x.note,'note',100),color=string(x.color,'color'),accent=string(x.accent,'accent');if(!/^#[0-9a-f]{6}$/i.test(color)||!/^#[0-9a-f]{6}$/i.test(accent))throw new StoreError('Invalid collection colors or category.');const category=string(x.category,'category',35);const modelImage=imagePath(x.modelImage??old?.modelImage);const runway=x.runway??old?.runway??true;if(typeof runway!=='boolean')throw new StoreError('Invalid runway visibility.');const position=integer(x.position??old?.position??Number(d.prepare('SELECT COALESCE(MAX(position),0)+1 AS next FROM collections').get()?.next),'display order',0,100000);
 if(id===undefined){const r=d.prepare('INSERT INTO collections(name,category,note,color,accent,model_image,runway,position) VALUES(?,?,?,?,?,?,?,?)').run(name,category,note,color,accent,modelImage,runway?1:0,position);return Number(r.lastInsertRowid);}
 d.prepare('UPDATE collections SET name=?,note=?,color=?,accent=?,category=?,model_image=?,runway=?,position=? WHERE id=?').run(name,note,color,accent,category,modelImage,runway?1:0,position,id);return id;
}
export function deleteCollection(id:number){const d=database();d.exec('BEGIN IMMEDIATE');try{if(d.prepare('SELECT 1 FROM products WHERE look_id=?').get(id))throw new StoreError('Move products to another collection before deleting this look.',409);if(!d.prepare('DELETE FROM collections WHERE id=?').run(id).changes)throw new StoreError('Collection not found.',404);d.exec('COMMIT');}catch(e){d.exec('ROLLBACK');throw e;}}
export function getOrders():Order[]{return database().prepare('SELECT * FROM orders ORDER BY created DESC').all().map(r=>({id:String(r.id),created:String(r.created),status:String(r.status),customer:parse<Customer>(r.customer),lines:parse<OrderLine[]>(r.lines),subtotal:Number(r.subtotal),shipping:Number(r.shipping),total:Number(r.total)}));}
export function placeOrder(input:unknown){if(!input||typeof input!=='object')throw new StoreError('Invalid order.');const x=input as Record<string,unknown>;if(!x.customer||typeof x.customer!=='object'||!Array.isArray(x.items)||x.items.length<1||x.items.length>100)throw new StoreError('Your bag and shipping details are required.');const c=x.customer as Record<string,unknown>;const customer={name:string(c.name,'name',100),email:string(c.email,'email',160),address:string(c.address,'address',200),city:string(c.city,'city',100),postal:string(c.postal,'postal code',30),country:string(c.country,'country',80)};if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))throw new StoreError('Enter a valid email address.');
 const merged=new Map<string,Line>();for(const entry of x.items){if(!entry||typeof entry!=='object')throw new StoreError('Invalid bag item.');const id=string(entry.id,'product ID',80),size=string(entry.size,'size',12),quantity=integer(entry.quantity,'quantity',1,99),key=JSON.stringify([id,size]);const prev=merged.get(key);if((prev?.quantity??0)+quantity>99)throw new StoreError('Quantity limit exceeded.');merged.set(key,{id,size,quantity:(prev?.quantity??0)+quantity});}
 const requestId=x.requestId===undefined?undefined:string(x.requestId,'checkout request ID',80);const fingerprint=hash(JSON.stringify({customer,items:[...merged.values()]})).toString('hex');const d=database();d.exec('BEGIN IMMEDIATE');try{if(requestId){const existing=d.prepare('SELECT * FROM checkout_requests WHERE request_id=?').get(requestId);if(existing){if(existing.fingerprint!==fingerprint)throw new StoreError('Checkout request already used for different details.',409);const order=getOrders().find(o=>o.id===existing.order_id)!;d.exec('COMMIT');return order;}}const all=products();const lines:OrderLine[]=[];for(const item of merged.values()){const p=all.find(p=>p.id===item.id);if(!p||!p.sizes.includes(item.size))throw new StoreError('An item is no longer available.',409);const result=d.prepare('UPDATE variants SET stock=stock-? WHERE product_id=? AND size=? AND stock>=?').run(item.quantity,item.id,item.size,item.quantity);if(!result.changes)throw new StoreError(`Not enough stock for ${p.name}, size ${item.size}.`,409);lines.push({...item,name:p.name,price:p.price});}const subtotal=lines.reduce((sum,l)=>sum+l.price*l.quantity,0),shipping=subtotal>=200?0:12,total=subtotal+shipping;const order:Order={id:`RW-${randomBytes(8).toString('hex').toUpperCase()}`,created:new Date().toISOString(),status:'Placed',customer,lines,subtotal,shipping,total};d.prepare('INSERT INTO orders VALUES(?,?,?,?,?,?,?,?)').run(order.id,order.created,order.status,JSON.stringify(customer),JSON.stringify(lines),subtotal,shipping,total);if(requestId)d.prepare('INSERT INTO checkout_requests VALUES(?,?,?)').run(requestId,fingerprint,order.id);d.exec('COMMIT');return order;}catch(e){d.exec('ROLLBACK');throw e;}
}
export function updateOrder(id:string,status:unknown){const d=database();const transitions:Record<string,string[]>={Placed:['Processing','Cancelled'],Processing:['Shipped','Cancelled'],Shipped:['Delivered'],Delivered:[],Cancelled:[]};d.exec('BEGIN IMMEDIATE');try{const row=d.prepare('SELECT * FROM orders WHERE id=?').get(id);if(!row)throw new StoreError('Order not found.',404);if(typeof status!=='string'||!transitions[String(row.status)]?.includes(status))throw new StoreError('Invalid order status transition.');if(status==='Cancelled'){for(const line of parse<OrderLine[]>(row.lines)){d.prepare('INSERT INTO variants(product_id,size,stock) VALUES(?,?,?) ON CONFLICT(product_id,size) DO UPDATE SET stock=stock+excluded.stock').run(line.id,line.size,line.quantity);}}d.prepare('UPDATE orders SET status=? WHERE id=?').run(status,id);d.exec('COMMIT');}catch(e){d.exec('ROLLBACK');throw e;}}
const hash=(s:string)=>createHash('sha256').update(s).digest();
export function login(password:unknown){const expected=process.env.RUNWAY_ADMIN_PASSWORD;if(!expected||expected.length<12)throw new StoreError('Set RUNWAY_ADMIN_PASSWORD (at least 12 characters) in .env.local.',503);if(typeof password!=='string'||password.length>1024||!timingSafeEqual(hash(password),hash(expected)))throw new StoreError('Incorrect password.',401);const token=randomBytes(32).toString('hex');const d=database();d.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());d.prepare('INSERT INTO sessions VALUES(?,?)').run(hash(token).toString('hex'),Date.now()+8*3600*1000);return token;}
export function authenticated(token?:string){return typeof token==='string'&&/^[a-f0-9]{64}$/.test(token)&&!!database().prepare('SELECT 1 FROM sessions WHERE hash=? AND expires>?').get(hash(token).toString('hex'),Date.now());}
export function logout(token?:string){if(typeof token==='string'&&/^[a-f0-9]{64}$/.test(token))database().prepare('DELETE FROM sessions WHERE hash=?').run(hash(token).toString('hex'));}

// Brand settings share the existing SQLite settings table. No destructive migration.
export function getBranding():Branding {const r=database().prepare("SELECT value FROM settings WHERE key='branding'").get();return r?parse<Branding>(r.value):defaultBranding;}
export function saveBranding(input:unknown):Branding {
 if(!input||typeof input!=='object')throw new StoreError('Invalid brand settings.');
 const x=input as Record<string,unknown>;
 if(typeof x.accent!=='string'||!/^#[a-f0-9]{6}$/i.test(x.accent))throw new StoreError('Choose a valid accent color.');
 if(x.typeface!=='editorial'&&x.typeface!=='modern')throw new StoreError('Invalid typography.');
 if(!x.sections||typeof x.sections!=='object')throw new StoreError('Invalid section settings.');
 const sections=x.sections as Record<string,unknown>;
 if(sectionKeys.some(k=>typeof sections[k]!=='boolean'))throw new StoreError('Invalid section settings.');
 const result:Branding={name:string(x.name,'brand name',24),description:string(x.description,'description',180),storyTitle:string(x.storyTitle,'story heading',80),storyText:string(x.storyText,'story text',600),accent:x.accent,typeface:x.typeface,sections:Object.fromEntries(sectionKeys.map(k=>[k,sections[k]])) as Branding['sections']};
 database().prepare("INSERT INTO settings(key,value) VALUES('branding',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(JSON.stringify(result));return result;
}
// Single-store local login throttle, persisted across server restarts. For public stores,
// replace with account/IP-aware distributed rate limiting at the deployment boundary.
export function throttledLogin(password:unknown,now=Date.now()){
 const d=database();d.exec('BEGIN IMMEDIATE');
 try{const row=d.prepare("SELECT value FROM settings WHERE key='login_throttle'").get();
 const prior=row?parse<{count:number;until:number}>(row.value):{count:0,until:0};
 const attempts=prior.until>now?prior:{count:0,until:now+10*60*1000};
 if(attempts.count>=10)throw new StoreError('Too many sign-in attempts. Try again in ten minutes.',429);
 let token:string;try{token=login(password);}catch(e){if(e instanceof StoreError&&e.status===401){d.prepare("INSERT INTO settings(key,value) VALUES('login_throttle',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(JSON.stringify({...attempts,count:attempts.count+1}));d.exec('COMMIT');}throw e;}
 d.prepare("DELETE FROM settings WHERE key='login_throttle'").run();d.exec('COMMIT');return token;
 }catch(e){try{d.exec('ROLLBACK');}catch{/* The failed attempt may already be committed. */}throw e;}
}
