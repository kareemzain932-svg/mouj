const API_URL = 'http://localhost:3000/api';

const Store = {
    state: {
        rooms: [],
        guests: [],
        bookings: [],
        userProfile: {},
        adminPassword: null,
        receptionPassword: null,
        laundryOrders: [],
        restaurantOrders: [],
        notifications: [],
    },

    async init() {
        console.log('Store initializing. Fetching data...');
        try {
            await this.refreshData();
            console.log('Data loaded successfully');
            return true;
        } catch (e) {
            console.error('Failed to load data:', e);
            alert('تم اكتشاف خطأ: تأكد من تشغيل الخادم (server.js)');
            return false;
        }
    },

    async refreshData() {
        const [rooms, guests, bookings, laundry, restaurant, notes, profile, auth] = await Promise.all([
            fetch(`${API_URL}/rooms`).then(r => r.json()),
            fetch(`${API_URL}/guests`).then(r => r.json()),
            fetch(`${API_URL}/bookings`).then(r => r.json()),
            fetch(`${API_URL}/laundry`).then(r => r.json()),
            fetch(`${API_URL}/restaurant`).then(r => r.json()),
            fetch(`${API_URL}/notifications`).then(r => r.json()),

            fetch(`${API_URL}/profile`).then(r => r.json()),
            fetch(`${API_URL}/auth`).then(r => r.json())
        ]);

        this.state.rooms = rooms;
        this.state.guests = guests;
        this.state.bookings = bookings;
        this.state.laundryOrders = laundry.map(o => ({ ...o, roomId: o.roomNumber }));
        this.state.restaurantOrders = restaurant.map(o => ({ ...o, roomId: o.roomNumber }));
        this.state.notifications = notes;

        this.state.userProfile = profile;
        this.state.adminPassword = auth ? auth.password : null;
        this.state.receptionPassword = auth ? auth.receptionPassword : null;
    },

    onUpdate: null, // Callback for UI updates

    startPolling(intervalMs = 3000) {
        setInterval(async () => {
            try {
                // Check all critical endpoints
                const [notes, laundry, restaurant, bookings, rooms, guests] = await Promise.all([
                    fetch(`${API_URL}/notifications`).then(r => r.json()),
                    fetch(`${API_URL}/laundry`).then(r => r.json()),
                    fetch(`${API_URL}/restaurant`).then(r => r.json()),
                    fetch(`${API_URL}/bookings`).then(r => r.json()),
                    fetch(`${API_URL}/rooms`).then(r => r.json()),
                    fetch(`${API_URL}/guests`).then(r => r.json())
                ]);

                let hasChanges = false;
                let newItems = [];

                // Check Notifications
                const currentNoteIds = new Set(this.state.notifications.map(n => n.id));
                // Only count unread or strictly new IDs as "new" for notification sound purposes
                const freshNotes = notes.filter(n => !currentNoteIds.has(n.id));

                if (notes.length !== this.state.notifications.length || freshNotes.length > 0) {
                    // Even if length is same (deleted one, added one), we should update. 
                    // But length check is a cheap proxy. Ideally compare IDs.
                    hasChanges = true;
                    if (freshNotes.length > 0) newItems.push('notification');
                    this.state.notifications = notes;
                }

                // Check Laundry
                const mappedLaundry = laundry.map(o => ({ ...o, roomId: o.roomNumber }));
                if (JSON.stringify(mappedLaundry) !== JSON.stringify(this.state.laundryOrders)) {
                    hasChanges = true;
                    newItems.push('laundry');
                    this.state.laundryOrders = mappedLaundry;
                }

                // Check Restaurant
                const mappedRestaurant = restaurant.map(o => ({ ...o, roomId: o.roomNumber }));
                if (JSON.stringify(mappedRestaurant) !== JSON.stringify(this.state.restaurantOrders)) {
                    hasChanges = true;
                    newItems.push('restaurant');
                    this.state.restaurantOrders = mappedRestaurant;
                }

                // Check Bookings
                if (JSON.stringify(bookings) !== JSON.stringify(this.state.bookings)) {
                    hasChanges = true;
                    newItems.push('bookings');
                    this.state.bookings = bookings;
                }

                // Check Rooms (Status updates)
                if (JSON.stringify(rooms) !== JSON.stringify(this.state.rooms)) {
                    hasChanges = true;
                    newItems.push('rooms');
                    this.state.rooms = rooms;
                }

                // Check Guests
                if (JSON.stringify(guests) !== JSON.stringify(this.state.guests)) {
                    hasChanges = true;
                    newItems.push('guests');
                    this.state.guests = guests;
                }

                if (hasChanges && this.onUpdate) {
                    this.onUpdate(newItems);
                }

            } catch (err) {
                console.warn('Polling error:', err);
            }
        }, intervalMs);
    },

    // --- Rooms ---
    getRooms() { return this.state.rooms; },

    addRoom(room) {
        this.state.rooms.push(room);
        fetch(`${API_URL}/rooms`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(room) });
    },

    updateRoom(room) {
        const idx = this.state.rooms.findIndex(r => r.id === room.id);
        if (idx !== -1) this.state.rooms[idx] = room;
        fetch(`${API_URL}/rooms/${room.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(room) });
    },

    deleteRoom(id) {
        this.state.rooms = this.state.rooms.filter(r => r.id != id);
        fetch(`${API_URL}/rooms/${id}`, { method: 'DELETE' });
    },

    // --- Guests ---
    getGuests() { return this.state.guests; },

    addGuest(guest) {
        // Optimistic: We assume ID is generated by client (Date.now) which is unique enough.
        this.state.guests.push(guest);
        fetch(`${API_URL}/guests`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(guest) });
    },

    updateGuest(guest) {
        const idx = this.state.guests.findIndex(g => g.id == guest.id);
        if (idx !== -1) this.state.guests[idx] = guest;
        fetch(`${API_URL}/guests/${guest.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(guest) });
    },

    deleteGuest(id) {
        this.state.guests = this.state.guests.filter(g => g.id != id);
        fetch(`${API_URL}/guests/${id}`, { method: 'DELETE' });
    },

    // --- Bookings ---
    getBookings() { return this.state.bookings; },

    addBooking(booking) {
        this.state.bookings.push(booking);
        fetch(`${API_URL}/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(booking) });
    },

    updateBooking(booking) {
        const idx = this.state.bookings.findIndex(b => b.id === booking.id);
        if (idx !== -1) this.state.bookings[idx] = booking;
        fetch(`${API_URL}/bookings/${booking.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(booking) });
    },

    deleteBooking(id) {
        this.state.bookings = this.state.bookings.filter(b => b.id != id);
        fetch(`${API_URL}/bookings/${id}`, { method: 'DELETE' });
    },

    // --- User Profile ---
    getUserProfile() { return this.state.userProfile; },

    updateUserProfile(profile) {
        this.state.userProfile = profile;
        fetch(`${API_URL}/profile`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(profile) });
    },

    // --- Admin Auth ---
    getAdminPassword() { return this.state.adminPassword; },

    setAdminPassword(password) {
        this.state.adminPassword = password;
        fetch(`${API_URL}/auth`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'admin', password }) });
    },

    getReceptionPassword() { return this.state.receptionPassword; },

    setReceptionPassword(password) {
        this.state.receptionPassword = password;
        fetch(`${API_URL}/auth`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'reception', password }) });
    },

    // --- Laundry ---
    getLaundryOrders() { return this.state.laundryOrders; },

    addLaundryOrder(order) {
        this.state.laundryOrders.push(order);
        const payload = { ...order, roomNumber: order.roomId };
        fetch(`${API_URL}/laundry`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    },

    updateLaundryOrder(order) {
        const idx = this.state.laundryOrders.findIndex(o => o.id === order.id);
        if (idx !== -1) this.state.laundryOrders[idx] = order;
        const payload = { ...order, roomNumber: order.roomId };
        fetch(`${API_URL}/laundry/${order.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    },

    deleteLaundryOrder(id) {
        this.state.laundryOrders = this.state.laundryOrders.filter(o => o.id != id);
        fetch(`${API_URL}/laundry/${id}`, { method: 'DELETE' });
    },

    // --- Restaurant ---
    getRestaurantOrders() { return this.state.restaurantOrders; },

    addRestaurantOrder(order) {
        this.state.restaurantOrders.push(order);
        const payload = { ...order, roomNumber: order.roomId };
        fetch(`${API_URL}/restaurant`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    },

    updateRestaurantOrder(order) {
        const idx = this.state.restaurantOrders.findIndex(o => o.id === order.id);
        if (idx !== -1) this.state.restaurantOrders[idx] = order;
        const payload = { ...order, roomNumber: order.roomId };
        fetch(`${API_URL}/restaurant/${order.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    },

    deleteRestaurantOrder(id) {
        this.state.restaurantOrders = this.state.restaurantOrders.filter(o => o.id != id);
        fetch(`${API_URL}/restaurant/${id}`, { method: 'DELETE' });
    },

    // --- Notifications ---
    getNotifications() { return this.state.notifications; },

    addNotification(note) {
        this.state.notifications.unshift(note);
        if (this.state.notifications.length > 50) this.state.notifications.pop();
        window.dispatchEvent(new CustomEvent('notification-added'));
        fetch(`${API_URL}/notifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(note) });
    },

    deleteNotification(id) {
        this.state.notifications = this.state.notifications.filter(n => n.id != id);
        fetch(`${API_URL}/notifications/${id}`, { method: 'DELETE' });
    },

    isNotificationRead(note) {
        // Role-Based Sync: Read status is unique to the user's role.
        const role = this.state.userProfile.role || 'Admin';

        if (note.readBy && Array.isArray(note.readBy)) {
            return note.readBy.includes(role);
        }
        return !!note.read; // Fallback
    },

    markNotificationRead(id) {
        const note = this.state.notifications.find(n => n.id == id);
        const role = this.state.userProfile.role || 'Admin';

        if (note) {
            // Optimistic Update
            if (!note.readBy) note.readBy = [];
            if (!note.readBy.includes(role)) {
                note.readBy.push(role);
                // Also update legacy read for compatibility?? No, let's drift apart.
            }

            fetch(`${API_URL}/notifications/${id}/read`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: role })
            })
                .then(r => {
                    if (!r.ok) console.error('Server returned error for read status:', r.status);
                })
                .catch(e => console.error('Network error updating read status:', e));
        }
    },

    markAllNotificationsRead() {
        // Optimistic
        const role = this.state.userProfile.role || 'Admin';
        this.state.notifications.forEach(n => {
            if (!n.readBy) n.readBy = [];
            if (!n.readBy.includes(role)) n.readBy.push(role);
        });

        fetch(`${API_URL}/notifications/read-all`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: role })
        })
            .catch(e => console.error('Error marking all read:', e));
    },

    clearNotifications() {
        this.state.notifications = [];
        fetch(`${API_URL}/notifications`, { method: 'DELETE' });
    },


};
