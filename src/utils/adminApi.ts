import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
} from 'firebase/firestore';
import { firestore } from './firebase';

export interface AdminPost {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  status: 'draft' | 'published';
  attachments: { name: string; size: string; url?: string }[];
  youtube_links: string[];
  external_link?: string;
  timetable_link?: string;
  exam_dates?: { subject: string; date: string }[];
  date: string;
  views: number;
  author?: string;
  trending?: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  date: string;
  status: 'unread' | 'read';
  reply?: string;
  replied_at?: string;
}

export interface ExamResult {
  id: string;
  title: string;
  description?: string;
  exam_type: 'B.Tech' | 'M.Tech' | 'PharmD';
  semester: string;
  year: number;
  link: string;
  server1_link?: string;
  server2_link?: string;
  pdf_file?: string;
  status: 'Released' | 'Pending' | 'Updated';
  date: string;
  views: number;
  trending?: boolean;
}

export interface Note {
  id: string;
  title: string;
  subject: string;
  topic: string;
  file_url: string;
  file_size: number;
  file_type: 'PDF' | 'DOC' | 'PPT' | 'ZIP';
  thumbnail?: string;
  uploadDate: string;
  downloads: number;
}

export interface Question {
  id: string;
  title: string;
  subject: string;
  topic: string;
  content: string;
  image_url?: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  created_at: string;
  views?: number;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  company_logo?: string;
  companyLogo?: string;
  salary?: string;
  jobMode: 'Remote' | 'Hybrid' | 'Onsite';
  job_mode?: 'Remote' | 'Hybrid' | 'Onsite';
  location: string;
  description: string;
  apply_link: string;
  status: 'Active' | 'Closed';
  postedDate: string;
  posted_date?: string;
  applicants?: number;
}

export interface Internship {
  id: string;
  title: string;
  company: string;
  stipend?: string;
  duration: string;
  mode: 'Remote' | 'Hybrid' | 'Onsite';
  location: string;
  description: string;
  apply_link: string;
  status: 'Active' | 'Closed';
  posted_date: string;
  postedDate?: string;
  applicants?: number;
}

export interface YouTubeVideo {
  id: string;
  title: string;
  video_link: string;
  description?: string;
  thumbnail_url?: string;
  embed_link?: string;
  category: string;
  uploadedDate: string;
  views?: number;
}

export interface DashboardStats {
  totalPosts: number;
  publishedPosts: number;
  totalViews: number;
  unreadMessages: number;
  categories: Record<string, number>;
}

function normalizeDoc(collectionName: string, raw: Record<string, any>): Record<string, any> {
  const nowIso = new Date().toISOString();
  const data = { ...raw };

  switch (collectionName) {
    case 'posts':
      data.title = data.title || '';
      data.content = data.content || '';
      data.category = data.category || 'Exam Update';
      data.status = data.status || 'draft';
      data.tags = Array.isArray(data.tags) ? data.tags : [];
      data.attachments = Array.isArray(data.attachments) ? data.attachments : [];
      data.exam_dates = Array.isArray(data.exam_dates) ? data.exam_dates : [];
      data.youtube_links = Array.isArray(data.youtube_links) ? data.youtube_links : [];
      data.views = Number(data.views || 0);
      data.date = data.date || nowIso;
      break;
    case 'results':
      data.title = data.title || '';
      data.status = data.status || 'Pending';
      data.date = data.date || nowIso;
      data.exam_type = data.exam_type || '';
      data.semester = data.semester || '';
      data.views = Number(data.views || 0);
      break;
    case 'notes':
      data.title = data.title || '';
      data.subject = data.subject || '';
      data.topic = data.topic || '';
      data.file_type = data.file_type || '';
      data.file_size = Number(data.file_size || 0);
      data.uploadDate = data.uploadDate || nowIso;
      data.downloads = Number(data.downloads || 0);
      break;
    case 'questions':
      data.title = data.title || '';
      data.subject = data.subject || '';
      data.topic = data.topic || '';
      data.content = data.content || '';
      data.difficulty = data.difficulty || 'Medium';
      data.created_at = data.created_at || nowIso;
      data.views = Number(data.views || 0);
      break;
    case 'jobs':
      data.title = data.title || '';
      data.company = data.company || '';
      data.location = data.location || '';
      data.status = data.status || 'Active';
      data.posted_date = data.posted_date || nowIso;
      break;
    case 'internships':
      data.title = data.title || '';
      data.company = data.company || '';
      data.location = data.location || '';
      data.status = data.status || 'Active';
      data.posted_date = data.posted_date || nowIso;
      break;
    case 'youtube_videos':
      data.title = data.title || '';
      data.category = data.category || '';
      data.video_link = data.video_link || '';
      data.uploadedDate = data.uploadedDate || nowIso;
      data.views = Number(data.views || 0);
      break;
    case 'contact_messages':
      data.name = data.name || '';
      data.email = data.email || '';
      data.message = data.message || '';
      data.status = data.status || 'unread';
      data.date = data.date || nowIso;
      break;
    default:
      break;
  }

  return data;
}

