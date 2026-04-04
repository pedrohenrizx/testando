const bcrypt = require('bcrypt');
const db = require('../db/database');

const saltRounds = 10;

exports.register = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        db.run('INSERT INTO users (username, password, accessCount) VALUES (?, ?, 1)', [username, hashedPassword], function(err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(409).json({ error: 'Username already exists.' });
                }
                return res.status(500).json({ error: 'Database error.' });
            }

            req.session.userId = this.lastID;
            req.session.username = username;
            req.session.loginTime = Date.now();
            req.session.accessCount = 1;

            res.status(201).json({ message: 'User registered successfully.' });
        });
    } catch (err) {
        res.status(500).json({ error: 'Server error during hashing.' });
    }
};

exports.login = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required.' });
    }

    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, row) => {
        if (err) {
            return res.status(500).json({ error: 'Database error.' });
        }
        if (!row) {
            return res.status(401).json({ error: 'Invalid username or password.' });
        }

        try {
            const match = await bcrypt.compare(password, row.password);
            if (!match) {
                return res.status(401).json({ error: 'Invalid username or password.' });
            }

            const newAccessCount = (row.accessCount || 0) + 1;
            db.run('UPDATE users SET accessCount = ? WHERE id = ?', [newAccessCount, row.id], (updateErr) => {
                 if (updateErr) console.error("Error updating access count", updateErr);
            });

            req.session.userId = row.id;
            req.session.username = row.username;
            req.session.loginTime = Date.now();
            req.session.accessCount = newAccessCount;

            res.json({ message: 'Login successful.' });
        } catch (err) {
            res.status(500).json({ error: 'Server error during password validation.' });
        }
    });
};

exports.logout = (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ error: 'Could not log out.' });
        }
        res.clearCookie('connect.sid');
        res.json({ message: 'Logout successful.' });
    });
};

exports.me = (req, res) => {
    if (req.session && req.session.userId) {
        res.json({ username: req.session.username });
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
};
