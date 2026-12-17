import type {MetadataRoute} from 'next';
import {indexingEnabled,publicOrigin} from '../lib/site-config';
export const dynamic='force-dynamic';
export default function robots():MetadataRoute.Robots{
 // Keep fictional stores and local development out of search indexes by default.
 if(!indexingEnabled())return {rules:{userAgent:'*',disallow:'/'}};
 return {rules:{userAgent:'*',allow:['/','/api/store/media/'],disallow:['/admin','/bag','/checkout','/api/store/']},sitemap:`${publicOrigin()}/sitemap.xml`};
}
