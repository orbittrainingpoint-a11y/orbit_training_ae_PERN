/* Cisco exam blueprint updates (Dec 2026), from Cisco's own exam-topic PDFs:
 *  - CCNA 200-301 v2.0 (learningcontent.cisco.com/.../200-301_CCNA_v2.0_Exam_Topics_PDF.pdf):
 *    first test day 3 Feb 2027, v1.1 until 2 Feb 2027; five domains.
 *  - ENCOR 350-401 v1.2 (learningcontent.cisco.com/.../350-401-ENCORE-v1.2.pdf):
 *    no wireless topics; last domain "Automation and Artificial Intelligence";
 *    Cisco Catalyst Center (formerly DNA Center).
 *
 * Usage: node scripts/cisco-blueprint-updates.js [--apply]   (idempotent)
 */
require('dotenv').config();
const { prisma } = require('@orbit/db');

const APPLY = process.argv.includes('--apply');

const V2_NOTE_EN = ' Cisco moves the exam to CCNA v2.0 on 3 February 2027 (v1.1 can be taken until 2 February 2027); v2.0 adds AI and network operations topics, and your sessions follow the version that applies on your exam date.';
const V2_NOTE_AR = '<p>تنقل Cisco امتحان CCNA إلى الإصدار 2.0 في 3 فبراير 2027 (يمكن أداء الإصدار 1.1 حتى 2 فبراير 2027)، ويضيف الإصدار الجديد موضوعات الذكاء الاصطناعي وعمليات الشبكات، وتتبع الجلسات الإصدار الذي ينطبق على موعد امتحانك.</p>';

const CCNA_BLOCK_OLD_START = '<p><b>Network Fundamentals (20%)</b> covers the OSI and TCP/IP models';
const CCNA_BLOCK_OLD_END = 'since it requires comfort with concepts outside traditional CLI-based networking.</p>';
const CCNA_BLOCK_NEW = `<p>Exams taken up to 2 February 2027 use blueprint v1.1; from 3 February 2027 Cisco tests CCNA v2.0, which keeps the 200-301 code and the 120-minute format. The v2.0 domains are:</p>
<p><b>Network Infrastructure and Connectivity (25%)</b> covers interface and cabling faults (copper and fibre), hypervisors, virtual machines and containers, IPv4 and IPv6 addressing and subnetting, wireless principles (bands and channels, RF, security protocols and interference), wired and wireless client troubleshooting on Windows, macOS and Linux, and DHCPv4 client, server and relay. Much of it is worded as troubleshooting, so it is practised on faulty lab topologies rather than memorised.</p>
<p><b>Switching and Network Access (25%)</b> covers physical interfaces, 802.1Q trunks, LACP EtherChannel and SVIs; edge ports for PCs, printers, IP phones, virtual hosts and standalone or controller-based access points; CDP and LLDP; troubleshooting with show commands, ping, traceroute and packet captures; and Rapid PVST+ with PortFast, root guard, loop guard and BPDU guard.</p>
<p><b>IP Routing (20%)</b> covers reading a routing table, IPv4 and IPv6 static routes (default, network, host and floating), single-area OSPFv2 and OSPFv3, and the operational status of HSRP and VRRP.</p>
<p><b>Network Services and Security (20%)</b> covers local and AAA (TACACS+ and RADIUS) management access, SFTP/SCP file transfers, NAT/PAT on IOS XE, DNS record troubleshooting (A, AAAA, CNAME, MX, NS and PTR), IPsec VPN concepts, IPv4 ACLs, and Layer 2 security: DHCP snooping, dynamic ARP inspection, storm control, RA guard and port security.</p>
<p><b>AI, and Network Operations and Management (10%)</b> is new in v2.0: the role of agentic AI in network operations, choosing prompts for generative AI tools, network management approaches including infrastructure as code, SNMP, running commands with Ansible, and reading syslog messages. Cisco also says candidates may be asked to evaluate output from AI assistants during troubleshooting.</p>
<p>Candidates sitting v1.1 before the change study its six domains instead: Network Fundamentals (20%), Network Access (20%), IP Connectivity (25%), IP Services (10%), Security Fundamentals (15%) and Automation and Programmability (10%).</p>`;

