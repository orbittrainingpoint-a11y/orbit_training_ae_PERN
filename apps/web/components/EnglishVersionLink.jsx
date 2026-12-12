'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { englishPath } from '../lib/arabic';

// "English" switch in the Arabic header: links each Arabic page to its English twin.
export default function EnglishVersionLink({ className }) {
  const pathname = usePathname();
  return (
    <Link href={englishPath(pathname)} hrefLang="en" lang="en" className={className}>English</Link>
  );
}
