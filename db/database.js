const sqlite3 = require('sqlite3').verbose();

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

module.exports = db;
