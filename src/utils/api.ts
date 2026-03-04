import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  updateDoc,
} from 'firebase/firestore';
import { firestore } from './firebase';

export interface Post {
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

export interface Result {
  id: string;
  title: string;
  description?: string;
  exam: string;
  exam_type: string;
  semester: string;
  year: number;
  date: string;
  status: string;
  link: string;
  server1_link?: string;
  server2_link?: string;
  pdf_file?: string;
  pdfLink: string;
  views: number;
  trending?: boolean;
}

export interface Note {
  id: string;
  title: string;
  subject: string;
  topic: string;
  units: string;
  semester: string;
  course?: string;
  year?: string;
  file_url: string;
  file_size: number;
  fileSize: string;
  file_type: string;
  downloads: number;
  uploadDate: string;
  upload_date?: string;
}

export interface Job {
  id: string;
  type: 'job' | 'internship';
  title: string;
  position: string;
  company: string;
  location: string;
  salary?: string;
  stipend?: string;
  duration?: string;
  jobMode?: string;
  mode?: string;
  postedTime: string;
  posted_date: string;
  apply_link: string;
  applyLink: string;
  description: string;
  status: string;
  trending: boolean;
}

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

export interface Question {
  id: string;
  title: string;
  subject: string;
  topic: string;
  content: string;
  image_url?: string;
  difficulty: string;
  created_at: string;
  views: number;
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
  views: number;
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
      data.exam_type = data.exam_type || '';
      data.semester = data.semester || '';
      data.exam = data.exam || `${data.exam_type} ${data.semester}`.trim();
      data.status = data.status || 'Pending';
      data.date = data.date || nowIso;
      data.views = Number(data.views || 0);
      data.link = data.link || '';
      data.pdfLink = data.pdfLink || data.link || '';
      break;
    case 'notes':
      data.title = data.title || '';
      data.subject = data.subject || '';
      data.topic = data.topic || '';
      data.file_type = data.file_type || '';
      data.file_size = Number(data.file_size || 0);
      data.downloads = Number(data.downloads || 0);
      data.uploadDate = data.uploadDate || data.upload_date || nowIso;
      data.fileSize = data.fileSize || formatFileSize(data.file_size);
      break;
    case 'jobs':
    case 'internships':
      data.title = data.title || '';
      data.company = data.company || '';
      data.location = data.location || '';
      data.status = data.status || 'Active';
      data.posted_date = data.posted_date || nowIso;
      data.apply_link = data.apply_link || '';
      break;
    case 'questions':
      data.title = data.title || '';
      data.subject = data.subject || '';
      data.topic = data.topic || '';
      data.content = data.content || '';
      data.difficulty = data.difficulty || 'Medium';
      data.views = Number(data.views || 0);
      data.created_at = data.created_at || nowIso;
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
  return docsData
    .map((d) => normalizeDoc(collectionName, { id: d.id, ...d.data() }))
    .filter(Boolean) as T[];
}

function sortByDateDesc<T extends Record<string, any>>(items: T[], key: string): T[] {
  return items.sort((a, b) => {
    const aTime = new Date(a[key] || 0).getTime();
    const bTime = new Date(b[key] || 0).getTime();
    return bTime - aTime;
  });
}

export const postsApi = {
  getAll: async (category?: string): Promise<Post[]> => {
    try {
      const snapshot = await getDocs(collection(firestore, 'posts'));
      let posts = mapDocs<Post>('posts', snapshot.docs).filter((p) => p.status === 'published');
      if (category) posts = posts.filter((p) => p.category === category);
      return sortByDateDesc(posts, 'date');
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      return [];
    }
  },

  getById: async (id: string): Promise<Post | null> => {
    try {
      const postRef = doc(firestore, 'posts', id);
      const postSnap = await getDoc(postRef);
      if (!postSnap.exists()) return null;
      const post = { id: postSnap.id, ...postSnap.data() } as Post;
      if (post.status !== 'published') return null;
      try {
        await updateDoc(postRef, { views: increment(1) });
      } catch {
        // non-blocking
      }
      return post;
    } catch (error) {
      console.error('Failed to fetch post:', error);
      return null;
    }
  },
};

export const resultsApi = {
  getAll: async (examFilter?: string): Promise<Result[]> => {
    try {
      const snapshot = await getDocs(collection(firestore, 'results'));
      let data = mapDocs<any>('results', snapshot.docs);

      if (examFilter && examFilter !== 'All') {
        const parts = examFilter.split(' ');
        if (parts.length >= 2) {
          const examType = parts[0];
          const semester = parts.slice(1).join(' ');
          data = data.filter((r) => {
            const typeOk = r.exam_type === examType;
            const semOk = semester ? String(r.semester || '').includes(semester) : true;
            return typeOk && semOk;
          });
        }
      }

      const mapped = data.map((result) => ({
        ...result,
        exam: `${result.exam_type} ${result.semester}`,
        pdfLink: result.link,
      }));
      return sortByDateDesc(mapped, 'date');
    } catch (error) {
      console.error('Failed to fetch results:', error);
      return [];
    }
  },
};

export const notesApi = {
  getAll: async (semesterFilter?: string): Promise<Note[]> => {
    try {
      const snapshot = await getDocs(collection(firestore, 'notes'));
      let data = mapDocs<any>('notes', snapshot.docs);

      if (semesterFilter && semesterFilter !== 'All') {
        data = data.filter((note) => String(note.subject || '').includes(semesterFilter));
      }

      return sortByDateDesc(data, 'uploadDate').map((note) => ({
        ...note,
        units: note.topic,
        semester: note.subject,
        fileSize: formatFileSize(Number(note.file_size || 0)),
        uploadDate: formatDate(note.uploadDate || note.upload_date),
      }));
    } catch (error) {
      console.error('Failed to fetch notes:', error);
      return [];
    }
  },
};

export const jobsApi = {
  getJobs: async (): Promise<Job[]> => {
    try {
      const snapshot = await getDocs(collection(firestore, 'jobs'));
      const data = mapDocs<any>('jobs', snapshot.docs)
        .filter((job) => job.status === 'Active')
        .map((job) => ({
          ...job,
          type: 'job' as const,
          position: job.title,
          applyLink: job.apply_link,
          postedTime: formatTimeAgo(job.posted_date),
          trending: false,
        }));
      return sortByDateDesc(data, 'posted_date');
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
      return [];
    }
  },

  getInternships: async (): Promise<Job[]> => {
    try {
      const snapshot = await getDocs(collection(firestore, 'internships'));
      const data = mapDocs<any>('internships', snapshot.docs)
        .filter((internship) => internship.status === 'Active')
        .map((internship) => ({
          ...internship,
          type: 'internship' as const,
          position: internship.title,
          applyLink: internship.apply_link,
          postedTime: formatTimeAgo(internship.posted_date),
          trending: false,
        }));
      return sortByDateDesc(data, 'posted_date');
    } catch (error) {
      console.error('Failed to fetch internships:', error);
      return [];
    }
  },
};

export const questionsApi = {
  getAll: async (subject?: string, difficulty?: string): Promise<Question[]> => {
    try {
      const snapshot = await getDocs(collection(firestore, 'questions'));
      let data = mapDocs<Question>('questions', snapshot.docs);
      if (subject && subject !== 'All') data = data.filter((q) => q.subject === subject);
      if (difficulty && difficulty !== 'All') data = data.filter((q) => q.difficulty === difficulty);
      return sortByDateDesc(data, 'created_at');
    } catch (error) {
      console.error('Failed to fetch questions:', error);
      return [];
    }
  },

  getById: async (id: string): Promise<Question | null> => {
    try {
      const questionRef = doc(firestore, 'questions', id);
      const snap = await getDoc(questionRef);
      if (!snap.exists()) return null;
      try {
        await updateDoc(questionRef, { views: increment(1) });
      } catch {
        // non-blocking
      }
      return { id: snap.id, ...snap.data() } as Question;
    } catch (error) {
      console.error('Failed to fetch question:', error);
      return null;
    }
  },
};

export const youtubeApi = {
  getAll: async (category?: string): Promise<YouTubeVideo[]> => {
    try {
      const snapshot = await getDocs(collection(firestore, 'youtube_videos'));
      let data = mapDocs<YouTubeVideo>('youtube_videos', snapshot.docs);
      if (category && category !== 'All') data = data.filter((v) => v.category === category);
      return sortByDateDesc(data, 'uploadedDate');
    } catch (error) {
      console.error('Failed to fetch videos:', error);
      return [];
    }
  },
};

export const contactApi = {
  send: async (message: ContactMessage): Promise<void> => {
    await addDoc(collection(firestore, 'contact_messages'), {
      ...message,
      status: 'unread',
      date: new Date().toISOString(),
    });
  },
};

export const analyticsApi = {
  get: async (): Promise<any> => {
    const [postsSnap, resultsSnap, notesSnap] = await Promise.all([
      getDocs(collection(firestore, 'posts')),
      getDocs(collection(firestore, 'results')),
      getDocs(collection(firestore, 'notes')),
    ]);

    const posts = mapDocs<any>('posts', postsSnap.docs);
    const results = mapDocs<any>('results', resultsSnap.docs);
    const notes = mapDocs<any>('notes', notesSnap.docs);

    const totalViews = [...posts, ...results].reduce((sum, item) => sum + Number(item.views || 0), 0);
    const totalDownloads = notes.reduce((sum, note) => sum + Number(note.downloads || 0), 0);

    return {
      totalViews,
      totalDownloads,
      totalPosts: posts.length,
      totalResults: results.length,
      totalNotes: notes.length,
    };
  },
};

function formatFileSize(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInDays === 0) return 'Today';
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return `${diffInDays} days ago`;
  if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
  if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} months ago`;
  return `${Math.floor(diffInDays / 365)} years ago`;
}
