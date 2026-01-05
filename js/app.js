const app = {
    exchangeRate: 1400, // USD to IQD
    config: null,
    handlers: {}, // Initialize handlers immediately

    async init() {
        const loaded = await Store.init();
        if (!loaded) return;

        // Fetch Config
        try {
            const res = await fetch('http://localhost:3000/api/config');
            this.config = await res.json();
            console.log('App Config Loaded:', this.config);
        } catch (e) {
            console.error('Failed to load config:', e);
        }

        this.cacheDOM();
        this.checkAutoCheckouts();
        this.bindEvents();

        // Restore Role
        const savedProfile = Store.getUserProfile();
        if (savedProfile && savedProfile.role) {
            this.applyRole(savedProfile.role);
        }

        // Initialize Notification Sound
        // Glass Ping Sound
        const soundSrc = 'data:audio/mp3;base64,//uQxAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAANAAABHgAPDxMTExMTExMTZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZm//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA//uQxAAACtMZSAAABAAAAa4AAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAA';
        // Reverting to a simpler reliable beep URL or known short base64 if above fails? 
        // Let's use a very standard "Chime" base64 that is commonly used in examples.
        // Actually, let's just use a simple frequency standard web audio beep to be 100% sure if file fails?
        // No, user expects a "tone".
        // Let's try this shorter widely used "ding" base64:

        const simpleDing = 'data:audio/wav;base64,UklGRl9vT1dAVEZnuFNXTXAfAAAAAAQAJEIAAAABAAEARKwAAIhYAQACABAAZGF0YT';

        // I will use a generated beep helper instead to GUARANTEE it works without file issues.
        // Initialize Notification Sound
        // Initialize Audio Context
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        // Unlock AudioContext on first interaction
        const unlockAudio = () => {
            if (this.audioCtx) {
                if (this.audioCtx.state === 'suspended') {
                    this.audioCtx.resume();
                }
                // Play silent buffer to fully unlock
                const buffer = this.audioCtx.createBuffer(1, 1, 22050);
                const source = this.audioCtx.createBufferSource();
                source.buffer = buffer;
                source.connect(this.audioCtx.destination);
                source.start(0);
                console.log('AudioContext Attempted Unlock');
            }
            document.removeEventListener('click', unlockAudio);
            document.removeEventListener('keydown', unlockAudio);
            document.removeEventListener('touchstart', unlockAudio);
        };
        document.addEventListener('click', unlockAudio);
        document.addEventListener('keydown', unlockAudio);
        document.addEventListener('touchstart', unlockAudio);
        document.addEventListener('click', unlockAudio);
        document.addEventListener('keydown', unlockAudio);

        // Start Polling for Real-time Updates
        Store.startPolling();
        Store.onUpdate = (newItems) => {
            console.log('New updates detected:', newItems);

            // Always update notification badge
            this.renderNotifications();

            // Play sound if any new items are high-priority
            if (newItems.length > 0) {
                this.playNotificationSound();
            }

            // Refresh specific views if active
            const currentHash = window.location.hash.replace('#', '');

            if (newItems.includes('laundry')) {
                // If laundry section is active OR modal is open
                try { this.renderLaundry(); } catch (e) { }
            }

            if (newItems.includes('restaurant')) {
                try { this.renderRestaurant(); } catch (e) { }
            }
        };


        // Check Password Status - Logic Revised
        const adminPass = Store.getAdminPassword(); // This is now reading from cache, so Sync is fine!
        if (!adminPass) {
            // Show Setup Modal
            const setupModal = document.getElementById('setup-modal');
            if (setupModal) setupModal.classList.remove('hidden');
        } else {
            // Show Login Modal
            this.loginModal = document.getElementById('login-modal');
            if (this.loginModal) {
                this.loginModal.classList.remove('hidden');
            }
        }

        this.render();
    },

    applyRole(role) {
        // Elements to toggle
        // Elements to toggle
        const navLinks = document.querySelectorAll('.nav-link');
        // Hide Dash, Rooms, Guests, Reports, Accounts from Reception
        // Keep: Bookings, Restaurant, Laundry
        const sections = ['dashboard', 'rooms', 'guests', 'reports'];

        const settingsBtn = document.getElementById('settings-btn');

        if (role === 'Reception') {
            // Hide everything except bookings
            navLinks.forEach(link => {
                const target = link.dataset.target;
                if (sections.includes(target)) {
                    link.style.display = 'none';
                } else {
                    link.style.display = 'flex';
                }
            });

            if (settingsBtn) settingsBtn.style.display = 'none';

            // Force switch to bookings if current view is hidden
            const currentHash = window.location.hash.replace('#', '') || 'dashboard';
            if (sections.includes(currentHash)) {
                document.querySelector('[data-target="bookings"]').click();
            }
        } else {
            // Show All (Admin)
            navLinks.forEach(link => link.style.display = 'flex');
            if (settingsBtn) settingsBtn.style.display = 'block'; // or inline-flex
        }
    },

    cacheDOM() {
        this.navLinks = document.querySelectorAll('.nav-link');
        this.sections = document.querySelectorAll('.view-section');
        this.pageTitle = document.getElementById('page-title');
        this.roomsGrid = document.querySelector('.rooms-grid');
        this.bookingsList = document.getElementById('bookings-list');
        this.guestsList = document.getElementById('guests-list');
        this.roomFilterSelect = document.getElementById('room-filter-select');

        // Modal Elements
        this.modal = document.getElementById('booking-modal');
        this.bookingForm = document.getElementById('booking-form');
        this.roomSelect = document.getElementById('room-select');

        // Laundry Modal
        this.laundryModal = document.getElementById('laundry-modal');
        this.laundryForm = document.getElementById('laundry-form');
        this.laundryRoomSelect = document.getElementById('laundry-room-select');
        this.laundryReportModal = document.getElementById('laundry-report-modal');

        // Restaurant Modal
        this.restaurantModal = document.getElementById('restaurant-modal');
        this.restaurantForm = document.getElementById('restaurant-form');
        this.restaurantRoomSelect = document.getElementById('restaurant-room-select');
        this.restaurantRoomList = document.getElementById('restaurant-room-list');
        this.restaurantReportModal = document.getElementById('restaurant-report-modal');


        // Room Modal
        this.roomModal = document.getElementById('room-modal');
        this.roomForm = document.getElementById('room-form');

        // Guest Modal
        this.guestModal = document.getElementById('guest-modal');
        this.guestForm = document.getElementById('guest-form');

        // Settings Modal
        this.settingsModal = document.getElementById('settings-modal');
        this.settingsForm = document.getElementById('settings-form');



        // Main Report Dates
        this.reportStartDate = document.getElementById('report-start-date');
        this.reportEndDate = document.getElementById('report-end-date');
    },

    bindEvents() {
        this.navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = link.dataset.target;

                // Update active link (UI First)
                this.navLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');

                // Update title
                const span = link.querySelector('span:last-child');
                if (span) this.pageTitle.textContent = span.textContent;

                // Then switch logic (checking for errors)
                try {
                    this.switchSection(targetId);
                } catch (err) {
                    console.error('Navigation Error:', err);
                }
            });
        });

        // Form Submit
        if (this.bookingForm) {
            this.bookingForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handlers.submitBooking(new FormData(e.target));
            });
        }

        if (this.roomForm) {
            this.roomForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handlers.submitRoom(new FormData(e.target));
            });
        }

        // Guest Modal
        this.guestModal = document.getElementById('guest-modal');
        this.guestForm = document.getElementById('guest-form');

        if (this.guestForm) {
            this.guestForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handlers.submitGuest(new FormData(e.target));
            });
        }

        // Laundry Form
        if (this.laundryForm) {
            this.laundryForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handlers.submitLaundryOrder(new FormData(e.target));
            });
        }

        // Restaurant Form
        if (this.restaurantForm) {
            this.restaurantForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handlers.submitRestaurantOrder(new FormData(e.target));
            });
        }

        if (this.settingsForm) {
            this.settingsForm.addEventListener('submit', (e) => {
                e.preventDefault();
                app.handlers.submitSettings(new FormData(e.target));
            });
        }

        // Reception Login Enter Key
        const receptionPassInput = document.getElementById('reception-password');
        if (receptionPassInput) {
            receptionPassInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.handlers.submitReceptionLogin();
                }
            });
        }



        // Setup Form Submit
        const setupForm = document.getElementById('setup-form');
        if (setupForm) {
            setupForm.addEventListener('submit', (e) => {
                e.preventDefault();
                app.handlers.submitSetupPassword(new FormData(e.target));
            });
        }

        // Admin Login Enter Key
        const adminPassInput = document.getElementById('admin-password');
        if (adminPassInput) {
            adminPassInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.handlers.submitAdminLogin();
                }
            });
        }

        // Close Notifications on Click Outside
        window.addEventListener('click', (e) => {
            const wrapper = document.querySelector('.notification-wrapper');
            if (wrapper && !wrapper.contains(e.target)) {
                const dropdown = document.getElementById('notification-dropdown');
                if (dropdown && !dropdown.classList.contains('hidden')) {
                    dropdown.classList.add('hidden');
                }
            }
        });





        // Play Sound on Notification
        window.addEventListener('notification-added', () => {
            this.playNotificationSound();
        });

        // Room Filter - Direct Binding
        if (this.roomFilterSelect) {
            this.roomFilterSelect.addEventListener('change', (e) => {
                console.log('Select changed to:', e.target.value);
                this.handlers.setRoomFilter(e.target.value);
            });
        }
    },

    switchSection(targetId) {
        // Track History for Back Button
        if (this.activeSection && this.activeSection !== targetId) {
            this.previousSection = this.activeSection;
        }
        this.activeSection = targetId;

        this.sections.forEach(section => {
            if (section.id === targetId) {
                section.classList.remove('hidden');
                section.classList.add('active');
            } else {
                section.classList.add('hidden');
                section.classList.remove('active');
            }
        });

        // Refresh data when switching
        // Refresh data when switching
        try { if (targetId === 'rooms') this.renderRooms(); } catch (e) { console.error(e); }
        try { if (targetId === 'bookings') this.renderBookings(); } catch (e) { console.error(e); }
        try { if (targetId === 'guests') this.renderGuests(); } catch (e) { console.error(e); }
        try { if (targetId === 'reports') this.renderReports(); } catch (e) { console.error(e); }
        try { if (targetId === 'laundry') this.renderLaundry(); } catch (e) { console.error(e); }
        try { if (targetId === 'restaurant') this.renderRestaurant(); } catch (e) { console.error(e); }

    },

    goBack() {
        if (this.previousSection) {
            this.switchSection(this.previousSection);
            // Update Sidebar UI to reflect change
            const link = document.querySelector(`.nav-link[data-target="${this.previousSection}"]`);
            if (link) {
                this.navLinks.forEach(l => l.classList.remove('active'));
                link.classList.add('active');
                // Update Title
                this.pageTitle.textContent = link.querySelector('span:last-child').textContent;
            }
        } else {
            // Default to dashboard
            this.switchSection('dashboard');
        }
    },

    render() {
        // Initial render
        // Auto-trigger Full Screen on first interaction
        const enableFullScreen = () => {
            app.handlers.toggleFullScreen();
            document.removeEventListener('click', enableFullScreen);
        };
        document.addEventListener('click', enableFullScreen);
        this.renderRooms();
        this.renderBookings();
        this.renderGuests();
        this.renderProfile();
        this.renderStats();
        this.renderStats();
        // Check for notifications
        this.handlers.checkNotifications();

        // Start Clock
        this.updateTime();
        setInterval(() => {
            this.updateTime();
            // this.handlers.checkNotifications(); // Removed: Now handled by Store Polling
        }, 1000);

        // Start Real-Time Polling (3s interval)
        Store.onUpdate = (changedItems) => {
            console.log('Remote changes detected:', changedItems);

            if (changedItems.includes('notification')) {
                this.handlers.checkNotifications();
                this.playNotificationSound();
            }

            if (changedItems.includes('bookings')) {
                this.renderBookings();
                // Bookings affect stats
                this.renderStats();
            }

            if (changedItems.includes('rooms')) {
                this.renderRooms();
                this.renderStats(); // Occupancy changes
            }

            if (changedItems.includes('laundry')) {
                this.renderLaundry();
            }

            if (changedItems.includes('restaurant')) {
                this.renderRestaurant();
            }

            if (changedItems.includes('guests')) {
                this.renderGuests();
            }
        };

        Store.startPolling(3000);
    },

    updateTime() {
        try {
            const display = document.getElementById('datetime-display');
            if (display) {
                const now = new Date();

                // Time
                const timeOptions = { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true };
                const timeStr = now.toLocaleTimeString('en-US', timeOptions);

                // Date
                const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
                const dateStr = now.toLocaleDateString('ar-EG', dateOptions);

                display.innerHTML = `
                    <div style="font-size: 1.1rem; line-height: 1; font-weight: 700;">${timeStr}</div>
                    <div style="font-size: 0.85rem; opacity: 0.9; margin-top: 2px;">${dateStr}</div>
                `;
                display.style.textAlign = 'center';
                display.style.direction = 'ltr';
            }
        } catch (e) {
            console.error('Time Update Error:', e);
        }
    },

    async playNotificationSound() {
        console.log('Playing Notification Sound...');

        // VISUAL FEEDBACK: Flash the bell icon
        const bell = document.querySelector('.material-symbols-rounded:has(+ #notification-badge)') || document.querySelector('.fa-bell');
        if (bell) {
            bell.style.transition = 'color 0.2s';
            const originalColor = bell.style.color;
            bell.style.color = 'var(--danger)';
            setTimeout(() => bell.style.color = originalColor, 500);
        }

        // AUDIO FEEDBACK: Simple + Robust
        try {
            const audio = document.getElementById('notification-sound');
            if (audio) {
                audio.currentTime = 0;
                // Promise-based play to handle autoplay policies
                audio.play().catch(err => {
                    console.warn('HTML5 Audio Play blocked/failed:', err);
                    // Fallback to AudioContext if HTML5 Audio fails
                    this.playAudioContextSound();
                });
            } else {
                this.playAudioContextSound();
            }
        } catch (err) {
            console.error('Sound Error:', err);
        }
    },

    playAudioContextSound() {
        try {
            if (!this.audioCtx) {
                this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (this.audioCtx.state === 'suspended') {
                this.audioCtx.resume();
            }
            const now = this.audioCtx.currentTime;

            // Ding
            const osc1 = this.audioCtx.createOscillator();
            const gain1 = this.audioCtx.createGain();
            osc1.type = 'triangle';
            osc1.frequency.setValueAtTime(880, now);
            osc1.connect(gain1);
            gain1.connect(this.audioCtx.destination);
            osc1.start(now);
            gain1.gain.setValueAtTime(0.3, now);
            gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
            osc1.stop(now + 0.3);

            // Dong
            const osc2 = this.audioCtx.createOscillator();
            const gain2 = this.audioCtx.createGain();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(698.46, now + 0.2);
            osc2.connect(gain2);
            gain2.connect(this.audioCtx.destination);
            osc2.start(now + 0.2);
            gain2.gain.setValueAtTime(0.3, now + 0.2);
            gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
            osc2.stop(now + 0.8);
        } catch (e) {
            console.error('AudioContext Fallback Failed:', e);
        }
    },

    renderProfile() {
        const profile = Store.getUserProfile();
        const profileEl = document.querySelector('.user-profile');
        if (profileEl) {
            profileEl.querySelector('.name').textContent = profile.name;
            const roleName = profile.role === 'Reception' ? 'موظف حجوزات' : 'مدير النظام';
            profileEl.querySelector('.role').textContent = roleName;
        }
    },

    renderRooms() {
        this.checkAutoCheckouts(); // Ensure status is up-to-date before rendering
        const allRooms = Store.getRooms();

        // Calculate Stats (Based on ALL rooms)
        const total = allRooms.length;
        const available = allRooms.filter(r => r.status === 'Available').length;
        const occupied = allRooms.filter(r => r.status === 'Occupied').length;
        const cleaning = allRooms.filter(r => r.status === 'Cleaning').length;

        const statsBar = document.getElementById('room-stats-bar');
        if (statsBar) {
            const makeBadge = (count, label, color, filterVal) => `
                <div class="stat-badge" onclick="app.handlers.setRoomFilter('${filterVal}')" 
                     style="background-color: ${color}; cursor: pointer; transition: transform 0.2s; ${this.currentRoomFilter === filterVal ? 'border: 2px solid #000; transform: scale(1.05);' : ''}">
                    <span>${label}:</span>
                    <span>${count}</span>
                </div>
            `;

            statsBar.innerHTML =
                makeBadge(available, 'متاحة', 'var(--success)', 'Available') +
                makeBadge(occupied, 'مشغولة', 'var(--danger)', 'Occupied') +
                makeBadge(cleaning, 'تنظيف', 'var(--warning)', 'Cleaning') +
                makeBadge(total, 'الكلي', 'var(--text-main)', 'all');
        }

        // Filter Rooms for Display
        const filter = this.currentRoomFilter || 'all';
        console.log('Rendering Rooms. Filter:', filter);

        // Sync Select Box
        const select = document.getElementById('room-filter-select');
        if (select) select.value = filter;

        let displayRooms = allRooms;

        if (filter !== 'all') {
            displayRooms = allRooms.filter(r => r.status === filter);
        }
        console.log('Rooms matched:', displayRooms.length);

        if (this.roomsGrid) {
            if (displayRooms.length === 0) {
                const emptyMsg = filter === 'all' ? 'لا توجد غرف مضافة' : `لا توجد غرف بحالة "${this.translateStatus(filter)}"`;
                this.roomsGrid.innerHTML = `
                    <div class="empty-state" style="grid-column: 1 / -1;">
                        ${emptyMsg}
                    </div>
                 `;
            } else {
                this.roomsGrid.innerHTML = displayRooms.map(room => `
                    <div class="room-card">
                        <div style="font-size: 3rem; color: var(--primary); margin-bottom: 0.5rem;">
                            <span class="material-symbols-rounded">bed</span>
                        </div>
                        <h4>غرفة ${room.id}</h4>
                        <p style="color: var(--text-secondary); margin-bottom: 0.25rem">${room.type}</p>


                        <div style="
                            display: inline-block;
                            padding: 0.25rem 0.75rem;
                            border-radius: 1rem;
                            background: ${this.getStatusColor(room.status)};
                            color: white;
                            font-size: 0.8rem;
                            margin-bottom: 1rem;
                        ">${this.translateStatus(room.status)}</div>
                        
                        <div class="actions" style="border-top: 1px solid var(--border); padding-top: 0.5rem; display: flex; justify-content: center; gap: 0.5rem;">
                             <button class="icon-btn" onclick="app.handlers.editRoom('${room.id}')" title="تعديل">
                                <span class="material-symbols-rounded" style="font-size: 1.2rem;">edit</span>
                            </button>
                             <button class="icon-btn js-qr-btn" data-room-id="${room.id}" title="QR Code">
                                <span class="material-symbols-rounded" style="font-size: 1.2rem; color: var(--text-main);">qr_code_2</span>
                            </button>
                            <button class="icon-btn" onclick="app.handlers.deleteRoom('${room.id}')" title="حذف" style="color: var(--danger);">
                                <span class="material-symbols-rounded" style="font-size: 1.2rem;">delete</span>
                            </button>
                        </div>
                    </div>
                `).join('');
            }
        }
    },

    getStatusColor(status) {
        switch (status) {
            case 'Available': return 'var(--success)';
            case 'Occupied': return 'var(--danger)';
            case 'Cleaning': return 'var(--warning)';
            default: return 'gray';
        }
    },

    translateStatus(status) {
        const map = {
            'Available': 'متاحة',
            'Occupied': 'مشغولة',
            'Cleaning': 'تنظيف'
        };
        return map[status] || status;
    },

    // Handlers defined below
    handlers: {
        // ... other handlers
        setRoomFilter(status) {
            console.log('Filtering rooms by:', status);
            app.currentRoomFilter = status;
            app.renderRooms();
        },

        openQrModal(roomId) {
            console.log('openQrModal called for room:', roomId);
            // alert('DEBUG: QR Clicked for room ' + roomId); // Commented out for production
            const modal = document.getElementById('qr-modal');
            const img = document.getElementById('qr-image');
            const link = document.getElementById('qr-link');
            const title = document.getElementById('qr-room-title');

            // Fallback logic for URL
            let baseUrl;
            if (app.config && app.config.qrBaseUrl) {
                baseUrl = app.config.qrBaseUrl;
            } else {
                console.warn('App config missing, using window.location fallback');
                baseUrl = `${window.location.protocol}//${window.location.hostname}:${window.location.port || '3000'}/guest.html`;
            }

            const url = `${baseUrl}?room=${roomId}`;

            // Set Link
            link.href = url;
            link.textContent = url;

            // Set Image (using qrserver API for simplicity)
            img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`;

            title.textContent = `غرفة ${roomId}`;
            modal.classList.remove('hidden');
            modal.style.display = 'flex'; // Force show
        },

        closeQrModal() {
            const modal = document.getElementById('qr-modal');
            modal.classList.add('hidden');
            modal.style.display = 'none'; // Force hide
        },

        printQrCode() {
            const img = document.getElementById('qr-image');
            const newWindow = window.open('', '_blank');
            newWindow.document.write(`
                <html>
                <head><title>Print QR</title></head>
                <body style="text-align:center; padding-top: 50px;">
                    <h2>${document.getElementById('qr-room-title').textContent}</h2>
                    <img src="${img.src}" style="width: 300px; height: 300px;">
                    <p>Scan to Order / امسح للطلب</p>
                    <script>window.print(); window.close();</script>
                </body>
                </html>
            `);
            newWindow.document.close();
        },

        copyPublicLink() {
            if (app.config && app.config.qrBaseUrl) {
                // Remove /guest.html to get the base domain
                const url = app.config.qrBaseUrl.replace('/guest.html', '');
                navigator.clipboard.writeText(url).then(() => {
                    alert('تم نسخ الرابط العام: ' + url);
                }).catch(err => {
                    console.error('Failed to copy: ', err);
                    prompt('الرابط العام:', url);
                });
            }
        },
    },

    renderBookings() {
        let bookings = Store.getBookings();
        const guests = Store.getGuests();
        const rooms = Store.getRooms();

        // Filter by Search
        const searchInput = document.getElementById('booking-search');
        if (searchInput && searchInput.value) {
            const term = searchInput.value.toLowerCase();
            bookings = bookings.filter(b => {
                const guest = guests.find(g => g.id == b.guestId);
                return guest && guest.name.toLowerCase().includes(term);
            });
        }

        if (this.bookingsList) {
            this.bookingsList.innerHTML = bookings.map(booking => {
                const guest = guests.find(g => g.id == booking.guestId) || { name: 'غير معروف' };
                const room = rooms.find(r => r.id == booking.roomId) || { id: '?' };
                const foodMap = {
                    'None': 'بدون طعام',
                    'Breakfast': 'إفطار صباحي',
                    'FullBoard': 'وجبات كاملة'
                };
                const start = new Date(booking.checkIn);
                const end = new Date(booking.checkOut);
                const nights = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
                const nightsDisplay = nights > 0 ? nights : 0;

                return `
                    <tr>
                        <td>${booking.id}</td>
                        <td>${guest.name}</td>
                        <td>${room.id}</td>
                        <td>${booking.checkIn}</td>
                        <td>${booking.checkOut}</td>
                        <td>${nightsDisplay}</td>
                        <td>
                            ${booking.price.toLocaleString()} ${booking.currency}
                        </td>
                        <td>
                            ${foodMap[booking.foodOption] || 'بدون طعام'}
                        </td>
                        <td>
                            <span style="
                                background-color: ${(booking.paidAmount >= booking.price && booking.price > 0) ? 'var(--success)' : 'var(--danger)'};
                                color: white;
                                padding: 0.25rem 0.5rem;
                                border-radius: 1rem;
                                font-size: 0.85rem;
                            ">
                                ${(booking.paidAmount >= booking.price && booking.price > 0) ? 'واصل' : 'غير واصل'}
                            </span>
                        </td>
                        <td>
                            <button class="icon-btn" onclick="app.handlers.editBooking('${booking.id}')" title="تعديل">
                                <span class="material-symbols-rounded">edit</span>
                            </button>
                            <button class="icon-btn" onclick="app.handlers.deleteBooking('${booking.id}')" title="حذف" style="color: var(--danger)">
                                <span class="material-symbols-rounded">delete</span>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        }
    },

    renderGuests() {
        let guests = Store.getGuests();
        const bookings = Store.getBookings();

        // Filter by Search
        const searchInput = document.getElementById('guest-search');
        if (searchInput && searchInput.value) {
            const term = searchInput.value.toLowerCase();
            guests = guests.filter(g => g.name.toLowerCase().includes(term));
        }

        if (this.guestsList) {
            this.guestsList.innerHTML = guests.map(guest => {
                // Find latest booking for this guest
                const guestBookings = bookings.filter(b => b.guestId === guest.id);
                // Sort by checkIn date descending
                guestBookings.sort((a, b) => new Date(b.checkIn) - new Date(a.checkIn));
                const lastBooking = guestBookings[0];

                const checkIn = lastBooking ? lastBooking.checkIn : '-';
                const checkOut = lastBooking ? lastBooking.checkOut : '-';

                let nightsDisplay = '-';
                if (lastBooking && lastBooking.checkIn && lastBooking.checkOut) {
                    const start = new Date(lastBooking.checkIn);
                    const end = new Date(lastBooking.checkOut);
                    const diff = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
                    nightsDisplay = diff > 0 ? diff : 0;
                }

                let priceDisplay = '-';
                if (lastBooking) {
                    const p = parseFloat(lastBooking.price) || 0;
                    if (lastBooking.currency === 'USD') {
                        priceDisplay = `$${p.toLocaleString()}`;
                    } else {
                        priceDisplay = `${p.toLocaleString()} د.ع`;
                    }
                }

                return `
                <tr>
                    <td>${guest.name}</td>
                    <td style="font-weight: bold; color: var(--primary);">${lastBooking ? lastBooking.roomId : '-'}</td>
                    <td dir="ltr">${priceDisplay}</td>
                    <td>${guest.phone || '-'}</td>
                    <td>${guest.country || '-'}</td>
                    <td>${checkIn}</td>
                    <td>${checkOut}</td>
                    <td>${nightsDisplay}</td>
                    <td>
                        <button class="icon-btn" onclick="app.handlers.editGuest('${guest.id}')" title="تعديل">
                            <span class="material-symbols-rounded">edit</span>
                        </button>
                        <button class="icon-btn" onclick="app.handlers.deleteGuest('${guest.id}')" title="حذف" style="color: var(--danger)">
                            <span class="material-symbols-rounded">delete</span>
                        </button>
                    </td>
                </tr>
            `}).join('');
        }
    },

    renderStats() {
        const rooms = Store.getRooms();
        const bookings = Store.getBookings();

        // 1. Occupancy
        const totalRooms = rooms.length;
        const occupiedRooms = rooms.filter(r => r.status === 'Occupied' || r.status === 'Cleaning').length; // Cleaning counts as occupied for ops usually, or we can separate
        const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

        const occupancyEl = document.getElementById('stat-occupancy');
        if (occupancyEl) {
            occupancyEl.textContent = `${occupancyRate}% (${occupiedRooms}/${totalRooms})`;
        }

        // 2. Revenue (Simple: sum of prices of occupied rooms * 1 night for 'Today' estimate, or from bookings)
        // 2. Revenue (Daily Run Rate)
        let dailyRevenueUSD = 0;
        let dailyRevenueIQD = 0;

        rooms
            .filter(r => r.status === 'Occupied')
            .forEach(room => {
                const activeBooking = bookings.find(b => b.roomId == room.id && b.status === 'Active');
                if (activeBooking) {
                    const paid = parseFloat(activeBooking.paidAmount) || 0;
                    // Calculate nightly share roughly for stats or use stored total
                    // Since price in booking is TOTAL, we need nightly.
                    // Need nights count to get nightly rate.
                    const nights = Math.ceil((new Date(activeBooking.checkOut) - new Date(activeBooking.checkIn)) / (1000 * 60 * 60 * 24));
                    const nightly = nights > 0 ? (paid / nights) : paid;

                    if (activeBooking.currency === 'IQD') {
                        dailyRevenueIQD += nightly;
                    } else {
                        dailyRevenueUSD += nightly;
                    }
                } else {
                    // No active booking found or unpaid
                    dailyRevenueUSD += 0;
                }
            });

        // 2a. Add Laundry Revenue (Today)
        const laundry = Store.getLaundryOrders();
        const revenueTodayStr = new Date().toLocaleDateString('en-CA');
        laundry.forEach(order => {
            if (order.date === revenueTodayStr) {
                const price = parseFloat(order.totalPrice) || parseFloat(order.price) || 0;
                if (order.currency === 'USD') dailyRevenueUSD += price;
                else dailyRevenueIQD += price;
            }
        });

        // 2b. Add Restaurant Revenue (Today)
        const restaurant = Store.getRestaurantOrders();
        restaurant.forEach(order => {
            if (order.date === revenueTodayStr && order.status !== 'Cancelled') {
                const price = parseFloat(order.totalPrice) || parseFloat(order.price) || 0;
                if (order.currency === 'USD') dailyRevenueUSD += price;
                else dailyRevenueIQD += price;
            }
        });

        dailyRevenueUSD = Math.round(dailyRevenueUSD);
        dailyRevenueIQD = Math.round(dailyRevenueIQD);

        const revenueEl = document.getElementById('stat-revenue');
        if (revenueEl) {
            revenueEl.innerHTML = totalRooms > 0
                ? `<div style="display:flex; flex-direction:column; gap:0.2rem; line-height:1.2;">
                    <span>$${dailyRevenueUSD.toLocaleString()}</span>
                    <span style="font-size: 0.8em; color: var(--text-secondary);">${dailyRevenueIQD.toLocaleString()} د.ع</span>
                   </div>`
                : '$0';
        }

        // 3. Check-ins (Today)
        const todayStr = new Date().toLocaleDateString('en-CA');
        const checkins = bookings.filter(b => b.checkIn === todayStr).length;
        const checkouts = bookings.filter(b => b.checkOut === todayStr).length;

        const checkinsEl = document.getElementById('stat-checkins');
        if (checkinsEl) checkinsEl.textContent = checkins;

        const checkoutsEl = document.getElementById('stat-checkouts');
        if (checkoutsEl) checkoutsEl.textContent = checkouts;
    },

    checkAutoCheckouts() {
        const bookings = Store.getBookings();
        const rooms = Store.getRooms();
        const now = new Date();
        // Manual YYYY-MM-DD formatting to match input type="date"
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const today = `${year}-${month}-${day}`;

        const currentHour = now.getHours();
        let changed = false;

        bookings.forEach(booking => {
            if (booking.status === 'Active') {
                // Check if checkout Date is in the past OR (Today AND it's 11 AM or later)
                if (booking.checkOut < today || (booking.checkOut === today && currentHour >= 11)) {
                    // Mark booking as completed
                    booking.status = 'Completed';
                    Store.updateBooking(booking); // Sync change
                    changed = true;

                    // Free up the room
                    const roomIndex = rooms.findIndex(r => r.id == booking.roomId);
                    if (roomIndex > -1) {
                        const room = rooms[roomIndex];
                        room.status = 'Cleaning';
                        Store.updateRoom(room); // Sync change

                        // Trigger Notification
                        Store.addNotification({
                            id: Date.now() + Math.random(),
                            title: `<span style="color: var(--warning);">الغرفة <span style="font-weight: 900; font-size: 1.1em;">${room.id}</span> تحتاج تنظيف</span>`,
                            message: `تم تسجيل المغادرة للغرفة ${room.id} - يرجى التنظيف`,
                            type: 'warning',
                            date: new Date().toLocaleString('en-GB', { hour12: true }).replace('am', ' صباحاً').replace('pm', ' مساءً').replace('AM', ' صباحاً').replace('PM', ' مساءً'),
                            read: false
                        });
                    }
                } else {
                    // Integrity Check: If booking is Active, Room MUST be Occupied
                    const roomIndex = rooms.findIndex(r => r.id == booking.roomId);
                    if (roomIndex > -1) {
                        const room = rooms[roomIndex];
                        if (room.status !== 'Occupied') {
                            console.warn(`Fixing room status integrity for Room ${room.id} (Available -> Occupied)`);
                            room.status = 'Occupied';
                            Store.updateRoom(room);
                            changed = true;
                        }
                    }
                }
            }
        });

        if (changed) {
            console.log('Auto-checkout/Sync ran: Updates applied.');
        }
    },




    renderReports() {
        const bookings = Store.getBookings();

        // 1. Get Date Range
        const now = new Date();
        const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-CA');
        const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toLocaleDateString('en-CA');

        // Init Dates if empty or not set
        if (!this.reportStartDate.value) this.reportStartDate.value = currentMonthStart;
        if (!this.reportEndDate.value) this.reportEndDate.value = currentMonthEnd;

        // Force reload from DOM if inputs were replaced? No, references should hold if not replaced.
        // Re-query if needed
        this.reportStartDate = document.getElementById('report-start-date');
        this.reportEndDate = document.getElementById('report-end-date');

        const startDate = new Date(this.reportStartDate.value);
        const endDate = new Date(this.reportEndDate.value);

        // Print Date Update
        const printDateEl = document.getElementById('print-date');
        if (printDateEl) {
            printDateEl.textContent = `من ${this.reportStartDate.value} إلى ${this.reportEndDate.value}`;
        }

        let dailyRevenueTodayUSD = 0;
        let dailyRevenueTodayIQD = 0;

        let rangeRevenueUSD = 0;
        let rangeRevenueIQD = 0;

        let totalRevenueUSD = 0;
        let totalRevenueIQD = 0;
        let totalPendingUSD = 0;
        let totalPendingIQD = 0;

        let rangePendingUSD = 0;
        let rangePendingIQD = 0;

        let dailyPendingTodayUSD = 0;
        let dailyPendingTodayIQD = 0;

        // Total All Time
        bookings.forEach(b => {
            const price = parseFloat(b.totalPrice) || parseFloat(b.price) || 0;
            const paid = parseFloat(b.paidAmount) || 0;
            const pending = Math.max(0, price - paid);

            if (b.currency === 'IQD') {
                totalRevenueIQD += paid;
                totalPendingIQD += pending;
            } else {
                totalRevenueUSD += paid;
                totalPendingUSD += pending;
            }
        });

        // Iterate Days in Range
        const dailyStats = [];
        const daysNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        const todayStr = new Date().toLocaleDateString('en-CA');

        // Clone start to iterate
        const loopDate = new Date(startDate);

        // Safety Break for infinite loops
        let safety = 0;
        while (loopDate <= endDate && safety < 3660) {
            const dateStr = loopDate.toLocaleDateString('en-CA');
            const dayName = daysNames[loopDate.getDay()];

            let activeCount = 0;
            let dayUSD = 0;
            let dayIQD = 0;
            let dayPendingUSD = 0;
            let dayPendingIQD = 0;

            bookings.forEach(b => {
                // Check if this booking checks in on this day (User Request)
                if (b.checkIn === dateStr) {
                    const price = parseFloat(b.totalPrice) || parseFloat(b.price) || 0;
                    const paid = parseFloat(b.paidAmount) || 0;
                    const pending = Math.max(0, price - paid);

                    activeCount++;

                    if (b.currency === 'IQD') {
                        dayIQD += paid;
                        dayPendingIQD += pending;
                    } else {
                        dayUSD += paid;
                        dayPendingUSD += pending;
                    }
                }
            });

            // Add Laundry Revenue (DISABLED per user request)
            /*
            const laundryOrders = Store.getLaundryOrders();
            laundryOrders.forEach(o => {
                if (o.date === dateStr && o.status !== 'Cancelled') { 
                    const price = parseFloat(o.totalPrice) || parseFloat(o.price) || 0;
                    if (o.currency === 'USD') {
                        dayUSD += price;
                    } else {
                        dayIQD += price;
                    }
                }
            });
            */

            // Add Restaurant Revenue (DISABLED per user request)
            /*
            const restaurantOrders = Store.getRestaurantOrders();
            restaurantOrders.forEach(o => {
                // Restaurant orders date format matches YYYY-MM-DD
                if (o.date === dateStr && o.status !== 'Cancelled') {
                    const price = parseFloat(o.totalPrice) || parseFloat(o.price) || 0;
                    if (o.currency === 'USD') {
                        dayUSD += price;
                    } else {
                        dayIQD += price;
                    }
                }
            });
            */

            rangeRevenueUSD += dayUSD;
            rangeRevenueIQD += dayIQD;
            rangePendingUSD += dayPendingUSD;
            rangePendingIQD += dayPendingIQD;

            if (dateStr === todayStr) {
                dailyRevenueTodayUSD = dayUSD;
                dailyRevenueTodayIQD = dayIQD;
                dailyPendingTodayUSD = dayPendingUSD;
                dailyPendingTodayIQD = dayPendingIQD;
            }

            if (activeCount > 0 || dayUSD > 0 || dayIQD > 0) {
                dailyStats.push({
                    date: dateStr,
                    dayName: dayName,
                    count: activeCount,
                    revenueUSD: dayUSD,
                    revenueIQD: dayIQD
                });
            }

            // Next Day
            loopDate.setDate(loopDate.getDate() + 1);
            safety++;
        }

        // Sort descending by date
        dailyStats.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Update Cards
        const formatDual = (usd, iqd, pUsd = 0, pIqd = 0) => {
            const hasPending = pUsd > 0 || pIqd > 0;
            return `
                <div style="display:flex; flex-direction:column; gap:0.2rem; line-height:1.2;">
                     <div style="color: var(--success); font-weight:bold;">
                        <span>$${Math.round(usd).toLocaleString()}</span>
                        <span style="font-size: 0.8em; opacity: 0.8;"> | ${Math.round(iqd).toLocaleString()} د.ع</span>
                        <span style="font-size: 0.7em;">(واصل)</span>
                     </div>
                     ${hasPending ? `
                     <div style="color: var(--danger); font-size: 0.9em; margin-top:2px;">
                        <span>$${Math.round(pUsd).toLocaleString()}</span>
                        <span style="font-size: 0.8em; opacity: 0.8;"> | ${Math.round(pIqd).toLocaleString()} د.ع</span>
                         <span style="font-size: 0.7em;">(غير واصل)</span>
                     </div>
                     ` : ''}
                </div>`;
        };

        // Today
        document.getElementById('report-daily').innerHTML = formatDual(dailyRevenueTodayUSD, dailyRevenueTodayIQD, dailyPendingTodayUSD, dailyPendingTodayIQD);

        // Range Total
        const monthlyLabel = document.querySelector('#report-monthly').parentElement.querySelector('h3');
        if (monthlyLabel) monthlyLabel.textContent = 'إيرادات الفترة';

        document.getElementById('report-monthly').innerHTML = formatDual(rangeRevenueUSD, rangeRevenueIQD, rangePendingUSD, rangePendingIQD);

        // Total All Time
        document.getElementById('report-total').innerHTML = formatDual(totalRevenueUSD, totalRevenueIQD, totalPendingUSD, totalPendingIQD);

        // Render Table
        const tbody = document.getElementById('reports-list');
        if (tbody) {
            if (dailyStats.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="empty-state">لا توجد إيرادات في هذه الفترة</td></tr>';
            } else {
                tbody.innerHTML = dailyStats.map(stat => {
                    const isToday = stat.date === todayStr ? 'style="background-color: #f0f9ff;"' : '';
                    return `
                        <tr ${isToday}>
                            <td>
                                <span style="font-weight:bold; margin-left:5px;">${stat.dayName}</span>
                                <span style="color: var(--text-secondary); font-size:0.9em;">${stat.date}</span>
                            </td>
                            <td>${stat.count}</td>
                            <td dir="ltr">$${Math.round(stat.revenueUSD).toLocaleString()}</td>
                            <td dir="ltr">${Math.round(stat.revenueIQD).toLocaleString()} د.ع</td>
                        </tr>
                    `;
                }).join('');
            }
        }
    },

    renderLaundry() {
        const orders = Store.getLaundryOrders();
        const rooms = Store.getRooms();
        const guests = Store.getGuests();
        const bookings = Store.getBookings();

        // Calculate Revenue
        let totalUSD = 0;
        let totalIQD = 0;

        orders.forEach(order => {
            // Only count rendered services? For now count all.
            // If we want only 'Delivered', we can add: if (order.status === 'Delivered') ...
            if (order.currency === 'USD') {
                totalUSD += parseFloat(order.price) || 0;
            } else {
                totalIQD += parseFloat(order.price) || 0;
            }
        });

        const statsContainer = document.getElementById('laundry-stats');
        if (statsContainer) {
            statsContainer.innerHTML = `
                <div class="stat-badge" style="background-color: var(--text-main); color: white;">
                    <span>الإجمالي: $${totalUSD}</span>
                </div>
                <div class="stat-badge" style="background-color: var(--text-main); color: white;">
                    <span>الإجمالي: ${totalIQD.toLocaleString()} د.ع</span>
                </div>
            `;
        }

        const laundryList = document.getElementById('laundry-list');
        if (laundryList) {
            let orders = Store.getLaundryOrders();
            // Filter out Laundry Service orders (Guest App) per user request
            // Check both type (if future supported) and specific guest name used by App
            orders = orders.filter(o => o.type !== 'LaundryService' && o.guestName !== 'ضيف - تطبيق');

            if (!Array.isArray(orders) || orders.length === 0) {
                laundryList.innerHTML = '<tr><td colspan="7" class="empty-state">لا توجد طلبات غسيل</td></tr>';
                return;
            }

            laundryList.innerHTML = orders.map(order => {
                // 1. Try to use snapshot name
                let guestName = order.guestName || 'غير معروف';

                // 2. Fallback if unknown (for old orders)
                if (guestName === 'غير معروف') {
                    // Try finding active booking
                    const activeBooking = bookings.find(b => b.roomId == order.roomId && b.status === 'Active');
                    if (activeBooking) {
                        const g = guests.find(guest => guest.id == activeBooking.guestId);
                        if (g) guestName = g.name;
                    } else if (order.date) {
                        // Try historical lookup by date
                        const pastBooking = bookings.find(b =>
                            b.roomId == order.roomId &&
                            b.checkIn <= order.date &&
                            b.checkOut >= order.date
                        );
                        if (pastBooking) {
                            const g = guests.find(guest => guest.id == pastBooking.guestId);
                            if (g) guestName = g.name;
                        }
                    }
                }

                // Translate Status
                const statusMap = {
                    'Received': 'تم الاستلام',
                    'Washing': 'جاري الغسيل',
                    'Ready': 'جاهز',
                    'Delivered': 'تم التسليم'
                };

                const statusColors = {
                    'Received': 'var(--text-secondary)',
                    'Washing': 'var(--warning)',
                    'Ready': 'var(--primary)', // Sea Blue
                    'Delivered': 'var(--success)'
                };

                const priceDisplay = order.currency === 'USD'
                    ? `$${order.price}`
                    : `${order.price} د.ع`;

                // Format Room ID
                let displayRoomId = order.roomId;

                if (!displayRoomId && order.guestId) {
                    const activeBooking = bookings.find(b => b.guestId == order.guestId && b.status === 'Active');
                    if (activeBooking) {
                        displayRoomId = activeBooking.roomId;
                    } else if (order.date) {
                        const pastBooking = bookings.find(b =>
                            b.guestId == order.guestId &&
                            b.checkIn <= order.date &&
                            b.checkOut >= order.date
                        );
                        if (pastBooking) displayRoomId = pastBooking.roomId;
                    }
                }

                const roomDisplay = displayRoomId ? `${displayRoomId}` : '<span style="color:red">غير محدد</span>';

                return `
                    <tr>
                        <td>${order.id}</td>
                        <td>${roomDisplay}</td>
                        <td>${order.items}</td>
                        <td dir="ltr">${priceDisplay}</td>
                        <td>
                            <span style="
                                background-color: ${statusColors[order.status]};
                                color: white;
                                padding: 0.25rem 0.75rem;
                                border-radius: 1rem;
                                font-size: 0.85rem;
                            ">
                                ${statusMap[order.status] || order.status}
                            </span>
                        </td>
                        <td>
                             <button class="icon-btn" onclick="app.handlers.editLaundryOrder('${order.id}')" title="تعديل">
                                <span class="material-symbols-rounded">edit</span>
                            </button>
                            <button class="icon-btn" onclick="app.handlers.deleteLaundryOrder('${order.id}')" title="حذف" style="color: var(--danger);">
                                <span class="material-symbols-rounded">delete</span>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        }
    },

    getStatusColor(status) {
        switch (status) {
            case 'Available': return 'var(--success)';
            case 'Occupied': return 'var(--danger)';
            case 'Cleaning': return 'var(--warning)';
            default: return 'gray';
        }
    },

    translateStatus(status) {
        const map = {
            'Available': 'متاحة',
            'Occupied': 'مشغولة',
            'Cleaning': 'تنظيف'
        };
        return map[status] || status;
    },

    renderRestaurant() {
        // Stats
        let orders = Store.getRestaurantOrders();

        // Filter out Room Service orders (Guest App) per user request
        orders = orders.filter(o => o.type !== 'RoomService');
        // Always calculate and show stats as requested
        if (Array.isArray(orders)) {
            const today = new Date().toLocaleDateString('en-CA');
            const todayOrders = orders.filter(o => o.date === today);
            const revenueIQD = todayOrders.filter(o => o.currency === 'IQD').reduce((sum, o) => sum + o.price, 0);
            const revenueUSD = todayOrders.filter(o => o.currency === 'USD').reduce((sum, o) => sum + o.price, 0);

            const statsBar = document.getElementById('restaurant-stats');
            if (statsBar) {
                statsBar.innerHTML = `
                    <div class="stat-badge" style="background-color: var(--success);">
                        <span>إيراد اليوم (د.ع):</span>
                        <span>${revenueIQD.toLocaleString()}</span>
                    </div>
                    <div class="stat-badge" style="background-color: var(--success);">
                        <span>إيراد اليوم ($):</span>
                        <span>${revenueUSD.toLocaleString()}</span>
                    </div>
                `;
            }
        }

        const tbody = document.getElementById('restaurant-list');
        if (tbody) {
            let orders = Store.getRestaurantOrders();
            // Filter out Room Service orders (Guest App)
            orders = orders.filter(o => o.type !== 'RoomService');

            if (!Array.isArray(orders) || orders.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" class="empty-state">لا توجد طلبات مسجلة</td></tr>';
                return;
            }

            tbody.innerHTML = orders.map(order => {
                try {
                    // 1. Guest Name Lookup
                    let guestName = order.guestName || 'غير معروف';

                    if (guestName === 'غير معروف') {
                        // Try finding active booking
                        const bookings = Store.getBookings();
                        const guests = Store.getGuests();
                        const activeBooking = bookings.find(b => b.roomId == order.roomId && b.status === 'Active');

                        if (activeBooking) {
                            const g = guests.find(guest => guest.id == activeBooking.guestId);
                            if (g) guestName = g.name;
                        } else if (order.date) {
                            // Try historical lookup
                            const pastBooking = bookings.find(b =>
                                b.roomId == order.roomId &&
                                b.checkIn <= order.date &&
                                b.checkOut >= order.date
                            );
                            if (pastBooking) {
                                const g = guests.find(guest => guest.id == pastBooking.guestId);
                                if (g) guestName = g.name;
                            }
                        }
                    }

                    // 2. Room Display
                    let displayRoomId = '<span style="color:var(--text-secondary)">-</span>';
                    if (order.roomId) {
                        // If numeric, prefix
                        if (!isNaN(order.roomId)) {
                            displayRoomId = `غرفة ${order.roomId}`;
                        } else {
                            displayRoomId = order.roomId;
                        }
                    } else if (order.roomNumber) {
                        if (!isNaN(order.roomNumber)) {
                            displayRoomId = `غرفة ${order.roomNumber}`;
                        } else {
                            displayRoomId = order.roomNumber;
                        }
                    }

                    const statusMap = {
                        'Pending': 'قيد الانتظار',
                        'Cooking': 'جاري التحضير',
                        'Served': 'تم التقديم',
                        'Paid': 'تم الدفع'
                    };

                    const statusColors = {
                        'Pending': 'var(--warning)',
                        'Cooking': 'var(--info)',
                        'Served': 'var(--primary)',
                        'Paid': 'var(--success)'
                    };

                    return `
                <tr>
                    <td>${order.id}</td>
                    <td>${displayRoomId}</td>
                    <td>${guestName}</td>
                    <td style="white-space: pre-line;">${(() => {
                            if (typeof order.items === 'object') {
                                if (Array.isArray(order.items)) {
                                    return order.items.map(i => {
                                        if (typeof i === 'object' && i !== null) {
                                            return `${i.name || 'Unknown'} (x${i.qty || 1})`;
                                        }
                                        return i;
                                    }).join('\n');
                                }
                                return JSON.stringify(order.items);
                            }
                            return (order.items || '').replace(/```/g, '').replace(/`/g, '').trim();
                        })()}</td>
                     <td>${(order.price || 0).toLocaleString()} ${order.currency || 'IQD'}</td>
                    <td>
                        <span style="
                            background-color: ${statusColors[order.status] || 'gray'};
                            color: white;
                            padding: 0.25rem 0.5rem;
                            border-radius: 1rem;
                            font-size: 0.85rem;
                        ">
                            ${statusMap[order.status] || order.status}
                        </span>
                    </td>
                    <td>
                         <button class="icon-btn" onclick="app.handlers.editRestaurantOrder('${order.id}')" title="تعديل">
                            <span class="material-symbols-rounded">edit</span>
                        </button>
                        <button class="icon-btn" onclick="app.handlers.deleteRestaurantOrder('${order.id}')" title="حذف" style="color: var(--danger);">
                            <span class="material-symbols-rounded">delete</span>
                        </button>
                    </td>
                </tr>
            `;
                } catch (e) {
                    console.error('Error rendering order', e);
                    return `<tr><td colspan="7" style="color:red; text-align: center;">خطأ في عرض الطلب</td></tr>`;
                }
            }).join('');
        }
    },



    handlers: {
        toggleRoomFilter() {
            app.currentRoomFilter = app.currentRoomFilter === 'available' ? 'all' : 'available';
            const btn = document.getElementById('filter-rooms-btn');
            if (btn) {
                if (app.currentRoomFilter === 'available') {
                    btn.innerHTML = `
                        <span class="material-symbols-rounded">filter_list_off</span>
                        عرض الكل
                    `;
                    btn.style.backgroundColor = 'var(--text-secondary)';
                } else {
                    btn.innerHTML = `
                        <span class="material-symbols-rounded">filter_list</span>
                        عرض المتاحة
                    `;
                    btn.style.backgroundColor = 'var(--info)';
                }
            }
            app.renderRooms();
        },

        setupBookingForm(currentRoomId = null) {
            // Populate room select
            const rooms = Store.getRooms().filter(r => r.status === 'Available' || (currentRoomId && r.id == currentRoomId));

            if (app.roomSelect) {
                const typeMap = {
                    'Single': 'مفردة',
                    'Double': 'مزدوجة',
                    'Twin': 'ثنائية',
                    'Triple': 'ثلاثية',
                    'Suite': 'جناح'
                };
                app.roomSelect.innerHTML = `<option value="">اختر الغرفة...</option>` + rooms.map(r =>
                    `<option value="${r.id}" data-price="${r.price}" ${r.id == currentRoomId ? 'selected' : ''}>غرفة ${r.id} (${typeMap[r.type] || r.type})</option>`
                ).join('');

                const priceInput = document.getElementById('nightly-price-input');
                const currencySelect = document.getElementById('currency-select');
                const iqdHint = document.getElementById('price-iqd-hint');

                // Bind Calculation Events
                const calculate = (source) => {
                    const currency = currencySelect.value;

                    // Update price from room selection only if source is room-select
                    if (source === 'room') {
                        const roomOption = app.roomSelect.options[app.roomSelect.selectedIndex];
                        let defaultPrice = roomOption && roomOption.dataset.price ? parseFloat(roomOption.dataset.price) : 0;

                        // If current mode is IQD, show default price in IQD
                        if (currency === 'IQD') {
                            defaultPrice = defaultPrice * app.exchangeRate;
                        }

                        if (defaultPrice) priceInput.value = defaultPrice;
                    }

                    // Get input value
                    let val = parseFloat(priceInput.value) || 0;

                    // Normalize to USD for calculations
                    let priceUSD = val;
                    if (currency === 'IQD') {
                        priceUSD = val / app.exchangeRate;
                        iqdHint.textContent = `≈ $${Math.round(priceUSD)}`;
                    } else {
                        iqdHint.textContent = Math.round(val * app.exchangeRate).toLocaleString() + ' د.ع';
                    }

                    const checkIn = new Date(app.bookingForm.checkIn.value);
                    const checkOut = new Date(app.bookingForm.checkOut.value);

                    if (val > 0 && !isNaN(checkIn) && !isNaN(checkOut) && checkOut > checkIn) {
                        const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
                        const total = val * nights;
                        const totalFormatted = Math.round(total).toLocaleString();

                        let display = '';
                        if (currency === 'USD') {
                            display = `$${totalFormatted} / ${nights} ليلة`;
                        } else {
                            display = `${totalFormatted} د.ع / ${nights} ليلة`;
                        }

                        document.getElementById('total-price').textContent = display;
                    } else {
                        document.getElementById('total-price').textContent = '-';
                    }
                };

                app.roomSelect.onchange = () => calculate('room');
                priceInput.oninput = () => calculate('input');
                currencySelect.onchange = () => calculate('room'); // Recalculate/Convert when currency changes
                app.bookingForm.checkIn.onchange = () => calculate('date');
                app.bookingForm.checkOut.onchange = () => calculate('date');

                // Return calculate function in case we want to trigger it manually
                return calculate;
            }
        },

        openNewBooking() {
            app.handlers.setupBookingForm();
            app.modal.classList.remove('hidden');
        },

        closeModal() {
            app.modal.classList.add('hidden');
            app.bookingForm.reset();
            delete app.bookingForm.dataset.mode;
            delete app.bookingForm.dataset.oldRoomId;
            app.bookingForm.bookingId.value = '';
            app.modal.querySelector('h3').textContent = 'حجز جديد';
        },

        submitBooking(formData) {
            const bookingId = formData.get('bookingId');
            const guestName = formData.get('guestName');
            const guestPhone = formData.get('guestPhone');
            const guestCountry = formData.get('guestCountry');
            const roomId = formData.get('roomId');
            const checkIn = formData.get('checkIn');
            const checkOut = formData.get('checkOut');
            const foodOption = formData.get('foodOption');
            const paymentStatus = formData.get('paymentStatus');

            const bookingPriceVal = parseFloat(formData.get('nightlyPrice')) || 0;
            const currency = document.getElementById('currency-select').value;
            // Store raw price, do not convert
            let finalPrice = Math.round(bookingPriceVal);

            // Sync Room Price from Booking (Keep Room Base Price in USD for consistency)
            let roomUpdatePriceUSD = finalPrice;
            if (currency === 'IQD') {
                roomUpdatePriceUSD = Math.round(finalPrice / app.exchangeRate);
            }

            if (roomUpdatePriceUSD > 0) {
                const allRooms = Store.getRooms();
                const roomIdx = allRooms.findIndex(r => r.id == roomId);
                if (roomIdx > -1) {
                    allRooms[roomIdx].price = roomUpdatePriceUSD;
                    Store.updateRoom(allRooms[roomIdx]);
                }
            }

            const isEdit = app.bookingForm.dataset.mode === 'edit';

            if (isEdit) {
                // UPDATE EXISTING BOOKING
                const booking = Store.getBookings().find(b => b.id === bookingId);
                if (booking) {
                    // 1. Update Guest
                    const guest = Store.getGuests().find(g => g.id == booking.guestId);
                    if (guest) {
                        guest.name = guestName;
                        guest.phone = guestPhone;
                        guest.country = guestCountry;
                        Store.updateGuest(guest);
                    }

                    // 2. Handle Room Change
                    const oldRoomId = app.bookingForm.dataset.oldRoomId;
                    if (oldRoomId && oldRoomId != roomId) {
                        const rooms = Store.getRooms();
                        // Free old room
                        const oldRoomIndex = rooms.findIndex(r => r.id == oldRoomId);
                        if (oldRoomIndex > -1) {
                            rooms[oldRoomIndex].status = 'Cleaning';
                            // Notification for room swap
                            Store.addNotification({
                                id: Date.now(),
                                title: `<span style="color: var(--warning);">الغرفة <span style="font-weight: 900; font-size: 1.1em;">${oldRoomId}</span> تحتاج تنظيف</span>`,
                                message: `تم تغيير الغرفة ${oldRoomId} - يرجى التنظيف`,
                                type: 'warning',
                                date: new Date().toLocaleString('en-GB', { hour12: true }).replace('am', ' صباحاً').replace('pm', ' مساءً').replace('AM', ' صباحاً').replace('PM', ' مساءً'),
                                read: false
                            });





                        }

                        // Occupy new room
                        const newRoomIndex = rooms.findIndex(r => r.id == roomId);
                        if (newRoomIndex > -1) {
                            rooms[newRoomIndex].status = 'Occupied';
                            Store.updateRoom(rooms[newRoomIndex]);
                        }

                        // Update old room
                        if (oldRoomIndex > -1) {
                            Store.updateRoom(rooms[oldRoomIndex]);
                        }
                    }

                    // 3. Update Booking
                    booking.roomId = roomId;
                    booking.checkIn = checkIn;
                    booking.checkOut = checkOut;
                    booking.foodOption = foodOption || 'None';
                    // Only update price if it was re-calculated/entered, otherwise keep old? 
                    // For now, let's assume if they edit, they might change dates/room, so price recalculation logic in UI should have run.
                    // If price input is empty or 0, maybe keep old price? 
                    // Let's rely on what's in the form or keep old if 0.
                    if (finalPrice > 0) {
                        const nights = Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
                        booking.price = Math.round(finalPrice * nights);
                        booking.currency = currency;
                    }

                    if (paymentStatus === 'paid') {
                        booking.paidAmount = booking.price;
                    } else {
                        booking.paidAmount = 0;
                    }

                    Store.updateBooking(booking);
                    alert('تم تحديث الحجز بنجاح!');
                }

            } else {
                // CREATE NEW BOOKING
                // 1. Create Guest
                const newGuest = {
                    id: Date.now(),
                    name: guestName,
                    phone: guestPhone || '',
                    country: guestCountry || ''
                };

                // 2. Create Booking
                const nights = Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
                const totalPrice = Math.round(finalPrice * nights);

                const newBooking = {
                    id: 'BK-' + Math.floor(Math.random() * 1000),
                    guestId: newGuest.id,
                    roomId: roomId,
                    checkIn: checkIn,
                    checkOut: checkOut,
                    status: 'Active',
                    price: totalPrice,
                    paidAmount: (paymentStatus === 'paid' ? totalPrice : 0),
                    currency: currency,
                    foodOption: foodOption || 'None'
                };

                // 3. Save
                // const guests = Store.getGuests();
                // guests.push(newGuest); // Store.addGuest does this
                Store.addGuest(newGuest);

                Store.addBooking(newBooking);

                // 4. Update Room Status
                const rooms = Store.getRooms();
                const roomIndex = rooms.findIndex(r => r.id == roomId);
                if (roomIndex > -1) {
                    rooms[roomIndex].status = 'Occupied';
                    Store.updateRoom(rooms[roomIndex]);

                    // Notification for New Booking
                    Store.addNotification({
                        id: Date.now(),
                        title: `<span style="color: var(--warning);">الغرفة <span style="font-weight: 900; font-size: 1.1em;">${roomId}</span> مشغولة</span>`,
                        message: `تم إنشاء حجز جديد للغرفة ${roomId}`,
                        type: 'warning',
                        date: new Date().toLocaleString('en-GB', { hour12: true }).replace('am', ' صباحاً').replace('pm', ' مساءً').replace('AM', ' صباحاً').replace('PM', ' مساءً'),
                        read: false
                    });
                }

                alert('تم إضافة الحجز بنجاح!');
            }

            app.handlers.closeModal();
            app.render();
            document.querySelector('[data-target="bookings"]').click();
        },

        deleteBooking(id) {
            if (confirm('هل أنت متأكد من حذف هذا الحجز؟')) {
                // Find booking to free up room
                const booking = Store.getBookings().find(b => b.id === id);
                if (booking) {
                    const rooms = Store.getRooms();
                    const roomIndex = rooms.findIndex(r => r.id == booking.roomId);
                    if (roomIndex > -1) {
                        rooms[roomIndex].status = 'Cleaning';
                        Store.updateRoom(rooms[roomIndex]);

                        // Notification for manual delete
                        Store.addNotification({
                            id: Date.now(),
                            title: `<span style="color: var(--warning);">الغرفة <span style="font-weight: 900; font-size: 1.1em;">${booking.roomId}</span> تحتاج تنظيف</span>`,
                            message: `تم حذف الحجز للغرفة ${booking.roomId} - يرجى التنظيف`,
                            type: 'warning',
                            date: new Date().toLocaleString('en-GB', { hour12: true }).replace('am', ' صباحاً').replace('pm', ' مساءً').replace('AM', ' صباحاً').replace('PM', ' مساءً'),
                            read: false
                        });





                    }
                }

                Store.deleteBooking(id);
                app.render();
            }
        },

        editBooking(id) {
            const booking = Store.getBookings().find(b => b.id === id);
            if (!booking) return;

            const guest = Store.getGuests().find(g => g.id == booking.guestId);
            const room = Store.getRooms().find(r => r.id == booking.roomId);

            app.modal.querySelector('h3').textContent = 'تعديل الحجز ' + id;

            // Setup form with rooms (including current one)
            const calculate = app.handlers.setupBookingForm(booking.roomId);

            // Populate Form
            app.bookingForm.bookingId.value = booking.id;
            app.bookingForm.guestName.value = guest ? guest.name : '';
            app.bookingForm.guestPhone.value = guest ? guest.phone : '';
            app.bookingForm.guestCountry.value = guest ? guest.country : '';
            if (booking.foodOption) app.bookingForm.foodOption.value = booking.foodOption;

            const paymentSelect = document.getElementById('payment-status-select');
            if (paymentSelect) {
                const pPaid = booking.paidAmount || 0;
                const pTotal = booking.price || 0;
                paymentSelect.value = (pPaid >= pTotal && pTotal > 0) ? 'paid' : 'unpaid';
            }

            app.bookingForm.roomId.value = booking.roomId;
            app.bookingForm.checkIn.value = booking.checkIn;
            app.bookingForm.checkOut.value = booking.checkOut;

            if (calculate) calculate('date'); // Trigger calc based on dates

            // Override with stored price (Nightly)
            if (booking.price && booking.price > 0) {
                const nights = Math.ceil((new Date(booking.checkOut) - new Date(booking.checkIn)) / (1000 * 60 * 60 * 24));
                if (nights > 0) {
                    let nightlyPrice = booking.price / nights;

                    // If stored is IQD, current view usually expects USD input unless currency switch handles it.
                    // The inputs are: nightly-price-input (USD or raw depends on currency toggle)

                    // Set currency first
                    if (booking.currency) {
                        document.getElementById('currency-select').value = booking.currency;
                        // Determine if we need to convert for display? 
                        // The form logic (calculate func from setupBookingForm) uses input value as is.
                        // If currency is IQD, it treats input as IQD.
                        document.getElementById('nightly-price-input').value = Math.round(nightlyPrice);
                    } else {
                        // Default legacy USD
                        document.getElementById('nightly-price-input').value = Math.round(nightlyPrice);
                    }

                    // Trigger calc to update UI text (hints etc)
                    if (calculate) calculate('input');
                }
            }

            app.bookingForm.dataset.mode = 'edit';
            app.bookingForm.dataset.oldRoomId = booking.roomId; // Store old room to handle swap

            app.modal.classList.remove('hidden');
        },

        openAddRoom() {
            app.roomModal.querySelector('h3').textContent = 'إضافة غرفة جديدة';
            app.roomForm.reset();
            app.roomForm.roomNumber.readOnly = false;
            // Default status for new room
            app.roomForm.status.value = 'Available';
            delete app.roomForm.dataset.mode;
            app.roomModal.classList.remove('hidden');
        },

        closeRoomModal() {
            app.roomModal.classList.add('hidden');
            app.roomForm.reset();
        },

        deleteRoom(id) {
            if (confirm('هل أنت متأكد من حذف هذه الغرفة؟')) {
                Store.deleteRoom(id);
                app.renderRooms();
                alert('تم حذف الغرفة بنجاح');
            }
        },

        editRoom(id) {
            const room = Store.getRooms().find(r => r.id == id);
            if (!room) return;

            app.roomModal.querySelector('h3').textContent = 'تعديل الغرفة ' + id;
            app.roomForm.roomNumber.value = room.id;
            app.roomForm.roomNumber.readOnly = true; // Cannot change ID
            app.roomForm.type.value = room.type;
            // Price removed
            app.roomForm.status.value = room.status;

            app.roomForm.dataset.mode = 'edit';
            app.roomModal.classList.remove('hidden');
        },

        submitRoom(formData) {
            const roomNumber = formData.get('roomNumber');
            const type = formData.get('type');
            const status = formData.get('status');
            const isEdit = app.roomForm.dataset.mode === 'edit';

            if (!isEdit) {
                // Validation for new room
                const existing = Store.getRooms().find(r => r.id == roomNumber);
                if (existing) {
                    alert('رقم الغرفة موجود بالفعل!');
                    return;
                }
            }

            // Price Removed
            let finalPrice = 0;

            const roomData = {
                id: roomNumber,
                type: type,
                price: finalPrice,
                status: status
            };

            if (isEdit) {
                // Check if status changed to Available
                const oldRoom = Store.getRooms().find(r => r.id == roomNumber);
                const wasAvailable = oldRoom && oldRoom.status === 'Available';
                const isNowAvailable = status === 'Available';

                Store.updateRoom(roomData);

                if (!wasAvailable && isNowAvailable) {
                    Store.addNotification({
                        id: Date.now(),
                        title: `<span style="color: var(--success);">الغرفة <span style="font-weight: 900; font-size: 1.1em;">${String(roomNumber)}</span> متاحة</span>`,
                        message: `تم تغيير حالة الغرفة ${String(roomNumber)} يدوياً`,
                        type: 'success',
                        date: new Date().toLocaleString('en-GB', { hour12: true }).replace('am', ' صباحاً').replace('pm', ' مساءً').replace('AM', ' صباحاً').replace('PM', ' مساءً'),
                        read: false
                    });



                }

                alert('تم تحديث بيانات الغرفة بنجاح!');
            } else {
                Store.addRoom(roomData);
                alert('تم إضافة الغرفة بنجاح!');
            }


            app.handlers.closeRoomModal();
            app.render();
        },


        // Guest Handlers
        openAddGuest() {
            app.guestModal.querySelector('h3').textContent = 'إضافة ضيف جديد';
            app.guestForm.reset();
            app.guestForm.id.value = '';
            app.guestModal.classList.remove('hidden');
        },

        closeGuestModal() {
            app.guestModal.classList.add('hidden');
            app.guestForm.reset();
        },

        editGuest(id) {
            const guest = Store.getGuests().find(g => g.id == id);
            if (!guest) return;

            app.guestModal.querySelector('h3').textContent = 'تعديل بيانات الضيف';
            app.guestForm.id.value = guest.id;
            app.guestForm.name.value = guest.name;
            app.guestForm.phone.value = guest ? guest.phone : '';
            // app.guestForm.email.value = guest.email || '';

            app.guestModal.classList.remove('hidden');
        },

        deleteGuest(id) {
            if (confirm('هل أنت متأكد من حذف هذا السجل؟')) {
                Store.deleteGuest(id);
                app.renderGuests();
            }
        },

        submitGuest(formData) {
            const id = formData.get('id');
            const name = formData.get('name');
            // const email = formData.get('email');
            const phone = formData.get('phone');
            const country = formData.get('country');

            const guestData = {
                id: id ? id : Date.now(),
                name: name,
                // email: email,
                phone: phone,
                country: country
            };

            if (id) {
                Store.updateGuest(guestData);
                alert('تم تحديث بيانات الضيف!');
            } else {
                Store.addGuest(guestData);
                alert('تم إضافة الضيف بنجاح!');
            }

            app.handlers.closeGuestModal();
            app.renderGuests(); // Only refresh guests table (efficient)
            // also render bookings because guest name might change
            app.renderBookings();
        },

        // Laundry Handlers
        openLaundryModal() {
            app.laundryModal.querySelector('h3').textContent = 'طلب غسيل جديد';
            app.laundryForm.reset();
            app.laundryForm.id.value = '';

            // Populate Occupied Rooms Only (User Request)
            const rooms = Store.getRooms().filter(r => r.status === 'Occupied');
            if (app.laundryRoomSelect) {
                app.laundryRoomSelect.innerHTML = `<option value="">اختر الغرفة...</option>` + rooms.map(r =>
                    `<option value="${r.id}">غرفة ${r.id}</option>`
                ).join('');
            }

            app.laundryModal.classList.remove('hidden');
        },

        closeLaundryModal() {
            app.laundryModal.classList.add('hidden');
            app.laundryForm.reset();
        },

        editLaundryOrder(id) {
            // id comes as string from HTML attribute, store has numbers. Use loose equality or conversion.
            const order = Store.getLaundryOrders().find(o => o.id == id);
            if (!order) {
                console.error('Order not found:', id);
                return;
            }

            app.laundryModal.querySelector('h3').textContent = 'تعديل الطلب';
            app.handlers.openLaundryModal(); // To populate rooms

            // FIX: If the room is not in the "Occupied" list (e.g. guest checked out), add it so value isn't lost
            const roomSelect = app.laundryForm.roomId;
            const existingOption = Array.from(roomSelect.options).find(opt => opt.value == order.roomId);

            if (!existingOption && order.roomId) {
                const option = document.createElement('option');
                option.value = order.roomId;
                option.textContent = `غرفة ${order.roomId} (غير مسكونة)`;
                option.selected = true;
                roomSelect.appendChild(option);
            }

            // Override values
            app.laundryForm.id.value = order.id;
            // Ensure room exists in list (even if not occupied anymore? Edge case. For now assume yes)
            app.laundryForm.roomId.value = order.roomId;
            app.laundryForm.items.value = order.items;
            app.laundryForm.price.value = order.price;
            app.laundryForm.currency.value = order.currency;
            app.laundryForm.status.value = order.status;
        },

        deleteLaundryOrder(id) {
            if (confirm('هل أنت متأكد من حذف هذا الطلب؟')) {
                Store.deleteLaundryOrder(id);
                app.renderLaundry();
            }
        },

        submitLaundryOrder(formData) {
            const id = formData.get('id');
            const roomId = formData.get('roomId');

            if (!roomId) {
                alert('يرجى اختيار الغرفة');
                return;
            }

            const items = formData.get('items');
            const price = parseFloat(formData.get('price')) || 0;
            const currency = formData.get('currency');
            const status = formData.get('status');

            // Find Guest Info
            let guestName = 'غير معروف';
            let guestId = null;

            // Look for active booking first
            const bookings = Store.getBookings();
            const guests = Store.getGuests();
            const activeBooking = bookings.find(b => b.roomId == roomId && b.status === 'Active');

            if (activeBooking) {
                guestId = activeBooking.guestId;
                const guest = guests.find(g => g.id == guestId);
                if (guest) guestName = guest.name;
            }

            const order = {
                // Use numeric ID for SQLite INTEGER PRIMARY KEY
                id: id ? id : Date.now(),
                roomId: roomId,
                guestId: guestId, // Save Guest ID
                guestName: guestName, // Snapshot Guest Name
                items: items,
                price: price, // Legacy/Frontend convenience
                totalPrice: price, // Database column name (REQUIRED for Server)
                currency: currency,
                status: status,
                date: new Date().toLocaleDateString('en-CA')
            };

            if (id) {
                Store.updateLaundryOrder(order);
                alert('تم تحديث الطلب بنجاح');
            } else {
                Store.addLaundryOrder(order);
                Store.addNotification({
                    id: Date.now(),
                    title: 'طلب غسيل جديد',
                    message: `طلب غسيل للغرفة ${roomId}`,
                    type: 'info',
                    date: new Date().toLocaleString('en-GB', { hour12: true }).replace('am', ' صباحاً').replace('pm', ' مساءً').replace('AM', ' صباحاً').replace('PM', ' مساءً'),
                    read: false
                });
                alert('تم إضافة الطلب بنجاح');
            }

            app.handlers.closeLaundryModal();
            app.renderLaundry();
        },

        addLaundryItem() {
            const select = document.getElementById('laundry-item-select');
            const qtyInput = document.getElementById('laundry-item-qty');
            const serviceSelect = document.getElementById('laundry-service-select');
            const priceInput = document.getElementById('laundry-item-price');
            const textArea = document.getElementById('laundry-items-text');
            const totalCostInput = document.querySelector('#laundry-form input[name="price"]');

            const item = select.value;
            const qty = parseInt(qtyInput.value) || 0;
            const service = serviceSelect.value;
            const unitPrice = parseFloat(priceInput.value) || 0;

            if (!item) {
                alert('يرجى اختيار نوع الملابس');
                return;
            }

            if (qty < 1) {
                alert('الكمية يجب أن تكون 1 على الأقل');
                return;
            }

            const subtotal = unitPrice * qty;
            let newItemString = `${item} - ${service} (${qty})`;

            if (subtotal > 0) {
                newItemString += ` - ${subtotal}`;
            }
            let currentText = textArea.value.trim();
            if (currentText.length > 0) {
                currentText += '، ' + newItemString;
            } else {
                if (currentText) currentText += '\n';
                textArea.value = currentText + `- ${item} (${service}): ${qty} قطعة × ${unitPrice.toLocaleString()}`;

                // Add price to total
            }

            // Add price to total
            const currentTotal = parseFloat(totalCostInput.value) || 0;
            totalCostInput.value = currentTotal + (unitPrice * qty);

            // Reset inputs
            select.value = "";
            qtyInput.value = "";
            priceInput.value = "";
        },

        // Restaurant Handlers
        openRestaurantModal() {
            app.restaurantModal.querySelector('h3').textContent = 'طلب مطعم جديد';
            app.restaurantForm.reset();
            app.restaurantForm.id.value = '';

            // Populate Occupied Rooms with Guest Names
            const occupiedRooms = Store.getRooms().filter(r => r.status === 'Occupied');
            const bookings = Store.getBookings().filter(b => b.status === 'Active');
            const guests = Store.getGuests();

            if (app.restaurantRoomList) {
                app.restaurantRoomList.innerHTML = occupiedRooms.map(r => {
                    const booking = bookings.find(b => b.roomId == r.id);
                    let guestName = 'ضيف غير مسجل';
                    if (booking) {
                        const guest = guests.find(g => g.id == booking.guestId);
                        if (guest) guestName = guest.name;
                    }
                    // Value is Room ID (what goes into input), Label is Guest Name (visible hint and searchable)
                    return `<option value="${r.id}">${guestName}</option>`;
                }).join('');
            }

            // Clear input
            if (app.restaurantRoomSelect) app.restaurantRoomSelect.value = '';

            app.restaurantModal.classList.remove('hidden');

        },

        closeRestaurantModal() {
            app.restaurantModal.classList.add('hidden');
            app.restaurantForm.reset();
        },

        editRestaurantOrder(id) {
            // Loose comparison for ID (string vs number)
            const order = Store.getRestaurantOrders().find(o => o.id == id);
            if (!order) return;

            app.restaurantModal.querySelector('h3').textContent = 'تعديل الطلب';
            app.handlers.openRestaurantModal();

            // Populate
            app.restaurantForm.id.value = order.id;
            app.restaurantForm.roomId.value = order.roomId;

            // Sanitize items for textarea
            let itemsText = '';
            if (typeof order.items === 'object') {
                itemsText = Array.isArray(order.items) ? order.items.join('\n') : JSON.stringify(order.items);
            } else {
                itemsText = (order.items || '').replace(/[`]/g, '');
            }
            app.restaurantForm.items.value = itemsText;

            app.restaurantForm.price.value = order.price;
            app.restaurantForm.currency.value = order.currency;
            app.restaurantForm.status.value = order.status;
        },

        deleteRestaurantOrder(id) {
            if (confirm('هل أنت متأكد من حذف هذا الطلب؟')) {
                Store.deleteRestaurantOrder(id);
                app.renderRestaurant();
            }
        },

        submitRestaurantOrder(formData) {
            const id = formData.get('id');
            let inputVal = formData.get('roomId'); // User input (Name or Number)
            const items = formData.get('items');
            const price = parseFloat(formData.get('price')) || 0;
            const currency = formData.get('currency');
            const status = formData.get('status');

            let finalRoomId = null;
            let finalGuestName = '';
            let finalGuestId = null;

            const allRooms = Store.getRooms();
            const bookings = Store.getBookings();
            const guests = Store.getGuests();

            // 1. Check if input matches a Room ID directly
            const targetRoom = allRooms.find(r => r.id == inputVal);

            if (targetRoom) {
                // It's a Room ID
                finalRoomId = targetRoom.id;
                // Find active guest
                const activeBooking = bookings.find(b => b.roomId == finalRoomId && b.status === 'Active');
                if (activeBooking) {
                    const guest = guests.find(g => g.id == activeBooking.guestId);
                    if (guest) {
                        finalGuestName = guest.name;
                        finalGuestId = guest.id;
                    }
                }
            } else {
                // 2. Not a Room ID, assume it is a Guest Name or arbitrary text
                // User INTENTIONALLY wants to enter a name/text without linking to a room
                finalRoomId = null; // CORRECT: Do NOT save name as Room ID. Room is unknown/none.

                // Try to resolve Guest Details just for record (if exact match)
                const targetGuest = guests.find(g => g.name.toLowerCase().trim() === inputVal.toLowerCase().trim());
                if (targetGuest) {
                    finalGuestName = targetGuest.name;
                    finalGuestId = targetGuest.id;
                } else {
                    finalGuestName = inputVal; // Save manual name
                }
            }

            // Validation: Only block if 'Occupied' restriction is clearly violated for a KNOWN Room?
            // User said: "Enter Room OR Guest Name".
            // If targetRoom exists, check status.
            if (targetRoom && targetRoom.status === 'Available') {
                alert('هذه الغرفة متاحة حالياً. لا يمكن إضافة طلب مطعم لها. يرجى اختيار غرفة مشغولة.');
                return;
            }

            // NO strict validation on non-room inputs to allow "Walk-ins" or "Staff" orders etc.

            const order = {
                // Use numeric ID for SQLite INTEGER PRIMARY KEY
                id: id ? id : Date.now(),
                roomId: finalRoomId,
                roomNumber: finalRoomId,
                guestName: finalGuestName,
                guestId: finalGuestId,
                items: items,
                price: price,
                currency: currency,
                status: status,
                date: new Date().toLocaleDateString('en-CA')
            };

            if (id) {
                Store.updateRestaurantOrder(order);
                alert('تم تحديث الطلب بنجاح');
            } else {
                Store.addRestaurantOrder(order);
                alert('تم إضافة الطلب بنجاح');

                // Notification
                let notifMsg = targetRoom ? `غرفة ${finalRoomId}` : `الزبون ${finalGuestName}`;
                Store.addNotification({
                    id: Date.now(),
                    title: `<span style="color: var(--info);">طلب مطعم جديد</span>`,
                    message: `تم إضافة طلب مطعم لـ ${notifMsg}`,
                    type: 'info',
                    date: new Date().toLocaleString('en-GB', { hour12: true }).replace('am', ' صباحاً').replace('pm', ' مساءً').replace('AM', ' صباحاً').replace('PM', ' مساءً'),
                    read: false
                });
            }

            app.handlers.closeRestaurantModal();
            app.renderRestaurant();
        },

        addRestaurantItem() {
            const nameInput = document.getElementById('restaurant-item-name');
            const qtyInput = document.getElementById('restaurant-item-qty');
            const priceInput = document.getElementById('restaurant-item-price');
            const textArea = document.getElementById('restaurant-items-text');
            const totalCostInput = document.querySelector('#restaurant-form input[name="price"]');

            const item = nameInput.value;
            const qty = parseInt(qtyInput.value) || 0;
            const unitPrice = parseFloat(priceInput.value) || 0;

            if (!item) {
                alert('يرجى ادخال اسم الوجبة');
                return;
            }

            if (qty < 1) {
                alert('العدد يجب أن يكون 1 على الأقل');
                return;
            }

            let currentText = textArea.value;
            if (currentText) currentText += '\n';
            textArea.value = currentText + `- ${item}: ${qty} × ${unitPrice.toLocaleString()}`;

            // Add price to total
            const currentTotal = parseFloat(totalCostInput.value) || 0;
            totalCostInput.value = currentTotal + (unitPrice * qty);

            // Reset inputs
            nameInput.value = "";
            qtyInput.value = "";
            priceInput.value = "";
            nameInput.focus();
        },




        // Restaurant Report Handlers
        openRestaurantReportModal() {
            try {
                // Manual lookup if cache failed
                const modal = this.restaurantReportModal || document.getElementById('restaurant-report-modal');
                if (!modal) {
                    alert('خطأ: لم يتم العثور على عنصر النافذة المنبثقة');
                    return;
                }

                const now = new Date();
                const currentMonth = now.getMonth();
                const currentYear = now.getFullYear();

                const startInput = document.getElementById('restaurant-report-start');
                const endInput = document.getElementById('restaurant-report-end');

                if (startInput && endInput) {
                    const firstDay = new Date(currentYear, currentMonth, 1);
                    const lastDay = new Date(currentYear, currentMonth + 1, 0);
                    startInput.value = firstDay.toLocaleDateString('en-CA');
                    endInput.value = lastDay.toLocaleDateString('en-CA');
                }

                try {
                    app.handlers.filterRestaurantReports();
                } catch (e) {
                    console.error('Filter error:', e);
                    // continue to open modal even if filter fails
                }

                modal.classList.remove('hidden');
            } catch (err) {
                console.error(err);
                alert('حدث خطأ أثناء فتح التقرير: ' + err.message);
            }
        },

        closeRestaurantReportModal() {
            app.restaurantReportModal.classList.add('hidden');
        },

        filterRestaurantReports() {
            const orders = Store.getRestaurantOrders();
            const startInput = document.getElementById('restaurant-report-start');
            const endInput = document.getElementById('restaurant-report-end');

            if (!startInput || !endInput) return;

            const startDate = new Date(startInput.value);
            const endDate = new Date(endInput.value);

            // Filter Orders
            let filteredOrders = orders.filter(o => {
                // Use String Comparison for reliability
                const oDate = o.date; // stored as YYYY-MM-DD
                const start = startInput.value;
                const end = endInput.value;
                return oDate >= start && oDate <= end;
            });

            // Filter out Room Service orders (Guest App) per user request - Notification Only
            filteredOrders = filteredOrders.filter(o => o.type !== 'RoomService');

            // Calculate Stats
            let totalIQD = 0;
            let totalUSD = 0;

            filteredOrders.forEach(o => {
                if (o.currency === 'USD') {
                    totalUSD += o.price;
                } else {
                    totalIQD += o.price;
                }
            });

            // Update Summary
            const summaryDiv = document.getElementById('restaurant-report-summary');
            if (summaryDiv) {
                summaryDiv.innerHTML = `
                    <div class="stat-card">
                        <h3>عدد الطلبات</h3>
                        <p>${filteredOrders.length}</p>
                    </div>
                    <div class="stat-card">
                        <h3>إجمالي (د.ع)</h3>
                        <p>${totalIQD.toLocaleString()}</p>
                    </div>
                    <div class="stat-card">
                        <h3>إجمالي ($)</h3>
                        <p>$${totalUSD.toLocaleString()}</p>
                    </div>
                `;
            }

            // Render Table
            const tbody = document.getElementById('restaurant-report-list');
            if (tbody) {
                const guests = Store.getGuests();
                const bookings = Store.getBookings(); // Get all bookings to search for historical match if needed

                tbody.innerHTML = filteredOrders.map(o => {
                    // 1. Guest Name Lookup
                    let guestName = o.guestName || 'غير معروف';

                    if (guestName === 'غير معروف') {
                        // Try finding active booking (fallback for old data)
                        // Check if order date falls within booking checkIn/checkOut
                        const orderDate = new Date(o.date).toISOString().split('T')[0]; // Compare YYYY-MM-DD strings

                        const booking = bookings.find(b => {
                            if (b.roomId != o.roomId) return false;
                            // Simple range check
                            return b.checkIn <= orderDate && b.checkOut >= orderDate;
                        });

                        if (booking) {
                            const guest = guests.find(g => g.id == booking.guestId);
                            if (guest) guestName = guest.name;
                        }
                    }

                    // 2. Room Display
                    let displayRoomId = '';
                    if (o.roomId) {
                        if (!isNaN(o.roomId) && o.roomId !== null) {
                            displayRoomId = `غرفة ${o.roomId}`;
                        } else {
                            // If it's text (legacy), verify if it's actually the guest name
                            // If we already have the guest name matching this, don't show it twice.
                            if (o.roomId !== guestName) {
                                displayRoomId = o.roomId;
                            }
                        }
                    } else if (o.roomNumber) {
                        if (!isNaN(o.roomNumber)) {
                            displayRoomId = `غرفة ${o.roomNumber}`;
                        } else {
                            displayRoomId = o.roomNumber;
                        }
                    }

                    const statusMap = {
                        'Pending': 'قيد الانتظار',
                        'Cooking': 'جاري التحضير',
                        'Served': 'تم التقديم',
                        'Paid': 'تم الدفع'
                    };

                    // Items formatting
                    const itemsDisplay = typeof o.items === 'object'
                        ? (Array.isArray(o.items) ? o.items.join('\n') : JSON.stringify(o.items))
                        : (o.items || '').replace(/```/g, '').replace(/`/g, '').trim();


                    // Determine Cell Content for Room/Guest Column
                    let roomGuestCell = '';
                    if (displayRoomId) {
                        roomGuestCell = `
                            <span style="font-weight:bold;">${displayRoomId}</span>
                            <br>
                            <span style="font-size: 0.9em; color: var(--text-secondary);">${guestName}</span>
                        `;
                    } else {
                        // No Room ID -> Unregistered / Manual Name
                        roomGuestCell = `
                            <span style="font-weight:bold;">${guestName}</span>
                            <br>
                            <span style="font-size: 0.85em; color: var(--warning);">ضيف غير مسجل</span>
                        `;
                    }

                    return `
                        <tr>
                            <td>${o.date}</td>
                            <td>${roomGuestCell}</td>
                            <td style="white-space: pre-line;">${itemsDisplay}</td>
                            <td>${o.price.toLocaleString()}</td>
                            <td>${o.currency}</td>
                            <td>${statusMap[o.status] || o.status}</td>
                        </tr>
                    `;
                }).join('');
            }
        },

        // Laundry Report Handlers
        openLaundryReportModal() {
            try {
                const orders = Store.getLaundryOrders();
                const now = new Date();
                const currentMonth = now.getMonth();
                const currentYear = now.getFullYear();

                // 1. Set Date Inputs (Default: Current Month)
                const startInput = document.getElementById('laundry-report-start');
                const endInput = document.getElementById('laundry-report-end');

                if (startInput && endInput) {
                    const firstDay = new Date(currentYear, currentMonth, 1);
                    const lastDay = new Date(currentYear, currentMonth + 1, 0);
                    startInput.value = firstDay.toLocaleDateString('en-CA');
                    endInput.value = lastDay.toLocaleDateString('en-CA');
                }

                // Render Initial Report
                app.handlers.filterLaundryReport();

                app.laundryReportModal.classList.remove('hidden');
            } catch (err) {
                console.error(err);
                alert('حدث خطأ أثناء فتح التقرير: ' + err.message);
            }
        },

        filterLaundryReport() {
            const orders = Store.getLaundryOrders();
            const startInput = document.getElementById('laundry-report-start');
            const endInput = document.getElementById('laundry-report-end');

            if (!startInput || !endInput) return;

            const startDate = new Date(startInput.value);
            const endDate = new Date(endInput.value);
            const daysNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
            const todayStr = new Date().toLocaleDateString('en-CA');

            // 1. Filter Orders by Range (Inclusive)
            const filteredOrders = orders.filter(o => {
                // Use String Comparison for reliability
                const oDate = o.date; // stored as YYYY-MM-DD
                const start = startInput.value;
                const end = endInput.value;
                return oDate >= start && oDate <= end;
            });

            // Filter out Laundry Service orders (Guest App) per user request - Notification Only
            // Check both type and guestName since DB might not have 'type' column for laundry yet
            const finalFiltered = filteredOrders.filter(o => o.type !== 'LaundryService' && o.guestName !== 'ضيف - تطبيق');

            // 2. Calculate Summary Stats
            let totalOrders = 0;
            let totalUSD = 0;
            let totalIQD = 0;

            finalFiltered.forEach(order => {
                totalOrders++;
                // Check totalPrice (DB column) or price (Legacy/Local)
                const price = parseFloat(order.totalPrice) || parseFloat(order.price) || 0;

                if (order.currency === 'USD') {
                    totalUSD += price;
                } else {
                    totalIQD += price;
                }
            });

            // Update Summary Cards
            document.getElementById('laundry-report-count').textContent = totalOrders;
            document.getElementById('laundry-report-total-usd').textContent = `$${totalUSD}`;
            document.getElementById('laundry-report-total-iqd').textContent = `${totalIQD.toLocaleString()} د.ع`;

            // 3. Render Table Rows (Detailed List)
            const tbody = document.getElementById('laundry-report-list');
            if (tbody) {
                if (finalFiltered.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:1rem;">لا توجد بيانات</td></tr>';
                } else {
                    // Sort by Date Descending
                    finalFiltered.sort((a, b) => new Date(b.date) - new Date(a.date));

                    const guests = Store.getGuests();
                    const bookings = Store.getBookings();

                    tbody.innerHTML = finalFiltered.map(order => {
                        // 1. Resolve Guest Name
                        let guestName = order.guestName || 'غير معروف';

                        if (guestName === 'غير معروف') {
                            // Try finding active booking
                            const activeBooking = bookings.find(b => b.roomId == order.roomId && b.status === 'Active');
                            if (activeBooking) {
                                const g = guests.find(guest => guest.id == activeBooking.guestId);
                                if (g) guestName = g.name;
                            } else if (order.date) {
                                // Try historical lookup by date
                                const pastBooking = bookings.find(b =>
                                    b.roomId == order.roomId &&
                                    b.checkIn <= order.date &&
                                    b.checkOut >= order.date
                                );
                                if (pastBooking) {
                                    const g = guests.find(guest => guest.id == pastBooking.guestId);
                                    if (g) guestName = g.name;
                                }
                            }
                        }

                        // 2. Resolve Status
                        const statusMap = {
                            'Received': 'تم الاستلام',
                            'Washing': 'جاري الغسيل',
                            'Ready': 'جاهز',
                            'Delivered': 'تم التسليم'
                        };

                        // 3. Format Room/Guest Cell
                        let displayRoomId = order.roomId;

                        // Fallback: If Room ID is missing but we found a guest/booking from history
                        if (!displayRoomId && guestName !== 'غير معروف') {
                            // Try to find the booking again to get the room ID (using the guestId we hopefully resolved above or from order)
                            // Note: guestId might not be on order if it's legacy, but we might have resolved guestName.
                            // Best bet is to look for booking by guestName if guestId is missing, but that's risky.
                            // Let's rely on the guestId we might have found in step 1 if we updated the 'order' object? No, we didn't update order.

                            // Let's simpler approach: Re-run the booking lookup logic but focused on getting roomId this time
                            if (order.guestId) {
                                const activeBooking = bookings.find(b => b.guestId == order.guestId && b.status === 'Active');
                                if (activeBooking) displayRoomId = activeBooking.roomId;
                                else {
                                    const pastBooking = bookings.find(b => b.guestId == order.guestId && b.checkIn <= order.date && b.checkOut >= order.date);
                                    if (pastBooking) displayRoomId = pastBooking.roomId;
                                }
                            }
                        }

                        const roomDisplay = displayRoomId ? `${displayRoomId}` : '<span style="color:var(--danger)">غير محدد</span>';

                        // 4. Format Price
                        const price = parseFloat(order.totalPrice) || parseFloat(order.price) || 0;
                        const currency = order.currency || 'IQD';
                        const priceDisplay = currency === 'USD' ? `$${price}` : `${price.toLocaleString()}`;

                        return `
                            <tr>
                                <td style="padding: 0.75rem; border-bottom: 1px solid var(--border); text-align: right;">${order.date}</td>
                                <td style="padding: 0.75rem; border-bottom: 1px solid var(--border); text-align: right;">
                                    <span style="font-weight:bold;">${roomDisplay}</span>
                                </td>
                                <td style="padding: 0.75rem; border-bottom: 1px solid var(--border); text-align: right; white-space: pre-line;">${order.items || '-'}</td>
                                <td style="padding: 0.75rem; border-bottom: 1px solid var(--border); text-align: left;" dir="ltr">${priceDisplay}</td>
                                <td style="padding: 0.75rem; border-bottom: 1px solid var(--border); text-align: center;">${currency === 'IQD' ? 'د.ع' : '$'}</td>
                                <td style="padding: 0.75rem; border-bottom: 1px solid var(--border); text-align: center;">${statusMap[order.status] || order.status}</td>
                            </tr>
                        `;
                    }).join('');
                }
            }
        },

        closeLaundryReportModal() {
            app.laundryReportModal.classList.add('hidden');
        },

        printLaundryReport() {
            document.body.classList.add('printing-laundry-report');
            // Small delay to allow Paint/Reflow
            setTimeout(() => {
                window.print();
                // Remove class after print logic is initiated
                setTimeout(() => {
                    document.body.classList.remove('printing-laundry-report');
                }, 500);
            }, 100);
        },

        // Settings Handlers
        openSettingsModal() {
            const profile = Store.getUserProfile();
            app.settingsForm.adminName.value = profile.name;
            app.settingsForm.adminName.value = profile.name;
            app.settingsForm.adminRole.value = profile.role || 'Admin'; // Default to Admin
            app.settingsModal.classList.remove('hidden');
        },

        closeSettingsModal() {
            app.settingsModal.classList.add('hidden');
        },

        submitSettings(formData) {
            const name = formData.get('adminName');
            const role = formData.get('adminRole');

            // Password Change Fields
            const currentPassword = formData.get('currentPassword');
            const newPassword = formData.get('newPassword');
            const confirmNewPassword = formData.get('confirmNewPassword');

            const storedPassword = Store.getAdminPassword();

            // 1. Validate Password Change if attempted
            if (newPassword || confirmNewPassword) {
                if (currentPassword !== storedPassword) {
                    alert('كلمة المرور الحالية غير صحيحة!');
                    return;
                }
                if (newPassword !== confirmNewPassword) {
                    alert('كلمة المرور الجديدة غير مطابقة للتأكيد!');
                    return;
                }
                if (newPassword.length < 4) {
                    alert('كلمة المرور يجب أن تكون 4 أحرف على الأقل!');
                    return;
                }
                // Save new password
                Store.setAdminPassword(newPassword);
                alert('تم تغيير كلمة المرور بنجاح!');

                // Clear password fields in form
                app.settingsForm.currentPassword.value = '';
                app.settingsForm.newPassword.value = '';
                app.settingsForm.confirmNewPassword.value = '';
            }

            // 2. Admin Security Check (Only if changing restricted settings, like role)
            // If they just changed password successfully above, maybe we don't need to ask again?
            // But let's keep it safe. If they are Admin changing to something else, or just updating profile.
            // Let's ask for password ONLY if they did NOT just successfully change it (to avoid double entry)
            // OR always ask for security?
            // Simplification: Always ask for current password to save ANY settings is a bit much.
            // Original logic asked for password only if role was Admin? 
            // "if (role === 'Admin')" <- This looked like it was checking if the DETECTED role is admin?
            // Actually it was checking if the SELECTED role is Admin? No, let's look at original code.

            // Original:
            // if (role === 'Admin') { 
            //    password = prompt... 
            // }
            // This logic was slightly flawed or specific.

            // New Logic: 
            // If the user IS Admin currently (Store.getUserProfile().role === 'Admin'), they should need password to save critical changes?
            // Or maybe just let them save if they are already logged in as Admin?
            // Typically, changing password requires old password (handled above).
            // Changing Name/Role might require confirmation.

            // Reception Password Logic
            const newReceptionPass = formData.get('newReceptionPassword');
            const removeReceptionPass = formData.get('removeReceptionPassword'); // Checkbox

            if (removeReceptionPass) {
                // User explicitly asked to remove it
                Store.setReceptionPassword('');
            } else if (newReceptionPass && newReceptionPass.trim() !== '') {
                // User provided a NEW password
                Store.setReceptionPassword(newReceptionPass);
            }
            // Else: Do nothing (keep existing)

            Store.updateUserProfile({ name, role });
            app.renderProfile();
            app.applyRole(role);
            app.handlers.closeSettingsModal();
            alert('تم تحديث البيانات بنجاح!');
        },

        downloadBackup() {
            window.location.href = 'http://localhost:3000/api/backup';
        },

        restoreBackup(input) {
            const file = input.files[0];
            if (!file) return;

            if (confirm('⚠️ تحذير: استعادة النسخة الاحتياطية ستقوم بحذف جميع البيانات الحالية واستبدالها ببيانات النسخة المختارة.\\nهل أنت متأكد من المتابعة؟')) {
                const formData = new FormData();
                formData.append('backupFile', file);

                fetch('http://localhost:3000/api/restore', {
                    method: 'POST',
                    body: formData
                })
                    .then(res => res.json())
                    .then(data => {
                        if (data.error) {
                            alert('فشل الاستعادة: ' + data.error);
                            input.value = '';
                        } else {
                            alert('تمت استعادة البيانات بنجاح! سيتم إعادة تحميل النظام.');
                            location.reload();
                        }
                    })
                    .catch(err => {
                        console.error(err);
                        alert('حدث خطأ أثناء الاتصال بالخادم.');
                        input.value = '';
                    });
            } else {
                input.value = '';
            }
        },

        resetSystem() {
            const password = prompt('⚠️ تحذير: هذا الإجراء سيحذف جميع البيانات (حجوزات، ضيوف، طلبات، أقساط)!\nالرجاء إدخال كلمة مرور المدير للمتابعة:');

            const adminPassword = Store.getAdminPassword();

            if (password === adminPassword) {
                if (confirm('هل أنت متأكد تماماً؟ لا يمكن التراجع عن هذا الإجراء.')) {
                    fetch('/api/reset', { method: 'POST' })
                        .then(r => r.json())
                        .then(res => {
                            if (res.success) {
                                alert('تم تصفير النظام بنجاح!');
                                location.reload();
                            } else {
                                alert('حدث خطأ أثناء التصفير: ' + res.error);
                            }
                        })
                        .catch(e => {
                            console.error(e);
                            alert('فشل الاتصال بالخادم.');
                        });
                }
            } else if (password !== null) {
                alert('كلمة المرور غير صحيحة! تم إلغاء العملية.');
            }
        },

        toggleFullScreen() {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(err => {
                    alert(`خطأ في محاولة تفعيل وضع ملء الشاشة: ${err.message} (${err.name})`);
                });
            } else {
                if (document.exitFullscreen) {
                    document.exitFullscreen();
                }
            }
        },

        async closeApp() {
            if (confirm('هل أنت متأكد من إغلاق البرنامج؟')) {
                try {
                    // Use relative URL to work on network devices too (though shutdown is server-side)
                    await fetch('/api/shutdown', { method: 'POST' });

                    // Replace UI to indicate shutdown
                    document.body.innerHTML = `
    < div style = "display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; background:#f8fafc; font-family:'Cairo', sans-serif;" >
                            <span class="material-symbols-rounded" style="font-size:4rem; color:#ef4444; margin-bottom:1rem;">power_settings_new</span>
                            <h1 style="color:#1e293b;">تم إغلاق الخادم</h1>
                            <p style="color:#64748b;">يمكنك الآن إغلاق هذه النافذة بأمان.</p>
                            <button onclick="window.close()" style="margin-top:1rem; padding:0.5rem 1rem; background:#cbd5e1; border:none; border-radius:0.5rem; cursor:pointer;">إغلاق النافذة</button>
                        </div >
    `;
                    window.close();
                } catch (e) {
                    console.error('Shutdown failed:', e);
                    alert('فشل في الاتصال بالخادم. ربما هو مغلق بالفعل.');
                }
            }
        },

        checkNotifications() {
            app.checkAutoCheckouts();

            // Get all notifications
            const allNotifications = Store.getNotifications();

            // Badge Logic: Unread Only (Role Based)
            const unreadNotifications = allNotifications.filter(n => !Store.isNotificationRead(n));
            const badge = document.getElementById('notification-badge');

            if (badge) {
                badge.textContent = unreadNotifications.length;
                if (unreadNotifications.length > 0) {
                    badge.classList.remove('hidden');
                } else {
                    badge.classList.add('hidden');
                }
            }

            // List Logic: Show All
            const list = document.getElementById('notification-list');
            if (list) {
                const displayList = [...allNotifications].sort((a, b) => b.id - a.id);

                if (displayList.length === 0) {
                    list.innerHTML = `<div class="empty-state" style="padding: 1rem; text-align: center; color: var(--text-secondary);">لا توجد تنبيهات جديدة</div>`;
                } else {
                    list.innerHTML = displayList.map(note => {
                        let icon = '<span class="material-symbols-rounded">notifications</span>';
                        if (note.type === 'success') icon = '<span class="material-symbols-rounded" style="color: var(--success);">check_circle</span>';
                        if (note.type === 'warning') icon = '<span class="material-symbols-rounded" style="color: var(--warning);">warning</span>';
                        if (note.type === 'danger') icon = '<span class="material-symbols-rounded" style="color: var(--danger);">error</span>';

                        const isRead = Store.isNotificationRead(note);

                        return `
                            <div class="notification-item" onclick="app.handlers.markNotificationRead(${note.id})" style="${isRead ? 'opacity: 0.7;' : ''}; position: relative;">
                                <div class="icon">${icon}</div>
                                <div class="text">
                                    <h4>${note.title}</h4>
                                    <p>${note.message}</p>
                                    <span style="font-size: 0.75rem; color: var(--text-secondary); display: block; margin-top: 0.2rem;">
                                        ${note.date}
                                    </span>
                                </div>
                                <button class="icon-btn delete-note-btn" 
                                    onclick="event.stopPropagation(); app.handlers.deleteNotification(${note.id})"
                                    style="position: absolute; top: 5px; left: 5px; padding: 2px; width: 20px; height: 20px; min-width: auto; background: transparent; color: var(--text-secondary);">
                                    <span class="material-symbols-rounded" style="font-size: 1rem;">close</span>
                                </button>
                            </div>
                        `;
                    }).join('');
                }
            }
        },

        deleteNotification(id) {
            Store.deleteNotification(id);
            app.handlers.checkNotifications();
        },

        clearAllNotifications() {
            if (confirm('هل أنت متأكد من حذف جميع التنبيهات؟')) {
                Store.clearNotifications();
                app.handlers.checkNotifications();
            }
        },

        markNotificationRead(id) {
            Store.markNotificationRead(id);
            // Refresh UI
            this.handlers.checkNotifications();
        },

        playNotificationSound() {
            // Try AudioContext first
            if (this.audioCtx && this.audioCtx.state === 'running') {
                try {
                    const oscillator = this.audioCtx.createOscillator();
                    const gainNode = this.audioCtx.createGain();
                    oscillator.connect(gainNode);
                    gainNode.connect(this.audioCtx.destination);
                    oscillator.type = 'sine';
                    oscillator.frequency.setValueAtTime(523.25, this.audioCtx.currentTime);
                    oscillator.frequency.exponentialRampToValueAtTime(1046.5, this.audioCtx.currentTime + 0.1);
                    gainNode.gain.setValueAtTime(0, this.audioCtx.currentTime);
                    gainNode.gain.linearRampToValueAtTime(0.5, this.audioCtx.currentTime + 0.05);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.5);
                    oscillator.start();
                    oscillator.stop(this.audioCtx.currentTime + 0.5);
                    console.log('Played sound via AudioContext');
                    return;
                } catch (e) {
                    console.warn('AudioContext failed:', e);
                }
            } else if (this.audioCtx) {
                // Try to resume if suspended
                this.audioCtx.resume().catch(e => console.error('Resume failed:', e));
            }

            // Fallback to HTML Audio Element
            const audioEl = document.getElementById('notification-sound');
            if (audioEl) {
                audioEl.currentTime = 0;
                audioEl.play()
                    .then(() => console.log('Played sound via HTML Element'))
                    .catch(e => {
                        console.error('HTML Audio play failed:', e);
                        // Alert only if manual test (can't easily detect manual vs auto here without param, but user reported "no sound")
                        // checks if this call came from the test button event
                        if (window.event && window.event.type === 'click') {
                            alert('تم حظر الصوت! يرجى التفاعل مع الصفحة أولاً أو التحقق من إعدادات الصوت.');
                        }
                    });
            } else {
                console.error('No audio element found!');
            }
        },

        toggleNotifications() {
            const dropdown = document.getElementById('notification-dropdown');
            if (dropdown) {
                dropdown.classList.toggle('hidden');

                // If opening (i.e. not hidden), mark all as read
                if (!dropdown.classList.contains('hidden')) {
                    Store.markAllNotificationsRead();
                    // Clear badge immediately
                    const badge = document.getElementById('notification-badge');
                    if (badge) badge.classList.add('hidden');
                }
            }
        },




        login(role) {
            // Update Profile
            const profile = Store.getUserProfile() || { name: 'المستخدم', role: role };
            profile.role = role;
            Store.updateUserProfile(profile);

            // Apply Role and Close Modal
            app.applyRole(role);
            app.loginModal.classList.add('hidden');
            app.renderProfile();
        },

        requestAdminLogin() {
            document.getElementById('role-selection').classList.add('hidden');
            document.getElementById('admin-login-form').classList.remove('hidden');
            document.getElementById('admin-password').value = '';
            document.getElementById('admin-password').focus();
        },

        requestReceptionLogin() {
            const receptionPass = Store.getReceptionPassword();
            if (!receptionPass) {
                // No password set, login directly
                this.login('Reception');
            } else {
                // Show password form
                document.getElementById('role-selection').classList.add('hidden');
                document.getElementById('reception-login-form').classList.remove('hidden');
                document.getElementById('reception-password').focus();
            }
        },

        cancelLogin() {
            document.getElementById('role-selection').classList.remove('hidden');
            document.getElementById('admin-login-form').classList.add('hidden');
            document.getElementById('reception-login-form').classList.add('hidden');
            document.getElementById('admin-password').value = '';
            document.getElementById('reception-password').value = '';
        },

        submitAdminLogin() {
            const password = document.getElementById('admin-password').value;
            const storedPassword = Store.getAdminPassword();

            if (password === storedPassword) {
                app.handlers.login('Admin');
                app.handlers.cancelLogin(); // Reset form for next time
            } else {
                alert('كلمة المرور غير صحيحة!');
            }
        },

        submitReceptionLogin() {
            const pass = document.getElementById('reception-password').value;
            const correct = Store.getReceptionPassword();
            if (pass === correct) {
                this.login('Reception');
                document.getElementById('reception-password').value = '';
                this.handlers.cancelLogin();
            } else {
                alert('كلمة المرور غير صحيحة');
            }
        },

        submitSetupPassword(formData) {
            const newPass = formData.get('newPassword');
            const confirmPass = formData.get('confirmPassword');

            if (newPass.length < 4) {
                alert('كلمة المرور يجب أن تكون 4 أحرف على الأقل');
                return;
            }

            if (newPass !== confirmPass) {
                alert('كلمات المرور غير متطابقة!');
                return;
            }

            Store.setAdminPassword(newPass);
            alert('تم تعيين كلمة المرور بنجاح! يرجى تسجيل الدخول.');

            // Hide Setup, Show Login
            const setupModal = document.getElementById('setup-modal');
            if (setupModal) setupModal.classList.add('hidden');

            const loginModal = document.getElementById('login-modal');
            if (loginModal) loginModal.classList.remove('hidden');
        },

        exportReportsToCSV() {
            // ... (CSV logic should ideally be updated too, but let's link renderReports first)
            // Ideally we need to refactor CSV to reuse the same filter logic.
            // For now, let's just make the button work.
            app.handlers.exportFilteredCSV();
        },

        renderReports(useFilter) {
            app.renderReports(useFilter);
        },

        // New Export Handler
        exportFilteredCSV() {
            const bookings = Store.getBookings();
            const guests = Store.getGuests();

            // Get Dates from UI Inputs
            let startDateStr = document.getElementById('report-start-date').value;
            let endDateStr = document.getElementById('report-end-date').value;

            // Defaults if empty
            if (!startDateStr || !endDateStr) {
                const now = new Date();
                startDateStr = new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-CA');
                endDateStr = new Date(now.getFullYear(), now.getMonth() + 1, 0).toLocaleDateString('en-CA');
            }

            const startDate = new Date(startDateStr);
            const endDate = new Date(endDateStr);

            // Filter Bookings by CheckIn Date
            const filteredBookings = bookings.filter(b => {
                const checkInDate = new Date(b.checkIn);
                // Compare dates (ignoring time components roughly, but inputs are YYYY-MM-DD so usually midnight)
                return checkInDate >= startDate && checkInDate <= endDate;
            });

            // Sort by Date
            filteredBookings.sort((a, b) => new Date(a.checkIn) - new Date(b.checkIn));

            // BOM for Arabic Excel
            let csvContent = '\uFEFF';
            csvContent += 'تاريخ الوصول,اسم الضيف,رقم الغرفة,السعر الإجمالي,العملة,حالة الدفع\n';

            filteredBookings.forEach(b => {
                const guest = guests.find(g => g.id == b.guestId);
                const guestName = guest ? guest.name : 'غير معروف';

                // Determine Payment Status
                const isPaid = (parseFloat(b.paidAmount) || 0) >= (parseFloat(b.price) || 0) && (parseFloat(b.price) || 0) > 0;
                const statusText = isPaid ? 'واصل' : 'غير واصل';

                // Escape commas in names
                const safeName = guestName.replace(/,/g, ' ');

                csvContent += `${b.checkIn},${safeName},${b.roomId},${b.price},${b.currency},${statusText} \n`;
            });

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `Revenue_Report_${startDateStr}_to_${endDateStr}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        },

        // Radio Handlers Removed

    }
};

window.app = app; // Expose globally immediately

// Assign Handlers explicitly
app.handlers = {
    ...app.handlers, // Keep existing if any
    setRoomFilter(status) {
        console.log('Filtering rooms by:', status);
        app.currentRoomFilter = status;
        app.renderRooms();
    },

    openQrModal(roomId) {
        console.log('openQrModal called for room:', roomId);
        const modal = document.getElementById('qr-modal');
        const img = document.getElementById('qr-image');
        const link = document.getElementById('qr-link');
        const title = document.getElementById('qr-room-title');

        // Fallback logic for URL
        let baseUrl;
        if (app.config && app.config.qrBaseUrl) {
            baseUrl = app.config.qrBaseUrl;
        } else {
            // Intelligent Default for Cloud/Render and Local IP
            // Uses window.location.origin to automatically pick up the correct Protocol, Host, and Port (if any)
            // Example Local: http://192.168.1.5:3000
            // Example Cloud: https://my-hotel-app.onrender.com
            baseUrl = `${window.location.origin}/guest.html`;
        }

        const url = `${baseUrl}?room=${roomId}`;

        // Set Link
        link.href = url;
        link.textContent = url;

        // Set Image (using Local QRCode Library)
        // Clear previous QR
        const qrContainer = document.getElementById('qr-code-container');
        if (qrContainer) {
            qrContainer.innerHTML = '';

            // Create New QR
            // Using qrcode.js library which renders to canvas/img
            try {
                new QRCode(qrContainer, {
                    text: url,
                    width: 200,
                    height: 200,
                    correctLevel: QRCode.CorrectLevel.H
                });

                // Hide the old img tag if it exists and we're using a container div
                // Ideally index.html should have a div id='qr-code-container' instead of just img
                if (img) img.style.display = 'none';

            } catch (e) {
                console.error('QR Generation Error:', e);
                // Fallback to text
                qrContainer.textContent = 'Error generating QR Code';
            }
        } else if (img) {
            // Fallback if container not found (but better to add container in index.html)
            // Temporarily use the old API if local fails? No, user requested offline.
            console.error('QR Container not found');
        }

        title.textContent = `غرفة ${roomId}`;
        modal.classList.remove('hidden');
        modal.style.display = 'flex'; // Force show
    },

    closeQrModal() {
        const modal = document.getElementById('qr-modal');
        modal.classList.add('hidden');
        modal.style.display = 'none'; // Force hide
    },

    printQrCode() {
        const img = document.getElementById('qr-image');
        const newWindow = window.open('', '_blank');
        newWindow.document.write(`
                <html>
                <head><title>Print QR</title></head>
                <body style="text-align:center; padding-top: 50px;">
                    <h2>${document.getElementById('qr-room-title').textContent}</h2>
                    <img id="print-img" src="${img.src}" style="width: 300px; height: 300px;">
                    <p>Scan to Order / امسح للطلب</p>
                    <script>
                        const img = document.getElementById('print-img');
                        // Wait for image to load to ensure it prints
                        if (img.complete) {
                            setTimeout(() => { window.print(); window.close(); }, 500);
                        } else {
                            img.onload = () => {
                                setTimeout(() => { window.print(); window.close(); }, 500);
                            };
                        }
                    </script>
                </body>
                </html>
            `);
        newWindow.document.close();
    },
    // Add other handlers here as needed or rely on previous definition if merged
};

// Merge with other handlers that might be defined in the object literal (like submitBooking etc if they exist)
// Note: In current file structure, other handlers are likely methods on 'app' or defined elsewhere. 
// We are ensuring these specific ones exist on app.handlers.

document.addEventListener('DOMContentLoaded', () => {
    app.init();

    // FAIL-SAFE: Global Event Delegation for QR Code
    // This runs independently of app.init() success/failure
    document.body.addEventListener('click', (e) => {
        const btn = e.target.closest('.js-qr-btn');
        if (btn) {
            console.log('FAIL-SAFE CLICK DETECTED for room:', btn.dataset.roomId);
            e.preventDefault(); // Stop any other default actions
            e.stopPropagation(); // Stop bubbling

            if (app && app.handlers && app.handlers.openQrModal) {
                app.handlers.openQrModal(btn.dataset.roomId);
            } else {
                alert('خطأ جسيم: تطبيق QrModal غير معرف!');
                console.error('app structure is broken:', app);
            }
        }
    });
});

