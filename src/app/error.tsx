'use client';
/* eslint-disable @next/next/no-html-link-for-pages */
export default function ErrorPage({reset}:{error:Error&{digest?:string};reset:()=>void}){
 return <main id="main-content" tabIndex={-1} className="release-message"><span className="eyebrow">STUDIO / CONNECTION</span><h1>Something went wrong.</h1><p>The store could not complete this request. Your existing shopping bag has not been cleared.</p><button className="primary" onClick={reset}>Try again →</button><a href="/collection">Back to the collection ↗</a></main>;
}
