import {Shopping,StoreHeader,StoreFooter} from '../../components/Commerce';
import {products} from '../../lib/db';
import {privateSEO} from '../../lib/seo';
export const metadata={title:'Shopping bag',...privateSEO};
export const dynamic='force-dynamic';
export default function Page(){return <><StoreHeader/><main id="main-content" tabIndex={-1} className="commerce-main"><Shopping products={products()} checkout={false}/></main><StoreFooter/></>;}
