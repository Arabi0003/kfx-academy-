import { Disclaimer } from '../../components/portal/ui';
import { rpc, update } from '../../lib/db';
import type { Filter } from '../../lib/db';
import { slugify, titleCase } from '../../lib/format';
import { bool, str } from '../../lib/rows';
import type { Row } from '../../lib/rows';
import SendNotification from './SendNotification';
import RegisterStudent from './RegisterStudent';
import type { FieldDef, Option, RelationDef, ResourceConfig, RowAction } from '../shared/resourceTypes';

const opts = (...values: string[]): Option[] => values.map((v) => ({ value: v, label: titleCase(v) }));
const YES_NO: Option[] = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
];

/** Builds a row action that patches one record. */
function patchAction(table: string, label: string, values: Row, extra: { show?: (row: Row) => boolean; confirm?: string; tone?: 'primary' | 'danger'; message: string; idColumn?: string }): RowAction {
  const idColumn = extra.idColumn ?? 'id';
  return {
    label,
    tone: extra.tone,
    confirm: extra.confirm,
    show: extra.show,
    run: async (row) => {
      await update(table, [[idColumn, 'eq', str(row, idColumn)]], values);
      return extra.message;
    },
  };
}

// ---- relations used by several forms ---------------------------------------------------------
const categoryRel: RelationDef = { table: 'course_categories', select: 'id,name', value: 'id', label: (r) => str(r, 'name'), order: 'name' };
const staffRel: RelationDef = { table: 'staff_directory', select: 'id,full_name', value: 'id', label: (r) => str(r, 'full_name'), order: 'full_name' };
const studentRel: RelationDef = {
  table: 'profiles',
  select: 'id,full_name,email,user_roles!inner(role)',
  value: 'id',
  label: (r) => `${str(r, 'full_name')} (${str(r, 'email')})`,
  filters: [['user_roles.role', 'eq', 'student'], ['status', 'eq', 'active']],
  order: 'full_name',
};
const anyUserRel: RelationDef = { table: 'profiles', select: 'id,full_name,email', value: 'id', label: (r) => `${str(r, 'full_name')} (${str(r, 'email')})`, order: 'full_name' };
const courseRel: RelationDef = { table: 'courses', select: 'id,title', value: 'id', label: (r) => str(r, 'title'), order: 'title' };
const moduleRel: RelationDef = { table: 'course_modules', select: 'id,title,course:courses(title)', value: 'id', label: (r) => `${str(r, 'course.title')} / ${str(r, 'title')}`, order: 'title' };
const lessonRel: RelationDef = { table: 'lessons', select: 'id,title,course:courses(title)', value: 'id', label: (r) => `${str(r, 'course.title')} / ${str(r, 'title')}`, order: 'title' };
const programmeRel: RelationDef = { table: 'mentorship_programmes', select: 'id,title', value: 'id', label: (r) => str(r, 'title'), order: 'title' };
const sessionRel: RelationDef = { table: 'mentorship_sessions', select: 'id,title,starts_at', value: 'id', label: (r) => `${str(r, 'title')} (${str(r, 'starts_at').slice(0, 10)})`, order: 'starts_at' };
const pathRel: RelationDef = { table: 'learning_paths', select: 'id,title', value: 'id', label: (r) => str(r, 'title'), order: 'title' };

const STUDENT_ONLY: Filter[] = [['user_roles.role', 'eq', 'student']];
const publishFlag = (table: string, noun: string) => [
  patchAction(table, 'Publish', { is_published: true }, { show: (r) => !bool(r, 'is_published'), message: `The ${noun} is now published.` }),
  patchAction(table, 'Unpublish', { is_published: false }, { show: (r) => bool(r, 'is_published'), confirm: `Hide this ${noun} from students?`, message: `The ${noun} is now hidden.` }),
];
const statusFlow = (table: string, noun: string): RowAction[] => [
  patchAction(table, 'Publish', { status: 'published' }, { show: (r) => str(r, 'status') !== 'published', message: `The ${noun} is now published.` }),
  patchAction(table, 'Unpublish', { status: 'draft' }, { show: (r) => str(r, 'status') === 'published', confirm: `Hide this ${noun} from students?`, message: `The ${noun} is now a draft.` }),
  patchAction(table, 'Archive', { status: 'archived' }, { show: (r) => str(r, 'status') !== 'archived', confirm: `Archive this ${noun}? It will be hidden from students but kept in your records.`, tone: 'danger', message: `The ${noun} was archived.` }),
];

