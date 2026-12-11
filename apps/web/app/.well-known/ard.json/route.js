import { ardResponse } from '../../../lib/ardManifest';

// Agentic Resource Discovery manifest (ARD v0.91 location).
export function GET() {
  return ardResponse();
}
