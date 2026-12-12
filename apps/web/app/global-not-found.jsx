import './globals.css';
import Link from 'next/link';

// With two root layouts (English and Arabic) there is no single layout to build the 404 page
// from, so unknown URLs get this standalone page.
export const metadata = {
  title: 'Page not found | Orbit Training Center',
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="font-sans">
        <main className="container-boxed py-24 text-center">
          <p className="font-mono text-accent text-sm">404</p>
          <h1 className="mt-4 text-3xl font-semibold">This page could not be found</h1>
          <p className="text-neutral mt-4">The link may be old or mistyped. These pages are a good place to continue:</p>
          <ul className="mt-6 flex flex-wrap justify-center gap-4">
            <li><Link href="/" className="btn-solid">Home</Link></li>
            <li><Link href="/courses" className="btn-accent">All courses</Link></li>
            <li><Link href="/contact-us" className="btn-solid">Contact us</Link></li>
          </ul>
        </main>
      </body>
    </html>
  );
}
