import Link from 'next/link';
import Image from 'next/image';
import { decodeEntities, toPlainText } from '../lib/safeHtml';

function formatDate(value) {
  if (!value) return null;
  return new Date(value).toLocaleDateString('en-AE', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Dubai' });
}

export default function BlogCard({ post, href }) {
  // News-section posts live at /<section>/<slug>; linking /blog/<slug> would be a redirect hop.
  const url = href || (post.section ? `/${post.section}/${post.slug}` : `/blog/${post.slug}`);
  const date = formatDate(post.publishedAt);
  const preview = toPlainText(post.excerpt || post.metaDescription).replace(/\n+/g, ' ');
  const title = decodeEntities(post.title);
  // Every migrated post is missing a named author — defaulting the byline to the
  // organization (true either way: Orbit publishes every article) beats showing no
  // author at all for E-E-A-T, without inventing a specific person's name in the data.
  const author = post.author || 'Orbit Training Center';

  return (
    <Link
      href={url}
      className="surface-card surface-card-hover block overflow-hidden group"
    >
      {/* Unlike course thumbnails (one fixed 528x196 convention), blog featured images are wildly
          inconsistent raw assets (ratios from 0.8 to 3.3+), some of them text-heavy graphics —
          object-cover was cropping words clean off the edge. object-contain never crops, only
          letterboxes, so no image ever loses content regardless of its source ratio. */}
      <div className="corner aspect-[16/9] bg-card relative">
        {post.featuredImage?.url ? (
          <Image src={post.featuredImage.url} alt={title} fill className="object-contain" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-neutral text-sm px-4 text-center">
            {title}
          </div>
        )}
      </div>
      <div className="p-5">
        <div className="font-medium group-hover:text-accent transition-colors">{title}</div>
        {preview && <p className="text-sm text-neutral mt-2 line-clamp-2">{preview}</p>}
        <div className="flex items-center gap-x-2 text-xs text-neutral font-mono mt-4">
          <span>{author}</span>
          {date && <span className="text-secondary">•</span>}
          {date && <span>{date}</span>}
        </div>
      </div>
    </Link>
  );
}
