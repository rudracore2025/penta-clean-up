const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { randomUUID } = require('crypto');

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 5000);
const defaultAdminEmail = 'admin@example.com';
const defaultAdminPassword = 'admin123';
const adminEmail = process.env.ADMIN_EMAIL || defaultAdminEmail;
const adminPassword = process.env.ADMIN_PASSWORD || defaultAdminPassword;
const sessions = new Map();

app.use(cors());
app.use(express.json());

function toClient(doc) {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return { id: String(_id), ...rest };
}

function parseId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return new mongoose.Types.ObjectId(id);
}

function readToken(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  return auth.slice('Bearer '.length).trim();
}

function requireAuth(req, res, next) {
  const token = readToken(req);
  if (!token || !sessions.has(token)) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  req.user = sessions.get(token);
  return next();
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// Auth
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const isConfiguredAdmin = email === adminEmail && password === adminPassword;
  const isDefaultAdmin = email === defaultAdminEmail && password === defaultAdminPassword;
  if (!isConfiguredAdmin && !isDefaultAdmin) {
    return res.status(401).json({ message: 'Invalid login credentials' });
  }
  const token = randomUUID();
  const userEmail = isConfiguredAdmin ? adminEmail : defaultAdminEmail;
  const user = { id: 'admin', email: userEmail, name: 'Admin' };
  sessions.set(token, user);
  return res.json({ token, user });
});

app.get('/api/auth/session', requireAuth, (req, res) => {
  res.json(req.user);
});

app.post('/api/auth/logout', (req, res) => {
  const token = readToken(req);
  if (token) sessions.delete(token);
  res.status(204).end();
});

// Posts
app.get('/api/posts', async (req, res) => {
  const query = {};
  if (req.query.status) query.status = req.query.status;
  if (req.query.category) query.category = req.query.category;
  const docs = await mongoose.connection.db.collection('posts').find(query).sort({ date: -1 }).toArray();
  res.json(docs.map(toClient));
});

app.get('/api/posts/:id', async (req, res) => {
  const oid = parseId(req.params.id);
  if (!oid) return res.status(400).json({ message: 'Invalid id' });
  const doc = await mongoose.connection.db.collection('posts').findOne({ _id: oid });
  if (!doc) return res.status(404).json({ message: 'Post not found' });
  res.json(toClient(doc));
});

app.patch('/api/posts/:id/views', async (req, res) => {
  const oid = parseId(req.params.id);
  if (!oid) return res.status(400).json({ message: 'Invalid id' });
  await mongoose.connection.db.collection('posts').updateOne({ _id: oid }, { $inc: { views: 1 } });
  res.status(204).end();
});

app.post('/api/posts', requireAuth, async (req, res) => {
  const payload = { ...req.body, views: req.body?.views || 0, date: req.body?.date || new Date().toISOString() };
  const result = await mongoose.connection.db.collection('posts').insertOne(payload);
  const doc = await mongoose.connection.db.collection('posts').findOne({ _id: result.insertedId });
  res.status(201).json(toClient(doc));
});

app.put('/api/posts/:id', requireAuth, async (req, res) => {
  const oid = parseId(req.params.id);
  if (!oid) return res.status(400).json({ message: 'Invalid id' });
  await mongoose.connection.db.collection('posts').updateOne({ _id: oid }, { $set: req.body || {} });
  const doc = await mongoose.connection.db.collection('posts').findOne({ _id: oid });
  if (!doc) return res.status(404).json({ message: 'Post not found' });
  res.json(toClient(doc));
});

app.delete('/api/posts/:id', requireAuth, async (req, res) => {
  const oid = parseId(req.params.id);
  if (!oid) return res.status(400).json({ message: 'Invalid id' });
  await mongoose.connection.db.collection('posts').deleteOne({ _id: oid });
  res.status(204).end();
});

async function listByCollection(req, res, collectionName, sort = { date: -1 }) {
  const query = { ...req.query };
  const docs = await mongoose.connection.db.collection(collectionName).find(query).sort(sort).toArray();
  res.json(docs.map(toClient));
}

async function getById(req, res, collectionName, notFoundMessage) {
  const oid = parseId(req.params.id);
  if (!oid) return res.status(400).json({ message: 'Invalid id' });
  const doc = await mongoose.connection.db.collection(collectionName).findOne({ _id: oid });
  if (!doc) return res.status(404).json({ message: notFoundMessage });
  return res.json(toClient(doc));
}

async function createInCollection(req, res, collectionName) {
  const payload = req.body || {};
  const result = await mongoose.connection.db.collection(collectionName).insertOne(payload);
  const doc = await mongoose.connection.db.collection(collectionName).findOne({ _id: result.insertedId });
  res.status(201).json(toClient(doc));
}

async function updateInCollection(req, res, collectionName, notFoundMessage) {
  const oid = parseId(req.params.id);
  if (!oid) return res.status(400).json({ message: 'Invalid id' });
  await mongoose.connection.db.collection(collectionName).updateOne({ _id: oid }, { $set: req.body || {} });
  const doc = await mongoose.connection.db.collection(collectionName).findOne({ _id: oid });
  if (!doc) return res.status(404).json({ message: notFoundMessage });
  return res.json(toClient(doc));
}

async function deleteInCollection(req, res, collectionName) {
  const oid = parseId(req.params.id);
  if (!oid) return res.status(400).json({ message: 'Invalid id' });
  await mongoose.connection.db.collection(collectionName).deleteOne({ _id: oid });
  res.status(204).end();
}

