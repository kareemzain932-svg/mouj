const app = {
    roomId: null,
    currentTab: 'restaurant',
    cart: [],

    // Sample Menu Data (Ideally this would come from a backend config or just hardcoded here for simplicity as user didn't ask for dynamic menu management yet)
    restaurantMenu: [
        { id: 1, name: 'منشقة - Towel', price: 0, icon: 'dry_cleaning' },
        { id: 2, name: 'منديل ورقي - Tissue Paper', price: 0, icon: 'cleaning_services' },
        { id: 3, name: 'منديل حمام - Toilet Paper', price: 0, icon: 'wc' }, // or cleaning_services
        { id: 4, name: 'شاي - Tea', price: 0, icon: 'emoji_food_beverage' },
        { id: 5, name: 'قهوة - Coffee', price: 0, icon: 'coffee' },
        { id: 6, name: 'سكر - Sugar', price: 0, icon: 'grain' }, // grain icon for sugar
        { id: 7, name: 'ماء - Water', price: 0, icon: 'water_drop' }
    ],

    laundryMenu: [
        { id: 101, name: 'غسيل ملابس - Washing', price: null, icon: 'local_laundry_service' },
        { id: 102, name: 'كوي ملابس - Ironing', price: null, icon: 'iron' },
        { id: 103, name: 'غسيل و كوي - Washing & Ironing', price: null, icon: 'dry_cleaning' }
    ],

    init() {
        // Get Room ID from URL
        const params = new URLSearchParams(window.location.search);
        this.roomId = params.get('room');

        if (!this.roomId) {
            document.body.innerHTML = '<div style="text-align:center; padding:2rem;">خطأ: لم يتم تحديد رقم الغرفة. يرجى مسح الرمز مجدداً.</div>';
            return;
        }

        document.getElementById('room-display').textContent = `غرفة ${this.roomId}`;
        this.renderMenu();
    },

    renderMenu() {
        const container = document.getElementById('content-area');
        const menu = this.currentTab === 'restaurant' ? this.restaurantMenu : this.laundryMenu;

        container.innerHTML = `
            <div class="menu-grid">
                ${menu.map(item => {
            const inCart = this.cart.find(x => x.id === item.id);
            return `
                    <div class="menu-item ${inCart ? 'selected' : ''}" onclick="toggleItem(${item.id})">
                        <div class="material-symbols-rounded menu-icon">${item.icon}</div>
                        <div class="menu-name">${item.name}</div>
                        <div class="menu-price">${item.price === null ? '' : (item.price === 0 ? 'مجاني - Free' : item.price.toLocaleString() + ' د.ع')}</div>
                        ${inCart ? `<div style="
                            background: var(--primary); 
                            color: white; 
                            border-radius: 50%; 
                            width: 24px; 
                            height: 24px; 
                            display: flex; 
                            align-items: center; 
                            justify-content: center;
                            position: absolute;
                            top: -8px;
                            right: -8px;
                            font-size: 0.8rem;
                        ">${inCart.qty}</div>` : ''}
                    </div>
                    `;
        }).join('')}
            </div>
        `;

        this.updateCartUI();
    },

    addToCart(item) {
        const existing = this.cart.find(x => x.id === item.id);
        if (existing) {
            existing.qty++;
        } else {
            this.cart.push({ ...item, qty: 1, type: this.currentTab });
        }
        this.renderMenu();
    },

    removeFromCart(itemId) {
        const idx = this.cart.findIndex(x => x.id === itemId);
        if (idx > -1) {
            this.cart.splice(idx, 1);
        }
        this.renderMenu();
    },

    submitOrder() {
        if (this.cart.length === 0) return;

        // Separate orders by type if needed, but for now we send based on current tab context mainly or mixed?
        // Let's split them to be safe if user mixes, although UI resets on tab switch currently? 
        // No, let's keep cart persistent or separate. For simplicity, let's clear cart when switching tabs or allow mixing.
        // Actually, the backend distinguishes endpoints /api/restaurant and /api/laundry.

        const restaurantItems = this.cart.filter(x => this.restaurantMenu.some(m => m.id === x.id));
        const laundryItems = this.cart.filter(x => this.laundryMenu.some(m => m.id === x.id));

        const promises = [];

        if (restaurantItems.length > 0) {
            const total = restaurantItems.reduce((sum, item) => sum + ((item.price || 0) * item.qty), 0);
            const order = {
                roomNumber: this.roomId,
                guestName: `ضيف - تطبيق`,
                items: restaurantItems,
                price: total, // Fixed: Send as 'price' to match backend/store
                status: 'Pending', // Fixed: Send as 'Pending' to match App
                date: new Date().toLocaleDateString('en-CA'), // Fixed: YYYY-MM-DD
                type: 'RoomService',
                currency: 'IQD' // Explicit currency
            };
            promises.push(
                fetch('/api/restaurant', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(order)
                })
            );
        }

        if (laundryItems.length > 0) {
            const total = laundryItems.reduce((sum, item) => sum + ((item.price || 0) * item.qty), 0);
            const order = {
                roomNumber: this.roomId,
                guestName: `ضيف - تطبيق`,
                items: laundryItems,
                totalPrice: total,
                status: 'Pending',
                date: new Date().toLocaleDateString('en-CA') // Fixed: YYYY-MM-DD
            };
            promises.push(
                fetch('/api/laundry', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(order)
                })
            );
        }

        // Send Notification as well
        promises.push(
            fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: Date.now(),
                    title: `طلب جديد - غرفة ${this.roomId}`,
                    message: `تم استلام طلب جديد من الغرفة ${this.roomId}`,
                    type: 'info',
                    date: new Date().toLocaleString('en-GB', { hour12: true }).replace('am', ' صباحاً').replace('pm', ' مساءً').replace('AM', ' صباحاً').replace('PM', ' مساءً'),
                    read: false
                })
            })
        );

        Promise.all(promises).then(() => {
            alert('تم إرسال طلبك بنجاح! شكراً لك.');
            this.cart = [];
            this.updateCartUI();
            this.renderMenu();
        }).catch(err => {
            alert('حدث خطأ أثناء الإرسال. حاول مرة أخرى.');
            console.error(err);
        });
    },

    updateCartUI() {
        const bar = document.getElementById('cart-bar');
        const totalEl = document.getElementById('cart-total');

        const total = this.cart.reduce((sum, item) => sum + ((item.price || 0) * item.qty), 0);

        if (this.cart.length > 0) {
            bar.classList.add('visible');
            totalEl.textContent = `${total.toLocaleString()} د.ع`;
        } else {
            bar.classList.remove('visible');
        }
    }
};

// Global helpers
function switchTab(tab) {
    app.currentTab = tab;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.tab[onclick="switchTab('${tab}')"]`).classList.add('active');
    app.renderMenu();
}

function toggleItem(id) {
    const menu = app.currentTab === 'restaurant' ? app.restaurantMenu : app.laundryMenu;
    const item = menu.find(x => x.id === id);

    // Check if in cart
    const idx = app.cart.findIndex(x => x.id === id);
    if (idx > -1) {
        // Toggle off? Or add? Let's generic approach: click adds 1, remove via UI? 
        // Simplified: Click adds, verify in UI.
        // Let's make it simple: Click adds 1.
        app.addToCart(item);
    } else {
        app.addToCart(item);
    }
}

function placeOrder() {
    if (confirm('هل أنت متأكد من إرسال الطلب؟')) {
        app.submitOrder();
    }
}

app.init();
