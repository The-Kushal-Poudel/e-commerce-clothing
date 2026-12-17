'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import {fitSilhouette,silhouetteBounds,isUploadedModel,modelFitTransform,type ModelFit} from '../lib/model-fit';

// Upload URLs are immutable content addresses. Reuse analysis across hero, lookbook and exits.
const cache=new Map<string,Promise<ModelFit|null>>();
function analyze(src:string):Promise<ModelFit|null>{
 const previous=cache.get(src);if(previous)return previous;
 const result=new Promise<ModelFit|null>(resolve=>{
  const image=new Image();
  image.onerror=()=>resolve(null);
  image.onload=()=>{
   try{
    const factor=Math.min(1,640/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*factor));canvas.height=Math.max(1,Math.round(image.naturalHeight*factor));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx){resolve(null);return;}
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const bounds=silhouetteBounds(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
    resolve(bounds?fitSilhouette(image.naturalWidth,image.naturalHeight,bounds):null);
   }catch{resolve(null);}
  };
  image.src=src;
 });
 // Avoid unbounded cache growth on stores with large catalogues.
 if(cache.size>=128){const first=cache.keys().next().value;if(first)cache.delete(first);}
 cache.set(src,result);void result.then(fit=>{if(!fit&&cache.get(src)===result)cache.delete(src);});return result;
}
/** A shared coordinate plane: the image, hotspots and overlays move together. */
export default function ModelFitFrame({src,children}:{src:string;children:ReactNode}){
 const frame=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const element=frame.current;if(!element)return;
  element.style.removeProperty('--model-fit');element.style.removeProperty('--fit-scale');element.dataset.fit='original';
  if(!isUploadedModel(src))return;
  let cancelled=false;
  void analyze(src).then(fit=>{if(cancelled||!fit)return;element.style.setProperty('--model-fit',modelFitTransform(fit));element.style.setProperty('--fit-scale',String(fit.scale));element.dataset.fit='normalized';});
  return()=>{cancelled=true;};
 },[src]);
 return <div ref={frame} className="model-fit-frame">{children}</div>;
}
