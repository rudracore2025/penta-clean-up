import { request } from './backend';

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

export const adminPostsApi = {
  getAll: async (category?: string): Promise<AdminPost[]> => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    const qs = params.toString();
    return request<AdminPost[]>(`/posts${qs ? `?${qs}` : ''}`);
  },

  getById: async (id: string): Promise<AdminPost | null> => {
    return request<AdminPost>(`/posts/${id}`);
  },

  create: async (post: Partial<AdminPost>): Promise<AdminPost> => {
    return request<AdminPost>('/posts', { method: 'POST', body: post });
  },

  update: async (id: string, post: Partial<AdminPost>): Promise<AdminPost> => {
    return request<AdminPost>(`/posts/${id}`, { method: 'PUT', body: post });
  },

  delete: async (id: string): Promise<void> => {
    await request<void>(`/posts/${id}`, { method: 'DELETE' });
  },
};

export const adminMessagesApi = {
  getAll: async (): Promise<ContactMessage[]> => {
    return request<ContactMessage[]>('/contact-messages');
  },

  markAsRead: async (id: string): Promise<void> => {
    await request<void>(`/contact-messages/${id}/read`, { method: 'PUT' });
  },

  delete: async (id: string): Promise<void> => {
    await request<void>(`/contact-messages/${id}`, { method: 'DELETE' });
  },
};

export const adminAnalyticsApi = {
  getStats: async (): Promise<DashboardStats> => {
    return request<DashboardStats>('/analytics');
  },
};

export const adminResultsApi = {
  getAll: async (): Promise<ExamResult[]> => {
    return request<ExamResult[]>('/results');
  },

  getById: async (id: string): Promise<ExamResult | null> => {
    return request<ExamResult>(`/results/${id}`);
  },

  create: async (result: Partial<ExamResult>): Promise<ExamResult> => {
    return request<ExamResult>('/results', { method: 'POST', body: result });
  },

  update: async (id: string, result: Partial<ExamResult>): Promise<ExamResult> => {
    return request<ExamResult>(`/results/${id}`, { method: 'PUT', body: result });
  },

  delete: async (id: string): Promise<void> => {
    await request<void>(`/results/${id}`, { method: 'DELETE' });
  },
};

export const adminNotesApi = {
  getAll: async (): Promise<Note[]> => {
    return request<Note[]>('/notes');
  },

  getById: async (id: string): Promise<Note | null> => {
    return request<Note>(`/notes/${id}`);
  },

  create: async (note: Partial<Note>): Promise<Note> => {
    return request<Note>('/notes', { method: 'POST', body: note });
  },

  update: async (id: string, note: Partial<Note>): Promise<Note> => {
    return request<Note>(`/notes/${id}`, { method: 'PUT', body: note });
  },

  delete: async (id: string): Promise<void> => {
    await request<void>(`/notes/${id}`, { method: 'DELETE' });
  },
};

export const adminQuestionsApi = {
  getAll: async (): Promise<Question[]> => {
    return request<Question[]>('/questions');
  },

  getById: async (id: string): Promise<Question | null> => {
    return request<Question>(`/questions/${id}`);
  },

  create: async (question: Partial<Question>): Promise<Question> => {
    return request<Question>('/questions', { method: 'POST', body: question });
  },

  update: async (id: string, question: Partial<Question>): Promise<Question> => {
    return request<Question>(`/questions/${id}`, { method: 'PUT', body: question });
  },

  delete: async (id: string): Promise<void> => {
    await request<void>(`/questions/${id}`, { method: 'DELETE' });
  },
};

export const adminJobsApi = {
  getAll: async (): Promise<Job[]> => {
    return request<Job[]>('/jobs');
  },

  getById: async (id: string): Promise<Job | null> => {
    return request<Job>(`/jobs/${id}`);
  },

  create: async (job: Partial<Job>): Promise<Job> => {
    return request<Job>('/jobs', { method: 'POST', body: job });
  },

  update: async (id: string, job: Partial<Job>): Promise<Job> => {
    return request<Job>(`/jobs/${id}`, { method: 'PUT', body: job });
  },

  delete: async (id: string): Promise<void> => {
    await request<void>(`/jobs/${id}`, { method: 'DELETE' });
  },
};

export const adminInternshipsApi = {
  getAll: async (): Promise<Internship[]> => {
    return request<Internship[]>('/internships');
  },

  getById: async (id: string): Promise<Internship | null> => {
    return request<Internship>(`/internships/${id}`);
  },

  create: async (internship: Partial<Internship>): Promise<Internship> => {
    return request<Internship>('/internships', { method: 'POST', body: internship });
  },

  update: async (id: string, internship: Partial<Internship>): Promise<Internship> => {
    return request<Internship>(`/internships/${id}`, { method: 'PUT', body: internship });
  },

  delete: async (id: string): Promise<void> => {
    await request<void>(`/internships/${id}`, { method: 'DELETE' });
  },
};

export const adminYouTubeApi = {
  getAll: async (): Promise<YouTubeVideo[]> => {
    return request<YouTubeVideo[]>('/youtube-videos');
  },

  getById: async (id: string): Promise<YouTubeVideo | null> => {
    return request<YouTubeVideo>(`/youtube-videos/${id}`);
  },

  create: async (video: Partial<YouTubeVideo>): Promise<YouTubeVideo> => {
    return request<YouTubeVideo>('/youtube-videos', { method: 'POST', body: video });
  },

  update: async (id: string, video: Partial<YouTubeVideo>): Promise<YouTubeVideo> => {
    return request<YouTubeVideo>(`/youtube-videos/${id}`, { method: 'PUT', body: video });
  },

  delete: async (id: string): Promise<void> => {
    await request<void>(`/youtube-videos/${id}`, { method: 'DELETE' });
  },
};