// ---- students ------------------------------------------------------------------------------
export const studentsConfig: ResourceConfig = {
  title: 'Students',
  subtitle: 'Every registered student. Open a profile to see progress, attendance and learning history.',
  noun: 'student',
  table: 'profiles',
  select: 'id,full_name,email,phone,status,community_access,created_at,user_roles!inner(role)',
  baseFilters: STUDENT_ONLY,
  columns: [
    { key: 'full_name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'created_at', label: 'Registered', format: 'date' },
  ],
  fields: [
    { name: 'full_name', label: 'Full name', type: 'text', required: true },
    { name: 'phone', label: 'Phone number', type: 'text' },
    { name: 'status', label: 'Account status', type: 'select', required: true, options: opts('pending', 'active', 'suspended', 'rejected') },
    { name: 'community_access', label: 'Community access', type: 'checkbox', hint: 'Allow access to community resources' },
  ],
  searchColumns: ['full_name', 'email', 'phone'],
  filters: [{ name: 'status', label: 'Status', options: opts('pending', 'active', 'suspended', 'rejected') }],
  allowCreate: false,
  csvName: 'students',
  renderToolbar: (reload) => <RegisterStudent onDone={reload} />,
  rowActions: [
    { label: 'Open', href: (r) => `/admin/students/${str(r, 'id')}` },
    patchAction('profiles', 'Activate', { status: 'active' }, { show: (r) => str(r, 'status') !== 'active', message: 'The account is now active.' }),
    patchAction('profiles', 'Deactivate', { status: 'suspended' }, { show: (r) => str(r, 'status') === 'active', confirm: 'Deactivate this account? The student will lose access to all learning content until it is reactivated.', tone: 'danger', message: 'The account was deactivated.' }),
  ],
};

export const applicationsConfig: ResourceConfig = {
  title: 'Applications',
  subtitle: 'New registrations wait here. Approving an application activates the student account.',
  noun: 'application',
  table: 'student_applications',
  columns: [
    { key: 'full_name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'experience_level', label: 'Experience', format: 'badge' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'created_at', label: 'Applied', format: 'date' },
  ],
  fields: [],
  searchColumns: ['full_name', 'email', 'phone'],
  filters: [{ name: 'status', label: 'Status', options: opts('pending', 'approved', 'rejected') }],
  allowCreate: false,
  csvName: 'applications',
  rowActions: [
    {
      label: 'Approve',
      show: (r) => str(r, 'status') === 'pending',
      run: async (r) => {
        await rpc('kfx_review_application', { p_id: str(r, 'id'), p_decision: 'approved' });
        return 'Application approved. The student account is now active.';
      },
    },
    {
      label: 'Reject',
      tone: 'danger',
      show: (r) => str(r, 'status') === 'pending',
      confirm: 'Reject this application? The student will be told their application was not approved.',
      run: async (r) => {
        await rpc('kfx_review_application', { p_id: str(r, 'id'), p_decision: 'rejected' });
        return 'Application rejected.';
      },
    },
  ],
};

export const communityMembersConfig: ResourceConfig = {
  title: 'Community members',
  subtitle: 'Registered students and whether they can reach community resources.',
  noun: 'member',
  table: 'profiles',
  select: 'id,full_name,email,status,community_access,created_at,user_roles!inner(role)',
  baseFilters: STUDENT_ONLY,
  columns: [
    { key: 'full_name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'status', label: 'Account', format: 'badge' },
    { key: 'community_access', label: 'Community access', format: 'bool' },
  ],
  fields: [],
  searchColumns: ['full_name', 'email'],
  filters: [{ name: 'community_access', label: 'Community access', options: YES_NO }],
  allowCreate: false,
  csvName: 'community-members',
  rowActions: [
    patchAction('profiles', 'Grant access', { community_access: true }, { show: (r) => !bool(r, 'community_access'), message: 'Community access granted.' }),
    patchAction('profiles', 'Revoke access', { community_access: false }, { show: (r) => bool(r, 'community_access'), confirm: 'Remove this student from community resources?', tone: 'danger', message: 'Community access revoked.' }),
  ],
};

// ---- courses and learning --------------------------------------------------------------------
const courseFields: FieldDef[] = [
  { name: 'title', label: 'Course title', type: 'text', required: true },
  { name: 'slug', label: 'URL name', type: 'text', hint: 'Leave empty to create it from the title.' },
  { name: 'category_id', label: 'Category', type: 'relation', relation: categoryRel },
  { name: 'level', label: 'Level', type: 'select', required: true, options: opts('beginner', 'intermediate', 'advanced'), defaultValue: 'beginner' },
  { name: 'summary', label: 'Short summary', type: 'text', wide: true },
  { name: 'description', label: 'Description', type: 'textarea' },
  { name: 'thumbnail_url', label: 'Thumbnail image', type: 'file', file: { bucket: 'course-thumbnails', isPublic: true, folder: 'courses', accept: 'image/jpeg,image/png,image/webp' } },
  { name: 'instructor_id', label: 'Instructor', type: 'relation', relation: staffRel },
  { name: 'instructor_name', label: 'Instructor name (shown to students)', type: 'text' },
  { name: 'status', label: 'Status', type: 'select', required: true, options: opts('draft', 'published', 'archived'), defaultValue: 'draft' },
  { name: 'open_enrolment', label: 'Enrolment', type: 'checkbox', hint: 'Students can enrol themselves' },
  { name: 'featured', label: 'Featured', type: 'checkbox', hint: 'Mark as a featured course' },
];

export const coursesConfig: ResourceConfig = {
  title: 'Courses',
  subtitle: 'Create, publish and archive courses. Add modules and lessons from the Learning menu.',
  noun: 'course',
  table: 'courses',
  select: '*,category:course_categories(name)',
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'category.name', label: 'Category' },
    { key: 'level', label: 'Level', format: 'badge' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'open_enrolment', label: 'Self-enrol', format: 'bool' },
    { key: 'created_at', label: 'Created', format: 'date' },
  ],
  fields: courseFields,
  searchColumns: ['title', 'summary'],
  filters: [
    { name: 'status', label: 'Status', options: opts('draft', 'published', 'archived') },
    { name: 'level', label: 'Level', options: opts('beginner', 'intermediate', 'advanced') },
  ],
  csvName: 'courses',
  allowDelete: true,
  rowActions: statusFlow('courses', 'course'),
  beforeSave: (v) => ({ ...v, slug: str(v, 'slug') || slugify(str(v, 'title')) }),
};

export const categoriesConfig: ResourceConfig = {
  title: 'Course categories',
  noun: 'category',
  table: 'course_categories',
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'slug', label: 'URL name' },
    { key: 'sort_order', label: 'Order' },
  ],
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'slug', label: 'URL name', type: 'text', hint: 'Leave empty to create it from the name.' },
    { name: 'sort_order', label: 'Display order', type: 'number', defaultValue: 0 },
  ],
  searchColumns: ['name'],
  order: { column: 'sort_order', ascending: true },
  allowDelete: true,
  beforeSave: (v) => ({ ...v, slug: str(v, 'slug') || slugify(str(v, 'name')) }),
};