function mapDocs<T>(collectionName: string, docsData: any[]): T[] {
  return docsData.map((d) => normalizeDoc(collectionName, { id: d.id, ...d.data() })) as T[];
}

function sortByDateDesc<T extends Record<string, any>>(items: T[], key: string): T[] {
  return items.sort((a, b) => new Date(b[key] || 0).getTime() - new Date(a[key] || 0).getTime());
}

async function getAllCollection<T>(collectionName: string): Promise<T[]> {
  const snapshot = await getDocs(collection(firestore, collectionName));
  return mapDocs<T>(collectionName, snapshot.docs);
}

async function getByIdCollection<T>(collectionName: string, id: string): Promise<T | null> {
  const snap = await getDoc(doc(firestore, collectionName, id));
  if (!snap.exists()) return null;
  return normalizeDoc(collectionName, { id: snap.id, ...snap.data() }) as T;
}

function normalizePayload(collectionName: string, payload: Record<string, any>, isCreate: boolean): Record<string, any> {
  const nowIso = new Date().toISOString();
  const base: Record<string, any> = { ...payload };

  if (isCreate && !base.created_at) base.created_at = nowIso;
  base.updated_at = nowIso;

  switch (collectionName) {
    case 'posts':
      if (!base.status) base.status = 'draft';
      if (!base.category) base.category = 'Exam Update';
      if (!Array.isArray(base.tags)) base.tags = [];
      if (!Array.isArray(base.attachments)) base.attachments = [];
      if (!Array.isArray(base.exam_dates)) base.exam_dates = [];
      if (!Array.isArray(base.youtube_links)) base.youtube_links = [];
      if (base.views === undefined) base.views = 0;
      if (!base.date) base.date = nowIso;
      if (base.trending === undefined) base.trending = false;
      break;
    case 'results':
      if (!base.status) base.status = 'Pending';
      if (base.views === undefined) base.views = 0;
      if (!base.date) base.date = nowIso;
      break;
    case 'notes':
      if (base.downloads === undefined) base.downloads = 0;
      if (!base.uploadDate) base.uploadDate = nowIso;
      break;
    case 'jobs':
      if (!base.status) base.status = 'Active';
      if (base.applicants === undefined) base.applicants = 0;
      if (!base.posted_date) base.posted_date = nowIso;
      break;
    case 'internships':
      if (!base.status) base.status = 'Active';
      if (base.applicants === undefined) base.applicants = 0;
      if (!base.posted_date) base.posted_date = nowIso;
      break;
    case 'questions':
      if (!base.difficulty) base.difficulty = 'Medium';
      if (base.views === undefined) base.views = 0;
      if (!base.created_at) base.created_at = nowIso;
      break;
    case 'youtube_videos':
      if (!base.category) base.category = 'Education';
      if (base.views === undefined) base.views = 0;
      if (!base.uploadedDate) base.uploadedDate = nowIso;
      break;
    case 'contact_messages':
      if (!base.status) base.status = 'unread';
      if (!base.date) base.date = nowIso;
      break;
    default:
      break;
  }

  return base;
}

async function createCollection<T>(collectionName: string, payload: Partial<T>): Promise<T> {
  const normalized = normalizePayload(collectionName, payload as Record<string, any>, true);
  const ref = await addDoc(collection(firestore, collectionName), normalized);
  const created = await getByIdCollection<T>(collectionName, ref.id);
  if (!created) throw new Error('Create failed');
  return created;
}

async function updateCollection<T>(collectionName: string, id: string, payload: Partial<T>): Promise<T> {
  const normalized = normalizePayload(collectionName, payload as Record<string, any>, false);
  await updateDoc(doc(firestore, collectionName, id), normalized as any);
  const updated = await getByIdCollection<T>(collectionName, id);
  if (!updated) throw new Error('Update failed');
  return updated;
}

async function deleteCollection(collectionName: string, id: string): Promise<void> {
  await deleteDoc(doc(firestore, collectionName, id));
}

export const adminPostsApi = {
  getAll: async (category?: string): Promise<AdminPost[]> => {
    const data = await getAllCollection<AdminPost>('posts');
    const filtered = category ? data.filter((p) => p.category === category) : data;
    return sortByDateDesc(filtered, 'date');
  },

  getById: async (id: string): Promise<AdminPost | null> => getByIdCollection<AdminPost>('posts', id),
  create: async (post: Partial<AdminPost>): Promise<AdminPost> => createCollection<AdminPost>('posts', post),
  update: async (id: string, post: Partial<AdminPost>): Promise<AdminPost> =>
    updateCollection<AdminPost>('posts', id, post),
  delete: async (id: string): Promise<void> => deleteCollection('posts', id),
};

