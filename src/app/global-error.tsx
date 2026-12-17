'use client';
/* eslint-disable @next/next/no-html-link-for-pages */
export default function GlobalError({reset}:{error:Error&{digest?:string};reset:()=>void}){
 return <html lang="en"><body><main style={{maxWidth:600,margin:'10vh auto',padding:24,fontFamily:'system-ui'}}><h1>The studio is unavailable.</h1><p>Try again. If you are running this template locally, check the server terminal and database configuration.</p><button onClick={reset}>Retry</button> <a href="/">Home</a></main></body></html>;
}