export const modulesConfig: ResourceConfig = {
  title: 'Learning modules',
  subtitle: 'Modules group the lessons of a course.',
  noun: 'module',
  table: 'course_modules',
  select: '*,course:courses(title)',
  columns: [
    { key: 'title', label: 'Module' },
    { key: 'course.title', label: 'Course' },
    { key: 'sort_order', label: 'Order' },
    { key: 'is_visible', label: 'Visible', format: 'bool' },
  ],
  fields: [
    { name: 'course_id', label: 'Course', type: 'relation', required: true, relation: courseRel, editLocked: true },
    { name: 'title', label: 'Module title', type: 'text', required: true },
    { name: 'summary', label: 'Summary', type: 'textarea' },
    { name: 'sort_order', label: 'Display order', type: 'number', defaultValue: 0 },
    { name: 'is_visible', label: 'Visibility', type: 'checkbox', hint: 'Visible to enrolled students', defaultValue: true },
  ],
  searchColumns: ['title'],
  order: { column: 'created_at', ascending: false },
  allowDelete: true,
  csvName: 'modules',
};

export const lessonsConfig: ResourceConfig = {
  title: 'Lessons',
  subtitle: 'Video lessons, written lessons and PDF lessons. Control visibility per lesson.',
  noun: 'lesson',
  table: 'lessons',
  select: '*,module:course_modules(title,course:courses(title))',
  columns: [
    { key: 'title', label: 'Lesson' },
    { key: 'module.title', label: 'Module' },
    { key: 'module.course.title', label: 'Course' },
    { key: 'kind', label: 'Type', format: 'badge' },
    { key: 'is_visible', label: 'Visible', format: 'bool' },
  ],
  fields: [
    { name: 'module_id', label: 'Module', type: 'relation', required: true, relation: moduleRel },
    { name: 'title', label: 'Lesson title', type: 'text', required: true },
    { name: 'kind', label: 'Lesson type', type: 'select', required: true, options: opts('video', 'text', 'pdf'), defaultValue: 'text' },
    { name: 'video_url', label: 'Video link (YouTube, Vimeo or .mp4)', type: 'url', hint: 'Used by video lessons.' },
    { name: 'content', label: 'Written lesson', type: 'textarea', hint: 'Plain text. Blank lines start a new paragraph.' },
    { name: 'file_path', label: 'PDF file', type: 'file', hint: 'Used by PDF lessons. Stored privately.', file: { bucket: 'learning-materials', isPublic: false, folder: 'lessons', accept: 'application/pdf' } },
    { name: 'duration_minutes', label: 'Duration (minutes)', type: 'number', min: 0 },
    { name: 'sort_order', label: 'Display order', type: 'number', defaultValue: 0 },
    { name: 'is_visible', label: 'Visibility', type: 'checkbox', hint: 'Visible to enrolled students', defaultValue: true },
  ],
  searchColumns: ['title'],
  filters: [
    { name: 'kind', label: 'Type', options: opts('video', 'text', 'pdf') },
    { name: 'is_visible', label: 'Visible', options: YES_NO },
  ],
  allowDelete: true,
  csvName: 'lessons',
  rowActions: [
    patchAction('lessons', 'Show', { is_visible: true }, { show: (r) => !bool(r, 'is_visible'), message: 'The lesson is now visible.' }),
    patchAction('lessons', 'Hide', { is_visible: false }, { show: (r) => bool(r, 'is_visible'), message: 'The lesson is now hidden.' }),
  ],
};

