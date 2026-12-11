const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010').replace(/\/$/, '');
const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4010').replace(/\/$/, '');

// Publisher segment of every ARD identifier (urn:air:<publisher>:<namespace>:<name>) must be a
// domain we control.
const PUBLISHER = new URL(SITE_URL).hostname.replace(/^www\./, '');

/**
 * Agentic Resource Discovery (ARD v0.91) manifest — tells AI agents/registries which machine-
 * readable resources this site offers. Served at /.well-known/ard.json (current spec) and the
 * legacy /.well-known/ai-catalog.json (still read by Lighthouse 13.5), advertised via
 * <link rel="ard"> and an `Agentmap:` line in robots.txt.
 *
 * Rules (Lighthouse ard-schema audit): top-level `entries`; each entry has identifier
 * (urn:air:...), displayName, a media `type`, exactly one of url/data, and 2–5
 * representativeQueries. `specVersion` is kept because the 13.5 validator requires it.
 */
export function buildArdManifest() {
  return {
    specVersion: '1.0',
    publisher: {
      name: 'Orbit Training Center',
      url: SITE_URL,
      contact: `${SITE_URL}/contact-us`,
    },
    entries: [
      {
        identifier: `urn:air:${PUBLISHER}:mcp:course-catalog`,
        displayName: 'Orbit Training Center course catalog (MCP server)',
        type: 'application/mcp-server-card+json',
        url: `${SITE_URL}/.well-known/mcp/server-card.json`,
        description: 'MCP tools to search Orbit Training Center courses in Dubai, get full course details, and book a free demo class.',
        capabilities: ['search_courses', 'get_course_details', 'book_demo'],
        representativeQueries: [
          'Find an AutoCAD course in Dubai',
          'What does the Revit BIM course at Orbit Training cover?',
          'Book a free demo class for a Python course in Dubai',
        ],
        tags: ['education', 'training', 'courses', 'dubai', 'uae'],
      },
      {
        identifier: `urn:air:${PUBLISHER}:docs:llms`,
        displayName: 'Orbit Training Center site guide for LLMs (llms.txt)',
        type: 'text/markdown',
        url: `${SITE_URL}/llms.txt`,
        description: 'Concise Markdown overview of Orbit Training Center: courses, locations, contact details and key pages.',
        representativeQueries: [
          'Which professional training courses does Orbit Training Center offer?',
          'Where is Orbit Training Center located in Dubai?',
        ],
        tags: ['llms.txt', 'documentation'],
      },
      {
        identifier: `urn:air:${PUBLISHER}:docs:llms-full`,
        displayName: 'Orbit Training Center full course reference (llms-full.txt)',
        type: 'text/markdown',
        url: `${SITE_URL}/llms-full.txt`,
        description: 'Full Markdown reference of every course with duration, modules and descriptions.',
        representativeQueries: [
          'How many hours is the Primavera P6 course at Orbit Training?',
          'List all BIM and engineering courses at Orbit Training Center',
        ],
        tags: ['llms.txt', 'courses'],
      },
      {
        identifier: `urn:air:${PUBLISHER}:api:courses`,
        displayName: 'Orbit Training Center courses API (JSON)',
        type: 'application/json',
        url: `${API_URL}/api/courses`,
        description: 'Public read-only JSON list of all published courses (name, slug, hours, modules, category).',
        representativeQueries: [
          'Get the list of courses offered by Orbit Training Center',
          'Which courses at Orbit Training are 30 hours long?',
        ],
        tags: ['api', 'courses'],
      },
    ],
  };
}

export function ardResponse() {
  return Response.json(buildArdManifest(), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
