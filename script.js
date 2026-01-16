// Cart Management System
let cart = [];
let orderHistory = JSON.parse(localStorage.getItem('orderHistory')) || [];
let invoiceCounter = parseInt(localStorage.getItem('invoiceCounter')) || 1;

// DOM Elements
const tabButtons = document.querySelectorAll('.tab-btn');
const menuSections = document.querySelectorAll('.menu-section');
const cartItemsContainer = document.getElementById('cartItems');
const cartCountElement = document.querySelector('.cart-count');
const subtotalElement = document.getElementById('subtotal');
const gstElement = document.getElementById('gst');
const serviceChargeElement = document.getElementById('serviceCharge');
const totalAmountElement = document.getElementById('totalAmount');
const customerNameInput = document.getElementById('customerName');
const generateBillBtn = document.getElementById('generateBill');
const clearCartBtn = document.getElementById('clearCart');
const billReceipt = document.getElementById('billReceipt');
const paymentSection = document.getElementById('paymentSection');
const orderHistoryContainer = document.getElementById('orderHistory');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeTabs();
    initializeCartButtons();
    updateCartDisplay();
    loadOrderHistory();
    
    // Event Listeners
    generateBillBtn.addEventListener('click', generateBill);
    clearCartBtn.addEventListener('click', clearCart);
    
    // Load saved cart from localStorage
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
        try {
            cart = JSON.parse(savedCart);
            updateCartDisplay();
        } catch (e) {
            console.error('Error loading cart:', e);
        }
    }
    
    // Add sample history if empty
    if (orderHistory.length === 0) {
        addSampleHistory();
    }
    
    // Initialize payment method selection
    initializePaymentMethods();
});

// Tab Navigation
function initializeTabs() {
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-tab');
            
            // Hide all menu sections
            menuSections.forEach(section => {
                section.style.display = 'none';
                section.classList.remove('active');
            });
            
            // Show selected menu section
            const activeSection = document.getElementById(tabId);
            if (activeSection) {
                activeSection.style.display = 'block';
                activeSection.classList.add('active');
            }
            
            // Update active tab button
            tabButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
        });
    });
}

// Add to Cart Functionality
function initializeCartButtons() {
    document.addEventListener('click', (e) => {
        // Add to cart button
        if (e.target.classList.contains('add-to-cart') || e.target.closest('.add-to-cart')) {
            const button = e.target.classList.contains('add-to-cart') ? e.target : e.target.closest('.add-to-cart');
            const itemName = button.getAttribute('data-item');
            const itemPrice = parseInt(button.getAttribute('data-price'));
            
            addToCart(itemName, itemPrice);
            
            // Animation effect
            button.style.transform = 'scale(0.95)';
            setTimeout(() => {
                button.style.transform = 'scale(1)';
            }, 150);
            
            // Animate cart icon
            animateCartIcon();
        }
        
        // Quantity controls
        if (e.target.classList.contains('qty-btn')) {
            const itemElement = e.target.closest('.cart-item');
            if (itemElement) {
                const itemName = itemElement.querySelector('.cart-item-name').textContent;
                const isIncrease = e.target.textContent === '+';
                
                updateQuantity(itemName, isIncrease ? 1 : -1);
            }
        }
        
        // Remove item
        if (e.target.classList.contains('remove-item') || e.target.closest('.remove-item')) {
            const itemElement = e.target.closest('.cart-item');
            if (itemElement) {
                const itemName = itemElement.querySelector('.cart-item-name').textContent;
                removeFromCart(itemName);
            }
        }
    });
}

// Cart Functions
function addToCart(itemName, price) {
    const existingItem = cart.find(item => item.name === itemName);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            name: itemName,
            price: price,
            quantity: 1
        });
    }
    
    updateCartDisplay();
    showNotification(`${itemName} added to cart!`);
}

function updateQuantity(itemName, change) {
    const item = cart.find(item => item.name === itemName);
    
    if (item) {
        item.quantity += change;
        
        if (item.quantity <= 0) {
            removeFromCart(itemName);
        } else {
            updateCartDisplay();
        }
    }
}

