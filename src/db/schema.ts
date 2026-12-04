import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  role: text('role').notNull().default('student'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const adminCredentials = pgTable('admin_credentials', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  salt: text('salt').notNull(),
  passwordHash: text('password_hash').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const adminSessions = pgTable('admin_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  username: text('username').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const storedFiles = pgTable('stored_files', {
  id: serial('id').primaryKey(),
  filename: text('filename').notNull().unique(),
  originalName: text('original_name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  contentBase64: text('content_base64').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notices = pgTable('notices', {
  id: serial('id').primaryKey(),
  type: text('type').notNull().default('info'),
  pinned: boolean('pinned').notNull().default(false),
  cat: text('cat').notNull().default('সাধারণ'),
  date: text('date').notNull(),
  title: text('title').notNull().default(''),
  text: text('text').notNull(),
  link: text('link'),
  until: text('until'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const routineConfig = pgTable('routine_config', {
  id: integer('id').primaryKey().default(1),
  title: text('title').notNull(),
  period: text('period').notNull().default(''),
  note: text('note').notNull().default(''),
  slotsJson: jsonb('slots_json').$type<Array<[number, string, string, string, 'T' | 'L']>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const libraryItems = pgTable('library_items', {
  id: text('id').primaryKey(),
  course: text('course').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  by: text('by').notNull().default(''),
  url: text('url').notNull(),
  date: text('date').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const questionPapers = pgTable('question_papers', {
  id: text('id').primaryKey(),
  courseCode: text('course_code').notNull(),
  courseId: text('course_id').notNull(),
  year: integer('year').notNull().default(0),
  examType: text('exam_type').notNull().default('F'),
  label: text('label').notNull().default(''),
  totalMarks: integer('total_marks').notNull().default(0),
  note: text('note').notNull().default(''),
  questionsJson: jsonb('questions_json').$type<string[]>().notNull(),
  answersJson: jsonb('answers_json').$type<string[]>().notNull(),
  attachmentUrl: text('attachment_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const galleryPhotos = pgTable('gallery_photos', {
  id: text('id').primaryKey(),
  url: text('url').notNull(),
  width: integer('width').notNull().default(1200),
  height: integer('height').notNull().default(900),
  category: text('category').notNull(),
  caption: text('caption').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const virtualLabs = pgTable('virtual_labs', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  courseCode: text('course_code').notNull().default(''),
  summary: text('summary').notNull(),
  protocol: text('protocol').notNull().default(''),
  objectivesJson: jsonb('objectives_json').$type<string[]>().notNull(),
  materialsJson: jsonb('materials_json').$type<string[]>().notNull(),
  attachmentUrl: text('attachment_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityLinks = pgTable('community_links', {
  id: text('id').primaryKey(),
  section: text('section').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  url: text('url').notNull().default(''),
  buttonLabel: text('button_label').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const batchFundConfig = pgTable('batch_fund_config', {
  id: integer('id').primaryKey().default(1),
  fundTitle: text('fund_title').notNull().default('GEB 22nd Batch Fund'),
  semesterLabel: text('semester_label').notNull().default('2025–2026 · 1st Year 2nd Semester'),
  totalBatchTarget: integer('total_batch_target').notNull().default(0),
  targetPerStudent: integer('target_per_student').notNull().default(0),
  bkashNumber: text('bkash_number').notNull().default('01585530833'),
  bkashType: text('bkash_type').notNull().default('Personal'),
  bkashQrUrl: text('bkash_qr_url').notNull().default(''),
  nagadNumber: text('nagad_number').notNull().default('01585530833'),
  nagadType: text('nagad_type').notNull().default('Personal'),
  nagadQrUrl: text('nagad_qr_url').notNull().default(''),
  paymentNote: text('payment_note').notNull().default('টাকা পাঠানোর সময় রেফারেন্সে আপনার নাম ও রেজিস্ট্রেশন নম্বর লিখুন।'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const batchFundContributions = pgTable('batch_fund_contributions', {
  id: text('id').primaryKey(),
  regNo: text('reg_no').notNull(),
  studentName: text('student_name').notNull(),
  amount: integer('amount').notNull(),
  method: text('method').notNull().default('bKash'),
  trxId: text('trx_id').notNull().default(''),
  paidDate: text('paid_date').notNull(),
  note: text('note').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const batchFundExpenses = pgTable('batch_fund_expenses', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull().default('একাডেমিক ও ল্যাব'),
  amount: integer('amount').notNull(),
  spentDate: text('spent_date').notNull(),
  spentBy: text('spent_by').notNull().default(''),
  note: text('note').notNull().default(''),
  receiptUrl: text('receipt_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communitySubmissions = pgTable('community_submissions', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(), // 'feedback' | 'lost_found' | 'notes'
  senderName: text('sender_name').notNull().default(''),
  regNo: text('reg_no').notNull().default(''),
  mobile: text('mobile').notNull().default(''),
  title: text('title').notNull().default(''),
  course: text('course').notNull().default(''),
  location: text('location').notNull().default(''),
  eventDate: text('event_date').notNull().default(''),
  message: text('message').notNull(),
  attachmentUrl: text('attachment_url'),
  status: text('status').notNull().default('pending'), // 'pending' | 'resolved'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const busCheckins = pgTable('bus_checkins', {
  id: text('id').primaryKey(),
  tripId: text('trip_id').notNull(),
  stopKey: text('stop_key').notNull(),
  crowdLevel: text('crowd_level').notNull().default('seats'), // 'seats' | 'standing' | 'full'
  statusNote: text('status_note').notNull().default('ontime'), // 'ontime' | 'delay5' | 'delay10'
  reporterName: text('reporter_name').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const busLostFound = pgTable('bus_lost_found', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull().default('lost'), // 'lost' | 'found'
  busNumber: text('bus_number').notNull().default(''),
  tripTime: text('trip_time').notNull().default(''),
  itemTitle: text('item_title').notNull(),
  details: text('details').notNull().default(''),
  contactInfo: text('contact_info').notNull().default(''),
  resolved: boolean('resolved').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const busOntimeVotes = pgTable('bus_ontime_votes', {
  id: text('id').primaryKey(),
  tripId: text('trip_id').notNull(),
  isOnTime: boolean('is_on_time').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const busNoticeConfig = pgTable('bus_notice_config', {
  id: integer('id').primaryKey().default(1),
  active: boolean('active').notNull().default(false),
  mode: text('mode').notNull().default('normal'), // 'normal' | 'holiday' | 'exam' | 'emergency'
  bannerTitle: text('banner_title').notNull().default(''),
  bannerText: text('banner_text').notNull().default(''),
  specialTripNote: text('special_trip_note').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
