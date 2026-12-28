'use client';

import { trackEvent } from '../lib/trackEvent';

/**
 * Drop-in replacement for a plain <a> that logs a click event before letting
 * the browser navigate/open the link normally — used for every WhatsApp and
 * call link site-wide so clicks can be counted in the admin Analytics screen.
 */
export default function TrackedLink({ type, label, courseId, children, ...props }) {
  return (
    <a
      {...props}
      data-track-label={label}
      data-course-id={courseId}
      onClick={() => trackEvent(type, { label, courseId })}
    >
      {children}
    </a>
  );
}
