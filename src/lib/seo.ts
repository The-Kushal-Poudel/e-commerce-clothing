import type {Metadata} from 'next';
import {publicOrigin,indexingEnabled} from './site-config';
export function pageSEO(path:string):Metadata {const base=publicOrigin();return base?{alternates:{canonical:new URL(path,base).href}}:{};}
export const privateSEO:Metadata={robots:{index:false,follow:false}};
export function indexPolicy(){return indexingEnabled()?{index:true,follow:true}:{index:false,follow:false};}
