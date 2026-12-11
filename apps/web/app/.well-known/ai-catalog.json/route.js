import { ardResponse } from '../../../lib/ardManifest';

// Legacy name of the ARD manifest — Lighthouse 13.5 still looks here, so serve the same file.
export function GET() {
  return ardResponse();
}