function removeFromCart(itemName) {
    cart = cart.filter(item => item.name !== itemName);
    updateCartDisplay();
    showNotification(`${itemName} removed from cart`, 'info');
}

function clearCart() {
    if (cart.length === 0) {
        showNotification('Cart is already empty!', 'info');
        return;
    }
    
    if (confirm('Are you sure you want to clear the cart?')) {
        cart = [];
        updateCartDisplay();
        showNotification('Cart cleared!', 'info');
    }
}

function updateCartDisplay() {
    // Save cart to localStorage
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Update cart count
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCountElement.textContent = `${totalItems} Item${totalItems !== 1 ? 's' : ''}`;
    
    // Update cart items display
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart-message">Your cart is empty. Add items from the menu!</p>';
    } else {
        cartItemsContainer.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-qty">Quantity: ${item.quantity}</div>
                </div>
                <div class="cart-item-price">₹${item.price * item.quantity}</div>
                <div class="cart-item-controls">
                    <button class="remove-item" title="Remove item">
                        <i class="fas fa-times"></i>
                    </button>
                    <div class="quantity-controls">
                        <button class="qty-btn">-</button>
                        <span class="quantity">${item.quantity}</span>
                        <button class="qty-btn">+</button>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    // Calculate and update totals
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const gst = subtotal * 0.18;
    const serviceCharge = subtotal * 0.05;
    const total = subtotal + gst + serviceCharge;
    
    subtotalElement.textContent = `₹${subtotal.toFixed(2)}`;
    gstElement.textContent = `₹${gst.toFixed(2)}`;
    serviceChargeElement.textContent = `₹${serviceCharge.toFixed(2)}`;
    totalAmountElement.textContent = `₹${total.toFixed(2)}`;
}