export const resourcesConfig: ResourceConfig = {
  title: 'Learning materials',
  subtitle: 'Downloads and links attached to lessons. Files are stored privately and only enrolled students can open them.',
  noun: 'material',
  table: 'lesson_resources',
  select: '*,lesson:lessons(title,course:courses(title))',
  columns: [
    { key: 'title', label: 'Material' },
    { key: 'lesson.title', label: 'Lesson' },
    { key: 'lesson.course.title', label: 'Course' },
    { key: 'created_at', label: 'Added', format: 'date' },
  ],
  fields: [
    { name: 'lesson_id', label: 'Lesson', type: 'relation', required: true, relation: lessonRel, editLocked: true },
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'file_path', label: 'File (PDF, image, ZIP, MP4)', type: 'file', file: { bucket: 'learning-materials', isPublic: false, folder: 'materials', accept: 'application/pdf,image/*,video/mp4,application/zip,text/plain' } },
    { name: 'external_url', label: 'Or an external link', type: 'url' },
  ],
  searchColumns: ['title'],
  allowDelete: true,
};

export const pathsConfig: ResourceConfig = {
  title: 'Learning paths',
  subtitle: 'A learning path is an ordered series of courses.',
  noun: 'learning path',
  table: 'learning_paths',
  columns: [
    { key: 'title', label: 'Path' },
    { key: 'description', label: 'Description' },
    { key: 'is_published', label: 'Published', format: 'bool' },
  ],
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'is_published', label: 'Publish', type: 'checkbox', hint: 'Visible to students' },
  ],
  searchColumns: ['title'],
  allowDelete: true,
  rowActions: publishFlag('learning_paths', 'learning path'),
};

export const pathCoursesConfig: ResourceConfig = {
  title: 'Path courses',
  subtitle: 'Choose which courses belong to each learning path, in order.',
  noun: 'path course',
  table: 'learning_path_courses',
  select: '*,path:learning_paths(title),course:courses(title)',
  columns: [
    { key: 'path.title', label: 'Path' },
    { key: 'course.title', label: 'Course' },
    { key: 'sort_order', label: 'Order' },
  ],
  fields: [
    { name: 'path_id', label: 'Learning path', type: 'relation', required: true, relation: pathRel, editLocked: true },
    { name: 'course_id', label: 'Course', type: 'relation', required: true, relation: courseRel, editLocked: true },
    { name: 'sort_order', label: 'Order in path', type: 'number', defaultValue: 0 },
  ],
  searchColumns: [],
  order: { column: 'sort_order', ascending: true },
  allowDelete: true,
};

export const enrollmentsConfig: ResourceConfig = {
  title: 'Enrolments',
  subtitle: 'Assign students to courses. Completion is tracked automatically as students finish lessons.',
  noun: 'enrolment',
  table: 'enrollments',
  select: '*,student:profiles(full_name,email),course:courses(title)',
  order: { column: 'enrolled_at', ascending: false },
  columns: [
    { key: 'student.full_name', label: 'Student' },
    { key: 'student.email', label: 'Email' },
    { key: 'course.title', label: 'Course' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'enrolled_at', label: 'Enrolled', format: 'date' },
    { key: 'completed_at', label: 'Completed', format: 'date' },
  ],
  fields: [
    { name: 'user_id', label: 'Student', type: 'relation', required: true, relation: studentRel, editLocked: true },
    { name: 'course_id', label: 'Course', type: 'relation', required: true, relation: courseRel, editLocked: true },
    { name: 'status', label: 'Status', type: 'select', required: true, options: opts('active', 'completed', 'dropped'), defaultValue: 'active' },
  ],
  searchColumns: [],
  filters: [{ name: 'status', label: 'Status', options: opts('active', 'completed', 'dropped') }],
  allowDelete: true,
  csvName: 'enrolments',
};