// Results
app.get('/api/results', async (req, res) => listByCollection(req, res, 'results', { date: -1 }));
app.get('/api/results/:id', async (req, res) => getById(req, res, 'results', 'Result not found'));
app.post('/api/results', requireAuth, async (req, res) => createInCollection(req, res, 'results'));
app.put('/api/results/:id', requireAuth, async (req, res) => updateInCollection(req, res, 'results', 'Result not found'));
app.delete('/api/results/:id', requireAuth, async (req, res) => deleteInCollection(req, res, 'results'));

// Notes
app.get('/api/notes', async (req, res) => listByCollection(req, res, 'notes', { uploadDate: -1 }));
app.get('/api/notes/:id', async (req, res) => getById(req, res, 'notes', 'Note not found'));
app.post('/api/notes', requireAuth, async (req, res) => createInCollection(req, res, 'notes'));
app.put('/api/notes/:id', requireAuth, async (req, res) => updateInCollection(req, res, 'notes', 'Note not found'));
app.delete('/api/notes/:id', requireAuth, async (req, res) => deleteInCollection(req, res, 'notes'));

// Jobs
app.get('/api/jobs', async (req, res) => listByCollection(req, res, 'jobs', { posted_date: -1 }));
app.get('/api/jobs/:id', async (req, res) => getById(req, res, 'jobs', 'Job not found'));
app.post('/api/jobs', requireAuth, async (req, res) => createInCollection(req, res, 'jobs'));
app.put('/api/jobs/:id', requireAuth, async (req, res) => updateInCollection(req, res, 'jobs', 'Job not found'));
app.delete('/api/jobs/:id', requireAuth, async (req, res) => deleteInCollection(req, res, 'jobs'));

// Internships
app.get('/api/internships', async (req, res) => listByCollection(req, res, 'internships', { posted_date: -1 }));
app.get('/api/internships/:id', async (req, res) => getById(req, res, 'internships', 'Internship not found'));
app.post('/api/internships', requireAuth, async (req, res) => createInCollection(req, res, 'internships'));
app.put('/api/internships/:id', requireAuth, async (req, res) => updateInCollection(req, res, 'internships', 'Internship not found'));
app.delete('/api/internships/:id', requireAuth, async (req, res) => deleteInCollection(req, res, 'internships'));

// Questions
app.get('/api/questions', async (req, res) => listByCollection(req, res, 'questions', { created_at: -1 }));
app.get('/api/questions/:id', async (req, res) => getById(req, res, 'questions', 'Question not found'));
app.patch('/api/questions/:id/views', async (req, res) => {
  const oid = parseId(req.params.id);
  if (!oid) return res.status(400).json({ message: 'Invalid id' });
  await mongoose.connection.db.collection('questions').updateOne({ _id: oid }, { $inc: { views: 1 } });
  res.status(204).end();
});
app.post('/api/questions', requireAuth, async (req, res) => createInCollection(req, res, 'questions'));
app.put('/api/questions/:id', requireAuth, async (req, res) => updateInCollection(req, res, 'questions', 'Question not found'));
app.delete('/api/questions/:id', requireAuth, async (req, res) => deleteInCollection(req, res, 'questions'));

// YouTube videos
app.get('/api/youtube-videos', async (req, res) => listByCollection(req, res, 'youtube_videos', { uploadedDate: -1 }));
app.get('/api/youtube-videos/:id', async (req, res) => getById(req, res, 'youtube_videos', 'Video not found'));
app.post('/api/youtube-videos', requireAuth, async (req, res) => createInCollection(req, res, 'youtube_videos'));
app.put('/api/youtube-videos/:id', requireAuth, async (req, res) => updateInCollection(req, res, 'youtube_videos', 'Video not found'));
app.delete('/api/youtube-videos/:id', requireAuth, async (req, res) => deleteInCollection(req, res, 'youtube_videos'));

// Contact messages
app.get('/api/contact-messages', requireAuth, async (req, res) => listByCollection(req, res, 'contact_messages', { date: -1 }));
app.post('/api/contact-messages', async (req, res) => createInCollection(req, res, 'contact_messages'));
app.put('/api/contact-messages/:id/read', requireAuth, async (req, res) => {
  const oid = parseId(req.params.id);
  if (!oid) return res.status(400).json({ message: 'Invalid id' });
  await mongoose.connection.db.collection('contact_messages').updateOne({ _id: oid }, { $set: { status: 'read' } });
  res.status(204).end();
});
app.delete('/api/contact-messages/:id', requireAuth, async (req, res) => deleteInCollection(req, res, 'contact_messages'));

// Analytics
app.get('/api/analytics', requireAuth, async (_req, res) => {
  const posts = await mongoose.connection.db.collection('posts').find({}).toArray();
  const messages = await mongoose.connection.db.collection('contact_messages').find({ status: 'unread' }).toArray();
  const totalPosts = posts.length;
  const publishedPosts = posts.filter((p) => p.status === 'published').length;
  const totalViews = posts.reduce((sum, p) => sum + (p.views || 0), 0);
  const unreadMessages = messages.length;
  const categories = {};
  for (const p of posts) {
    const key = p.category || 'Uncategorized';
    categories[key] = (categories[key] || 0) + 1;
  }
  res.json({ totalPosts, publishedPosts, totalViews, unreadMessages, categories });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

async function start() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is missing in .env');
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  app.listen(port, () => {
    console.log(`API server running on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
