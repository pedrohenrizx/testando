const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const session = require('express-session');
const path = require('path');

const app = express();
const port = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: 'super_secret_key_123',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // Set secure: true if using HTTPS
}));

// Initialize SQLite Database
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) {
        console.error('Error connecting to database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initializeDatabase();
    }
});

function initializeDatabase() {
    db.serialize(() => {
        // Create users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            accessCount INTEGER DEFAULT 0
        )`);

        // Create sales table
        db.run(`CREATE TABLE IF NOT EXISTS sales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            data TEXT NOT NULL,
            valor DECIMAL(10, 2) NOT NULL,
            quantidade INTEGER NOT NULL
        )`);

        // Check if sales data exists, if not, insert dummy data
        db.get('SELECT COUNT(*) as count FROM sales', (err, row) => {
            if (err) {
                console.error(err);
                return;
            }
            if (row.count === 0) {
                console.log('Inserting dummy sales data...');
                const stmt = db.prepare('INSERT INTO sales (data, valor, quantidade) VALUES (?, ?, ?)');
                const dummyData = [
                    ['2023-10-01', 150.50, 2],
                    ['2023-10-02', 200.00, 3],
                    ['2023-10-03', 120.25, 1],
                    ['2023-10-04', 300.00, 5],
                    ['2023-10-05', 250.75, 4]
                ];
                dummyData.forEach(data => stmt.run(data));
                stmt.finalize();
            }
        });
    });
}


// Middleware to check if user is authenticated
function requireAuth(req, res, next) {
    if (req.session && req.session.userId) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized. Please login.' });
    }
}

// Authentication API Endpoints

app.post('/api/register', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
    }

    // In a real application, you MUST hash the password using bcrypt or argon2.
    // We are storing plaintext here for simplicity per requirements, but it's not secure.
    db.run('INSERT INTO users (username, password, accessCount) VALUES (?, ?, 1)', [username, password], function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(409).json({ error: 'Username already exists.' });
            }
            return res.status(500).json({ error: 'Database error.' });
        }

        req.session.userId = this.lastID;
        req.session.username = username;
        // Initialize user activity session data
        req.session.loginTime = Date.now();
        req.session.accessCount = 1;

        res.status(201).json({ message: 'User registered successfully.' });
    });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
    }

    db.get('SELECT * FROM users WHERE username = ? AND password = ?', [username, password], (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Database error.' });
        }
        if (!row) {
            return res.status(401).json({ error: 'Invalid username or password.' });
        }

        // Update accessCount in db
        const newAccessCount = (row.accessCount || 0) + 1;
        db.run('UPDATE users SET accessCount = ? WHERE id = ?', [newAccessCount, row.id], (updateErr) => {
             if (updateErr) console.error("Error updating access count", updateErr);
        });

        req.session.userId = row.id;
        req.session.username = row.username;
        // Update user activity session data
        req.session.loginTime = Date.now();
        req.session.accessCount = newAccessCount;

        res.json({ message: 'Login successful.' });
    });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ error: 'Could not log out.' });
        }
        res.json({ message: 'Logout successful.' });
    });
});

app.get('/api/me', (req, res) => {
    if (req.session && req.session.userId) {
        res.json({ username: req.session.username });
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
});

// Dashboard API Endpoints

app.get('/api/sales', requireAuth, (req, res) => {
    db.all('SELECT * FROM sales ORDER BY data ASC', (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Database error.' });
        }
        res.json(rows);
    });
});

app.get('/api/user-activity', requireAuth, (req, res) => {
    // Calculate time spent based on current time and login time
    const timeSpentMs = Date.now() - (req.session.loginTime || Date.now());
    const timeSpentMinutes = Math.floor(timeSpentMs / 60000);
    const timeSpentSeconds = Math.floor((timeSpentMs % 60000) / 1000);

    res.json({
        accessCount: req.session.accessCount || 1,
        timeSpent: `${timeSpentMinutes}m ${timeSpentSeconds}s`
    });
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});
