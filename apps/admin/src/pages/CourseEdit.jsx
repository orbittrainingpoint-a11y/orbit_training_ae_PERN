import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import {
  TextField, TextareaField, RichTextField, SelectField, CheckboxField,
  RepeaterField, RelationshipField, MediaField,
} from '../components/fields';

const EMPTY = {
  slug: '', name: '',
  heroDescription: '', mobileDescription: '', webDescription: '',
  fullDescription1: '', fullDescription2: '',
  hours: '', modules: '',
  coursePrice: '', schemaType: 'Course', courseDurationHours: null,
  courseMode: 'BOTH', certificateType: '',
  categoryId: null,
  metaTitle: '', metaDescription: '', metaKeywords: '', ogImageId: null,
  searchKeywords: [],
  isPublished: true,
  curriculumItems: [], faqs: [], trainers: [], relatedCourses: [],
};

export default function CourseEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = id === 'new';
  const [item, setItem] = useState(isNew ? EMPTY : null);
  const [categories, setCategories] = useState([]);
  const [allTrainers, setAllTrainers] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [media, setMedia] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/categories').then(setCategories);
    api.get('/api/trainers').then(setAllTrainers);
    api.get('/api/courses?all=1').then(setAllCourses);
    api.get('/api/media').then(setMedia);
    if (!isNew) api.get(`/api/courses/id/${id}`).then(setItem);
  }, [id]);

  function setField(name, value) {
    setItem((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...item,
        trainerIds: (item.trainers || []).map((t) => t.id),
        relatedCourseIds: (item.relatedCourses || []).map((c) => c.id),
      };
      if (typeof payload.searchKeywordsText === 'string') {
        payload.searchKeywords = payload.searchKeywordsText.split(',').map((k) => k.trim()).filter(Boolean);
      }
      delete payload.searchKeywordsText;
      delete payload.trainers;
      delete payload.relatedCourses;
      delete payload.category;
      delete payload.ogImage;
      delete payload.id;

      if (isNew) await api.post('/api/courses', payload);
      else await api.put(`/api/courses/${id}`, payload);
      navigate('/courses');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!item) return <p>Loading…</p>;

  const trainerOptions = allTrainers.map((t) => ({ id: t.id, label: t.name }));
  const courseOptions = allCourses.filter((c) => c.id !== id).map((c) => ({ id: c.id, label: c.name }));

  return (
    <div>
      <div className="page-header"><h2>{isNew ? 'New Course' : 'Edit Course'}</h2></div>
      <form onSubmit={handleSubmit}>
        <div className="card">
          <h4 style={{ marginTop: 0 }}>Hero</h4>
          <TextField label="Course name (H1)" value={item.name} onChange={(v) => setField('name', v)} />
          <TextField label="Slug" value={item.slug} onChange={(v) => setField('slug', v)} />
          <TextareaField label="Hero description" value={item.heroDescription} onChange={(v) => setField('heroDescription', v)} rows={2} />
        </div>

        <div className="card">
          <h4 style={{ marginTop: 0 }}>Short descriptions</h4>
          <TextareaField label="Mobile description" value={item.mobileDescription} onChange={(v) => setField('mobileDescription', v)} rows={3} />
          <TextareaField label="Web description" value={item.webDescription} onChange={(v) => setField('webDescription', v)} rows={3} />
        </div>

        <div className="card">
          <h4 style={{ marginTop: 0 }}>Full description</h4>
          <RichTextField label="Full description — part 1 (why this matters)" value={item.fullDescription1} onChange={(v) => setField('fullDescription1', v)} />
          <RichTextField label="Full description — part 2 (what's covered, with H2/H3s)" value={item.fullDescription2} onChange={(v) => setField('fullDescription2', v)} />
        </div>

        <div className="card">
          <RepeaterField
            label="Curriculum / module bullets"
            itemLabel="Module"
            items={item.curriculumItems}
            onChange={(items) => setField('curriculumItems', items)}
            emptyRow={() => ({ text: '' })}
            renderRow={(row, update) => (
              <TextField label="" value={row.text} onChange={(v) => update({ text: v })} />
            )}
          />
        </div>

        <div className="card">
          <RepeaterField
            label="FAQs"
            itemLabel="FAQ"
            items={item.faqs}
            onChange={(items) => setField('faqs', items)}
            emptyRow={() => ({ question: '', answer: '' })}
            renderRow={(row, update) => (
              <>
                <TextField label="Question" value={row.question} onChange={(v) => update({ question: v })} />
                <TextareaField label="Answer" value={row.answer} onChange={(v) => update({ answer: v })} rows={2} />
              </>
            )}
          />
        </div>

        <div className="card">
          <RelationshipField
            label="Trainers"
            selectedIds={(item.trainers || []).map((t) => t.id)}
            onChange={(ids) => setField('trainers', ids.map((cid) => trainerOptions.find((o) => o.id === cid)).filter(Boolean))}
            options={trainerOptions}
          />
          <RelationshipField
            label="Related courses"
            hint="Shown as the 5-card 'Related Courses' grid on the course page."
            selectedIds={(item.relatedCourses || []).map((c) => c.id)}
            onChange={(ids) => setField('relatedCourses', ids.map((cid) => courseOptions.find((o) => o.id === cid)).filter(Boolean))}
            options={courseOptions}
          />
        </div>

        <div className="card">
          <h4 style={{ marginTop: 0 }}>Details</h4>
          <SelectField label="Category" value={item.categoryId || ''} onChange={(v) => setField('categoryId', v || null)}
            options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          <TextField label="Hours" value={item.hours} onChange={(v) => setField('hours', v)} />
          <TextField label="Modules" value={item.modules} onChange={(v) => setField('modules', v)} />
          <TextField label="Price" value={item.coursePrice} onChange={(v) => setField('coursePrice', v)} />
          <TextField type="number" label="Duration (hours, numeric)" value={item.courseDurationHours} onChange={(v) => setField('courseDurationHours', v === '' ? null : Number(v))} />
          <SelectField label="Mode" value={item.courseMode} onChange={(v) => setField('courseMode', v)}
            options={[{ value: 'IN_PERSON', label: 'In person' }, { value: 'ONLINE', label: 'Online' }, { value: 'BOTH', label: 'Both' }]} />
          <TextField label="Certificate type" value={item.certificateType} onChange={(v) => setField('certificateType', v)} />
          <CheckboxField label="Published" checked={item.isPublished} onChange={(v) => setField('isPublished', v)} />
        </div>

        <div className="card">
          <h4 style={{ marginTop: 0 }}>SEO</h4>
          <TextField label="Meta title" value={item.metaTitle} onChange={(v) => setField('metaTitle', v)} />
          <TextareaField label="Meta description" value={item.metaDescription} onChange={(v) => setField('metaDescription', v)} rows={2} />
          <TextField label="Meta keywords" value={item.metaKeywords} onChange={(v) => setField('metaKeywords', v)} />
          <TextareaField
            label="Search keywords / synonyms"
            hint="Comma-separated. Extra terms the site search should match for this course, e.g. abbreviations, misspellings, Arabic transliterations (cad, auto cad, autocad 2025). Not shown on the page."
            value={item.searchKeywordsText ?? (item.searchKeywords || []).join(', ')}
            onChange={(v) => setField('searchKeywordsText', v)}
            rows={2}
          />
          <MediaField
            label="Social share image (og:image)"
            mediaId={item.ogImageId}
            media={media}
            onChange={(id, created) => {
              setField('ogImageId', id);
              if (created) setMedia((prev) => [created, ...prev]);
            }}
          />
        </div>

        {error && <div className="error-text">{error}</div>}
        <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
      </form>
    </div>
  );
}