// ---- mentorship ----------------------------------------------------------------------------
export const programmesConfig: ResourceConfig = {
  title: 'Mentorship programmes',
  noun: 'programme',
  table: 'mentorship_programmes',
  columns: [
    { key: 'title', label: 'Programme' },
    { key: 'mentor_name', label: 'Mentor' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'starts_on', label: 'Starts', format: 'date' },
    { key: 'capacity', label: 'Capacity' },
  ],
  fields: [
    { name: 'title', label: 'Programme title', type: 'text', required: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'mentor_id', label: 'Mentor', type: 'relation', relation: staffRel },
    { name: 'mentor_name', label: 'Mentor name (shown to students)', type: 'text' },
    { name: 'status', label: 'Status', type: 'select', required: true, options: opts('draft', 'open', 'active', 'closed'), defaultValue: 'draft' },
    { name: 'starts_on', label: 'Starts on', type: 'date' },
    { name: 'ends_on', label: 'Ends on', type: 'date' },
    { name: 'capacity', label: 'Capacity', type: 'number', min: 1 },
  ],
  searchColumns: ['title'],
  filters: [{ name: 'status', label: 'Status', options: opts('draft', 'open', 'active', 'closed') }],
  allowDelete: true,
  csvName: 'mentorship-programmes',
};

export const mentorshipApplicationsConfig: ResourceConfig = {
  title: 'Mentorship applications',
  subtitle: 'Approve students into a programme, or assign them directly.',
  noun: 'mentorship place',
  createLabel: 'Assign a student',
  table: 'mentorship_enrollments',
  select: '*,student:profiles(full_name,email),programme:mentorship_programmes(title)',
  columns: [
    { key: 'student.full_name', label: 'Student' },
    { key: 'programme.title', label: 'Programme' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'created_at', label: 'Applied', format: 'date' },
  ],
  fields: [
    { name: 'programme_id', label: 'Programme', type: 'relation', required: true, relation: programmeRel, editLocked: true },
    { name: 'user_id', label: 'Student', type: 'relation', required: true, relation: studentRel, editLocked: true },
    { name: 'status', label: 'Status', type: 'select', required: true, options: opts('pending', 'approved', 'rejected', 'completed'), defaultValue: 'approved' },
    { name: 'note', label: 'Note', type: 'textarea' },
  ],
  searchColumns: [],
  filters: [{ name: 'status', label: 'Status', options: opts('pending', 'approved', 'rejected', 'completed') }],
  allowDelete: true,
  csvName: 'mentorship-applications',
  rowActions: [
    patchAction('mentorship_enrollments', 'Approve', { status: 'approved' }, { show: (r) => str(r, 'status') === 'pending', message: 'The student was approved.' }),
    patchAction('mentorship_enrollments', 'Reject', { status: 'rejected' }, { show: (r) => str(r, 'status') === 'pending', confirm: 'Reject this mentorship application?', tone: 'danger', message: 'The application was rejected.' }),
  ],
};

export const sessionsConfig: ResourceConfig = {
  title: 'Mentorship sessions',
  subtitle: 'Publishing a session notifies the approved students of that programme.',
  noun: 'session',
  table: 'mentorship_sessions',
  select: '*,programme:mentorship_programmes(title)',
  order: { column: 'starts_at', ascending: false },
  columns: [
    { key: 'title', label: 'Session' },
    { key: 'programme.title', label: 'Programme' },
    { key: 'starts_at', label: 'Starts', format: 'datetime' },
    { key: 'duration_minutes', label: 'Minutes' },
    { key: 'is_published', label: 'Published', format: 'bool' },
  ],
  fields: [
    { name: 'programme_id', label: 'Programme', type: 'relation', required: true, relation: programmeRel },
    { name: 'title', label: 'Session title', type: 'text', required: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'starts_at', label: 'Starts at', type: 'datetime', required: true },
    { name: 'duration_minutes', label: 'Duration (minutes)', type: 'number', min: 1, defaultValue: 60 },
    { name: 'meeting_url', label: 'Meeting link', type: 'url' },
    { name: 'is_published', label: 'Publish', type: 'checkbox', hint: 'Show on the student schedule' },
  ],
  searchColumns: ['title'],
  allowDelete: true,
  csvName: 'sessions',
  rowActions: publishFlag('mentorship_sessions', 'session'),
};