const FIXES = [
  // ---------------- CCNA 200-301 exam prep ----------------
  {
    slug: 'ccna-200-301-exam-preparation-course-dubai',
    find: 'covering network fundamentals, network access, IP connectivity, IP services, security fundamentals, and automation and programmability in one 120-minute test.</p>',
    replace: 'covering networking fundamentals, switching and network access, IP routing, network services, security, and network operations in one 120-minute test. Cisco is moving the exam from v1.1 to v2.0: the last day to sit v1.1 is 2 February 2027, and v2.0 starts on 3 February 2027 with five domains, including a new AI and network operations domain. Preparation is planned around the version that applies on your exam date.</p>',
  },
  { slug: 'ccna-200-301-exam-preparation-course-dubai', block: [CCNA_BLOCK_OLD_START, CCNA_BLOCK_OLD_END], replace: CCNA_BLOCK_NEW },
  { slug: 'ccna-200-301-exam-preparation-course-dubai', find: /\bsix (CCNA 200-301 )?blueprint domains/g, replace: '$1blueprint domains' },
  {
    slug: 'ccna-200-301-exam-preparation-course-dubai',
    find: 'spending as much time on Automation (10%) as on IP Connectivity (25%)',
    replace: 'spending as much time on AI and network operations (10%) as on network infrastructure and connectivity (25%)',
  },
  {
    slug: 'ccna-200-301-exam-preparation-course-dubai',
    find: 'Six domains in one 120-minute exam: Network Fundamentals (20%), Network Access (20%), IP Connectivity (25%), IP Services (10%), Security Fundamentals (15%) and Automation and Programmability (10%). Lab time in the course is weighted the same way.',
    replace: 'From 3 February 2027 the exam is CCNA v2.0, with five domains in one 120-minute exam: Network Infrastructure and Connectivity (25%), Switching and Network Access (25%), IP Routing (20%), Network Services and Security (20%) and AI, and Network Operations and Management (10%). Exams taken up to 2 February 2027 use v1.1, with six domains: Network Fundamentals (20%), Network Access (20%), IP Connectivity (25%), IP Services (10%), Security Fundamentals (15%) and Automation and Programmability (10%). Lab time follows the weights of the version you will sit.',
  },
  ...[
    ['Network Fundamentals (20% of exam): OSI model, TCP/IP, cabling, and network topologies',
      'Network Infrastructure and Connectivity (25% of v2.0): cabling faults, IPv4/IPv6 addressing, wireless principles, client troubleshooting and DHCPv4'],
    ['Network Access (20%): VLANs, trunking, EtherChannel, and wireless LAN architecture',
      'Switching and Network Access (25%): trunks, EtherChannel, SVIs, edge ports, CDP/LLDP and Rapid PVST+'],
    ['IP Connectivity (25%): routing concepts, static routing, and OSPFv2 configuration and verification',
      'IP Routing (20%): routing tables, IPv4/IPv6 static routes, single-area OSPFv2/OSPFv3, HSRP and VRRP'],
    ['IP Services (10%): NAT, NTP, DHCP, DNS, SNMP, and QoS concepts',
      'Network Services and Security (20%): AAA, SFTP/SCP, NAT/PAT, DNS records, IPsec VPNs, ACLs and Layer 2 security'],
    ['Security Fundamentals (15%): security concepts, ACLs, Layer 2 security, and wireless security',
      'AI, and Network Operations and Management (10%): agentic AI, AI prompts, SNMP, syslog and Ansible'],
    ['Automation and Programmability (10%): JSON parsing, REST APIs, and Ansible/Puppet/Chef concepts',
      'v1.1 track for exams up to 2 February 2027: its six domains, from Network Fundamentals to Automation and Programmability'],
  ].map(([find, replace]) => ({ slug: 'ccna-200-301-exam-preparation-course-dubai', find, replace })),

  // ---------------- CCNA course + Cisco certification ----------------
  {
    slug: 'ccna-course-in-dubai',
    find: 'in structured 2-hour sessions with practical lab exercises.',
    replace: 'in structured 2-hour sessions with practical lab exercises.' + V2_NOTE_EN,
    guard: 'CCNA v2.0 on 3 February 2027',
  },
  { slug: 'ccna-course-in-dubai', appendAr: 'fullDescription1', text: V2_NOTE_AR, guard: '3 فبراير 2027' },
  {
    slug: 'cisco-certification-training',
    find: "so you're not studying outdated material that no longer matches what's tested.</p>",
    replace: "so you're not studying outdated material that no longer matches what's tested.</p><p>Cisco's next revision is already scheduled: CCNA v2.0 replaces v1.1 on 3 February 2027 (the last v1.1 exam day is 2 February 2027), adding an AI and network operations domain alongside routing, switching, network services and security.</p>",
    guard: 'CCNA v2.0 replaces v1.1',
  },

  // ---------------- ENCOR 350-401 v1.2 ----------------
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: '(Implementing and Operating Cisco Enterprise Network Core Technologies) is the mandatory core exam for CCNP Enterprise certification, covering enterprise architecture, virtualization, infrastructure, network assurance, security, and automation in one 120-minute test.',
    replace: '(Implementing Cisco Enterprise Network Core Technologies) is the mandatory core exam for CCNP Enterprise certification, covering enterprise architecture, virtualization, infrastructure, network assurance, security, and automation and AI in one 120-minute test.',
  },
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: 'so your preparation time matches how the exam actually scores you.</p>',
    replace: 'so your preparation time matches how the exam actually scores you.</p><p>The course follows ENCOR v1.2, Cisco\'s current exam topics. In v1.2 wireless is no longer part of ENCOR, the last domain is Automation and Artificial Intelligence, and Cisco Catalyst Center (formerly DNA Center) is covered with both traditional and AI-powered workflows.</p>',
    guard: 'The course follows ENCOR v1.2',
  },
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: 'it is the required qualifying exam for candidates pursuing CCIE Enterprise Infrastructure or CCIE Enterprise Wireless, Cisco\'s expert-level certifications.',
    replace: 'it is also the qualifying exam for CCIE Enterprise Infrastructure, Cisco\'s expert-level enterprise certification.',
  },
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: 'covers enterprise network design models, device architectures, and design principles for scalability and redundancy at enterprise scale.',
    replace: 'covers enterprise design (2-tier, 3-tier, fabric and cloud), high availability (redundancy, FHRP and SSO), Cisco Catalyst SD-WAN and SD-Access, and interpreting QoS configurations.',
  },
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: 'covers device and network virtualization, VRF-lite, and virtual switching concepts',
    replace: 'covers hypervisors, virtual machines and virtual switching, VRF, GRE and IPsec tunnelling, and LISP and VXLAN concepts',
  },
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: 'covering Layer 2 and Layer 3 technologies, wireless deployment, and IP routing at enterprise scale including multi-protocol redistribution.',
    replace: 'covering Layer 2 (802.1Q trunking, EtherChannel, RSTP and MST), Layer 3 (EIGRP and OSPF concepts, OSPFv2/v3 configuration, eBGP and policy-based routing) and IP services such as NTP/PTP, NAT/PAT, HSRP/VRRP and multicast.',
  },
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: 'covers monitoring tools, NetFlow, IPSLA, and structured troubleshooting methodology for diagnosing enterprise network issues.',
    replace: 'covers debugs, SNMP and syslog for diagnosis, Flexible NetFlow, SPAN/RSPAN/ERSPAN, IP SLA, NETCONF and RESTCONF, and how Cisco Catalyst Center applies configuration and monitoring with traditional and AI-powered workflows.',
  },
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: 'covers network security design, AAA, wireless security, and infrastructure protection mechanisms across the enterprise.',
    replace: 'covers device access control and AAA, ACLs and CoPP, REST API security, and security design: threat defense, endpoint security, next-generation firewalls, TrustSec and MACsec.',
  },
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: '<b>Automation (15%)</b> covers SDN concepts, controller-based networking, APIs, <a href="/courses/python-course-in-dubai">Python</a> scripting fundamentals, and Cisco DNA Center automation workflows.',
    replace: '<b>Automation and Artificial Intelligence (15%)</b> covers <a href="/courses/python-course-in-dubai">Python</a> scripts, JSON, YANG data models, Cisco Catalyst Center and SD-WAN Manager APIs, REST API response codes, EEM applets, and agent versus agentless orchestration tools.',
  },
  { slug: 'ccnp-encor-350-401-preparation-course-dubai', find: 'ENWLSI 300-425 for wireless-focused engineers, ', replace: '' },
  {
    slug: 'ccnp-encor-350-401-preparation-course-dubai',
    find: 'Six domains in one 120-minute exam: Architecture (15%), Virtualization (10%), Infrastructure (30%), Network Assurance (10%), Security (20%) and Automation (15%).',
    replace: 'Six domains in one 120-minute exam (v1.2): Architecture (15%), Virtualization (10%), Infrastructure (30%), Network Assurance (10%), Security (20%) and Automation and Artificial Intelligence (15%). Wireless is no longer part of ENCOR.',
  },
  ...[
    ['Architecture (15% of exam): enterprise network design models and device architectures',
      'Architecture (15% of exam): enterprise design, high availability, Catalyst SD-WAN, SD-Access and QoS'],
    ['Virtualization (10%): device and network virtualization, VRF, and virtual switching',
      'Virtualization (10%): hypervisors, virtual switching, VRF, GRE/IPsec tunnels, LISP and VXLAN'],
    ['Infrastructure (30%): Layer 2/3 technologies, wireless, and IP routing at enterprise scale',
      'Infrastructure (30%): trunking, EtherChannel, STP, OSPF, eBGP, policy-based routing and IP services'],
    ['Network Assurance (10%): monitoring tools, NetFlow, IPSLA, and troubleshooting methodology',
      'Network Assurance (10%): debugs, Flexible NetFlow, SPAN, IP SLA, NETCONF/RESTCONF and Catalyst Center'],
    ['Security (20%): network security design, AAA, wireless security, and infrastructure protection',
      'Security (20%): AAA, ACLs, CoPP, REST API security, TrustSec, MACsec and security design'],
    ['Automation (15%): SDN concepts, APIs, Python scripting, and Cisco DNA Center automation',
      'Automation and Artificial Intelligence (15%): Python, JSON, YANG, Catalyst Center and SD-WAN Manager APIs, EEM'],
    ['Advanced routing protocol drills: OSPF, EIGRP, and BGP redistribution scenarios',
      'Routing drills: OSPFv2/v3, eBGP, EIGRP versus OSPF, and policy-based routing'],
    ['Wireless architecture and controller-based deployment configuration practice',
      'Network assurance labs: Flexible NetFlow, SPAN/RSPAN/ERSPAN and IP SLA'],
  ].map(([find, replace]) => ({ slug: 'ccnp-encor-350-401-preparation-course-dubai', find, replace })),
  // Cisco renamed DNA Center to Catalyst Center (as the v1.2 topics do); run last.
  { slug: 'ccnp-encor-350-401-preparation-course-dubai', find: /Cisco DNA Center/g, replace: 'Cisco Catalyst Center' },
];

