import { getCourses, getCourse, submitLead } from '../../../lib/api';

// A minimal Model Context Protocol server over plain JSON-RPC 2.0 request/response
// (no session handshake or SSE streaming) — not the full MCP Streamable HTTP
// transport, but enough to make the tools listed in the server card
// (/.well-known/mcp/server-card.json) genuinely callable rather than decorative.
const PROTOCOL_VERSION = '2024-11-05';

const TOOLS = [
  {
    name: 'search_courses',
    description: "Search Orbit Training Center's course catalog in Dubai by keyword (course name or category).",
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keyword to match against course name or category' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_course_details',
    description: 'Get full details for one course by its slug — overview, curriculum, trainers, FAQs, and pricing when listed.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Course slug, e.g. "python-django-web-development"' },
      },
      required: ['slug'],
    },
  },
  {
    name: 'book_demo',
    description: 'Submit a free-demo / brochure request lead to Orbit Training Center.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        courseSlug: { type: 'string', description: 'Optional course slug the lead is interested in' },
      },
      required: ['name', 'email', 'phone'],
    },
  },
];

async function callTool(name, args = {}) {
  if (name === 'search_courses') {
    const courses = await getCourses();
    const q = String(args.query || '').toLowerCase();
    const matches = courses.filter(
      (c) => c.name.toLowerCase().includes(q)
        || c.category?.name?.toLowerCase().includes(q)
        || (c.searchKeywords || []).some((k) => k.toLowerCase().includes(q)),
    );
    return matches.slice(0, 15).map((c) => ({
      name: c.name, slug: c.slug, category: c.category?.name, hours: c.hours, certificateType: c.certificateType,
    }));
  }
  if (name === 'get_course_details') {
    const course = await getCourse(args.slug);
    if (!course) throw new Error(`Course not found: ${args.slug}`);
    return course;
  }
  if (name === 'book_demo') {
    const {
      name: leadName, email, phone, courseSlug,
    } = args;
    if (!leadName || !email || !phone) throw new Error('name, email and phone are required');
    let courseId;
    if (courseSlug) {
      const course = await getCourse(courseSlug);
      courseId = course?.id;
    }
    await submitLead({
      name: leadName, email, phone, courseId, source: 'mcp:book_demo', referrerType: 'ai_agent',
    });
    return { success: true };
  }
  throw new Error(`Unknown tool: ${name}`);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400 });
  }

  const { id = null, method, params } = body || {};

  try {
    if (method === 'initialize') {
      return Response.json({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          serverInfo: { name: 'orbit-training-center', version: '1.0.0' },
          capabilities: { tools: {} },
        },
      });
    }
    if (method === 'tools/list') {
      return Response.json({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    }
    if (method === 'tools/call') {
      const data = await callTool(params?.name, params?.arguments);
      return Response.json({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(data) }] },
      });
    }
    return Response.json(
      { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } },
      { status: 404 },
    );
  } catch (err) {
    return Response.json({ jsonrpc: '2.0', id, error: { code: -32000, message: err.message } }, { status: 400 });
  }
}

export async function GET() {
  return Response.json({
    protocol: 'mcp',
    protocolVersion: PROTOCOL_VERSION,
    transport: 'json-rpc-2.0-over-http',
    methods: ['initialize', 'tools/list', 'tools/call'],
    tools: TOOLS.map((t) => t.name),
  });
}