export const attendanceConfig: ResourceConfig = {
  title: 'Attendance',
  subtitle: 'Record whether each student attended a session.',
  noun: 'attendance record',
  createLabel: 'Record attendance',
  table: 'session_attendance',
  select: '*,student:profiles(full_name),session:mentorship_sessions(title,starts_at)',
  columns: [
    { key: 'student.full_name', label: 'Student' },
    { key: 'session.title', label: 'Session' },
    { key: 'session.starts_at', label: 'Session date', format: 'datetime' },
    { key: 'attended', label: 'Attended', format: 'bool' },
  ],
  fields: [
    { name: 'session_id', label: 'Session', type: 'relation', required: true, relation: sessionRel, editLocked: true },
    { name: 'user_id', label: 'Student', type: 'relation', required: true, relation: studentRel, editLocked: true },
    { name: 'attended', label: 'Attendance', type: 'checkbox', hint: 'Attended the session' },
  ],
  searchColumns: [],
  filters: [{ name: 'attended', label: 'Attended', options: YES_NO }],
  allowDelete: true,
  csvName: 'attendance',
};

export const mentorshipResourcesConfig: ResourceConfig = {
  title: 'Mentorship resources',
  noun: 'resource',
  table: 'mentorship_resources',
  select: '*,programme:mentorship_programmes(title)',
  columns: [
    { key: 'title', label: 'Resource' },
    { key: 'programme.title', label: 'Programme' },
    { key: 'created_at', label: 'Added', format: 'date' },
  ],
  fields: [
    { name: 'programme_id', label: 'Programme', type: 'relation', required: true, relation: programmeRel, editLocked: true },
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'file_path', label: 'File', type: 'file', file: { bucket: 'learning-materials', isPublic: false, folder: 'mentorship', accept: 'application/pdf,image/*,video/mp4,application/zip,text/plain' } },
    { name: 'external_url', label: 'Or an external link', type: 'url' },
  ],
  searchColumns: ['title'],
  allowDelete: true,
};

// ---- signals, analysis, community ------------------------------------------------------------
export const signalsConfig: ResourceConfig = {
  title: 'Trading signals',
  subtitle: 'Educational trade ideas. Edits are recorded in the audit log, which keeps the publication history.',
  noun: 'signal',
  table: 'trading_signals',
  columns: [
    { key: 'instrument', label: 'Instrument' },
    { key: 'direction', label: 'Direction', format: 'badge' },
    { key: 'entry_price', label: 'Entry' },
    { key: 'stop_loss', label: 'Stop loss' },
    { key: 'take_profit_1', label: 'TP 1' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'is_published', label: 'Published', format: 'bool' },
    { key: 'archived', label: 'Archived', format: 'bool' },
  ],
  fields: [
    { name: 'instrument', label: 'Instrument (for example EURUSD)', type: 'text', required: true },
    { name: 'direction', label: 'Direction', type: 'select', required: true, options: opts('buy', 'sell') },
    { name: 'entry_price', label: 'Entry price', type: 'number', required: true, step: 0.00001, min: 0 },
    { name: 'stop_loss', label: 'Stop loss', type: 'number', step: 0.00001, min: 0, hint: 'Buy: below entry. Sell: above entry.' },
    { name: 'take_profit_1', label: 'Take profit 1', type: 'number', step: 0.00001, min: 0 },
    { name: 'take_profit_2', label: 'Take profit 2', type: 'number', step: 0.00001, min: 0 },
    { name: 'take_profit_3', label: 'Take profit 3', type: 'number', step: 0.00001, min: 0 },
    { name: 'status', label: 'Signal status', type: 'select', required: true, options: opts('open', 'hit_tp', 'hit_sl', 'closed', 'cancelled'), defaultValue: 'open' },
    { name: 'audience', label: 'Who can see it', type: 'select', required: true, options: [{ value: 'students', label: 'All active students' }, { value: 'mentorship', label: 'Mentorship students only' }], defaultValue: 'students' },
    { name: 'analysis_note', label: 'Educational reasoning', type: 'textarea', hint: 'Explain the analysis. Never promise or imply guaranteed profit.' },
    { name: 'is_published', label: 'Publish', type: 'checkbox', hint: 'Visible to students and sends a notification' },
  ],
  searchColumns: ['instrument'],
  filters: [
    { name: 'status', label: 'Status', options: opts('open', 'hit_tp', 'hit_sl', 'closed', 'cancelled') },
    { name: 'direction', label: 'Direction', options: opts('buy', 'sell') },
    { name: 'archived', label: 'Archived', options: YES_NO },
  ],
  order: { column: 'created_at', ascending: false },
  csvName: 'signals',
  notice: <Disclaimer />,
  rowActions: [
    ...publishFlag('trading_signals', 'signal'),
    patchAction('trading_signals', 'Archive', { archived: true }, { show: (r) => !bool(r, 'archived'), confirm: 'Archive this signal? Students still see archived signals in their history.', message: 'The signal was archived.' }),
    patchAction('trading_signals', 'Restore', { archived: false }, { show: (r) => bool(r, 'archived'), message: 'The signal was restored.' }),
  ],
};

