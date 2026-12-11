const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3010';

// MCP Server Card — discovery metadata for an MCP-aware agent so it can find
// and connect to this site's tools without the user hand-configuring an
// endpoint. Backed by a real (minimal) JSON-RPC 2.0 server at /api/mcp — see
// that route for the actual initialize/tools-list/tools-call implementation.
export async function GET() {
  const card = {
    schemaVersion: '1.0',
    name: 'orbit-training-center',
    displayName: 'Orbit Training Center',
    description: 'KHDA-approved vocational training provider in Dubai, UAE — course search, course details, and demo-booking tools.',
    version: '1.0.0',
    endpoint: `${SITE_URL}/api/mcp`,
    transport: 'json-rpc-2.0-over-http',
    protocolVersion: '2024-11-05',
    capabilities: {
      tools: true,
      resources: false,
      prompts: false,
    },
    tools: [
      { name: 'search_courses', description: "Search Orbit Training Center's course catalog by keyword." },
      { name: 'get_course_details', description: 'Get full details for one course by its slug.' },
      { name: 'book_demo', description: 'Submit a free-demo / brochure request lead.' },
    ],
    contact: {
      url: `${SITE_URL}/contact-us`,
      email: 'training@orbittraining.ae',
    },
  };

  return Response.json(card);
}