const TEXT_FIELDS = ['heroDescription', 'mobileDescription', 'webDescription', 'fullDescription1', 'fullDescription2', 'metaTitle', 'metaDescription'];

function applyOne(text, fix) {
  if (typeof text !== 'string' || !text) return { text, n: 0 };
  if (fix.guard && text.includes(fix.guard)) return { text, n: 0 };
  if (fix.block) {
    const [a, b] = fix.block;
    const i = text.indexOf(a);
    const j = i < 0 ? -1 : text.indexOf(b, i);
    if (i < 0 || j < 0) return { text, n: 0 };
    return { text: text.slice(0, i) + fix.replace + text.slice(j + b.length), n: 1 };
  }
  if (typeof fix.find === 'string') {
    const n = text.split(fix.find).length - 1;
    return { text: n ? text.split(fix.find).join(fix.replace) : text, n };
  }
  const n = (text.match(fix.find) || []).length;
  return { text: n ? text.replace(fix.find, fix.replace) : text, n };
}

(async () => {
  const slugs = [...new Set(FIXES.map((f) => f.slug))];
  const courses = await prisma.course.findMany({
    where: { slug: { in: slugs } },
    include: { faqs: true, translations: true, curriculumItems: true },
  });
  let total = 0;
  const touched = [];
  const ops = [];
  const used = new Set();

  for (const c of courses) {
    const fixes = FIXES.filter((f) => f.slug === c.slug);
    const before = ops.length;
    const log = (where, n, f) => { total += n; used.add(f); console.log(c.slug, where, n, '×', String(f.find || f.block?.[0] || f.appendAr).slice(0, 70)); };

    const data = {};
    for (const field of TEXT_FIELDS) {
      let t = c[field];
      for (const f of fixes.filter((x) => !x.appendAr)) { const r = applyOne(t, f); if (r.n) { t = r.text; log(field, r.n, f); } }
      if (t !== c[field]) data[field] = t;
    }
    if (Object.keys(data).length) ops.push(prisma.course.update({ where: { id: c.id }, data }));

    for (const q of c.faqs) {
      let a = q.answer;
      for (const f of fixes.filter((x) => !x.appendAr)) { const r = applyOne(a, f); if (r.n) { a = r.text; log('faq' + q.position, r.n, f); } }
      if (a !== q.answer) ops.push(prisma.courseFaq.update({ where: { id: q.id }, data: { answer: a } }));
    }
    for (const it of c.curriculumItems) {
      let t = it.text;
      for (const f of fixes.filter((x) => !x.appendAr)) { const r = applyOne(t, f); if (r.n) { t = r.text; log('curriculum' + it.position, r.n, f); } }
      if (t !== it.text) ops.push(prisma.courseCurriculumItem.update({ where: { id: it.id }, data: { text: t } }));
    }
    for (const f of fixes.filter((x) => x.appendAr)) {
      const tr = c.translations.find((t) => t.locale === 'ar');
      if (!tr || !tr[f.appendAr] || tr[f.appendAr].includes(f.guard)) continue;
      ops.push(prisma.courseTranslation.update({ where: { id: tr.id }, data: { [f.appendAr]: tr[f.appendAr] + '\n' + f.text } }));
      log('ar.' + f.appendAr, 1, f);
    }
    if (ops.length > before) touched.push(c.slug);
  }

  const unused = FIXES.filter((f) => !used.has(f) && !f.guard);
  console.log(`\n${total} replacements in ${touched.length} courses${APPLY ? ' (applied)' : ' (dry run)'}`);
  if (unused.length) console.log('Fixes that matched nothing:', unused.map((f) => String(f.find || f.block?.[0]).slice(0, 60)));

  if (APPLY && ops.length) {
    await prisma.$transaction(ops);
    const { revalidateTag, revalidatePath } = require('../src/lib/revalidate');
    await revalidateTag('courses');
    const paths = touched.flatMap((s) => [`/courses/${s}`, `/ar/courses/${s}`]);
    for (const p of paths) await revalidatePath(p);
    try { await require('../src/lib/indexnow').submitIndexNow(touched.map((s) => `/courses/${s}`)); } catch (e) { console.log('IndexNow:', e.message); }
    console.log('Revalidated', paths.length, 'paths');
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
