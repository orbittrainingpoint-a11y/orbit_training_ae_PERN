/**
 * Reassign course trainers from the team's edited sheet (exports/Orbit-Course-Trainers.xlsx,
 * read into scripts/data/trainer-assignments.json), refresh trainer profiles, and rewrite
 * the course copy that names a trainer, so no page names someone who no longer teaches it.
 *
 *   node scripts/reassign-trainers.js            # dry run: writes /root/trainer-rewrites.json
 *   node scripts/reassign-trainers.js --apply    # writes to the database
 *
 * Copy rules, per sentence that names a trainer:
 *  - names the course's new trainer and carries no stale figures → left alone;
 *  - names someone else and only mentions them in passing ("a Q&A with Mukesh") → name swapped;
 *  - otherwise the trainer clause is rebuilt from the new trainer's own bio facts and the
 *    rest of the sentence (what the course covers) is kept.
 * Safe to re-run: a second run finds nothing to change.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { prisma } = require('@orbit/db');
const { revalidatePath, revalidateTag } = require('../src/lib/revalidate');

const APPLY = process.argv.includes('--apply');
const { asg, trainers: SHEET } = require('./data/trainer-assignments.json');

// Facts come only from each trainer's bio in the sheet (years, scope, people trained).
const T = {
  'Karthikayan Balamurugan': { slug: 'karthikayan-balamurugan', short: 'Karthikayan', desc: 'a CAD, BIM and 3D visualisation trainer with over 15 years of experience across 8 countries' },
  'Mukesh Raiya': { slug: 'mukesh-raiya', short: 'Mukesh', desc: 'a BIM, GIS and structural design trainer with 11 years of training experience who has trained more than 1,000 candidates at Orbit' },
  'Nishank Kumar': { slug: 'nishank-kumar', short: 'Nishank', desc: 'a CAD, BIM and MEP trainer with over 6 years of hands-on engineering and training experience' },
  'Shabeer Ismail': { slug: 'shabeer-ismail', short: 'Shabeer', desc: 'Head of Department – IT & Engineering, with over 15 years of experience and more than 1,000 professionals trained' },
  'N Kumar': { slug: 'n-kumar', short: 'N Kumar', desc: 'a web development trainer with 6 years of experience across frontend, backend and full-stack development' },
  'Ahmed Ali': { slug: 'ahmed-ali', short: 'Ahmed', desc: 'a digital marketing, AI and creative design trainer with 8 years of experience' },
  'Satayam Jangid': { slug: 'satayam-jangid', short: 'Satayam', desc: 'a mechanical CAD design trainer with 7 years of experience in 3D parametric design' },
  'K. Balamurugan': { slug: 'k-balamurugan', short: 'K. Balamurugan', desc: 'a data analytics, Power BI and Excel trainer with 8 years of experience' },
  'P Kumari': { slug: 'p-kumari', short: 'P Kumari', desc: 'an accounting software trainer with 3 years of experience in Tally, QuickBooks and Odoo' },
};

// Profile fixes on top of the sheet: typos, a truncated sentence, and Mukesh's closing
// paragraph (SEO / Digital Marketing / AI Marketing now sit with Ahmed Ali in the same sheet).
function cleanBio(name, bio) {
  let b = String(bio || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/ {2,}/g, ' ').replace(/ ,/g, ',').trim();
  if (name === 'Mukesh Raiya') b = b.split(/\n\s*\n/).filter((p) => !/SEO, Digital Marketing/.test(p)).join('\n\n');
  if (name === 'Satayam Jangid') b = b.replace('7 Year of experience', '7 years of experience');
  if (name === 'P Kumari') {
    b = b.replace(
      /setting up a c covers the full accounting cycle in QuickBooks; and Odoo Accounting/,
      'setting up a company and recording day-to-day transactions in Tally Accounting; the full accounting cycle in QuickBooks Accounting; and Odoo Accounting',
    );
  }
  b = b.replace(/,\s*$/, '.');
  if (!/[.!?]$/.test(b)) b += '.';
  return b;
}
const TITLE_FIX = { 'Mechnical and Desiging Trainer': 'Mechanical and Design Trainer', Accounting: 'Accounting Software Trainer' };
const CREDENTIALS = {
  'Mukesh Raiya': '11 years of training experience, more than 1,000 candidates trained at Orbit in Revit BIM, AutoCAD, STAAD Pro and ETABS.',
  'N Kumar': '6 years of experience teaching frontend, backend and full-stack web development.',
  'Ahmed Ali': '8 years of experience in digital marketing, AI tools and creative design.',
  'Satayam Jangid': '7 years of experience in mechanical CAD and 3D parametric design.',
  'K. Balamurugan': '8 years of experience in data analytics, Power BI and Excel.',
  'P Kumari': '3 years of experience in Tally, QuickBooks and Odoo accounting.',
};

// ---- copy rewrite ----------------------------------------------------------------
// Quoted "pull-quotes" credited to a trainer. A quote can't be moved onto someone else, so
// these become plain, unattributed statements that keep what they say about the course.
const QUOTE_FIXES = [
  [/<p>"<a href="\/trainers\/mukesh-raiya">Mukesh Raiya<\/a> has trained over 1,000 professionals in CAD and BIM software across the UAE in 11 years — and (the Grasshopper course at Orbit is built around what Dubai-based firms actually require on live projects, not just software features)\."<\/p>/,
    (m, a) => `<p>${a[0].toUpperCase()}${a.slice(1)}.</p>`],
  [/<p>"Juraij V U has trained over 500 professionals across IT, Digital Marketing, Microsoft Office, and data analysis tools in the UAE across 6 years — and (the Advanced Excel course at Orbit is built around the datasets and reporting scenarios that Dubai employers actually use, not textbook exercises)\."<\/p>/,
    (m, a) => `<p>${a[0].toUpperCase()}${a.slice(1)}.</p>`],
  [/<p>"<a href="\/trainers\/juraij-v-u">Juraij V U<\/a> has trained over 500 professionals in cloud computing[^<]*?Orbit Training Center\. Professionals from organisations including leading UAE construction, finance, and technology firms have completed courses here\."<\/p>/,
    () => '<p>Professionals from organisations including leading UAE construction, finance, and technology firms have completed courses at Orbit Training Center.</p>'],
  [/<p>"<a href="\/trainers\/juraij-v-u">Juraij V U<\/a> has trained over 500 professionals in programming[^<]*?Orbit Training Center\. His sessions are used by professionals from finance, construction, healthcare, and technology sectors across Dubai\."<\/p>/,
    () => '<p>Professionals from finance, construction, healthcare, and technology sectors across Dubai have completed Orbit’s programming courses.</p>'],
  [/<p>"<a href="\/trainers\/mukesh-raiya">Mukesh Raiya<\/a> has trained over 1,000 professionals in CAD and BIM disciplines across the UAE in 11 years\. (At Orbit Training Center, the CostX course is built around actual Dubai project drawings — not generic templates — so trainees produce a BOQ they could present on a real tender\.)"<\/p>/,
    (m, a) => `<p>${a}</p>`],
  [/<p>"<a href="\/trainers\/juraij-v-u">Juraij V U<\/a> has trained over 500 professionals across programming, data, and software tools[^<]*?UAE practice\. (Professionals from banking, retail, healthcare, and construction sectors have completed data and analytics courses at Orbit\.)"<\/p>/,
    (m, a) => `<p>${a}</p>`],
  [/<p>"Most of my WordPress students come in thinking it's complicated," Mukesh notes\. "By session three they're building pages live\. By the end, they're launching actual client sites\."<\/p>/,
    () => ''], // repeated in the next paragraph
  [/ "Most of my WordPress students come in thinking it's complicated," Mukesh notes\. "By session three they're building pages live\.<\/p>/,
    () => ' Most learners arrive thinking WordPress is complicated; by session three they are building pages live.</p>'],
  [/<p>"Karthikayan Balamurugan, CAD and BIM trainer with 15 years of experience, has trained over 2,000 professionals at Orbit Training Center across <a href="\/courses\/autocad-training-course-in-dubai-4">AutoCAD<\/a>, Revit, Autodesk Inventor, and mechanical and industrial design disciplines," Raiya notes\. "The most common gap I see is mechanical engineers who can do 2D drawings in AutoCAD but struggle to build a parametric 3D model — this course closes that gap by building a real assembly from scratch in every session\."<\/p>/,
    () => ''], // the next paragraph makes the same point
  [/<p>"Every developer I train at Orbit gets practical exposure to real-world Django application architecture — not just framework syntax," says Mukesh Raiya, trainer with 11 years of UAE experience and over 1,000 professionals trained\.<\/p>/,
    () => ''], // repeated in the next paragraph
  [/"Every developer I train at Orbit gets practical exposure to real-world Django application architecture — not just framework syntax," Mukesh notes, and that focus/,
    () => 'Every learner gets practical exposure to real-world Django application architecture, not just framework syntax, and that focus'],
  [/"The professionals who learn PlanSwift at Orbit leave with a workflow they can apply on their next project — not just an understanding of what the software does," says Mukesh\./,
    () => ''], // the next sentence makes the same point
  [/"The biggest gap I see with CCNP candidates in Dubai is the jump from exam theory to actual enterprise configuration — our lab scenarios are built around real network topologies so that skill transfers directly to the job," says Mukesh\./,
    () => 'The biggest gap for CCNP candidates in Dubai is the jump from exam theory to actual enterprise configuration, so Orbit’s lab scenarios are built around real network topologies and the skill transfers directly to the job.'],
];
const PRONOUN_FIXES = {
  'digital-marketing-course': [['His approach treats digital marketing', "Ahmed's approach treats digital marketing"]],
  'python-flask-web-development': [['His teaching approach follows a consistent structure across every technical course he runs', "N Kumar's teaching follows a consistent structure in every technical course"]],
  'node-js-course-in-dubai': [['His approach focuses', "N Kumar's approach focuses"]],
  'autodesk-inventor-course': [['His observation from years of training mechanical engineers', "Satayam's observation from years of training mechanical engineers"]],
};
function fixPronouns(slug, s) {
  if (!s) return s;
  for (const [a, b] of PRONOUN_FIXES[slug] || []) s = s.split(a).join(b);
  return s;
}
function fixQuotes(s, log, where) {
  if (!s) return s;
  for (const [re, fn] of QUOTE_FIXES) {
    const m = s.match(re);
    if (m) {
      const next = fn(...m);
      log.push({ where, before: m[0], after: next });
      s = s.replace(m[0], next);
    }
  }
  return s;
}

const NAME = /(<a href="\/trainers\/[^"]*">)?(Juraij(?: V\.? ?U\.?)?|Karthikayan(?: Balamurugan| B\b\.?)?|Nishank(?: Kumar)?|Mukesh(?: Raiya)?|Shabeer(?: Ismail)?|(?<!K\. )Balamurugan)(<\/a>)?/g;
const who = (n) => (/^Jur/.test(n) ? 'Juraij V U' : /^(Kar|Bal)/.test(n) ? 'Karthikayan Balamurugan' : /^Nis/.test(n) ? 'Nishank Kumar' : /^Muk/.test(n) ? 'Mukesh Raiya' : 'Shabeer Ismail');
const FACTS = /\b(\d|years?|trained|experience|expertise|background|specialist|trainer|he|his|him)\b/i;

function bounds(s, i, j) {
  let st = 0;
  const rb = /([.!?]["”’)]?\s+(?=[A-Z<“"]))|(<(p|li|br|td|h\d)[^>]*>)|(<\/(h\d|p|li)>)/g;
  let m;
  const back = s.slice(0, i);
  while ((m = rb.exec(back))) st = m.index + m[0].length;
  const f = /[.!?](?=["”’)]?(\s|<|$))|<\/?(p|li|br|td|h\d)\b/.exec(s.slice(j));
  const en = f ? j + f.index + (f[0].length === 1 ? 1 : 0) : s.length;
  return [st, en];
}

// The part of a sentence after the trainer clause that is about the course, kept as is.
const TAIL = /(?:,|\s+—)\s+((?:the|this) (?:course|program|programme)\b.*|you (?:will )?(?:work|learn|build|practise|practice)\b.*|(?:guides|leads|walks|takes) (?:learners|you|students)\b.*|meaning\b.*)$/;

function rebuild(sentence, course, newName, html, nth) {
  const t = newName && T[newName];
  // Links to other course pages inside the old sentence are kept (internal linking).
  const links = html ? (sentence.match(/<a href="\/courses\/[^"]+">[^<]+<\/a>/g) || []) : [];
  const linkTail = links.length
    ? `, and the course builds on Orbit’s ${links.length > 1 ? `${links.slice(0, -1).join(', ')} and ${links[links.length - 1]}` : links[0]} training`
    : '';
  // A second trainer sentence in the same field gets a short form, not a repeat of the first.
  if (nth > 0 && !/^(?:The course is|Courses are|Led by|Delivered by|Taught by|Under the guidance of|Trainer)\s/.test(sentence)) {
    return t ? `Every ${course} class is led by ${newName} in small, hands-on groups${linkTail}.` : `Every ${course} class runs in small, hands-on groups${linkTail}.`;
  }
  const nm = !t ? 'an experienced Orbit trainer' : html ? `<a href="/trainers/${t.slug}">${newName}</a>` : newName;
  const appos = t ? `${nm}, ${t.desc}` : nm;
  const lead = sentence.match(/^(?:The course is (?:led|delivered|taught) by|Courses are led by|Led by|Delivered by|Taught by|Under the guidance of|Trainer)\s/);
  // Strip tags only to find the tail; the tail itself is re-cut from the original HTML.
  const tailMatch = sentence.match(TAIL);
  const tail = tailMatch && !/\b(he|his|him|she|her)\b/i.test(tailMatch[1]) ? tailMatch[1].replace(/[.!?]$/, '') : null;
  if (lead) {
    const opener = lead[0].trim() === 'Trainer' ? (tail ? 'Trainer' : 'The course is led by') : lead[0].trim();
    if (opener === 'Trainer') return `Trainer ${nm}, ${t ? t.desc + ', ' : ''}${tail}.`;
    return tail ? `${opener} ${appos}, ${tail}.` : `${opener} ${appos}.`;
  }
  if (tail && /^meaning/.test(tail)) return `Orbit's ${course} course is taught by ${appos} — ${tail}.`;
  return `Orbit's ${course} course is taught by ${appos}${linkTail}.`;
}

function rewrite(s, course, newName, html, log, where) {
  if (!s) return s;
  const spans = [];
  let m;
  NAME.lastIndex = 0;
  while ((m = NAME.exec(s))) {
    const old = who(m[2]);
    const [a, b] = bounds(s, m.index, m.index + m[0].length);
    if (spans.length && spans[spans.length - 1].a === a) { spans[spans.length - 1].olds.push(old); continue; }
    spans.push({ a, b, olds: [old] });
  }
  let nth = 0;
  for (const sp of spans) {
    const sent = s.slice(sp.a, sp.b);
    const others = sp.olds.some((o) => o !== newName);
    const staleMukesh = newName === 'Mukesh Raiya' && sp.olds.includes('Mukesh Raiya') && /\b15\b|\b500\b/.test(sent);
    sp.skip = !others && !staleMukesh;
    sp.passing = !FACTS.test(sent.replace(NAME, ''));
    if (!sp.skip && !sp.passing) sp.nth = nth++;
  }
  for (const sp of spans.reverse()) {
    if (sp.skip) continue;
    const sent = s.slice(sp.a, sp.b);
    let next;
    if (sp.passing) {
      // Passing mention: swap just the name (possessives keep their 's).
      const t = newName && T[newName];
      next = sent.replace(NAME, (all, open, n) => {
        if (who(n) === newName) return all;
        if (!t) return 'your trainer';
        const label = /\s/.test(n) ? newName : t.short;
        return open && html ? `<a href="/trainers/${t.slug}">${label}</a>` : label;
      });
    } else {
      next = rebuild(sent, course, newName, html, sp.nth);
    }
    if (next !== sent) {
      log.push({ where, before: sent, after: next });
      s = s.slice(0, sp.a) + next + s.slice(sp.b);
    }
  }
  return s;
}

(async () => {
  const log = [];
  const report = { trainers: [], assignments: 0 };

  // 1. Trainer profiles.
  const ids = {};
  for (const row of SHEET) {
    const t = T[row.name];
    if (!t) throw new Error(`No facts entry for trainer "${row.name}"`);
    const data = { name: row.name, slug: t.slug, title: TITLE_FIX[row.title] || row.title, bio: cleanBio(row.name, row.bio) };
    if (CREDENTIALS[row.name]) data.credentials = CREDENTIALS[row.name];
    const existing = await prisma.trainer.findUnique({ where: { slug: t.slug } });
    report.trainers.push({ name: row.name, action: existing ? 'update' : 'create', title: data.title });
    if (APPLY) {
      const saved = existing
        ? await prisma.trainer.update({ where: { id: existing.id }, data })
        : await prisma.trainer.create({ data: { ...data, certifications: null } });
      ids[row.name] = saved.id;
    } else ids[row.name] = existing?.id || `(new:${t.slug})`;
  }

  // 2. Course assignments + 3. copy.
  const courses = await prisma.course.findMany({ include: { faqs: true, courseTrainers: { include: { trainer: true } } } });
  const touched = new Set();
  for (const c of courses) {
    if (!(c.slug in asg)) continue; // GED / IGCSE etc. are not on the sheet: left untouched
    const newName = asg[c.slug];
    const current = c.courseTrainers.map((ct) => ct.trainer.name);
    if (current.length !== (newName ? 1 : 0) || (newName && current[0] !== newName)) {
      report.assignments++;
      touched.add(c.slug);
      if (APPLY) {
        await prisma.courseTrainer.deleteMany({ where: { courseId: c.id } });
        if (newName) await prisma.courseTrainer.create({ data: { courseId: c.id, trainerId: ids[newName] } });
      }
    }
    const data = {};
    for (const k of ['webDescription', 'mobileDescription', 'fullDescription1', 'fullDescription2']) {
      const fixed = fixQuotes(c[k], log, `${c.slug}.${k}`);
      const next = fixPronouns(c.slug, rewrite(fixed, c.name.trim(), newName, k.startsWith('full'), log, `${c.slug}.${k}`));
      if (next !== c[k]) {
        data[k] = next;
        // Report any he/his/him left in a changed field, so a person can read it.
        const pr = next.replace(/<[^>]+>/g, ' ').match(/[^.]*\b(he|his|him)\b[^.]*\./gi);
        if (pr) log.push({ where: `${c.slug}.${k}`, pronoun: pr.map((x) => x.trim()) });
      }
    }
    if (Object.keys(data).length) {
      touched.add(c.slug);
      if (APPLY) await prisma.course.update({ where: { id: c.id }, data });
    }
    for (const f of c.faqs) {
      const next = rewrite(f.answer, c.name.trim(), newName, true, log, `${c.slug}.faq`);
      if (next !== f.answer) {
        touched.add(c.slug);
        if (APPLY) await prisma.courseFaq.update({ where: { id: f.id }, data: { answer: next } });
      }
    }
  }

  // 4. A trainer who no longer teaches anything leaves the public site; send the old URL on.
  if (APPLY) {
    await prisma.redirect.upsert({
      where: { fromPath: '/trainers/juraij-v-u' },
      update: { toPath: '/trainers', statusCode: 301 },
      create: { fromPath: '/trainers/juraij-v-u', toPath: '/trainers', statusCode: 301 },
    });
  }

  fs.writeFileSync('/root/trainer-rewrites.json', JSON.stringify({ report, rewrites: log }, null, 1));
  console.log(`${APPLY ? 'APPLIED' : 'DRY RUN'}: ${report.trainers.length} trainers, ${report.assignments} course assignments, ${log.length} sentences, ${touched.size} courses`);
  console.table(report.trainers);

  if (APPLY) {
    console.log('revalidate tags:', await revalidateTag('courses'), await revalidateTag('trainers'), await revalidateTag('redirects'));
    const paths = ['/trainers', '/trainers/juraij-v-u', ...Object.values(T).map((t) => `/trainers/${t.slug}`)];
    for (const s of touched) paths.push(`/courses/${s}`, `/ar/courses/${s}`);
    for (const p of paths) await revalidatePath(p);
    console.log('revalidated paths:', paths.length);
  }
  await prisma.$disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
