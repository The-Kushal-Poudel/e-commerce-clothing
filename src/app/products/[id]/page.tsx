import {notFound} from 'next/navigation';
import {ProductDetail,StoreHeader,StoreFooter} from '../../../components/Commerce';
import {product,products,getBranding} from '../../../lib/db';
import {pageSEO} from '../../../lib/seo';
import {publicOrigin,safeJson,indexingEnabled} from '../../../lib/site-config';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const p=product((await params).id);if(!p)return {title:'Piece not found',robots:{index:false,follow:false}};return {title:p.name,description:p.description,...pageSEO(`/products/${encodeURIComponent(p.id)}`),...(publicOrigin()?{openGraph:{title:p.name,description:p.description,images:[p.image]}}:{})};}
export default async function Page({params}:{params:Promise<{id:string}>}){const p=product((await params).id);if(!p)notFound();const base=publicOrigin();const jsonLd=base&&indexingEnabled()?{'@context':'https://schema.org','@type':'Product',name:p.name,description:p.description,image:[p.image,...(p.gallery??[])].map(path=>new URL(path,base).href),sku:p.id,brand:{'@type':'Brand',name:getBranding().name},url:new URL(`/products/${encodeURIComponent(p.id)}`,base).href}:null;
 return <><StoreHeader/><main id="main-content" tabIndex={-1} className="commerce-main">{jsonLd&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(jsonLd)}}/>}<ProductDetail key={p.id} product={p} related={products().filter(r=>r.lookId===p.lookId&&r.id!==p.id)}/></main><StoreFooter/></>;
}