// Bill Generation
function generateBill() {
    if (cart.length === 0) {
        showNotification('Add items to cart before generating bill!', 'error');
        return;
    }
    
    const customerName = customerNameInput.value.trim() || 'Walk-in Customer';
    const now = new Date();
    const invoiceNo = `RP-${invoiceCounter.toString().padStart(3, '0')}`;
    
    // Calculate totals
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const gst = subtotal * 0.18;
    const serviceCharge = subtotal * 0.05;
    const total = subtotal + gst + serviceCharge;
    
    // Update receipt
    document.getElementById('receiptCustomerName').textContent = customerName;
    document.getElementById('receiptInvoiceNo').textContent = invoiceNo;
    document.getElementById('receiptDateTime').textContent = now.toLocaleString('en-IN');
    document.getElementById('receiptTotal').textContent = `₹${total.toFixed(2)}`;
    
    // Add items to receipt
    const receiptItems = document.getElementById('receiptItems');
    receiptItems.innerHTML = `
        <h3 style="margin: 20px 0 10px 0; color: var(--dark-red);">Order Details:</h3>
        ${cart.map(item => `
            <div class="receipt-item">
                <span>${item.name} (x${item.quantity})</span>
                <span>₹${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `).join('')}
        <div class="receipt-item">
            <span>Subtotal:</span>
            <span>₹${subtotal.toFixed(2)}</span>
        </div>
        <div class="receipt-item">
            <span>GST (18%):</span>
            <span>₹${gst.toFixed(2)}</span>
        </div>
        <div class="receipt-item">
            <span>Service Charge (5%):</span>
            <span>₹${serviceCharge.toFixed(2)}</span>
        </div>
    `;
    
    // Show receipt and payment section
    billReceipt.classList.add('visible');
    paymentSection.classList.add('visible');
    
    // Add to order history
    const order = {
        id: Date.now(),
        invoiceNo: invoiceNo,
        customerName: customerName,
        dateTime: now.toISOString(),
        items: [...cart],
        subtotal: subtotal,
        gst: gst,
        serviceCharge: serviceCharge,
        total: total
    };
    
    orderHistory.unshift(order);
    saveOrderHistory();
    
    // Update invoice counter
    invoiceCounter++;
    localStorage.setItem('invoiceCounter', invoiceCounter);
    
    // Show success message
    showNotification(`Bill generated successfully! Invoice #${invoiceNo}`, 'success');
    
    // Auto-scroll to receipt
    setTimeout(() => {
        billReceipt.scrollIntoView({ behavior: 'smooth' });
    }, 100);
    
    // Clear cart after bill generation
    setTimeout(() => {
        cart = [];
        updateCartDisplay();
        customerNameInput.value = '';
    }, 3000);
}

// Order History Functions
function saveOrderHistory() {
    localStorage.setItem('orderHistory', JSON.stringify(orderHistory));
    loadOrderHistory();
}

function loadOrderHistory() {
    if (!orderHistoryContainer) return;
    
    if (orderHistory.length === 0) {
        orderHistoryContainer.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">No order history yet.</p>';
        return;
    }
    
    orderHistoryContainer.innerHTML = orderHistory.slice(0, 5).map(order => {
        const date = new Date(order.dateTime);
        return `
            <div class="history-item">
                <div class="history-header">
                    <div>
                        <span class="history-name">${order.customerName}</span>
                        <span style="color: #666; margin-left: 10px; font-size: 0.9rem;">(${order.invoiceNo})</span>
                    </div>
                    <span class="history-date">${date.toLocaleDateString()} ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
                <div style="color: #555; font-size: 0.9rem; margin-bottom: 8px;">
                    ${order.items.length} item${order.items.length !== 1 ? 's' : ''}
                </div>
                <div class="history-header">
                    <div style="display: flex; flex-wrap: wrap; gap: 5px;">
                        ${order.items.slice(0, 2).map(item => 
                            `<span style="background: #e9ecef; padding: 3px 10px; border-radius: 12px; font-size: 0.8rem;">
                                ${item.name} x${item.quantity}
                            </span>`
                        ).join('')}
                        ${order.items.length > 2 ? `<span style="color: #666; font-size: 0.8rem; align-self: center;">+${order.items.length - 2} more</span>` : ''}
                    </div>
                    <span class="history-total">₹${order.total.toFixed(2)}</span>
                </div>
            </div>
        `;
    }).join('');
}

function addSampleHistory() {
    const sampleOrders = [
        {
            id: 1,
            invoiceNo: 'RP-001',
            customerName: 'Rajesh Kumar',
            dateTime: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
            items: [
                { name: 'Masala Dosa Platter', price: 280, quantity: 2 },
                { name: 'Filter Coffee', price: 80, quantity: 1 }
            ],
            subtotal: 640,
            gst: 115.2,
            serviceCharge: 32,
            total: 787.2
        },
        {
            id: 2,
            invoiceNo: 'RP-002',
            customerName: 'Priya Sharma',
            dateTime: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
            items: [
                { name: 'Non-Veg Thali', price: 850, quantity: 1 },
                { name: 'Fresh Orange Juice', price: 150, quantity: 1 }
            ],
            subtotal: 1000,
            gst: 180,
            serviceCharge: 50,
            total: 1230
        }
    ];
    
    orderHistory.push(...sampleOrders);
    saveOrderHistory();
}

// Payment Methods
function initializePaymentMethods() {
    document.addEventListener('click', (e) => {
        const paymentMethod = e.target.closest('.payment-method');
        if (paymentMethod && paymentSection.classList.contains('visible')) {
            document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('active'));
            paymentMethod.classList.add('active');
        }
    });
}

// Utility Functions
function showNotification(message, type = 'success') {
    // Remove existing notification
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (existingNotification.parentNode) {
                existingNotification.remove();
            }
        }, 300);
    }
    
    // Create notification
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <i class="fas fa-times close-notification"></i>
    `;
    
    // Add close button functionality
    notification.querySelector('.close-notification').addEventListener('click', () => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    });
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }
    }, 3000);
}

function animateCartIcon() {
    if (!cartCountElement) return;
    
    cartCountElement.style.transform = 'scale(1.2)';
    cartCountElement.style.color = '#ffd700';
    setTimeout(() => {
        cartCountElement.style.transform = 'scale(1)';
        cartCountElement.style.color = '';
    }, 300);
}

// Initialize sample data on first visit
if (!localStorage.getItem('firstVisit')) {
    localStorage.setItem('firstVisit', 'true');
    addSampleHistory();
}