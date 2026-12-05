const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const PORT = process.env.PORT || 3000;
const MONGO = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/idgenpro';
const SECRET = process.env.JWT_SECRET || 'change-this-secret-in-production';

const User = mongoose.model('User', new mongoose.Schema({
  key: String, role: String, identifier: String, name: String, pw: String
}, { timestamps: true }).index({ key: 1, role: 1, identifier: 1 }, { unique: true }));

const Card = mongoose.model('Card', new mongoose.Schema({
  ref: { type: String, unique: true }, type: String, data: Object,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true }));

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const auth = (req, res, next) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  try { req.user = jwt.verify(t, SECRET); next(); }
  catch { res.status(401).json({ error: 'Please log in again.' }); }
};

app.post('/api/register', async (req, res) => {
  try {
    const { key, role, id, name, pw } = req.body;
    if (!key || !role || !id || !name || !pw || pw.length < 4)
      return res.json({ error: 'Fill in all fields (password: 4+ characters).' });
    const identifier = String(id).trim().toLowerCase();
    if (await User.findOne({ key, role, identifier }))
      return res.json({ error: 'Account already exists. Please log in.' });
    await User.create({ key, role, identifier, name: String(name).trim(), pw: await bcrypt.hash(pw, 10) });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: 'Server error.' }); }
});

app.post('/api/login', async (req, res) => {
  try {
    const { key, role, id, pw } = req.body;
    const u = await User.findOne({ key, role, identifier: String(id || '').trim().toLowerCase() });
    if (!u) return res.json({ error: 'No account found for this ID. Register first.' });
    if (!(await bcrypt.compare(pw || '', u.pw))) return res.json({ error: 'Wrong password. Try again.' });
    const token = jwt.sign({ uid: u._id, key, role }, SECRET, { expiresIn: '8h' });
    res.json({ token, name: u.name });
  } catch (e) { res.status(500).json({ error: 'Server error.' }); }
});

app.post('/api/cards', auth, async (req, res) => {
  try {
    const cards = (req.body.cards || []).slice(0, 500).map(c => ({
      ref: String(c.ref), type: String(c.type), data: c.data, createdBy: req.user.uid
    }));
    await Card.insertMany(cards, { ordered: false }).catch(() => {});
    res.json({ saved: cards.length });
  } catch (e) { res.status(500).json({ error: 'Server error.' }); }
});

app.get('/api/cards', auth, async (req, res) => {
  res.json(await Card.find({ createdBy: req.user.uid }).sort({ createdAt: -1 }).limit(200));
});

// Public: used by verify.html. Returns only non-sensitive fields.
app.get('/api/verify/:ref', async (req, res) => {
  const c = await Card.findOne({ ref: req.params.ref.trim().toUpperCase() });
  if (!c) return res.json({ valid: false });
  const d = c.data || {};
  res.json({ valid: true, type: c.type, name: d.name, org: d.college || d.company || d.event || d.org,
    role: d.role || d.course || d.dept, issued: c.createdAt });
});

app.use(express.static(path.join(__dirname, '..')));

mongoose.connect(MONGO)
  .then(() => app.listen(PORT, () => console.log(`IDGen Pro running at http://localhost:${PORT}`)))
  .catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
