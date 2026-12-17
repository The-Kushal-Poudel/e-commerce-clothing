import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitSilhouette,silhouetteBounds,isUploadedModel,modelFitTransform} from '../src/lib/model-fit.ts';
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('padded square model is centered, enlarged and grounded in canonical frame',()=>{
 const b={left:.4,right:.6,top:.15,bottom:.85};const f=fitSilhouette(1000,1000,b)!;
 const h=346/864,top=(1-h)/2+b.top*h,bottom=(1-h)/2+b.bottom*h;
 close((bottom-top)*f.scale,.885);close(bottom*f.scale+f.y,.945);close(.5*f.scale+f.x,.5);assert.ok(f.scale>2);assert.match(modelFitTransform(f),/^translate\(/);
});
test('portrait upload with off-center silhouette is centered and grounded',()=>{
 const f=fitSilhouette(346,864,{left:.05,right:.45,top:.2,bottom:.8})!;
 close(.25*f.scale+f.x,.5);close(.8*f.scale+f.y,.945);close(.6*f.scale,.885);
});
test('wide silhouettes stay within frame and invalid bounds do not transform',()=>{
 const f=fitSilhouette(346,864,{left:.01,right:.99,top:.2,bottom:.8})!;
 close(f.scale,1);assert.equal(fitSilhouette(0,5,{left:0,right:1,top:0,bottom:1}),null);
});
test('alpha bounds detect transparent padding, ignore opaque or empty images',()=>{
 const w=100,h=100,p=new Uint8ClampedArray(w*h*4);
 for(let y=10;y<90;y++)for(let x=40;x<60;x++)p[(y*w+x)*4+3]=255;
 assert.deepEqual(silhouetteBounds(p,w,h),{left:.4,right:.6,top:.1,bottom:.9});
 assert.equal(silhouetteBounds(new Uint8ClampedArray(w*h*4),w,h),null);
 p.fill(255);assert.equal(silhouetteBounds(p,w,h),null);
 assert.ok(isUploadedModel('/api/store/media/'+'a'.repeat(32)));assert.ok(!isUploadedModel('/images/look-1.webp'));
});