export const analysesConfig: ResourceConfig = {
  title: 'Market analysis',
  subtitle: 'Educational market reports and updates.',
  noun: 'analysis',
  table: 'market_analyses',
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'category', label: 'Category' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'featured', label: 'Featured', format: 'bool' },
    { key: 'published_at', label: 'Published', format: 'date' },
  ],
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'slug', label: 'URL name', type: 'text', hint: 'Leave empty to create it from the title.' },
    { name: 'category', label: 'Category', type: 'select', required: true, options: opts('Forex', 'Gold', 'Indices', 'Crypto', 'Education', 'Market update'), defaultValue: 'Forex' },
    { name: 'summary', label: 'Summary', type: 'text', wide: true },
    { name: 'body', label: 'Report', type: 'textarea', hint: 'Plain text. Blank lines start a new paragraph.' },
    { name: 'image_url', label: 'Chart or supporting image', type: 'file', file: { bucket: 'analysis-images', isPublic: true, folder: 'analysis', accept: 'image/jpeg,image/png,image/webp' } },
    { name: 'status', label: 'Status', type: 'select', required: true, options: opts('draft', 'published', 'archived'), defaultValue: 'draft' },
    { name: 'featured', label: 'Featured', type: 'checkbox', hint: 'Feature this market update' },
  ],
  searchColumns: ['title', 'summary'],
  filters: [
    { name: 'status', label: 'Status', options: opts('draft', 'published', 'archived') },
    { name: 'category', label: 'Category', options: opts('Forex', 'Gold', 'Indices', 'Crypto', 'Education', 'Market update') },
  ],
  csvName: 'market-analysis',
  allowDelete: true,
  rowActions: statusFlow('market_analyses', 'analysis'),
  beforeSave: (v) => ({ ...v, slug: str(v, 'slug') || `${slugify(str(v, 'title'))}-${Date.now().toString(36)}` }),
};

export const announcementsConfig: ResourceConfig = {
  title: 'Announcements',
  subtitle: 'Publishing an announcement also notifies every active student.',
  noun: 'announcement',
  table: 'announcements',
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'audience', label: 'Audience', format: 'badge' },
    { key: 'pinned', label: 'Pinned', format: 'bool' },
    { key: 'is_published', label: 'Published', format: 'bool' },
    { key: 'created_at', label: 'Created', format: 'date' },
  ],
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'body', label: 'Message', type: 'textarea', required: true },
    { name: 'audience', label: 'Audience', type: 'select', required: true, options: opts('all', 'students', 'staff'), defaultValue: 'students' },
    { name: 'pinned', label: 'Pin', type: 'checkbox', hint: 'Keep at the top' },
    { name: 'is_published', label: 'Publish', type: 'checkbox', hint: 'Visible now' },
  ],
  searchColumns: ['title', 'body'],
  allowDelete: true,
  csvName: 'announcements',
  rowActions: publishFlag('announcements', 'announcement'),
};

export const notificationsConfig: ResourceConfig = {
  title: 'Notifications sent',
  subtitle: 'History of notifications delivered to students.',
  noun: 'notification',
  table: 'notifications',
  select: '*,recipient:profiles(full_name)',
  columns: [
    { key: 'created_at', label: 'Sent', format: 'datetime' },
    { key: 'recipient.full_name', label: 'Student' },
    { key: 'title', label: 'Title' },
    { key: 'kind', label: 'Type', format: 'badge' },
    { key: 'read_at', label: 'Read', format: 'date' },
  ],
  fields: [],
  searchColumns: ['title'],
  filters: [{ name: 'kind', label: 'Type', options: opts('course', 'lesson', 'mentorship', 'announcement', 'signal', 'account') }],
  allowCreate: false,
  renderToolbar: (reload) => <SendNotification onDone={reload} />,
};

