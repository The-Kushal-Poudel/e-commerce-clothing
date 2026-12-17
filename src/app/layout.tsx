/* eslint-disable @next/next/no-html-link-for-pages */
import type { Metadata } from 'next';
import './globals.css';
import {getBranding} from '../lib/db';
import {publicOrigin} from '../lib/site-config';
import {indexPolicy} from '../lib/seo';
import {BrandingProvider} from '../components/Branding';
export const dynamic='force-dynamic';
export function generateMetadata():Metadata{const b=getBranding();return {title:{default:b.name,template:`%s — ${b.name}`},description:b.description,robots:indexPolicy(),...(publicOrigin()?{metadataBase:new URL(publicOrigin()!)}:{})};}
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body><a href="#main-content" className="skip-link">Skip to main content</a><BrandingProvider value={getBranding()}>{children}</BrandingProvider></body></html>;}
