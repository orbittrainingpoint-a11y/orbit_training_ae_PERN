import '../globals.css';
import RootShell from '../../components/RootShell';
import { rootMetadata, rootViewport } from '../../lib/rootMetadata';

// Root layout for the English site. Arabic pages (app/ar) have their own root layout so their
// <html> element can carry lang="ar"; both render the same RootShell document.
export const metadata = rootMetadata;
export const viewport = rootViewport;

export default function SiteLayout({ children }) {
  return <RootShell lang="en">{children}</RootShell>;
}
