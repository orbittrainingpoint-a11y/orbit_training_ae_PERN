import '../globals.css';
import RootShell from '../../components/RootShell';
import { rootMetadata, rootViewport } from '../../lib/rootMetadata';

// Root layout for the Arabic pages: the whole document is marked lang="ar", so search engines
// treat it as Arabic. Each page still sets dir="rtl" on its own <main>, which keeps the shared
// English header and footer laid out left-to-right.
export const metadata = { ...rootMetadata, openGraph: { ...rootMetadata.openGraph, locale: 'ar_AE' } };
export const viewport = rootViewport;

export default function ArabicLayout({ children }) {
  return <RootShell lang="ar">{children}</RootShell>;
}