export const adminMessagesApi = {
  getAll: async (): Promise<ContactMessage[]> => {
    const data = await getAllCollection<ContactMessage>('contact_messages');
    return sortByDateDesc(data, 'date');
  },

  markAsRead: async (id: string): Promise<void> => {
    await updateDoc(doc(firestore, 'contact_messages', id), { status: 'read' });
  },

  delete: async (id: string): Promise<void> => deleteCollection('contact_messages', id),
};

export const adminAnalyticsApi = {
  getStats: async (): Promise<DashboardStats> => {
    const [posts, messages] = await Promise.all([
      getAllCollection<AdminPost>('posts'),
      getAllCollection<ContactMessage>('contact_messages'),
    ]);

    const totalPosts = posts.length;
    const publishedPosts = posts.filter((p) => p.status === 'published').length;
    const totalViews = posts.reduce((sum, p) => sum + Number(p.views || 0), 0);
    const unreadMessages = messages.filter((m) => m.status === 'unread').length;

    const categories: Record<string, number> = {};
    posts.forEach((post) => {
      categories[post.category] = (categories[post.category] || 0) + 1;
    });

    return {
      totalPosts,
      publishedPosts,
      totalViews,
      unreadMessages,
      categories,
    };
  },
};

export const adminResultsApi = {
  getAll: async (): Promise<ExamResult[]> => sortByDateDesc(await getAllCollection<ExamResult>('results'), 'date'),
  getById: async (id: string): Promise<ExamResult | null> => getByIdCollection<ExamResult>('results', id),
  create: async (result: Partial<ExamResult>): Promise<ExamResult> =>
    createCollection<ExamResult>('results', result),
  update: async (id: string, result: Partial<ExamResult>): Promise<ExamResult> =>
    updateCollection<ExamResult>('results', id, result),
  delete: async (id: string): Promise<void> => deleteCollection('results', id),
};

export const adminNotesApi = {
  getAll: async (): Promise<Note[]> => sortByDateDesc(await getAllCollection<Note>('notes'), 'uploadDate'),
  getById: async (id: string): Promise<Note | null> => getByIdCollection<Note>('notes', id),
  create: async (note: Partial<Note>): Promise<Note> => createCollection<Note>('notes', note),
  update: async (id: string, note: Partial<Note>): Promise<Note> => updateCollection<Note>('notes', id, note),
  delete: async (id: string): Promise<void> => deleteCollection('notes', id),
};

export const adminQuestionsApi = {
  getAll: async (): Promise<Question[]> =>
    sortByDateDesc(await getAllCollection<Question>('questions'), 'created_at'),
  getById: async (id: string): Promise<Question | null> => getByIdCollection<Question>('questions', id),
  create: async (question: Partial<Question>): Promise<Question> =>
    createCollection<Question>('questions', question),
  update: async (id: string, question: Partial<Question>): Promise<Question> =>
    updateCollection<Question>('questions', id, question),
  delete: async (id: string): Promise<void> => deleteCollection('questions', id),
};

export const adminJobsApi = {
  getAll: async (): Promise<Job[]> => sortByDateDesc(await getAllCollection<Job>('jobs'), 'posted_date'),
  getById: async (id: string): Promise<Job | null> => getByIdCollection<Job>('jobs', id),
  create: async (job: Partial<Job>): Promise<Job> => createCollection<Job>('jobs', job),
  update: async (id: string, job: Partial<Job>): Promise<Job> => updateCollection<Job>('jobs', id, job),
  delete: async (id: string): Promise<void> => deleteCollection('jobs', id),
};

export const adminInternshipsApi = {
  getAll: async (): Promise<Internship[]> =>
    sortByDateDesc(await getAllCollection<Internship>('internships'), 'posted_date'),
  getById: async (id: string): Promise<Internship | null> => getByIdCollection<Internship>('internships', id),
  create: async (internship: Partial<Internship>): Promise<Internship> =>
    createCollection<Internship>('internships', internship),
  update: async (id: string, internship: Partial<Internship>): Promise<Internship> =>
    updateCollection<Internship>('internships', id, internship),
  delete: async (id: string): Promise<void> => deleteCollection('internships', id),
};

export const adminYouTubeApi = {
  getAll: async (): Promise<YouTubeVideo[]> =>
    sortByDateDesc(await getAllCollection<YouTubeVideo>('youtube_videos'), 'uploadedDate'),
  getById: async (id: string): Promise<YouTubeVideo | null> => getByIdCollection<YouTubeVideo>('youtube_videos', id),
  create: async (video: Partial<YouTubeVideo>): Promise<YouTubeVideo> =>
    createCollection<YouTubeVideo>('youtube_videos', video),
  update: async (id: string, video: Partial<YouTubeVideo>): Promise<YouTubeVideo> =>
    updateCollection<YouTubeVideo>('youtube_videos', id, video),
  delete: async (id: string): Promise<void> => deleteCollection('youtube_videos', id),
};
