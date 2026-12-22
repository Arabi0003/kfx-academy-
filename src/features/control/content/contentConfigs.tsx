import { slugify } from '../../../lib/format';
import { update } from '../../../lib/db';
import { str } from '../../../lib/rows';
import type { Row } from '../../../lib/rows';
import type { ResourceConfig, RowAction } from '../../shared/resourceTypes';

const status = (table: string, label: string, to: string, show: (r: Row) => boolean, message: string, confirm?: string): RowAction => ({
  label,
  confirm,
  show,
  tone: to === 'archived' ? 'danger' : undefined,
  run: async (r) => {
    await update(table, [['id', 'eq', str(r, 'id')]], { status: to });
    return message;
  },
});

export const pagesConfig: ResourceConfig = {
  title: 'Pages',
  subtitle: 'Create pages that appear at /p/your-page-name. Use Edit content to write, preview, publish and roll back.',
  noun: 'page',
  table: 'website_pages',
  select: 'id,slug,title,status,version,published_at,seo_title,seo_description,created_at',
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'slug', label: 'Address' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'version', label: 'Version' },
    { key: 'published_at', label: 'Published', format: 'date' },
  ],
  fields: [
    { name: 'title', label: 'Page title', type: 'text', required: true },
    { name: 'slug', label: 'Address (letters, numbers, hyphens)', type: 'text', hint: 'Leave empty to create it from the title. For example privacy-policy becomes /p/privacy-policy.' },
    { name: 'seo_title', label: 'Search engine title', type: 'text' },
    { name: 'seo_description', label: 'Search engine description', type: 'textarea', hint: 'Up to 320 characters.' },
  ],
  searchColumns: ['title', 'slug'],
  filters: [{ name: 'status', label: 'Status', options: [{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }, { value: 'archived', label: 'Archived' }] }],
  csvName: 'pages',
  createLabel: 'New page',
  beforeSave: (v) => ({ ...v, slug: slugify(str(v, 'slug') || str(v, 'title')) }),
  rowActions: [
    { label: 'Edit content', href: (r) => `/control/content/page/${str(r, 'id')}` },
    { label: 'View', href: (r) => `/p/${str(r, 'slug')}`, show: (r) => str(r, 'status') === 'published' },
    status('website_pages', 'Archive', 'archived', (r) => str(r, 'status') !== 'archived', 'The page was archived and is hidden from visitors.', 'Archive this page? Visitors will no longer see it. You can restore it later.'),
    status('website_pages', 'Restore', 'draft', (r) => str(r, 'status') === 'archived', 'The page is a draft again. Publish it to make it visible.'),
  ],
};

export const sectionsConfig: ResourceConfig = {
  title: 'Home sections',
  subtitle: 'New sections appear on the home page in the place you choose. The sections built into the site stay as they are.',
  noun: 'section',
  table: 'website_sections',
  select: 'id,key,title,placement,position,is_active,status,version,published_at,created_at',
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'placement', label: 'Placement', format: 'badge' },
    { key: 'position', label: 'Order' },
    { key: 'is_active', label: 'Active', format: 'bool' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'version', label: 'Version' },
  ],
  fields: [
    { name: 'title', label: 'Section title (for you)', type: 'text', required: true },
    { name: 'key', label: 'Short name (letters, numbers, hyphens)', type: 'text', hint: 'Leave empty to create it from the title.' },
    { name: 'placement', label: 'Where on the home page', type: 'select', required: true, defaultValue: 'home_before_cta', options: [{ value: 'home_after_hero', label: 'Right after the hero' }, { value: 'home_before_cta', label: 'Before the final call to action' }] },
    { name: 'position', label: 'Order within that place', type: 'number', defaultValue: 0 },
    { name: 'is_active', label: 'Show on the website', type: 'checkbox', hint: 'Switch off to hide without deleting', defaultValue: true },
  ],
  searchColumns: ['title', 'key'],
  csvName: 'sections',
  createLabel: 'New section',
  allowDelete: true,
  beforeSave: (v) => ({ ...v, key: slugify(str(v, 'key') || str(v, 'title')) }),
  rowActions: [
    { label: 'Edit content', href: (r) => `/control/content/section/${str(r, 'id')}` },
    status('website_sections', 'Archive', 'archived', (r) => str(r, 'status') !== 'archived', 'The section was archived.', 'Archive this section? It disappears from the home page.'),
    status('website_sections', 'Restore', 'draft', (r) => str(r, 'status') === 'archived', 'The section is a draft again.'),
  ],
};
