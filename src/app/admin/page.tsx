import {cookies} from 'next/headers';
import {authenticated,products,collections,getOrders,getBranding} from '../../lib/db';
import Admin from '../../components/Admin';
export const dynamic='force-dynamic';
export const metadata={title:'Studio admin',robots:{index:false,follow:false}};
export default async function Page(){const signed=authenticated((await cookies()).get('runway_admin')?.value);return <Admin initial={signed?{products:products(true),collections:collections(),orders:getOrders(),branding:getBranding()}:null}/>;}
