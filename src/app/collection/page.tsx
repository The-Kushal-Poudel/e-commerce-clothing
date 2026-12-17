import {Catalog,StoreHeader,StoreFooter} from '../../components/Commerce';
import {catalog} from '../../lib/db';
export const dynamic='force-dynamic';
import {pageSEO} from '../../lib/seo';
export function generateMetadata(){return {title:'Collection',...pageSEO('/collection')};}
export default async function Page({searchParams}:{searchParams:Promise<{category?:string|string[]}>}){const {category}=await searchParams;const data=catalog();return <><StoreHeader/><main id="main-content" tabIndex={-1} className="commerce-main"><Catalog products={data.products} looks={data.collections} initialCategory={typeof category==='string'?category:undefined}/></main><StoreFooter/></>;}
