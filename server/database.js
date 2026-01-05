const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = process.env.DB_PATH || path.resolve(__dirname, 'hotel.db');

let db;

function connect() {
    db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
            console.error('Error opening database ' + dbPath + ': ' + err.message);
        } else {
            console.log('Connected to the SQLite database.');
            initDatabase();
        }
    });
}

function getDb() {
    if (!db) connect();
    return db;
}

function close(cb) {
    if (db) {
        db.close((err) => {
            if (err) console.error('Error closing DB:', err.message);
            else console.log('Database closed.');
            db = null;
            if (cb) cb(err);
        });
    } else {
        if (cb) cb();
    }
}

// Initial connect
connect();

function initDatabase() {
    db.serialize(() => {
        // Rooms Table
        db.run(`CREATE TABLE IF NOT EXISTS rooms (
            id TEXT PRIMARY KEY,
            type TEXT,
            price REAL,
            status TEXT
        )`);

        // Guests Table
        db.run(`CREATE TABLE IF NOT EXISTS guests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            phone TEXT,
            email TEXT,
            country TEXT,
            notes TEXT
        )`);

        // Bookings Table
        db.run(`CREATE TABLE IF NOT EXISTS bookings (
            id TEXT PRIMARY KEY,
            guestId INTEGER,
            roomId TEXT,
            checkIn TEXT,
            checkOut TEXT,
            status TEXT,
            price REAL,
            totalPrice REAL,
            paidAmount REAL,
            currency TEXT,
            foodOption TEXT,
            source TEXT,
            notes TEXT,
            FOREIGN KEY(guestId) REFERENCES guests(id),
            FOREIGN KEY(roomId) REFERENCES rooms(id)
        )`);

        // User Profile (Single Row effectively)
        db.run(`CREATE TABLE IF NOT EXISTS user_profile (
            key TEXT PRIMARY KEY,
            name TEXT,
            role TEXT
        )`);

        // Admin Password
        db.run(`CREATE TABLE IF NOT EXISTS admin_auth (
            key TEXT PRIMARY KEY,
            password TEXT
        )`);

        // Laundry Orders
        db.run(`CREATE TABLE IF NOT EXISTS laundry_orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            guestName TEXT,
            roomNumber TEXT,
            items TEXT,
            totalPrice REAL,
            status TEXT,
            date TEXT
        )`);

        // Restaurant Orders
        db.run(`CREATE TABLE IF NOT EXISTS restaurant_orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            guestName TEXT,
            roomNumber TEXT,
            items TEXT,
            totalPrice REAL,
            status TEXT,
            date TEXT,
            type TEXT,
            currency TEXT 
        )`);

        // Migration: Add currency column if missing (for existing dbs)
        db.all("PRAGMA table_info(restaurant_orders)", (err, rows) => {
            if (!err) {
                const hasCurrency = rows.some(r => r.name === 'currency');
                if (!hasCurrency) {
                    db.run("ALTER TABLE restaurant_orders ADD COLUMN currency TEXT", (err) => {
                        if (!err) console.log("Migrated: Added currency column to restaurant_orders");
                    });
                }
            }
        });

        // Migration: Add currency column to laundry_orders if missing
        db.all("PRAGMA table_info(laundry_orders)", (err, rows) => {
            if (!err) {
                const hasCurrency = rows.some(r => r.name === 'currency');
                if (!hasCurrency) {
                    db.run("ALTER TABLE laundry_orders ADD COLUMN currency TEXT", (err) => {
                        if (!err) console.log("Migrated: Added currency column to laundry_orders");
                    });
                }
            }
        });

        // Migration: Add read_by to notifications if missing
        db.all("PRAGMA table_info(notifications)", (err, rows) => {
            if (!err) {
                const hasReadBy = rows.some(r => r.name === 'read_by');
                if (!hasReadBy) {
                    db.run("ALTER TABLE notifications ADD COLUMN read_by TEXT", (err) => {
                        if (!err) {
                            console.log("Migrated: Added read_by column to notifications");
                            // Backfill: If read=1, set read_by="Admin,Reception" (Legacy compatibility)
                            // If read=0, set read_by=""
                            db.run("UPDATE notifications SET read_by = 'Admin,Reception' WHERE read = 1");
                            db.run("UPDATE notifications SET read_by = '' WHERE read = 0");
                        }
                    });
                }
            }
        });

        // Notifications
        db.run(`CREATE TABLE IF NOT EXISTS notifications (
            id TEXT PRIMARY KEY,
            title TEXT,
            message TEXT,
            type TEXT,
            date TEXT,
            read INTEGER,
            read_by TEXT
        )`);

        // Installments
        db.run(`CREATE TABLE IF NOT EXISTS installments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            guestName TEXT,
            roomId TEXT,
            totalAmount REAL,
            paidAmount REAL,
            dueDate TEXT,
            status TEXT,
            notes TEXT,
            bookingId TEXT
        )`);

        // Last Payment Receipt
        db.run(`CREATE TABLE IF NOT EXISTS last_payment (
            key TEXT PRIMARY KEY,
            data TEXT
        )`);

        console.log('Database tables initialized.');
    });
}

module.exports = {
    getDb,
    close,
    connect
};
