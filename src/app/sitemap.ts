import type {MetadataRoute} from 'next';
import {products} from '../lib/db';
import {indexingEnabled,publicOrigin} from '../lib/site-config';
export const dynamic='force-dynamic';
export default function sitemap():MetadataRoute.Sitemap{
 if(!indexingEnabled())return [];
 const origin=publicOrigin()!;
 return ['/', '/collection',...products().map(p=>`/products/${encodeURIComponent(p.id)}`)].map(path=>({url:new URL(path,origin).href}));
}
