import type {Product} from './db.ts';

/** All published, featured products belonging to a look; no fixed item limit. */
export function featuredLookProducts(products:readonly Product[], lookId:number){
 return products.filter(p=>p.active&&p.featured&&p.lookId===lookId);
}

/** Keep the catalogue's editorial ordering separate from newest-first discovery. */
export function wardrobeProducts(products:readonly Product[], category='All',featuredOnly=false){
 return products.filter(p=>p.active&&(category==='All'||p.category===category)&&(!featuredOnly||p.featured)).sort((a,b)=>b.addedOrder-a.addedOrder);
}

/** Global featured grid, independent of selected collection or runway visibility. */
export function featuredProducts(products:readonly Product[]){return wardrobeProducts(products,'All',true);}
