import {test,expect} from '@playwright/test';
const origin='http://127.0.0.1:3100';
test('runway navigation, keyboard, product dialog, and reduced motion',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 await expect(page.locator('h1')).toHaveText('Quiet Form',{useInnerText:true});
 await page.keyboard.press('Tab');await expect(page.getByRole('link',{name:'Skip to main content'})).toBeFocused();
 await page.keyboard.press('Enter');await expect(page.locator('#main-content')).toBeFocused();
 await page.getByRole('region',{name:'Interactive runway'}).focus();await page.keyboard.press('ArrowRight');
 await expect(page.locator('h1')).toHaveText('After Hours',{useInnerText:true});
 await page.getByRole('button',{name:'Previous look',exact:true}).click();await expect(page.locator('h1')).toHaveText('Quiet Form',{useInnerText:true});
 const hotspot=page.getByRole('button',{name:'View The ivory blazer',exact:true});await hotspot.click();
 await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();await expect(hotspot).toBeFocused();
});
test('search catalogue and complete simulated checkout',async({page})=>{
 await page.goto('/collection');await page.getByRole('textbox',{name:'Search products'}).fill('ivory blazer');
 await page.locator('.catalog-card').filter({hasText:'The ivory blazer'}).click();
 await expect(page.locator('h1')).toContainText('The ivory blazer');await page.getByRole('button',{name:'M',exact:true}).click();
 await page.getByRole('button',{name:'Add to bag'}).click();await expect(page.getByRole('status')).toContainText('Added to your bag');
 await page.goto('/bag');await expect(page.getByText('The ivory blazer',{exact:true})).toBeVisible();
 await page.getByRole('link',{name:'Continue to checkout'}).click();
 for(const [label,value] of Object.entries({'Full name':'Demo Person','Email address':'demo@example.test','Street address':'123 Fictional St','City':'Test City','Postal code':'12345','Country':'Testland'}))await page.getByLabel(label,{exact:true}).fill(value);
 await page.getByRole('button',{name:'Place simulated order'}).click();await expect(page.getByRole('heading',{name:'Thank you.'})).toBeVisible();await expect(page.getByText('No money was charged',{exact:false})).toBeVisible();
 await page.goto('/bag');await expect(page.getByText('Your bag is empty.',{exact:false})).toBeVisible();
});
test('admin authentication and API origin protection',async({page,request})=>{
 expect((await request.get('/api/store/admin')).status()).toBe(401);
 expect((await request.post('/api/store/login',{headers:{origin:'https://untrusted.example'},data:{password:'runway-e2e-test-only'}})).status()).toBe(403);
 expect((await request.post('/api/store/branding',{headers:{origin},data:{}})).status()).toBe(401);
 await page.goto('/admin');await page.getByLabel('Password',{exact:true}).fill('runway-e2e-test-only');await page.getByRole('button',{name:'Sign in'}).click();await expect(page.getByRole('button',{name:'Sign out'})).toBeVisible();
 await page.getByRole('button',{name:'Sign out'}).click();await expect(page.getByRole('heading',{name:'Sign in.'})).toBeVisible();
});
test('mobile layout has no horizontal document overflow and no broken visible runway image',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.locator('.model.front img').first()).toBeVisible();
 await expect.poll(()=>page.locator('.model.front img').first().evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
 const widths=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,document:document.documentElement.scrollWidth}));expect(widths.document).toBeLessThanOrEqual(widths.viewport+1);
});

test('a newly uploaded padded model remains taller in front and keeps its hotspot attached',async({page})=>{
 await page.goto('/');await page.emulateMedia({reducedMotion:'reduce'});
 const base64=await page.evaluate(async()=>{
  const im=new Image();im.src='/images/look-1.webp';await im.decode();
  const c=document.createElement('canvas');c.width=1000;c.height=1000;
  c.getContext('2d')!.drawImage(im,360,150,280,700);return c.toDataURL('image/png').split(',')[1];
 });
 const post=(path:string,data:unknown)=>page.request.post(`/api/store/${path}`,{headers:{origin},data});
 expect((await post('login',{password:'runway-e2e-test-only'})).ok()).toBeTruthy();
 const media=await post('media',{mime:'image/png',base64});expect(media.ok()).toBeTruthy();
 const {path}=await media.json();
 const collection=await post('collections',{name:'Padded model test',category:'Women',note:'Custom model upload test.',color:'#d9d7ce',accent:'#49463f',modelImage:path,runway:true,position:999});expect(collection.ok()).toBeTruthy();
 const {id}=await collection.json();
 const product=await post('products',{name:'Custom test accessory',price:20,description:'Model position test.',lookId:id,image:'/images/product-01-a.webp',active:true,featured:true,hotspot:[50,50],gallery:[],variants:[{size:'M',stock:2}]});expect(product.ok()).toBeTruthy();
 await page.reload();await page.getByRole('button',{name:'Padded model test',exact:true}).click();
 const front=page.locator('.model.front');await expect(front.locator('.model-fit-frame')).toHaveAttribute('data-fit','normalized');
 const dot=front.getByRole('button',{name:'View Custom test accessory'});await expect(dot).toBeVisible();
 await expect.poll(()=>front.locator('.model-fit-frame').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a)).toBeGreaterThan(2);
 await dot.click();await expect(page.getByRole('dialog')).toBeVisible();await expect(page.getByRole('dialog').getByRole('heading')).toContainText('Custom test accessory');
});
