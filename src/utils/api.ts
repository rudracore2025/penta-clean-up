import { request } from './backend';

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

export const postsApi = {
  getAll: async (category?: string): Promise<Post[]> => {
    const params = new URLSearchParams({ status: 'published' });
    if (category) params.set('category', category);
    try {
      return await request<Post[]>(`/posts?${params.toString()}`);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      return [];
    }
  },

  getById: async (id: string): Promise<Post | null> => {
    try {
      const post = await request<Post>(`/posts/${id}`);
      try {
        await request<void>(`/posts/${id}/views`, { method: 'PATCH' });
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
    const params = new URLSearchParams();
    if (examFilter && examFilter !== 'All') {
      const parts = examFilter.split(' ');
      if (parts.length >= 2) {
        params.set('exam_type', parts[0]);
        const semester = parts.slice(1).join(' ');
        if (semester) params.set('semester', semester);
      }
    }

    try {
      const qs = params.toString();
      const data = await request<any[]>(`/results${qs ? `?${qs}` : ''}`);
      return data.map((result) => ({
        ...result,
        exam: `${result.exam_type} ${result.semester}`,
        pdfLink: result.link,
      }));
    } catch (error) {
      console.error('Failed to fetch results:', error);
      return [];
    }
  },
};

export const notesApi = {
  getAll: async (semesterFilter?: string): Promise<Note[]> => {
    const params = new URLSearchParams();
    if (semesterFilter && semesterFilter !== 'All') {
      params.set('semester', semesterFilter);
    }

    try {
      const qs = params.toString();
      const data = await request<any[]>(`/notes${qs ? `?${qs}` : ''}`);
      return data.map((note) => ({
        ...note,
        units: note.topic,
        semester: note.subject,
        fileSize: formatFileSize(note.file_size),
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
      const data = await request<any[]>('/jobs?status=Active');
      return data.map((job) => ({
        ...job,
        type: 'job' as const,
        position: job.title,
        applyLink: job.apply_link,
        postedTime: formatTimeAgo(job.posted_date),
        trending: false,
      }));
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
      return [];
    }
  },

  getInternships: async (): Promise<Job[]> => {
    try {
      const data = await request<any[]>('/internships?status=Active');
      return data.map((internship) => ({
        ...internship,
        type: 'internship' as const,
        position: internship.title,
        applyLink: internship.apply_link,
        postedTime: formatTimeAgo(internship.posted_date),
        trending: false,
      }));
    } catch (error) {
      console.error('Failed to fetch internships:', error);
      return [];
    }
  },
};

export const questionsApi = {
  getAll: async (subject?: string, difficulty?: string): Promise<Question[]> => {
    const params = new URLSearchParams();
    if (subject && subject !== 'All') params.set('subject', subject);
    if (difficulty && difficulty !== 'All') params.set('difficulty', difficulty);

    try {
      const qs = params.toString();
      return await request<Question[]>(`/questions${qs ? `?${qs}` : ''}`);
    } catch (error) {
      console.error('Failed to fetch questions:', error);
      return [];
    }
  },

  getById: async (id: string): Promise<Question | null> => {
    try {
      const question = await request<Question>(`/questions/${id}`);
      try {
        await request<void>(`/questions/${id}/views`, { method: 'PATCH' });
      } catch {
        // non-blocking
      }
      return question;
    } catch (error) {
      console.error('Failed to fetch question:', error);
      return null;
    }
  },
};

export const youtubeApi = {
  getAll: async (category?: string): Promise<YouTubeVideo[]> => {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.set('category', category);

    try {
      const qs = params.toString();
      return await request<YouTubeVideo[]>(`/youtube-videos${qs ? `?${qs}` : ''}`);
    } catch (error) {
      console.error('Failed to fetch videos:', error);
      return [];
    }
  },
};

export const contactApi = {
  send: async (message: ContactMessage): Promise<void> => {
    await request<void>('/contact-messages', {
      method: 'POST',
      body: {
        ...message,
        status: 'unread',
        date: new Date().toISOString(),
      },
    });
  },
};

export const analyticsApi = {
  get: async (): Promise<any> => {
    return request<any>('/analytics');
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
