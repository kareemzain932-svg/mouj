const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'hotel.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
        process.exit(1);
    }
    console.log('Connected to the SQLite database for reset.');
});

db.serialize(() => {
    console.log('Starting data reset...');

    // 1. Clear Operational Tables
    const tablesToClear = [
        'bookings',
        'laundry_orders',
        'restaurant_orders',
        'installments',
        'notifications',
        'guests',
        'last_payment'
    ];

    tablesToClear.forEach(table => {
        db.run(`DELETE FROM ${table}`, (err) => {
            if (err) console.error(`Error clearing ${table}:`, err.message);
            else console.log(`Cleared table: ${table}`);
        });
    });

    // 2. Reset Room Status
    db.run(`UPDATE rooms SET status = 'Available'`, (err) => {
        if (err) console.error('Error resetting rooms:', err.message);
        else console.log('Reset all rooms to Available.');
    });

    // 3. Reset SQLite Sequence (to reset AUTOINCREMENT IDs)
    db.run(`DELETE FROM sqlite_sequence`, (err) => {
        if (err) console.error('Error resetting sequences:', err.message);
        else console.log('Reset auto-increment sequences.');
    });

    // 4. Vacuum to reclaim space
    db.run(`VACUUM`, (err) => {
        if (err) console.error('Error vacuuming:', err.message);
        else console.log('Database vacuumed.');
    });
});

db.close((err) => {
    if (err) {
        console.error('Error closing database:', err.message);
    } else {
        console.log('Database reset complete. Connection closed.');
    }
});
