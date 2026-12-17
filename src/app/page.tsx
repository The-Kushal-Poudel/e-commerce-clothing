import Storefront from '../components/Storefront';
import {catalog} from '../lib/db';
import {pageSEO} from '../lib/seo';
export const dynamic='force-dynamic';
export function generateMetadata(){return pageSEO('/');}
export default function Home(){const data=catalog();return <Storefront looks={data.collections} products={data.products}/>;}
