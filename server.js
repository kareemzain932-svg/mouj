const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const dbModule = require('./database');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const upload = multer({ dest: 'uploads/' }); // Temp folder

// --- Helper to get Local IP ---
const os = require('os');
function getLocalIp() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            // Skip over non-IPv4 and internal (i.e. 127.0.0.1) addresses
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}
const LOCAL_IP = getLocalIp();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());

// Serve Static Files (Frontend)
app.use(express.static(path.join(__dirname, '../')));

// --- Helper for Async DB ---
function run(sql, params = []) {
    return new Promise((resolve, reject) => {
        dbModule.getDb().run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });
}

function get(sql, params = []) {
    return new Promise((resolve, reject) => {
        dbModule.getDb().get(sql, params, (err, result) => {
            if (err) reject(err);
            else resolve(result);
        });
    });
}

function all(sql, params = []) {
    return new Promise((resolve, reject) => {
        dbModule.getDb().all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

// --- Helper for Dynamic Updates ---
function buildUpdateQuery(table, id, data, allowedFields) {
    const fields = [];
    const values = [];

    for (const key of Object.keys(data)) {
        if (allowedFields.includes(key) && data[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push(data[key]);
        }
    }

    if (fields.length === 0) return null;

    values.push(id);
    return {
        sql: `UPDATE ${table} SET ${fields.join(', ')} WHERE id = ?`,
        params: values
    };
}

// 1. Rooms
app.get('/api/rooms', async (req, res) => {
    try {
        const rooms = await all('SELECT * FROM rooms');
        res.json(rooms);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/rooms', async (req, res) => {
    try {
        const { id, type, price, status } = req.body;
        await run('INSERT INTO rooms (id, type, price, status) VALUES (?, ?, ?, ?)', [id, type, price, status]);
        res.json({ message: 'Room added' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/rooms/:id', async (req, res) => {
    try {
        const allowed = ['type', 'price', 'status'];
        const query = buildUpdateQuery('rooms', req.params.id, req.body, allowed);

        if (!query) {
            return res.status(400).json({ error: 'No valid fields to update' });
        }

        await run(query.sql, query.params);
        res.json({ message: 'Room updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/rooms/:id', async (req, res) => {
    try {
        await run('DELETE FROM rooms WHERE id = ?', [req.params.id]);
        res.json({ message: 'Room deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Guests
app.get('/api/guests', async (req, res) => {
    try {
        const guests = await all('SELECT * FROM guests');
        res.json(guests);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/guests', async (req, res) => {
    try {
        const { id, name, phone, email, country, notes } = req.body; // Accept ID
        // If ID provided, use it. Otherwise use auto-increment (though app.js always provides it now)
        if (id) {
            await run('INSERT INTO guests (id, name, phone, email, country, notes) VALUES (?, ?, ?, ?, ?, ?)', [id, name, phone, email, country, notes]);
            res.json({ id: id, message: 'Guest added' });
        } else {
            const result = await run('INSERT INTO guests (name, phone, email, country, notes) VALUES (?, ?, ?, ?, ?)', [name, phone, email, country, notes]);
            res.json({ id: result.lastID, message: 'Guest added' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/guests/:id', async (req, res) => {
    try {
        const allowed = ['name', 'phone', 'email', 'country', 'notes'];
        const query = buildUpdateQuery('guests', req.params.id, req.body, allowed);

        if (!query) return res.status(400).json({ error: 'No fields to update' });

        await run(query.sql, query.params);
        res.json({ message: 'Guest updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/guests/:id', async (req, res) => {
    try {
        await run('DELETE FROM guests WHERE id = ?', [req.params.id]);
        res.json({ message: 'Guest deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Bookings
app.get('/api/bookings', async (req, res) => {
    try {
        const bookings = await all('SELECT * FROM bookings');
        res.json(bookings);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/bookings', async (req, res) => {
    try {
        const b = req.body;
        await run(`INSERT INTO bookings (id, guestId, roomId, checkIn, checkOut, status, price, totalPrice, paidAmount, currency, foodOption, source, notes) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [b.id, b.guestId, b.roomId, b.checkIn, b.checkOut, b.status, b.price, b.totalPrice, b.paidAmount, b.currency, b.foodOption, b.source, b.notes]);
        res.json({ message: 'Booking added' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/bookings/:id', async (req, res) => {
    try {
        const allowed = ['guestId', 'roomId', 'checkIn', 'checkOut', 'status', 'price', 'totalPrice', 'paidAmount', 'currency', 'foodOption', 'source', 'notes'];
        const query = buildUpdateQuery('bookings', req.params.id, req.body, allowed);

        if (!query) return res.status(400).json({ error: 'No fields to update' });

        await run(query.sql, query.params);
        res.json({ message: 'Booking updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/bookings/:id', async (req, res) => {
    try {
        await run('DELETE FROM bookings WHERE id = ?', [req.params.id]);
        res.json({ message: 'Booking deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. User Profile
app.get('/api/profile', async (req, res) => {
    try {
        const profile = await get('SELECT * FROM user_profile WHERE key = "main"');
        res.json(profile || { name: 'مدير النظام', role: 'Admin' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/profile', async (req, res) => {
    try {
        const { name, role } = req.body;
        await run('INSERT OR REPLACE INTO user_profile (key, name, role) VALUES ("main", ?, ?)', [name, role]);
        res.json({ message: 'Profile updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Admin Auth
app.get('/api/auth', async (req, res) => {
    try {
        const rows = await all('SELECT * FROM admin_auth');
        const auth = {};
        rows.forEach(r => auth[r.key] = r.password);

        res.json({
            password: auth.admin || null,
            receptionPassword: auth.reception || null
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth', async (req, res) => {
    try {
        const { password, key } = req.body;
        const targetKey = key || 'admin'; // Default to admin for backward compatibility
        await run('INSERT OR REPLACE INTO admin_auth (key, password) VALUES (?, ?)', [targetKey, password]);
        res.json({ message: 'Password set for ' + targetKey });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 6. Laundry Orders
app.get('/api/laundry', async (req, res) => {
    try {
        const orders = await all('SELECT * FROM laundry_orders');
        // Parse items JSON
        const parsed = orders.map(o => ({
            ...o,
            items: JSON.parse(o.items),
            price: o.totalPrice || 0,
            currency: o.currency || 'IQD'
        }));
        res.json(parsed);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/laundry', async (req, res) => {
    try {
        const { id, guestName, roomNumber, items, totalPrice, status, date, currency } = req.body;
        if (id) {
            await run('INSERT INTO laundry_orders (id, guestName, roomNumber, items, totalPrice, status, date, currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [id, guestName, roomNumber, JSON.stringify(items), totalPrice, status, date, currency]);
            res.json({ id: id, message: 'Laundry order added' });
        } else {
            const result = await run('INSERT INTO laundry_orders (guestName, roomNumber, items, totalPrice, status, date, currency) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [guestName, roomNumber, JSON.stringify(items), totalPrice, status, date, currency]);
            res.json({ id: result.lastID, message: 'Laundry order added' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/laundry/:id', async (req, res) => {
    try {
        // Handle items JSON serialization if present
        if (req.body.items) req.body.items = JSON.stringify(req.body.items);

        const allowed = ['guestName', 'roomNumber', 'items', 'totalPrice', 'status', 'date', 'currency'];
        const query = buildUpdateQuery('laundry_orders', req.params.id, req.body, allowed);

        if (!query) return res.status(400).json({ error: 'No fields to update' });

        await run(query.sql, query.params);
        res.json({ message: 'Laundry order updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/laundry/:id', async (req, res) => {
    try {
        await run('DELETE FROM laundry_orders WHERE id = ?', [req.params.id]);
        res.json({ message: 'Laundry order deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 7. Restaurant Orders
app.get('/api/restaurant', async (req, res) => {
    try {
        const orders = await all('SELECT * FROM restaurant_orders');
        const parsed = orders.map(o => {
            let items = o.items;
            try {
                items = JSON.parse(o.items);
            } catch (e) {
                // If parse fails, keep as string (legacy data)
            }
            return {
                ...o,
                items,
                // Map totalPrice back to price for frontend, handle null
                price: o.totalPrice || 0,
                // Ensure currency exists
                currency: o.currency || 'IQD'
            };
        });
        res.json(parsed);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/restaurant', async (req, res) => {
    try {
        const { id, guestName, roomNumber, items, price, status, date, type, currency } = req.body;
        // Map price from frontend to totalPrice in DB
        const totalPrice = price;

        if (id) {
            await run('INSERT INTO restaurant_orders (id, guestName, roomNumber, items, totalPrice, status, date, type, currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [id, guestName, roomNumber, JSON.stringify(items), totalPrice, status, date, type, currency]);
            res.json({ id: id, message: 'Restaurant order added' });
        } else {
            const result = await run('INSERT INTO restaurant_orders (guestName, roomNumber, items, totalPrice, status, date, type, currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [guestName, roomNumber, JSON.stringify(items), totalPrice, status, date, type, currency]);
            res.json({ id: result.lastID, message: 'Restaurant order added' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/restaurant/:id', async (req, res) => {
    try {
        if (req.body.items) req.body.items = JSON.stringify(req.body.items);

        // Map price to totalPrice if present
        if (req.body.price !== undefined) {
            req.body.totalPrice = req.body.price;
        }

        const allowed = ['guestName', 'roomNumber', 'items', 'totalPrice', 'status', 'date', 'type', 'currency'];
        const query = buildUpdateQuery('restaurant_orders', req.params.id, req.body, allowed);

        if (!query) return res.status(400).json({ error: 'No fields to update' });

        await run(query.sql, query.params);
        res.json({ message: 'Restaurant order updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/restaurant/:id', async (req, res) => {
    try {
        await run('DELETE FROM restaurant_orders WHERE id = ?', [req.params.id]);
        res.json({ message: 'Restaurant order deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// 8. Notifications
app.get('/api/notifications', async (req, res) => {
    try {
        const notes = await all('SELECT * FROM notifications ORDER BY date DESC LIMIT 50');
        // read_by might be null for old rows if migration hasn't run yet (edge case), handle empty.
        const parsed = notes.map(n => ({
            ...n,
            read: !!n.read, // Legacy support
            readBy: n.read_by ? n.read_by.split(',') : []
        }));
        res.json(parsed);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/notifications', async (req, res) => {
    try {
        const { id, title, message, type, date, read } = req.body;
        // New notifications are unread by everyone (empty read_by)
        // If 'read' is passed as true (legacy), we might want to mark it as read for everyone? 
        // Usually new notes are unread. Let's start empty.
        await run('INSERT INTO notifications (id, title, message, type, date, read, read_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [id, title, message, type, date, read ? 1 : 0, '']);
        res.json({ message: 'Notification added' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/notifications/:id/read', async (req, res) => {
    try {
        // We expect 'role' in body to know WHO read it.
        const { role } = req.body;
        const roleToMark = role || 'Admin'; // Default to Admin if not provided

        // 1. Get current read_by
        const note = await get('SELECT read_by FROM notifications WHERE id = ?', [req.params.id]);
        if (note) {
            let currentReaders = note.read_by ? note.read_by.split(',') : [];
            if (!currentReaders.includes(roleToMark)) {
                currentReaders.push(roleToMark);
                const newReadBy = currentReaders.join(',');
                await run('UPDATE notifications SET read_by = ? WHERE id = ?', [newReadBy, req.params.id]);
            }
        }
        res.json({ message: 'Notification marked as read for ' + roleToMark });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});



app.put('/api/notifications/read-all', async (req, res) => {
    try {
        const { role } = req.body;
        const roleToMark = role || 'Admin';

        // More complex update: SQLite doesn't have easy string manipulation on update for CSV.
        // Simplest strategy: Fetch all, update in memory, save back? Too slow?
        // OR: just append ",Role" to everything? No, might duplicate.
        // Better: Fetch all IDs that do NOT have this role in read_by.
        const notes = await all('SELECT id, read_by FROM notifications');

        // This is a bit inefficient but safe for SQLite.
        const updates = notes.filter(n => {
            const readers = n.read_by ? n.read_by.split(',') : [];
            return !readers.includes(roleToMark);
        });

        for (const n of updates) {
            const readers = n.read_by ? n.read_by.split(',') : [];
            readers.push(roleToMark);
            await run('UPDATE notifications SET read_by = ? WHERE id = ?', [readers.join(','), n.id]);
        }

        res.json({ message: 'All notifications marked as read for ' + roleToMark });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/notifications/:id', async (req, res) => {
    try {
        await run('DELETE FROM notifications WHERE id = ?', [req.params.id]);
        res.json({ message: 'Notification deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/notifications', async (req, res) => {
    try {
        await run('DELETE FROM notifications');
        res.json({ message: 'Notifications cleared' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 9. Installments
app.get('/api/installments', async (req, res) => {
    try {
        const plans = await all('SELECT * FROM installments');
        res.json(plans);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/installments', async (req, res) => {
    try {
        const { id, guestName, roomId, totalAmount, paidAmount, dueDate, status, notes, bookingId } = req.body;
        if (id) {
            await run('INSERT INTO installments (id, guestName, roomId, totalAmount, paidAmount, dueDate, status, notes, bookingId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [id, guestName, roomId, totalAmount, paidAmount, dueDate, status, notes, bookingId]);
            res.json({ id: id, message: 'Installment added' });
        } else {
            const result = await run('INSERT INTO installments (guestName, roomId, totalAmount, paidAmount, dueDate, status, notes, bookingId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [guestName, roomId, totalAmount, paidAmount, dueDate, status, notes, bookingId]);
            res.json({ id: result.lastID, message: 'Installment added' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/installments/:id', async (req, res) => {
    try {
        const allowed = ['guestName', 'roomId', 'totalAmount', 'paidAmount', 'dueDate', 'status', 'notes'];
        const query = buildUpdateQuery('installments', req.params.id, req.body, allowed);

        if (!query) return res.status(400).json({ error: 'No fields to update' });

        await run(query.sql, query.params);
        res.json({ message: 'Installment updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/installments/:id', async (req, res) => {
    try {
        await run('DELETE FROM installments WHERE id = ?', [req.params.id]);
        res.json({ message: 'Installment deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 10. Last Payment
app.get('/api/last-payment', async (req, res) => {
    try {
        const row = await get('SELECT data FROM last_payment WHERE key = "last"');
        res.json(row ? JSON.parse(row.data) : null);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/last-payment', async (req, res) => {
    try {
        const data = JSON.stringify(req.body);
        await run('INSERT OR REPLACE INTO last_payment (key, data) VALUES ("last", ?)', [data]);
        res.json({ message: 'Saved' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/last-payment', async (req, res) => {
    try {
        await run('DELETE FROM last_payment');
        res.json({ message: 'Cleared' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// 11. Backup & Restore
app.get('/api/backup', (req, res) => {
    const dbPath = path.resolve(__dirname, 'hotel.db');
    res.download(dbPath, 'hotel_backup_' + new Date().toISOString().slice(0, 10) + '.db', (err) => {
        if (err) {
            console.error('Backup error:', err);
            // Don't send JSON if headers already sent
            if (!res.headersSent) res.status(500).send('Error downloading backup');
        }
    });
});

app.post('/api/restore', upload.single('backupFile'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const tempPath = req.file.path;
    const targetPath = path.resolve(__dirname, 'hotel.db');

    try {
        console.log('Starting restore process...');

        // 1. Close current DB
        await new Promise((resolve, reject) => {
            dbModule.close((err) => {
                if (err) reject(err);
                else resolve();
            });
        });

        console.log('DB Closed. Creating Pre-Restore Backup...');

        // 1.5 Create Safety Backup of current DB
        try {
            await fs.promises.copyFile(targetPath, targetPath + '.bak');
            console.log('Safety backup (hotel.db.bak) created.');
        } catch (bakErr) {
            console.warn('Could not create safety backup:', bakErr.message);
            // Proceed anyway? Or stop? Let's log and proceed but maybe warn.
        }

        console.log('Replacing file...');

        // 2. Replace file (copy temp to target)
        // copyFile is safer than rename across partitions, though temp is likely same partition
        await fs.promises.copyFile(tempPath, targetPath);

        // 3. Delete temp
        await fs.promises.unlink(tempPath);

        console.log('File Replaced. Reconnecting...');

        // 4. Reconnect
        dbModule.connect();

        res.json({ message: 'Restore successful. Database updated.' });

    } catch (err) {
        console.error('Restore failed:', err);
        // Try to reconnect if failed
        dbModule.connect();
        res.status(500).json({ error: 'Restore failed: ' + err.message });
    }
});


// DATA IMPORT FOR MIGRATION
app.post('/api/sync', async (req, res) => {
    const data = req.body;
    console.log('Received Sync Data...');

    try {
        // 1. Rooms
        if (data.rooms) {
            await run('DELETE FROM rooms');
            for (const r of data.rooms) {
                await run('INSERT INTO rooms (id, type, price, status) VALUES (?, ?, ?, ?)', [r.id, r.type, r.price, r.status]);
            }
        }

        // 2. Guests
        if (data.guests) {
            await run('DELETE FROM guests');
            // Retain original Ids if possible, but SQLite handles AUTOINCREMENT. 
            // If data.guests has 'id', we should use it explicitly if we want to preserve links.
            // Since we use AUTOINCREMENT for guests, we can force invalid if we want, OR just rely on the fact that existing logic might have ID 1, 2, 3.
            // Let's try to preserve ID by temporarily enabling explicit insert if needed, but standard INSERT with ID works in sqlite if not strictly enforced.
            for (const g of data.guests) {
                await run('INSERT INTO guests (id, name, phone, email) VALUES (?, ?, ?, ?)', [g.id, g.name, g.phone, g.email]);
            }
        }

        // 3. Bookings
        if (data.bookings) {
            await run('DELETE FROM bookings');
            for (const b of data.bookings) {
                await run(`INSERT INTO bookings (id, guestId, roomId, checkIn, checkOut, status, price, totalPrice, paidAmount, currency, foodOption, source, notes) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [b.id, b.guestId, b.roomId, b.checkIn, b.checkOut, b.status, b.price, b.totalPrice, b.paidAmount, b.currency, b.foodOption, b.source, b.notes]);
            }
        }

        // 4. User Profile
        if (data.userProfile) {
            const p = data.userProfile;
            await run('INSERT OR REPLACE INTO user_profile (key, name, role) VALUES ("main", ?, ?)', [p.name || 'مدير النظام', p.role || 'Admin']);
        }

        // 5. Admin Password
        if (data.adminPassword) {
            await run('INSERT OR REPLACE INTO admin_auth (key, password) VALUES ("admin", ?)', [data.adminPassword]);
        }

        // 6. Laundry
        if (data.laundryOrders) {
            await run('DELETE FROM laundry_orders');
            for (const o of data.laundryOrders) {
                await run('INSERT INTO laundry_orders (id, guestName, roomNumber, items, totalPrice, status, date, currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [o.id, o.guestName, o.roomNumber, JSON.stringify(o.items || []), o.totalPrice, o.status, o.date, o.currency]);
            }
        }

        // 7. Restaurant
        if (data.restaurantOrders) {
            await run('DELETE FROM restaurant_orders');
            for (const o of data.restaurantOrders) {
                await run('INSERT INTO restaurant_orders (id, guestName, roomNumber, items, totalPrice, status, date, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [o.id, o.guestName, o.roomNumber, JSON.stringify(o.items || []), o.totalPrice, o.status, o.date, o.type]);
            }
        }

        res.json({ message: 'Migration successful' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Migration failed: ' + err.message });
    }
});



// 12. App Config (IP)
app.get('/api/config', (req, res) => {
    res.json({
        ip: LOCAL_IP,
        port: PORT,
        qrBaseUrl: `http://${LOCAL_IP}:${PORT}/guest.html`
    });
});



// 14. Reset System (Clear all data)
app.post('/api/reset', async (req, res) => {
    try {
        console.log('Resetting system data...');
        // Clear Transnational Data
        await run('DELETE FROM bookings');
        await run('DELETE FROM guests');
        await run('DELETE FROM laundry_orders');
        await run('DELETE FROM restaurant_orders');
        await run('DELETE FROM notifications');
        await run('DELETE FROM installments');
        await run('DELETE FROM last_payment');

        // Reset Room Status
        await run("UPDATE rooms SET status = 'Available'");

        res.json({ success: true, message: 'System reset successfully' });
    } catch (err) {
        console.error('Reset error:', err);
        res.status(500).json({ error: err.message });
    }
});

// 15. Shutdown
app.post('/api/shutdown', (req, res) => {
    res.json({ success: true, message: 'Server shutting down...' });
    console.log('Shutdown requested by client. Exiting...');
    setTimeout(() => {
        process.exit(0);
    }, 500);
});

// Initialize Backup Service
require('./backupService').initBackupService();

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Local Access: http://${LOCAL_IP}:${PORT}`);
});