// ---- settings and audit ----------------------------------------------------------------------
export const rolesConfig: ResourceConfig = {
  title: 'User permissions',
  subtitle: 'Only the Super Administrator can grant or remove roles. Roles are checked by the database on every request.',
  noun: 'role',
  createLabel: 'Grant a role',
  table: 'user_roles',
  select: '*,member:profiles(full_name,email)',
  columns: [
    { key: 'member.full_name', label: 'User' },
    { key: 'member.email', label: 'Email' },
    { key: 'role', label: 'Role', format: 'badge' },
    { key: 'created_at', label: 'Granted', format: 'date' },
  ],
  fields: [
    { name: 'user_id', label: 'User', type: 'relation', required: true, relation: anyUserRel, editLocked: true },
    { name: 'role', label: 'Role', type: 'select', required: true, options: opts('super_admin', 'admin', 'instructor', 'mentor', 'support', 'student'), hint: 'Admin: everything except roles and system settings. Instructor: courses and analysis. Mentor: mentorship. Support: support and community.' },
  ],
  searchColumns: [],
  filters: [{ name: 'role', label: 'Role', options: opts('super_admin', 'admin', 'instructor', 'mentor', 'support', 'student') }],
  allowDelete: true,
  csvName: 'user-roles',
};

export const systemConfig: ResourceConfig = {
  title: 'System configuration',
  subtitle: 'Advanced key and value settings. Values must be valid JSON, for example "text", true or 25.',
  noun: 'setting',
  table: 'academy_settings',
  idColumn: 'key',
  baseFilters: [['area', 'eq', 'system']],
  order: { column: 'updated_at', ascending: false },
  columns: [
    { key: 'key', label: 'Setting' },
    { key: 'value', label: 'Value' },
    { key: 'updated_at', label: 'Updated', format: 'datetime' },
  ],
  fields: [
    { name: 'key', label: 'Setting name', type: 'text', required: true, editLocked: true, hint: 'Lowercase with underscores, for example registration_open.' },
    { name: 'value', label: 'Value (JSON)', type: 'json', required: true },
  ],
  searchColumns: ['key'],
  allowDelete: true,
  beforeSave: (v, mode) => (mode === 'create' ? { ...v, area: 'system', is_public: false } : v),
};

export const auditConfig: ResourceConfig = {
  title: 'Audit logs',
  subtitle: 'Who changed what, and when. Entries cannot be edited or deleted from the website.',
  noun: 'log entry',
  table: 'audit_logs',
  select: '*,actor:profiles(full_name)',
  columns: [
    { key: 'created_at', label: 'When', format: 'datetime' },
    { key: 'actor.full_name', label: 'Administrator' },
    { key: 'action', label: 'Action', format: 'badge' },
    { key: 'table_name', label: 'Area' },
    { key: 'record_id', label: 'Record' },
  ],
  fields: [],
  searchColumns: ['table_name', 'record_id'],
  filters: [{ name: 'action', label: 'Action', options: [...opts('INSERT', 'UPDATE', 'DELETE', 'SEND_NOTIFICATION')].map((o) => ({ value: o.value.toUpperCase(), label: titleCase(o.label) })) }],
  allowCreate: false,
  csvName: 'audit-log',
  pageSize: 30,
};

export const ticketsConfig: ResourceConfig = {
  title: 'Support requests',
  subtitle: 'Student enquiries. Open a request to read the conversation and reply.',
  noun: 'support request',
  table: 'support_tickets',
  select: '*,student:profiles!support_tickets_user_id_fkey(full_name,email)',
  order: { column: 'updated_at', ascending: false },
  columns: [
    { key: 'subject', label: 'Subject' },
    { key: 'student.full_name', label: 'Student' },
    { key: 'category', label: 'Category' },
    { key: 'priority', label: 'Priority', format: 'badge' },
    { key: 'status', label: 'Status', format: 'badge' },
    { key: 'updated_at', label: 'Updated', format: 'datetime' },
  ],
  fields: [],
  searchColumns: ['subject'],
  filters: [
    { name: 'status', label: 'Status', options: opts('open', 'in_progress', 'resolved', 'closed') },
    { name: 'priority', label: 'Priority', options: opts('low', 'normal', 'high') },
  ],
  allowCreate: false,
  csvName: 'support-requests',
  rowActions: [
    { label: 'Open', href: (r) => `/admin/support/${str(r, 'id')}` },
    patchAction('support_tickets', 'Resolve', { status: 'resolved' }, { show: (r) => ['open', 'in_progress'].includes(str(r, 'status')), message: 'Marked as resolved.' }),
  ],
};
