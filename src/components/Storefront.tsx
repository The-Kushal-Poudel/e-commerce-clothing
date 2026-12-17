'use client';
import {BrandName,useBranding} from './Branding';
/* eslint-disable @next/next/no-img-element, @next/next/no-html-link-for-pages */
import {useState,useEffect,useRef,type CSSProperties,type PointerEvent as ReactPointerEvent} from 'react';
import {money,type Look,type Piece} from '../data/looks';
import Editorial,{EditorialFooter} from './Editorial';
import AccessoryLayers from './AccessoryOverlay';
import ModelFitFrame from './ModelFitFrame';

type BagItem={id:string;size:string;quantity:number};
type Panel='bag'|'product'|'about'|null;
function Arrow({left=false}:{left?:boolean}){return <svg aria-hidden="true" width="24" height="16" viewBox="0 0 24 16" fill="none" style={left?{transform:'rotate(180deg)'}:undefined}><path d="M1 8h21m-7-7 7 7-7 7" stroke="currentColor" strokeWidth="1.3"/></svg>}
function BagIcon(){return <svg aria-hidden="true" width="19" height="20" viewBox="0 0 20 22" fill="none"><path d="M2 6h16l1 14H1L2 6Zm5 1V4a3 3 0 0 1 6 0v3" stroke="currentColor" strokeWidth="1.2"/></svg>}
import type {Product} from '../lib/db';
export default function Storefront({looks,products}:{looks:readonly Look[];products:Product[]}){
 const visible=looks.filter(l=>l.runway!==false);
 if(!visible.length)return <div className="site"><header className="commerce-header"><a className="wordmark" href="/"><BrandName/></a><nav><a href="/collection">Collection</a></nav><a href="/bag">Bag</a></header><main className="empty-runway" id="main-content" tabIndex={-1}><div id="runway"/><span className="eyebrow">The studio</span><h1>A new edit is coming.</h1><p>Explore the collection while the runway is being prepared.</p><a className="primary" href="/collection">Shop the collection <Arrow/></a></main><Editorial looks={visible} products={products}/><EditorialFooter/></div>;
 return <Runway looks={visible} allLooks={looks} products={products}/>;
}
function Runway({looks,allLooks,products}:{looks:readonly Look[];allLooks:readonly Look[];products:Product[]}){
 const branding=useBranding();
 const lookById=new Map(allLooks.map(l=>[l.id,l]));
 const catalog=new Map(products.map(piece=>[piece.id,{look:lookById.get(piece.lookId)!,piece}]));
 const wrap=(i:number)=>((i%looks.length)+looks.length)%looks.length;
 const lookup=(id:string)=>catalog.get(id);
 const validBag=(value:unknown):BagItem[]=>Array.isArray(value)?value.filter((item):item is BagItem=>!!item&&typeof item==='object'&&typeof item.id==='string'&&typeof item.size==='string'&&Number.isInteger(item.quantity)&&item.quantity>0&&item.quantity<=99):[];
 const [active,setActive]=useState(0),[departing,setDeparting]=useState<number|null>(null),[sizes,setSizes]=useState<Record<string,string>>({}),[bag,setBag]=useState<BagItem[]>([]),[hydrated,setHydrated]=useState(false),[panel,setPanel]=useState<Panel>(null),[detail,setDetail]=useState<string>('01-a'),[highlight,setHighlight]=useState<string|null>(null),[notice,setNotice]=useState('');
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null),start=useRef<{x:number;y:number;id:number;time:number}|null>(null),dragged=useRef(false),dialog=useRef<HTMLDialogElement>(null),lastFocus=useRef<HTMLElement|null>(null);
 const tickList=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null),activeRef=useRef(0),direction=useRef(1);
 const [exitDirection,setExitDirection]=useState(1);
 const current=looks[active]??looks[0],selected=lookup(detail),count=bag.reduce((n,item)=>n+item.quantity,0),subtotal=bag.reduce((n,item)=>n+(lookup(item.id)?.piece.price??0)*item.quantity,0);
 // Hydrate persisted client-only state after mount to avoid a server/client mismatch.
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{try{const stored=localStorage.getItem('runway-bag-v1');if(stored)setBag(validBag(JSON.parse(stored)));}catch{/* Storage is optional. */}setHydrated(true);return()=>{if(timer.current)clearTimeout(timer.current);};},[]);
 useEffect(()=>{if(hydrated)try{localStorage.setItem('runway-bag-v1',JSON.stringify(bag));}catch{/* Private browsing may block storage. */}},[bag,hydrated]);
 useEffect(()=>{const node=dialog.current;if(!node)return;if(panel&&!node.open){lastFocus.current=document.activeElement as HTMLElement;node.showModal();}else if(!panel&&node.open){node.close();lastFocus.current?.focus();}},[panel]);
 useEffect(()=>{const list=tickList.current,selected=list?.querySelector<HTMLButtonElement>('button.selected');if(list&&selected){const center=selected.offsetLeft-list.offsetLeft+selected.offsetWidth/2-list.clientWidth/2;if(list.scrollWidth>list.clientWidth)list.scrollTo({left:center,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}},[active]);
 function go(index:number,preferredDirection?:number){
  const previous=activeRef.current,next=wrap(index);if(next===previous)return;
  const forward=wrap(next-previous);direction.current=preferredDirection??(forward<=looks.length/2?1:-1);
  setExitDirection(direction.current);setDeparting(previous);activeRef.current=next;setActive(next);setHighlight(null);
  if(timer.current)clearTimeout(timer.current);
  timer.current=setTimeout(()=>setDeparting(null),860);
 }
 function step(delta:number){go(activeRef.current+delta,delta);}
 function resetDrag(){const node=stage.current;if(node){node.classList.remove('is-dragging');node.style.setProperty('--drag','0px');}start.current=null;}

 function sizeFor(p:Piece){return sizes[p.id]??(['M','40',...p.sizes].find(s=>p.sizes.includes(s)&&(p.stock?.[s]??0)>0)??p.sizes[0]);}
 function choose(p:Piece,size:string){setSizes(old=>({...old,[p.id]:size}));}
 function add(pieces:readonly Piece[]){if(!pieces.length||pieces.some(p=>Math.min(99,p.stock?.[sizeFor(p)]??0)<=bag.filter(i=>i.id===p.id&&i.size===sizeFor(p)).reduce((n,i)=>n+i.quantity,0))){setNotice('One or more selected sizes are unavailable. Choose another size.');setPanel('bag');return;}setBag(old=>{const next=old.map(item=>({...item}));for(const p of pieces){const size=sizeFor(p);const existing=next.find(item=>item.id===p.id&&item.size===size);if(existing)existing.quantity=Math.min(99,existing.quantity+1);else next.push({id:p.id,size,quantity:1});}return next;});setNotice(pieces.length===1?'Piece added to your bag.':'The complete look is in your bag.');setPanel('bag');}
 function quantity(id:string,size:string,delta:number){setBag(old=>old.map(item=>item.id===id&&item.size===size?{...item,quantity:delta>0?Math.min(99,lookup(id)?.piece.stock?.[size]??0,item.quantity+delta):item.quantity+delta}:item).filter(item=>item.quantity>0));setNotice('');}
 function openProduct(id:string){setDetail(id);setPanel('product');}
 function pointerDown(e:ReactPointerEvent<HTMLDivElement>){
  if(!e.isPrimary||e.button!==0)return;
  start.current={x:e.clientX,y:e.clientY,id:e.pointerId,time:e.timeStamp};dragged.current=false;
 }
 function pointerMove(e:ReactPointerEvent<HTMLDivElement>){
  const origin=start.current;if(!origin||origin.id!==e.pointerId)return;
  const dx=e.clientX-origin.x,dy=e.clientY-origin.y;
  if(!dragged.current&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){resetDrag();return;}
  if(!dragged.current&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){
   dragged.current=true;e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.classList.add('is-dragging');
  }
  if(dragged.current)e.currentTarget.style.setProperty('--drag',`${Math.max(-130,Math.min(130,dx*.7))}px`);
 }
 function pointerUp(e:ReactPointerEvent<HTMLDivElement>){
  const origin=start.current;if(!origin||origin.id!==e.pointerId)return;
  const dx=e.clientX-origin.x,elapsed=Math.max(1,e.timeStamp-origin.time);
  const commit=dragged.current&&(Math.abs(dx)>55||(Math.abs(dx)>25&&Math.abs(dx)/elapsed>.45));
  resetDrag();if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  if(commit)step(dx<0?1:-1);
 }
 function cancelDrag(){resetDrag();dragged.current=false;}
 function selectStage(index:number){go(index);}
 const style={'--scene':current.color,'--accent':current.accent} as CSSProperties;
 return <div className="site" style={style}>
  <header className="header"><a className="wordmark" href="#runway" aria-label="Store home"><BrandName/></a><nav aria-label="Main navigation"><a href="#runway">The runway</a><a href="/collection">Collection</a>{branding.sections.story&&<a href="#studio">Studio</a>}</nav><button className="bag-trigger" onClick={()=>{setNotice('');setPanel('bag')}}><BagIcon/> <span>Bag ({count})</span></button></header>
  <main id="main-content" tabIndex={-1}>
   <section id="runway" className="hero" aria-label="Interactive runway" tabIndex={0} onKeyDown={e=>{if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&e.target===e.currentTarget){e.preventDefault();step(e.key==='ArrowRight'?1:-1);}}}>
    <div className="edition"><span>STUDIO COLLECTION</span><span className="edition-right">READY-TO-WEAR</span></div>
    <div className="hero-intro"><span className="eyebrow editorial-label">THE RUNWAY</span><div className="title-clip"><h1 key={current.id}>{current.name.split(' ').map((word,i)=><span className="title-line" key={i}><span style={{'--word':i} as CSSProperties}>{word}</span></span>)}</h1></div><p key={`note-${current.id}`} className="look-note">{current.note}</p><div className="look-category">{current.category} / Ready-to-wear</div></div>
    <div ref={stage} className="stage" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerLeave={()=>{if(!dragged.current)resetDrag();}} onPointerCancel={cancelDrag} onLostPointerCapture={()=>{if(start.current)cancelDrag();}} onClickCapture={e=>{if(dragged.current&&e.detail!==0){e.preventDefault();e.stopPropagation();dragged.current=false;}}} onDragStart={e=>e.preventDefault()}>
     <div className="floor" aria-hidden="true"><i/><i/><i/></div>
     {looks.map((look,i)=>{const depth=wrap(i-active);return <div key={look.id} className={`model depth-${Math.min(depth,5)}${depth===0?' front':''}${departing===i?' returning':''}`} style={{'--depth':depth} as CSSProperties} aria-hidden={departing===i||depth>4?true:undefined}>
       {(depth<=4||departing===i)&&<ModelFitFrame src={look.modelImage??`/images/look-${look.id}.webp`}>{depth>0?<button className="model-pick" disabled={departing===i||depth>4} onClick={()=>selectStage(i)} aria-label={`Bring ${look.name} forward`}><img src={look.modelImage??`/images/look-${look.id}.webp`} alt="" draggable={false} decoding="async"/></button>:<><img src={look.modelImage??`/images/look-${look.id}.webp`} alt={`${look.name}, full-length editorial fashion look`} draggable={false} fetchPriority="high" decoding="async"/>{look.pieces.map(p=><button key={p.id} className={`hotspot ${highlight===p.id?'highlight':''}`} style={{left:`${p.hotspot[0]}%`,top:`${p.hotspot[1]}%`}} aria-label={`View ${p.name}`} onPointerDown={e=>e.stopPropagation()} onClick={()=>openProduct(p.id)} onMouseEnter={()=>setHighlight(p.id)} onMouseLeave={()=>setHighlight(null)}></button>)}</>}
       <AccessoryLayers pieces={look.pieces}/></ModelFitFrame>}
      </div>})}
     {departing!==null&&<div key={`exit-${departing}-${active}`} className={`exit-model ${exitDirection<0?'exit-right':''}`} aria-hidden="true"><ModelFitFrame src={looks[departing].modelImage??`/images/look-${looks[departing].id}.webp`}><img src={looks[departing].modelImage??`/images/look-${looks[departing].id}.webp`} alt=""/><AccessoryLayers pieces={looks[departing].pieces}/></ModelFitFrame></div>}
     
    </div>
    <aside className="shop-panel" aria-label="Shop this look"><div className="shop-heading"><span className="eyebrow">SHOP THE LOOK</span></div><div key={current.id} className="piece-list">{!current.pieces.length&&<p className="muted">The pieces for this look will be available soon.</p>}{current.pieces.map(p=><div key={p.id} className={`piece ${highlight===p.id?'is-highlight':''}`} onMouseEnter={()=>setHighlight(p.id)} onMouseLeave={()=>setHighlight(null)}><div className="piece-top"><button className="piece-title" onClick={()=>openProduct(p.id)}><img className="piece-thumb" decoding="async" src={p.image??`/images/product-${p.id}.webp`} alt=""/><span className="piece-name">{p.name}</span></button><span className="price">{money(p.price)}</span></div><label className="size-label">Size <select value={sizeFor(p)} onChange={e=>choose(p,e.target.value)} aria-label={`Size for ${p.name}`}>{p.sizes.map(s=><option key={s} value={s} disabled={p.stock?.[s]===0}>{s}{p.stock?.[s]===0?' — sold out':''}</option>)}</select></label></div>)}</div>{current.pieces.length>0?<><div className="total"><span>Complete look</span><strong>{money(current.pieces.reduce((sum,p)=>sum+p.price,0))}</strong></div><button className="primary" onClick={()=>add(current.pieces)}>Add the look <Arrow/></button><span className="shop-foot">Select your sizes to complete the look.</span></>:<a className="primary empty-look-link" href={`/collection?category=${encodeURIComponent(current.category)}`}>Explore the collection <Arrow/></a>}</aside>
    <div className="hero-bottom"><div className="controls"><button className="circle" aria-label="Previous look" disabled={looks.length<2} onClick={()=>step(-1)}><Arrow left/></button><div ref={tickList} className="ticks" aria-label="Choose look">{looks.map((look,i)=><button key={look.id} className={i===active?'selected':''} aria-label={look.name} aria-current={i===active?'true':undefined} onClick={()=>go(i)}><span/></button>)}</div><button className="circle" aria-label="Next look" disabled={looks.length<2} onClick={()=>step(1)}><Arrow/></button></div><span className="drag-hint">DRAG / SWIPE <span>↔</span></span><a className="discover" href={branding.sections.lookbook?"#collection":"/collection"}>Discover the collection <span>↓</span></a></div>
    <div className="sr-only" aria-live="polite">Look {active+1} of {looks.length}: {current.name}</div>
   </section>
   <Editorial looks={looks} products={products} onRunway={id=>{const index=looks.findIndex(l=>l.id===id);if(index>=0){go(index);document.getElementById('runway')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}}} onProduct={openProduct} onAbout={()=>setPanel('about')}/>
  </main><EditorialFooter/>
  <dialog ref={dialog} className="drawer" onCancel={e=>{e.preventDefault();setPanel(null);}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)setPanel(null);}}} aria-labelledby="drawer-title"><div className="drawer-inner"><div className="drawer-top"><span className="eyebrow">{branding.name} / STUDIO</span><button className="close" aria-label="Close panel" onClick={()=>setPanel(null)}>×</button></div>
  {panel==='bag'&&<><h2 id="drawer-title">Your bag <i>({count})</i></h2><p className="drawer-note" aria-live="polite">{notice||'A considered selection.'}</p><a className="text-link" href="/bag">Open full shopping bag <Arrow/></a>{bag.length===0?<div className="empty">Your bag is empty.<button className="primary" onClick={()=>setPanel(null)}>Continue exploring <Arrow/></button></div>:<><div className="bag-items">{bag.map(item=>{const found=lookup(item.id);if(!found)return <div key={`${item.id}-${item.size}`} className="bag-item"><p>Unavailable piece · Size {item.size}</p><button onClick={()=>setBag(old=>old.filter(x=>x.id!==item.id||x.size!==item.size))}>Remove</button></div>;return <div className="bag-item" key={`${item.id}-${item.size}`}><img src={found.piece.image??`/images/product-${item.id}.webp`} alt=""/><div><strong>{found.piece.name}</strong><p>Size {item.size} · {money(found.piece.price)}</p><div className="quantity"><button aria-label={`Decrease ${found.piece.name}`} onClick={()=>quantity(item.id,item.size,-1)}>−</button><span>{item.quantity}</span><button aria-label={`Increase ${found.piece.name}`} disabled={item.quantity>=Math.min(99,found.piece.stock?.[item.size]??0)} onClick={()=>quantity(item.id,item.size,1)}>+</button><button className="remove" onClick={()=>setBag(old=>old.filter(x=>x.id!==item.id||x.size!==item.size))}>Remove</button></div></div><strong>{money(found.piece.price*item.quantity)}</strong></div>})}</div><div className="bag-summary"><div className="total"><span>Subtotal</span><strong>{money(subtotal)}</strong></div><a className="primary" href="/bag">View bag & checkout <Arrow/></a><p>Demo store · no real payments.</p></div></>}</>}
  {panel==='product'&&selected&&<><h2 id="drawer-title">{selected.piece.name}<i>.</i></h2><p className="drawer-note">{selected.look.name}</p><img className="detail-image" src={selected.piece.image??`/images/product-${selected.piece.id}.webp`} alt={selected.piece.name}/><div className="total"><span>{selected.look.category} / Essentials</span><strong>{money(selected.piece.price)}</strong></div><p>{selected.piece.description}</p><a className="text-link" href={`/products/${selected.piece.id}`}>Full product details <Arrow/></a><p className="eyebrow">SELECT SIZE</p><div className="size-options">{selected.piece.sizes.map(s=><button key={s} disabled={selected.piece.stock?.[s]===0} aria-pressed={sizeFor(selected.piece)===s} className={sizeFor(selected.piece)===s?'on':''} onClick={()=>choose(selected.piece,s)}>{s}</button>)}</div><button className="primary" onClick={()=>add([selected.piece])}>Add to bag <Arrow/></button></>}
  {panel==='about'&&<><h2 id="drawer-title">An independent <i>edit.</i></h2><p>{branding.name} is a fictional fashion concept and a learning template for designers and developers.</p><p>Built with Next.js, React, TypeScript and CSS, it explores how editorial storytelling can meet a practical storefront. Imagery is AI-generated and all merchandise, prices and checkout behavior are illustrative.</p><button className="primary" onClick={()=>setPanel(null)}>Back to the runway <Arrow/></button></>}
  </div></dialog>
 </div>;
}
