/** Fit the visible silhouette inside the existing runway frame, without changing saved coordinates. */
export type ModelFit={scale:number;x:number;y:number};
export type Bounds={left:number;top:number;right:number;bottom:number};
const FRAME_RATIO=346/864;
export function silhouetteBounds(pixels:Uint8ClampedArray,width:number,height:number):Bounds|null{
 if(width<1||height<1||pixels.length!==width*height*4)return null;
 let left=width,top=height,right=-1,bottom=-1,transparent=0,visible=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const alpha=pixels[(y*width+x)*4+3];
  if(alpha<16)transparent++;
  if(alpha<64)continue;
  visible++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 // Opaque photos and empty/tiny alpha fragments are not reliable silhouettes.
 if(transparent<width*height*.02||visible<width*height*.001||right<=left||bottom<=top)return null;
 return {left:left/width,top:top/height,right:(right+1)/width,bottom:(bottom+1)/height};
}
export function fitSilhouette(imageWidth:number,imageHeight:number,b:Bounds):ModelFit|null{
 if(!Number.isFinite(imageWidth)||!Number.isFinite(imageHeight)||imageWidth<=0||imageHeight<=0||Object.values(b).some(v=>!Number.isFinite(v)||v<0||v>1)||b.right<=b.left||b.bottom<=b.top)return null;
 const ratio=imageWidth/imageHeight;
 // Convert source-image bounds into the centered object-fit:contain frame.
 const w=Math.min(1,ratio/FRAME_RATIO),h=Math.min(1,FRAME_RATIO/ratio);
 const left=(1-w)/2+b.left*w,right=(1-w)/2+b.right*w;
 const top=(1-h)/2+b.top*h,bottom=(1-h)/2+b.bottom*h;
 // Match the bundled editorial cutouts; limit wide poses to the runway frame.
 const scale=Math.min(.885/(bottom-top),.98/(right-left),6);
 return {scale,x:.5-scale*(left+right)/2,y:.945-scale*bottom};
}
export function modelFitTransform(fit:ModelFit){return `translate(${fit.x*100}%, ${fit.y*100}%) scale(${fit.scale})`;}
export function isUploadedModel(src:string){return /^\/api\/store\/media\/[a-f0-9]{32}$/.test(src);}
