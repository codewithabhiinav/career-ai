import './globals.css'
import SiteHeader from '../components/SiteHeader'
import type { Metadata } from 'next'
export const metadata: Metadata={title:'CareerAI | Career & Placement Platform',description:'Student career, placement and employment management system'}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><SiteHeader /><main>{children}</main><footer>CareerAI · Student Career, Placement & Employment Management System</footer></body></html>}
