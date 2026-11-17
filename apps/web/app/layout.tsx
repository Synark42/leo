import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Leo Events & Tours — Go beyond the ordinary', description: 'Thoughtfully crafted journeys, extraordinary celebrations. Explore India and beyond with Leo Events & Tours.' };
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="en" suppressHydrationWarning><body>{children}</body></html> }
