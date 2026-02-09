const express = require('express');
const app = express();
const cors = require('cors');
require('dotenv').config();

app.use(cors());
app.use(express.static('public'));
app.use(express.urlencoded({ extended: false })); // ✅ body parser
app.use(express.json());

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});

// ---- In-memory storage ----
let userCounter = 1;
const users = new Map(); // _id -> { _id, username }
const exercisesByUser = new Map(); // _id -> [{ description, duration, date: Date }]

function makeId() {
  // simple unique-ish id, fine for FCC tests
  return String(Date.now()) + String(userCounter++);
}

function toDateStringOrNow(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  // If invalid date string provided, fallback to now (FCC doesn't require invalid date handling here)
  return isNaN(d.getTime()) ? new Date() : d;
}

function exerciseToOutput(ex) {
  return {
    description: ex.description,
    duration: ex.duration,
    date: ex.date.toDateString()
  };
}

// ✅ POST /api/users  (form: username)
app.post('/api/users', (req, res) => {
  const username = (req.body.username || '').trim();
  const _id = makeId();

  const user = { username, _id };
  users.set(_id, user);
  exercisesByUser.set(_id, []);

  res.json(user);
});

// ✅ GET /api/users
app.get('/api/users', (req, res) => {
  res.json(Array.from(users.values()));
});

// ✅ POST /api/users/:_id/exercises
// form: description, duration, optional date (yyyy-mm-dd)
app.post('/api/users/:_id/exercises', (req, res) => {
  const _id = req.params._id;
  const user = users.get(_id);
  if (!user) return res.status(404).json({ error: 'unknown userId' });

  const description = (req.body.description || '').trim();
  const duration = Number(req.body.duration);
  const dateObj = toDateStringOrNow(req.body.date);

  const ex = { description, duration, date: dateObj };
  exercisesByUser.get(_id).push(ex);

  res.json({
    username: user.username,
    description: ex.description,
    duration: ex.duration,
    date: ex.date.toDateString(),
    _id: user._id
  });
});

// ✅ GET /api/users/:_id/logs?from&to&limit
app.get('/api/users/:_id/logs', (req, res) => {
  const _id = req.params._id;
  const user = users.get(_id);
  if (!user) return res.status(404).json({ error: 'unknown userId' });

  let logs = (exercisesByUser.get(_id) || []).slice();

  const { from, to, limit } = req.query;

  if (from) {
    const fromDate = new Date(from);
    if (!isNaN(fromDate.getTime())) {
      logs = logs.filter(ex => ex.date >= fromDate);
    }
  }

  if (to) {
    const toDate = new Date(to);
    if (!isNaN(toDate.getTime())) {
      logs = logs.filter(ex => ex.date <= toDate);
    }
  }

  if (limit) {
    const lim = parseInt(limit, 10);
    if (!isNaN(lim)) logs = logs.slice(0, lim);
  }

  res.json({
    username: user.username,
    count: logs.length,
    _id: user._id,
    log: logs.map(exerciseToOutput)
  });
});

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port);
});
