import { makeSimpleResourcePages } from '../components/SimpleResource';

export const { List: JobsList, Edit: JobEdit } = makeSimpleResourcePages({
  apiBase: '/api/jobs',
  title: 'Job',
  basePath: '/jobs',
  listColumns: [
    { key: 'jobTitle', label: 'Title' },
    { key: 'jobLocation', label: 'Location' },
    { key: 'isPublished', label: 'Published', render: (i) => (i.isPublished ? 'Yes' : 'No') },
  ],
  fields: [
    { name: 'jobTitle', label: 'Job title' },
    { name: 'slug', label: 'Slug' },
    { name: 'jobDescription', label: 'Description', type: 'textarea' },
    { name: 'jobType', label: 'Job type (e.g. Full-time)' },
    { name: 'salaryRange', label: 'Salary range' },
    { name: 'jobLocation', label: 'Location' },
    { name: 'isPublished', label: 'Published', type: 'checkbox' },
  ],
  emptyItem: () => ({
    jobTitle: '', slug: '', jobDescription: '', jobType: '', salaryRange: '', jobLocation: '', isPublished: true,
  }),
});
