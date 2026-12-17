'use client';
import {createContext,useContext,type ReactNode,type CSSProperties} from 'react';
import {defaultBranding,type Branding} from '../lib/branding';
const BrandingContext=createContext<Branding>(defaultBranding);
export function BrandingProvider({value,children}:{value:Branding;children:ReactNode}){return <BrandingContext.Provider value={value}><div className="brand-root" style={{'--brand-accent':value.accent} as CSSProperties} data-typeface={value.typeface}>{children}</div></BrandingContext.Provider>;}
export const useBranding=()=>useContext(BrandingContext);
export function BrandName({dot=true}:{dot?:boolean}){const b=useBranding();return <>{b.name}{dot&&<span>.</span>}</>;}
