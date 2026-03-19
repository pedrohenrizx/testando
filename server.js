const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db.js');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve static files from current directory
app.use(express.static(path.join(__dirname, 'public')));

// Send index.html for root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Authentication Routes
app.post('/api/auth/register', (req, res) => {
    const { name, email } = req.body;

    if (!name || !email) {
        return res.status(400).json({ error: 'Name and email are required' });
    }

    const insertUser = db.prepare(`INSERT INTO users (name, email) VALUES (?, ?)`);
    insertUser.run([name, email], function(err) {
        if (err) {
            // If user already exists
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(409).json({ error: 'Email already registered' });
            }
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ id: this.lastID, name, email, plan: 'basic' });
    });
});

app.post('/api/auth/login', (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ error: 'Email is required' });
    }

    db.get(`SELECT id, name, email, plan FROM users WHERE email = ?`, [email], (err, user) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    });
});

// Task Routes
app.get('/api/tasks/:userId', (req, res) => {
    const userId = req.params.userId;

    db.all(`SELECT * FROM tasks WHERE user_id = ? ORDER BY id DESC`, [userId], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

app.post('/api/tasks', (req, res) => {
    const { user_id, title, type } = req.body;

    if (!user_id || !title || !type) {
        return res.status(400).json({ error: 'user_id, title, and type are required' });
    }

    const insertTask = db.prepare(`INSERT INTO tasks (user_id, title, type) VALUES (?, ?, ?)`);
    insertTask.run([user_id, title, type], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ id: this.lastID, user_id, title, type, status: 'pending' });
    });
});

app.delete('/api/tasks/:id', (req, res) => {
    const id = req.params.id;

    db.run(`DELETE FROM tasks WHERE id = ?`, id, function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Task deleted', changes: this.changes });
    });
});

// Energy Log Routes
app.post('/api/energy', (req, res) => {
    const { user_id, level } = req.body;

    if (!user_id || level === undefined) {
        return res.status(400).json({ error: 'user_id and level are required' });
    }

    const insertLog = db.prepare(`INSERT INTO energy_logs (user_id, level) VALUES (?, ?)`);
    insertLog.run([user_id, level], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ id: this.lastID, user_id, level });
    });
});

// User Upgrade Routes
app.post('/api/user/upgrade', (req, res) => {
    const { userId } = req.body;

    if (!userId) {
        return res.status(400).json({ error: 'userId is required' });
    }

    db.run(`UPDATE users SET plan = 'pro' WHERE id = ?`, [userId], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
             return res.status(404).json({ error: 'User not found' });
        }
        res.json({ message: 'Plan upgraded to pro', changes: this.changes });
    });
});


// Start the server
if (require.main === module) {
    app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });
}

module.exports = app;
