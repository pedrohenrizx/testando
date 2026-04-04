const db = require('../db/database');

exports.getSales = (req, res) => {
    db.all('SELECT * FROM sales ORDER BY data ASC', (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Database error.' });
        }
        res.json(rows);
    });
};

exports.getUserActivity = (req, res) => {
    const timeSpentMs = Date.now() - (req.session.loginTime || Date.now());
    const timeSpentMinutes = Math.floor(timeSpentMs / 60000);
    const timeSpentSeconds = Math.floor((timeSpentMs % 60000) / 1000);

    res.json({
        accessCount: req.session.accessCount || 1,
        timeSpent: `${timeSpentMinutes}m ${timeSpentSeconds}s`
    });
};
