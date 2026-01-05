const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'hotel.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // Add currency column if it doesn't exist
    db.run("ALTER TABLE restaurant_orders ADD COLUMN currency TEXT", (err) => {
        if (err) {
            if (err.message.includes("duplicate column name")) {
                console.log("Column 'currency' already exists.");
            } else {
                console.error("Error adding column:", err.message);
            }
        } else {
            console.log("Column 'currency' added successfully.");
        }
    });
});

db.close();
