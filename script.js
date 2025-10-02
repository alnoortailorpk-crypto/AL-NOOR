// Tailor Shop Management System JavaScript

// Global variables
let customers = JSON.parse(localStorage.getItem('customers')) || [];
let orders = JSON.parse(localStorage.getItem('orders')) || [];
let measurements = JSON.parse(localStorage.getItem('measurements')) || [];
let currentPage = 'dashboard';
let settings = JSON.parse(localStorage.getItem('settings')) || {};

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Initialize history state
    history.replaceState({page: 'dashboard'}, '', '#dashboard');
    
    loadDashboard();
    loadSettings();
    checkGmailUser();

    
    // Initialize form event listeners
    initializeEventListeners();
    
    // Add auth form listeners with delay to ensure DOM is ready
    setTimeout(() => {
        const signUpForm = document.getElementById('signUpForm');
        if (signUpForm) {
            signUpForm.addEventListener('submit', handleSignUp);
        }
        
        const signInForm = document.getElementById('signInForm');
        if (signInForm) {
            signInForm.addEventListener('submit', handleSignIn);
        }
    }, 100);
});

function initializeEventListeners() {
    // Customer form
    const customerForm = document.getElementById('customerForm');
    if (customerForm) {
        // Remove existing listener first
        customerForm.removeEventListener('submit', handleCustomerFormSubmit);
        // Add new listener
        customerForm.addEventListener('submit', handleCustomerFormSubmit);
        console.log('Customer form listener added');
    }
    
    // Order form
    const orderForm = document.getElementById('orderForm');
    if (orderForm && !orderForm.hasAttribute('data-listener-added')) {
        orderForm.addEventListener('submit', handleOrderFormSubmit);
        orderForm.setAttribute('data-listener-added', 'true');
    }
    
    // Search functionality
    const customerSearch = document.getElementById('customerSearch');
    if (customerSearch && !customerSearch.hasAttribute('data-listener-added')) {
        customerSearch.addEventListener('input', handleCustomerSearch);
        customerSearch.setAttribute('data-listener-added', 'true');
    }
    
    const orderSearch = document.getElementById('orderSearch');
    if (orderSearch && !orderSearch.hasAttribute('data-listener-added')) {
        orderSearch.addEventListener('input', handleOrderSearch);
        orderSearch.setAttribute('data-listener-added', 'true');
    }
}

// Navigation
function showPage(pageId) {
    if (currentPage !== pageId) {
        history.pushState({page: pageId}, '', `#${pageId}`);
    }
    currentPage = pageId;
    
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
    
    document.getElementById(pageId).classList.add('active');
    if (event && event.target) {
        event.target.closest('.nav-item').classList.add('active');
    }
    
    if (pageId === 'customers') {
        loadCustomers();
        initializeEventListeners();
    }
    if (pageId === 'orders') {
        loadOrders();
        initializeEventListeners();
    }
    if (pageId === 'measurements') loadMeasurementForm();
    if (pageId === 'invoice') loadInvoiceOrders();
    if (pageId === 'settings') loadSettings();
}

// Handle browser back button
window.addEventListener('popstate', function(event) {
    // Check if any modal is open and close it first
    const openModal = document.querySelector('.modal[style*="block"]');
    if (openModal) {
        openModal.style.display = 'none';
        // Clear form data when closing modals
        if (openModal.id === 'addCustomerModal') {
            const form = document.getElementById('customerForm');
            if (form) {
                form.reset();
                delete form.dataset.editingId;
            }
        }
        if (openModal.id === 'createOrderModal') {
            const form = document.getElementById('orderForm');
            if (form) form.reset();
        }
        if (openModal.id === 'invoiceModal') {
            currentInvoiceOrderId = null;
        }
        if (openModal.id === 'whatsappUpdateModal') {
            currentUpdateOrderId = null;
        }
        return; // Don't change page if modal was closed
    }
    
    const page = event.state?.page || 'dashboard';
    currentPage = page;
    
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
    
    document.getElementById(currentPage).classList.add('active');
    
    if (currentPage === 'customers') loadCustomers();
    if (currentPage === 'orders') {
        loadOrders();
        initializeEventListeners();
    }
    if (currentPage === 'measurements') loadMeasurementForm();
    if (currentPage === 'invoice') loadInvoiceOrders();
    if (currentPage === 'settings') loadSettings();
    if (currentPage === 'dashboard') loadDashboard();
});

// Dashboard functions
function loadDashboard() {
    updateStats();
}

function updateStats() {
    const totalOrders = orders.length;
    const completedOrders = orders.filter(order => order.status === 'completed').length;
    const pendingOrders = orders.filter(order => order.status !== 'completed').length;
    
    document.getElementById('totalOrders').textContent = totalOrders;
    document.getElementById('completedOrders').textContent = completedOrders;
    document.getElementById('pendingOrders').textContent = pendingOrders;
}

// Customer functions
function showAddCustomerModal() {
    // Reset modal for new customer
    document.getElementById('customerModalTitle').textContent = 'Add New Customer';
    document.getElementById('customerSubmitBtn').textContent = 'Add Customer';
    
    // Reset form and clear editing state
    const form = document.getElementById('customerForm');
    if (form) {
        form.reset();
        delete form.dataset.editingId;
        
        // Clear all radio buttons
        document.querySelectorAll('input[type="radio"]').forEach(radio => radio.checked = false);
    }
    
    document.getElementById('addCustomerModal').style.display = 'block';
}

function loadCustomers() {
    const customersList = document.getElementById('customersList');
    customersList.innerHTML = '';
    
    customers.forEach(customer => {
        const customerCard = document.createElement('div');
        customerCard.className = 'customer-card';
        const tokenId = generateCustomerToken(customer);
        customerCard.innerHTML = `
            <h3>${customer.name}</h3>
            <p><i class="fas fa-phone"></i> ${customer.phone}</p>
            <p><i class="fas fa-tag"></i> Token: ${tokenId}</p>
            <div class="customer-actions">
                <div class="actions-left">
                    <button class="btn secondary" onclick="editCustomer('${customer.id}')">Edit</button>
                    <button class="btn primary" onclick="viewCustomerDetails('${customer.id}')">View</button>
                    <button class="btn primary" onclick="createOrderForCustomer('${customer.id}')">Create Order</button>
                    ${measurements.find(m => m.customerId === customer.id) ? `
                        <button class="btn secondary" onclick="printMeasurementSheet('${customer.id}')" title="Print Measurement Sheet">
                            <i class="fas fa-print"></i>
                        </button>
                        <button class="btn primary" onclick="shareMeasurementWhatsApp('${customer.id}')" title="Share via WhatsApp">
                            <i class="fab fa-whatsapp"></i>
                        </button>

                    ` : ''}
                    <button class="btn secondary" onclick="showCustomerToken('${customer.id}')" title="View Customer Token">
                        <i class="fas fa-tag"></i> Token
                    </button>
                </div>
                <button class="btn danger" onclick="deleteCustomer('${customer.id}')">Delete</button>
            </div>
        `;
        customersList.appendChild(customerCard);
    });
}

function editCustomer(customerId) {
    const customer = customers.find(c => c.id === customerId);
    const measurement = measurements.find(m => m.customerId === customerId);
    if (!customer) return;
    
    // Update modal title and button
    safeGetElement('customerModalTitle').textContent = 'Edit Customer';
    safeGetElement('customerSubmitBtn').textContent = 'Update Customer';
    
    // Load customer info
    const nameField = safeGetElement('customerName');
    const phoneField = safeGetElement('customerPhone');
    if (nameField) nameField.value = customer.name || '';
    if (phoneField) phoneField.value = customer.phone || '';
    
    // Load measurements safely
    const measurementFields = {
        'editChest': measurement?.chest || '',
        'editQamar': measurement?.waist || '',
        'editshoulder': measurement?.shoulder || '',
        'editsleevelenght': measurement?.sleeveLength || '',
        'editshirtlenght': measurement?.shirtLength || '',
        'editNeck': measurement?.neck || '',
        'Pancha': measurement?.inseam || '',
        'editShalwarLenght': measurement?.shalwarLength || ''
    };
    
    Object.entries(measurementFields).forEach(([fieldId, value]) => {
        const field = safeGetElement(fieldId);
        if (field) field.value = value;
    });
    
    // Clear all radio buttons first
    document.querySelectorAll('input[type="radio"]').forEach(radio => radio.checked = false);
    
    // Load style options safely
    const styleOptions = {
        collar: measurement?.collar,
        frontPocket: measurement?.frontPocket,
        sidePocket: measurement?.sidePocket,
        shalwarPocket: measurement?.shalwarPocket,
        daman: measurement?.daman,
        cuff: measurement?.cuff,
        shalwar: measurement?.shalwar,
        stitching: measurement?.stitching
    };
    
    Object.entries(styleOptions).forEach(([name, value]) => {
        if (value) {
            const radio = document.querySelector(`input[name="${name}"][value="${value}"]`);
            if (radio) radio.checked = true;
        }
    });
    
    // Load instructions
    const instructionsField = safeGetElement('stitchingInstructions');
    if (instructionsField) instructionsField.value = measurement?.instructions || '';
    
    // Store editing customer ID
    const form = safeGetElement('customerForm');
    if (form) form.dataset.editingId = customerId;
    
    // Show modal
    safeGetElement('addCustomerModal').style.display = 'block';
}

function viewCustomerDetails(customerId) {
    const customer = customers.find(c => c.id === customerId);
    const customerOrders = orders.filter(o => o.customerId === customerId);
    const customerMeasurement = measurements.find(m => m.customerId === customerId);
    
    const content = document.getElementById('customerDetailContent');
    content.innerHTML = `
        <div class="customer-info">
            <h3>${customer.name}</h3>
            <p><strong>Phone:</strong> ${customer.phone}</p>
        </div>
        <div class="customer-orders">
            <h4>Orders (${customerOrders.length})</h4>
            ${customerOrders.map(order => `
                <div class="order-item">
                    <span>Order #${order.id} - ${order.item} - RS ${order.price}</span>
                    <span class="status ${order.status}">${order.status}</span>
                    <button class="btn danger" onclick="cancelOrder('${order.id}')">Cancel</button>
                </div>
            `).join('')}
        </div>
        ${customerMeasurement ? `
            <div class="customer-measurements">
                <h4>Measurements</h4>
                <div class="measurement-grid">
                    <span>Shirt Lenght(لمبائی قمیض): <span style="direction: ltr; display: inline-block;">${formatMeasurement(customerMeasurement.shirtLength)}</span></span>
                    <span>Sleeve Length(بازو لمبائی): <span style="direction: ltr; display: inline-block;">${formatMeasurement(customerMeasurement.sleeveLength)}</span></span>
                    <span>shoulder(تیرا): <span style="direction: ltr; display: inline-block;">${formatMeasurement(customerMeasurement.shoulder)}</span></span>
                    <span>Neck(گلہ): <span style="direction: ltr; display: inline-block;">${formatMeasurement(customerMeasurement.neck)}</span></span>
                    <span>Chest(چھاتی): <span style="direction: ltr; display: inline-block;">${formatMeasurement(customerMeasurement.chest)}</span></span>
                    <span>Qamar(کمر): <span style="direction: ltr; display: inline-block;">${formatMeasurement(customerMeasurement.waist)}</span></span>
                    <span>Shalwar Lenght(لمبائی شلوار): <span style="direction: ltr; display: inline-block;">${formatMeasurement(customerMeasurement.shalwarLength)}</span></span>
                    <span>Pancha(پانچہ): <span style="direction: ltr; display: inline-block;">${formatMeasurement(customerMeasurement.inseam)}</span></span>
                </div>
                <h4>Style Options</h4>
                <div class="style-display">
                    <span>Collar: ${customerMeasurement.collar || 'N/A'}</span>
                    <span>Front Pocket: ${customerMeasurement.frontPocket || 'N/A'}</span>
                    <span>Side Pocket: ${customerMeasurement.sidePocket || 'N/A'}</span>
                    <span>Shalwar Pocket: ${customerMeasurement.shalwarPocket || 'N/A'}</span>
                    <span>Daman: ${customerMeasurement.daman || 'N/A'}</span>
                    <span>Cuff: ${customerMeasurement.cuff || 'N/A'}</span>
                    <span>Shalwar: ${customerMeasurement.shalwar || 'N/A'}</span>
                    <span>Stitching: ${customerMeasurement.stitching || 'N/A'}</span>
                </div>
                ${customerMeasurement.instructions ? `
                    <h4>Extra Instructions</h4>
                    <p><strong>Instructions:</strong> ${customerMeasurement.instructions}</p>
                ` : ''}
                <div class="measurement-actions">
                    <button class="btn secondary" onclick="printMeasurementSheet('${customerId}')">
                        <i class="fas fa-print"></i> Print Sheet
                    </button>
                    <button class="btn primary" onclick="shareMeasurementWhatsApp('${customerId}')">
                        <i class="fab fa-whatsapp"></i> Share via WhatsApp
                    </button>
                </div>
            </div>
        ` : ''}
    `;
    
    document.getElementById('customerDetailModal').style.display = 'block';
}

function handleCustomerFormSubmit(e) {
    console.log('Customer form submitted');
    e.preventDefault();
    e.stopPropagation();
    
    const form = e.target;
    const editingId = form.dataset.editingId;
    console.log('Editing ID:', editingId);
    const customerData = {
        name: safeGetElement('customerName')?.value.trim() || '',
        phone: safeGetElement('customerPhone')?.value.trim() || ''
    };
    
    // Basic validation - only require name
    if (!customerData.name || customerData.name.length < 2) {
        alert('Please enter a valid customer name (at least 2 characters)');
        return false;
    }
    

    
    try {
        // Handle measurements and style options safely
        const measurementData = {};
        
        // Get measurement values
        const measurementFields = ['editChest', 'editQamar', 'editHip', 'editshoulder', 'editsleevelenght', 'editshirtlenght', 'editNeck', 'Pancha', 'editShalwarLenght'];
        const measurementKeys = ['chest', 'waist', 'hip', 'shoulder', 'sleeveLength', 'shirtLength', 'neck', 'inseam', 'shalwarLength'];
        
        measurementFields.forEach((fieldId, index) => {
            const field = safeGetElement(fieldId);
            measurementData[measurementKeys[index]] = field ? field.value || '' : '';
        });
        
        // Get style options
        const styleOptions = ['collar', 'frontPocket', 'sidePocket', 'shalwarPocket', 'daman', 'cuff', 'shalwar', 'stitching'];
        styleOptions.forEach(option => {
            const checked = document.querySelector(`input[name="${option}"]:checked`);
            measurementData[option] = checked ? checked.value : '';
        });
        
        // Get instructions
        const instructionsField = safeGetElement('stitchingInstructions');
        measurementData.instructions = instructionsField ? instructionsField.value.trim() : '';
        
        if (editingId) {
            // Update existing customer
            const customerIndex = customers.findIndex(c => c.id === editingId);
            if (customerIndex >= 0) {
                customers[customerIndex] = { ...customers[customerIndex], ...customerData };
                
                // Update measurements
                const measurementIndex = measurements.findIndex(m => m.customerId === editingId);
                const measurement = {
                    customerId: editingId,
                    ...measurementData,
                    updatedAt: new Date().toISOString()
                };
                
                if (measurementIndex >= 0) {
                    measurements[measurementIndex] = measurement;
                } else {
                    measurements.push(measurement);
                }
                
                showNotification('Customer updated successfully!', 'success');
            }
            delete form.dataset.editingId;
        } else {
            // Add new customer
            const customer = {
                id: Date.now().toString(),
                ...customerData,
                createdAt: new Date().toISOString()
            };
            customers.push(customer);
            
            // Add measurements if any provided
            const hasAnyMeasurement = Object.values(measurementData).some(value => value !== '');
            if (hasAnyMeasurement) {
                const measurement = {
                    customerId: customer.id,
                    ...measurementData,
                    updatedAt: new Date().toISOString()
                };
                measurements.push(measurement);
            }
            
            showNotification('Customer added successfully!', 'success');
        }
        
        localStorage.setItem('customers', JSON.stringify(customers));
        localStorage.setItem('measurements', JSON.stringify(measurements));
        
        closeModal('addCustomerModal');
        loadCustomers();
        updateCustomerSelects();
        form.reset();
        return false;
    } catch (error) {
        console.error('Error saving customer:', error);
        alert('Error saving customer. Please try again.');
        return false;
    }
}

// Order functions
function showCreateOrderModal() {
    document.getElementById('createOrderModal').style.display = 'block';
    
    // Initialize customer search
    const searchInput = document.getElementById('orderCustomerSearch');
    const resultsDiv = document.getElementById('customerSearchResults');
    const hiddenInput = document.getElementById('orderCustomer');
    
    searchInput.addEventListener('input', function() {
        const searchTerm = this.value.toLowerCase();
        resultsDiv.innerHTML = '';
        hiddenInput.value = '';
        
        if (searchTerm.length > 0) {
            const filteredCustomers = customers.filter(customer => 
                customer.name.toLowerCase().includes(searchTerm) || 
                customer.phone.includes(searchTerm)
            );
            
            filteredCustomers.forEach(customer => {
                const customerDiv = document.createElement('div');
                customerDiv.className = 'customer-search-result';
                customerDiv.innerHTML = `${customer.name} - ${customer.phone}`;
                customerDiv.onclick = function() {
                    searchInput.value = `${customer.name} - ${customer.phone}`;
                    hiddenInput.value = customer.id;
                    resultsDiv.innerHTML = '';
                };
                resultsDiv.appendChild(customerDiv);
            });
        }
    });
}

function loadOrders() {
    const ordersList = document.getElementById('ordersList');
    ordersList.innerHTML = '';
    
    orders.forEach(order => {
        const customer = customers.find(c => c.id === order.customerId);
        const orderCard = document.createElement('div');
        orderCard.className = 'order-card';
        orderCard.innerHTML = `
            <h3>Order #${order.id}</h3>
            <p><strong>Customer:</strong> ${customer ? customer.name : 'Unknown'}</p>
            <p><strong>Item:</strong> ${order.item}</p>
            <p><strong>Price:</strong> RS ${order.price}</p>
            <p><strong>Status:</strong> <span class="status ${order.status}">${order.status}</span></p>

            <div class="order-actions">
                <button class="btn secondary" onclick="updateOrderStatus('${order.id}')">Update Status</button>
                <button class="btn primary" onclick="showWhatsAppUpdateModal('${order.id}')">Send Update</button>
                <button class="btn secondary" onclick="viewOrderInvoice('${order.id}')">Invoice</button>
                <button class="btn danger" onclick="cancelOrder('${order.id}')">Cancel Order</button>
            </div>
        `;
        ordersList.appendChild(orderCard);
    });
}

function generateOrderId(customerId) {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return 'AN000001';
    
    const nameInitials = customer.name.split(' ')
        .map(word => word.charAt(0).toUpperCase())
        .join('')
        .substring(0, 3);
    
    const orderCount = orders.length + 1;
    const serialNumber = orderCount.toString().padStart(3, '0');
    
    return `AN${nameInitials}${serialNumber}`;
}

function generateCustomerId(customer) {
    const createdDate = new Date(customer.createdAt);
    const date = createdDate.getDate().toString().padStart(2, '0');
    const month = (createdDate.getMonth() + 1).toString().padStart(2, '0');
    const dayName = createdDate.toLocaleDateString('en-US', { weekday: 'long' }).substring(0, 2).toUpperCase();
    const customerNumber = customer.id.slice(-3).padStart(3, '0');
    
    return `AN${date}${month}${dayName}${customerNumber}`;
}

function handleOrderFormSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const orderData = {
        customerId: safeGetElement('orderCustomer')?.value || '',
        price: safeGetElement('orderPrice')?.value || '',
        notes: safeGetElement('orderNotes')?.value.trim() || ''
    };
    
    // Enhanced validation
    const validationErrors = validateOrderData(orderData);
    if (validationErrors.length > 0) {
        alert('Please fix the following errors:\n' + validationErrors.join('\n'));
        return;
    }
    
    try {
        const order = {
            id: generateOrderId(orderData.customerId),
            ...orderData,
            status: 'confirmed',
            createdAt: new Date().toISOString(),
            deliveryDate: new Date().toISOString()
        };
        
        orders.push(order);
        localStorage.setItem('orders', JSON.stringify(orders));
        
        showNotification('Order created successfully!', 'success');
        
        closeModal('createOrderModal');
        loadOrders();
        updateStats();
        form.reset();
    } catch (error) {
        console.error('Error creating order:', error);
        alert('Error creating order. Please try again.');
    }
}

function updateOrderStatus(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    
    const statuses = ['confirmed', 'cutting', 'stitching', 'finishing', 'completed'];
    const currentIndex = statuses.indexOf(order.status);
    const nextIndex = (currentIndex + 1) % statuses.length;
    
    order.status = statuses[nextIndex];
    localStorage.setItem('orders', JSON.stringify(orders));
    
    loadOrders();
    updateStats();
}

let currentUpdateOrderId = null;

function showWhatsAppUpdateModal(orderId) {
    const order = orders.find(o => o.id === orderId);
    const customer = customers.find(c => c.id === order.customerId);
    
    if (!order || !customer) {
        alert('Order or customer not found');
        return;
    }
    
    if (!customer.phone) {
        alert('Customer phone number not available');
        return;
    }
    
    // Determine language (default to English)
    const language = settings.messageLanguage || 'english';
    let message;
    
    if (language === 'urdu') {
        const urduStatusMessages = {
            confirmed: `آپ کا آرڈر نمبر *${order.id}* *تصدیق* ہو گیا ہے`,
            cutting: `آپ کا آرڈر نمبر *${order.id}* اب *کٹنگ* کے مرحلے میں ہے`,
            stitching: `آپ کا آرڈر نمبر *${order.id}* اب *سلائی* کے مرحلے میں ہے`,
            finishing: `آپ کا آرڈر نمبر *${order.id}* اب *فنشنگ* کے مرحلے میں ہے`,
            completed: `خوشخبری! آپ کا آرڈر نمبر *${order.id}* *مکمل* ہو گیا ہے اور لینے کے لیے تیار ہے!`
        };
        
        const urduStatusFooters = {
            confirmed: 'ہم جلد ہی آپ کے آرڈر پر کام شروع کریں گے۔',
            cutting: 'آپ کا آرڈر فی الوقت پروسیسنگ میں ہے۔',
            stitching: 'آپ کا آرڈر پیش قدمی میں ہے۔',
            finishing: 'آپ کا آرڈر تقریباً تیار ہے!',
            completed: 'آپ کا آرڈر لینے کے لیے تیار ہے!'
        };
        
        message = `*النور ٹیلرز*\n\nمحترم *${customer.name}*،\n\n${urduStatusMessages[order.status] || `آپ کا آرڈر نمبر *${order.id}* اپ ڈیٹ ہو گیا ہے`}۔\n\nآرڈر کی تفصیل:\n\nاسٹیٹس  :  *${order.status.toUpperCase()}*\n\nقیمت  :  *RS ${order.price}*\n\nتاریخ  :  *${new Date().toLocaleDateString()}*\n\n${urduStatusFooters[order.status] || 'ہم آپ کے آرڈر پر کام کر رہے ہیں۔'}\n\n*النور ٹیلرز کو منتخب کرنے کا شکریہ!*`;
    } else {
        const statusMessages = {
            confirmed: `Your order #${order.id} has been *CONFIRMED*`,
            cutting: `Your order #${order.id} is now in *CUTTING* stage`,
            stitching: `Your order #${order.id} is now in *STITCHING* stage`,
            finishing: `Your order #${order.id} is now in *FINISHING* stage`,
            completed: `Great news! Your order #${order.id} is *COMPLETED* and ready for pickup!`
        };
        
        const statusFooters = {
            confirmed: 'We will start working on your order soon.',
            cutting: 'Your order is currently being processed.',
            stitching: 'Your order is in progress.',
            finishing: 'Your order is almost ready!',
            completed: 'Your order is ready for pickup!'
        };
        
        message = `*AL NOOR TAILORS*\n\nDear *${customer.name}*,\n\n${statusMessages[order.status] || `Your order #${order.id} has been updated`}.\n\nOrder Details:\n* Status: *${order.status.toUpperCase()}*\n* Price: *RS ${order.price}/-*\n* Date: *${new Date().toLocaleDateString()}*\n\n${statusFooters[order.status] || 'We are working on your order.'}\n\n*Thank you for choosing AL NOOR TAILORS!*`;
    }
    
    // Format phone number
    let phoneNumber = customer.phone.replace(/\D/g, '');
    if (!phoneNumber.startsWith('92') && phoneNumber.length === 11) {
        phoneNumber = '92' + phoneNumber.substring(1);
    }
    
    // Direct redirect to WhatsApp
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
}

function sendWhatsAppMessage() {
    if (!currentUpdateOrderId) return;
    
    const order = orders.find(o => o.id === currentUpdateOrderId);
    const customer = customers.find(c => c.id === order.customerId);
    
    if (!customer.phone) {
        alert('Customer phone number not available');
        return;
    }
    
    const message = document.getElementById('whatsappMessage').value;
    
    let phoneNumber = customer.phone.replace(/\D/g, '');
    if (!phoneNumber.startsWith('92') && phoneNumber.length === 11) {
        phoneNumber = '92' + phoneNumber.substring(1);
    }
    
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    
    closeModal('whatsappUpdateModal');
}

// Measurement functions
function loadMeasurementForm() {
    updateCustomerSelects();
    
    const customerSelect = document.getElementById('customerSelect');
    if (customerSelect) {
        // Remove existing listeners to prevent duplicates
        customerSelect.removeEventListener('change', handleCustomerSelectChange);
        customerSelect.addEventListener('change', handleCustomerSelectChange);
    }
}

function handleCustomerSelectChange() {
    const customerId = this.value;
    if (customerId) {
        showMeasurementFields(customerId);
    } else {
        document.getElementById('measurementForm').innerHTML = '';
    }
}

function showMeasurementFields(customerId) {
    const existingMeasurement = measurements.find(m => m.customerId === customerId);
    
    const measurementForm = document.getElementById('measurementForm');
    measurementForm.innerHTML = `
        <div class="measurement-grid">
            <input type="number" placeholder="Chest (inches)" id="chest" step="0.1" value="${existingMeasurement?.chest || ''}">
            <input type="number" placeholder="Waist (inches)" id="waist" step="0.1" value="${existingMeasurement?.waist || ''}">
            <input type="number" placeholder="Hip (inches)" id="hip" step="0.1" value="${existingMeasurement?.hip || ''}">
            <input type="number" placeholder="Shoulder (inches)" id="shoulder" step="0.1" value="${existingMeasurement?.shoulder || ''}">
            <input type="number" placeholder="Sleeve Length (inches)" id="sleeveLength" step="0.1" value="${existingMeasurement?.sleeveLength || ''}">
            <input type="number" placeholder="Shirt Length (inches)" id="shirtLength" step="0.1" value="${existingMeasurement?.shirtLength || ''}">
            <input type="number" placeholder="Neck (inches)" id="neck" step="0.1" value="${existingMeasurement?.neck || ''}">
            <input type="number" placeholder="Inseam (inches)" id="inseam" step="0.1" value="${existingMeasurement?.inseam || ''}">
        </div>
    `;
}

function saveMeasurements() {
    const customerId = document.getElementById('customerSelect').value;
    if (!customerId) {
        alert('Please select a customer first');
        return;
    }
    
    // Check if measurement fields exist
    const chestField = document.getElementById('chest');
    if (!chestField) {
        alert('Please select a customer to show measurement fields');
        return;
    }
    
    const measurement = {
        customerId: customerId,
        chest: document.getElementById('chest').value || '',
        waist: document.getElementById('waist').value || '',
        hip: document.getElementById('hip').value || '',
        shoulder: document.getElementById('shoulder').value || '',
        sleeveLength: document.getElementById('sleeveLength').value || '',
        shirtLength: document.getElementById('shirtLength').value || '',
        neck: document.getElementById('neck').value || '',
        inseam: document.getElementById('inseam').value || '',
        updatedAt: new Date().toISOString()
    };
    
    const existingIndex = measurements.findIndex(m => m.customerId === customerId);
    if (existingIndex >= 0) {
        measurements[existingIndex] = measurement;
    } else {
        measurements.push(measurement);
    }
    
    localStorage.setItem('measurements', JSON.stringify(measurements));
    alert('Measurements saved successfully!');
}

// Invoice functions
function loadInvoiceOrders() {
    const searchInput = document.getElementById('invoiceOrderSearch');
    const resultsDiv = document.getElementById('orderSearchResults');
    const hiddenInput = document.getElementById('invoiceOrderSelect');
    
    searchInput.addEventListener('input', function() {
        const searchTerm = this.value.toLowerCase();
        resultsDiv.innerHTML = '';
        hiddenInput.value = '';
        document.getElementById('invoicePreview').innerHTML = '';
        
        if (searchTerm.length > 0) {
            const filteredOrders = orders.filter(order => {
                const customer = customers.find(c => c.id === order.customerId);
                const customerName = customer ? customer.name.toLowerCase() : '';
                return order.id.toLowerCase().includes(searchTerm) || customerName.includes(searchTerm);
            });
            
            filteredOrders.forEach(order => {
                const customer = customers.find(c => c.id === order.customerId);
                const orderDiv = document.createElement('div');
                orderDiv.className = 'order-search-result';
                orderDiv.innerHTML = `Order #${order.id} - ${customer ? customer.name : 'Unknown'}`;
                orderDiv.onclick = function() {
                    searchInput.value = `Order #${order.id} - ${customer ? customer.name : 'Unknown'}`;
                    hiddenInput.value = order.id;
                    resultsDiv.innerHTML = '';
                    generateInvoicePreview(order.id);
                };
                resultsDiv.appendChild(orderDiv);
            });
        }
    });
}

function generateInvoicePreview(orderId) {
    const order = orders.find(o => o.id === orderId);
    const customer = customers.find(c => c.id === order.customerId);
    
    const preview = document.getElementById('invoicePreview');
    preview.innerHTML = `
        <div class="invoice-header">
            <h2>INVOICE</h2>
            <p>Order #${order.id}</p>
            <p>Date: ${new Date().toLocaleDateString()}</p>
        </div>
        <div class="invoice-details">
            <div class="customer-info">
                <h3>Bill To:</h3>
                <p><strong>${customer ? customer.name : 'Unknown Customer'}</strong></p>
                <p>${customer?.phone || ''}</p>
                <p>${customer?.address || ''}</p>
            </div>
            <div class="order-info">
                <h3>Order Details:</h3>
                <table>
                    <tr>
                        <td>Item:</td>
                        <td>${order.item}</td>
                    </tr>
                    <tr>
                        <td>Price:</td>
                        <td>RS ${order.price}</td>
                    </tr>
                    <tr>
                        <td>Delivery Date:</td>

                    </tr>

                </table>
                <div class="total">
                    <strong>Total: RS ${order.price}</strong>
                </div>
            </div>
        </div>
    `;
}

function printInvoice() {
    const invoiceContent = document.getElementById('invoicePreview').innerHTML;
    if (!invoiceContent) {
        alert('Please select an order first');
        return;
    }
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Invoice</title>
                <style>
                    @page { margin: 0; }
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    .invoice-header { text-align: center; margin-bottom: 30px; }
                    .invoice-details { display: flex; justify-content: space-between; }
                    table { width: 100%; border-collapse: collapse; }
                    td { padding: 8px; border-bottom: 1px solid #ddd; }
                    .total { margin-top: 20px; font-size: 18px; }
                </style>
            </head>
            <body>${invoiceContent}</body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

function shareInvoiceWhatsApp() {
    const orderSelect = document.getElementById('invoiceOrderSelect');
    const orderId = orderSelect.value;
    
    if (!orderId) {
        alert('Please select an order first');
        return;
    }
    
    const order = orders.find(o => o.id === orderId);
    const customer = customers.find(c => c.id === order.customerId);
    
    if (!order || !customer) {
        alert('Order or customer not found');
        return;
    }
    
    if (!customer.phone) {
        alert('Customer phone number not available');
        return;
    }
    
    const message = `*Invoice - AL NOOR TAILORS*\n\nDear ${customer.name},\n\nInvoice for Order #${order.id}\n\nOrder Details:\n• Price: RS ${order.price}\n• Date: ${new Date().toLocaleDateString()}\n\nThank you for choosing AL NOOR TAILORS!`;
    
    let phoneNumber = customer.phone.replace(/\D/g, '');
    if (!phoneNumber.startsWith('92') && phoneNumber.length === 11) {
        phoneNumber = '92' + phoneNumber.substring(1);
    }
    
    const whatsappApp = settings.whatsappApp || 'regular';
    const whatsappUrl = getWhatsAppUrl(phoneNumber, message, whatsappApp);
    window.open(whatsappUrl, '_blank');
}

// Measurement sheet functions
function printMeasurementSheet(customerId) {
    const customer = customers.find(c => c.id === customerId);
    const measurement = measurements.find(m => m.customerId === customerId);
    
    if (!customer || !measurement) {
        alert('Customer or measurement data not found');
        return;
    }
    
    // Check if mobile device
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile) {
        // Create PDF content
        const pdfContent = `
            <html>
                <head>
                    <title>Measurement Sheet</title>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <style>
                        body { font-family: Arial, sans-serif; margin: 10px; font-size: 12px; }
                        .sheet-header { text-align: center; margin-bottom: 10px; }
                        .customer-info div { margin: 3px 0; font-weight: bold; }
                        table { width: 100%; border-collapse: collapse; margin: 10px 0; }
                        td { padding: 5px; border: 1px solid #333; font-size: 11px; }
                        h1 { font-size: 16px; margin: 5px 0; }
                        h2 { font-size: 14px; margin: 8px 0 5px 0; border-bottom: 1px solid #333; }
                    </style>
                </head>
                <body>
                    <div class="sheet-header">
                        <h1>AL NOOR TAILORS - MEASUREMENT SHEET</h1>
                        <div class="customer-info">
                            <div>Customer: ${customer.name}</div>
                            <div>Phone: ${customer.phone}</div>
                            <div>Date: ${new Date().toLocaleDateString()}</div>
                        </div>
                    </div>
                    <h2>Measurements (inches)</h2>
                    <table>
                        <tr><td>Shirt Length:</td><td>${formatMeasurement(measurement.shirtLength)}</td></tr>
                        <tr><td>Sleeve Length:</td><td>${formatMeasurement(measurement.sleeveLength)}</td></tr>
                        <tr><td>Shoulder:</td><td>${formatMeasurement(measurement.shoulder)}</td></tr>
                        <tr><td>Neck:</td><td>${formatMeasurement(measurement.neck)}</td></tr>
                        <tr><td>Chest:</td><td>${formatMeasurement(measurement.chest)}</td></tr>
                        <tr><td>Waist:</td><td>${formatMeasurement(measurement.waist)}</td></tr>
                        <tr><td>Shalwar Length:</td><td>${formatMeasurement(measurement.shalwarLength)}</td></tr>
                        <tr><td>Pancha:</td><td>${formatMeasurement(measurement.inseam)}</td></tr>
                    </table>
                    <h2>Style Options</h2>
                    <table>
                        <tr><td>Collar:</td><td>${measurement.collar || 'N/A'}</td></tr>
                        <tr><td>Front Pocket:</td><td>${measurement.frontPocket || 'N/A'}</td></tr>
                        <tr><td>Side Pocket:</td><td>${measurement.sidePocket || 'N/A'}</td></tr>
                        <tr><td>Shalwar Pocket:</td><td>${measurement.shalwarPocket || 'N/A'}</td></tr>
                        <tr><td>Daman:</td><td>${measurement.daman || 'N/A'}</td></tr>
                        <tr><td>Cuff:</td><td>${measurement.cuff || 'N/A'}</td></tr>
                        <tr><td>Shalwar:</td><td>${measurement.shalwar || 'N/A'}</td></tr>
                        <tr><td>Stitching:</td><td>${measurement.stitching || 'N/A'}</td></tr>
                    </table>
                    ${measurement.instructions ? `<h2>Extra Instructions</h2><p>${measurement.instructions}</p>` : ''}
                </body>
            </html>
        `;
        
        // Download PDF
        const blob = new Blob([pdfContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `measurement-${customer.name.replace(/\s+/g, '-')}.html`;
        link.click();
        URL.revokeObjectURL(url);
        
        // Open print popup
        const printWindow = window.open('', '_blank');
        printWindow.document.write(pdfContent);
        printWindow.document.close();
        setTimeout(() => printWindow.print(), 1000);
        return;
    }
    
    const printContent = `
        <div class="measurement-sheet">
            <div class="sheet-header">
                <h1>AL NOOR TAILORS - MEASUREMENT SHEET</h1>
                <div class="customer-info">
                    <div><strong>Customer:</strong> ${customer.name}</div>
                    <div><strong>Phone:</strong> ${customer.phone}</div>
                    <div><strong>Date:</strong> ${new Date().toLocaleDateString()}</div>
                </div>
            </div>
            <div class="measurements">
                <h2>Measurements (inches)</h2>
                <table>
                    <tr><td>Shirt Length(لمبائی قمیض):</td><td>${formatMeasurement(measurement.shirtLength)}</td></tr>
                    <tr><td>Sleeve Length(بازو لمبائی):</td><td>${formatMeasurement(measurement.sleeveLength)}</td></tr>
                    <tr><td>Shoulder(تیرا):</td><td>${formatMeasurement(measurement.shoulder)}</td></tr>
                    <tr><td>Neck(گلہ):</td><td>${formatMeasurement(measurement.neck)}</td></tr>
                    <tr><td>Chest(چھاتی):</td><td>${formatMeasurement(measurement.chest)}</td></tr>
                    <tr><td>Waist(کمر):</td><td>${formatMeasurement(measurement.waist)}</td></tr>
                    <tr><td>Shalwar Length(لمبائی شلوار):</td><td>${formatMeasurement(measurement.shalwarLength)}</td></tr>
                    <tr><td>Pancha(پانچہ):</td><td>${formatMeasurement(measurement.inseam)}</td></tr>
                </table>
            </div>
            <div class="style-options">
                <h2>Style Options</h2>
                <table>
                    <tr><td>Collar:</td><td>${measurement.collar || 'N/A'}</td></tr>
                    <tr><td>Front Pocket:</td><td>${measurement.frontPocket || 'N/A'}</td></tr>
                    <tr><td>Side Pocket:</td><td>${measurement.sidePocket || 'N/A'}</td></tr>
                    <tr><td>Shalwar Pocket:</td><td>${measurement.shalwarPocket || 'N/A'}</td></tr>
                    <tr><td>Daman:</td><td>${measurement.daman || 'N/A'}</td></tr>
                    <tr><td>Cuff:</td><td>${measurement.cuff || 'N/A'}</td></tr>
                    <tr><td>Shalwar:</td><td>${measurement.shalwar || 'N/A'}</td></tr>
                    <tr><td>Stitching:</td><td>${measurement.stitching || 'N/A'}</td></tr>
                </table>
            </div>
            ${measurement.instructions ? `
            <div class="extra-instructions">
                <h2>Extra Instructions</h2>
                <p>${measurement.instructions}</p>
            </div>
            ` : ''}
        </div>
    `;
    
    // Create print element
    const printDiv = document.createElement('div');
    printDiv.innerHTML = `
        <style>
            @page { margin: 0.5in; size: A4; }
            @media print {
                body * { visibility: hidden; }
                .print-content, .print-content * { visibility: visible; }
                .print-content { position: absolute; left: 0; top: 0; width: 100%; max-height: 100vh; overflow: hidden; }
                body { font-family: Arial, sans-serif; margin: 0; font-size: 16px; line-height: 1.2; }
                .sheet-header { text-align: center; margin-bottom: 12px; }
                .header-info { display: flex; justify-content: space-between; margin-top: 8px; font-size: 18px; font-weight: bold; }
                .measurements, .style-options, .extra-instructions { margin-bottom: 8px; }
                table { width: 100%; border-collapse: collapse; }
                td { padding: 8px; border: 1px solid #333; font-size: 16px; }
                td:first-child { font-weight: normal; background: #f5f5f5; font-family: 'Jameel Noori Nastaleeq Kasheeda', Arial, sans-serif !important; width: 50%; }
                .style-options td:last-child { font-family: 'Jameel Noori Nastaleeq Kasheeda', Arial, sans-serif !important; font-weight: normal; }
                h1 { color: #333; font-size: 22px; margin: 6px 0; }
                h2 { color: #666; border-bottom: 1px solid #333; padding-bottom: 3px; font-size: 18px; margin: 8px 0 6px 0; }
                .extra-instructions p { font-size: 11px; margin: 1px 0; line-height: 1.1; word-wrap: break-word; }
            }
        </style>
        <div class="print-content">${printContent}</div>
    `;
    
    document.body.appendChild(printDiv);
    window.print();
    document.body.removeChild(printDiv);
}

function shareMeasurementWhatsApp(customerId) {
    const customer = customers.find(c => c.id === customerId);
    const measurement = measurements.find(m => m.customerId === customerId);
    
    if (!customer || !measurement) {
        alert('Customer or measurement data not found');
        return;
    }
    
    if (!customer.phone) {
        alert('Customer phone number not available');
        return;
    }
    
    // Create detailed measurement message
    const message = `*MEASUREMENT SHEET*

*Customer:* ${customer.name}
*Phone:* ${customer.phone}

*Measurements (inches):*
• *Shirt Lenght(لمبائی قمیض):* ‎${formatMeasurement(measurement.shirtLength)}
• *Sleeve Length(بازو لمبائی):* ‎${formatMeasurement(measurement.sleeveLength)}
• *shoulder(تیرا):* ‎${formatMeasurement(measurement.shoulder)}
• *Neck(گلہ):* ‎${formatMeasurement(measurement.neck)}
• *Chest(چھاتی):* ‎${formatMeasurement(measurement.chest)}
• *Qamar(کمر):* ‎${formatMeasurement(measurement.waist)}
• *Shalwar Lenght(لمبائی شلوار):* ‎${formatMeasurement(measurement.shalwarLength)}
• *Pancha(پانچہ):* ‎${formatMeasurement(measurement.inseam)}

*Style Options:*
• *Collar:* ${measurement.collar || 'N/A'}
• *Front Pocket:* ${measurement.frontPocket || 'N/A'}
• *Side Pocket:* ${measurement.sidePocket || 'N/A'}
• *Shalwar Pocket:* ${measurement.shalwarPocket || 'N/A'}
• *Daman:* ${measurement.daman || 'N/A'}
• *Cuff:* ${measurement.cuff || 'N/A'}
• *Shalwar:* ${measurement.shalwar || 'N/A'}
• *Stitching:* ${measurement.stitching || 'N/A'}
${measurement.instructions ? `

*Extra Instructions:*
${measurement.instructions}` : ''}

*Date:* ${new Date().toLocaleDateString()}

*AL NOOR TAILORS*`;
    
    let phoneNumber = customer.phone.replace(/\D/g, '');
    if (!phoneNumber.startsWith('92') && phoneNumber.length === 11) {
        phoneNumber = '92' + phoneNumber.substring(1);
    }
    
    const whatsappApp = settings.whatsappApp || 'regular';
    const whatsappUrl = getWhatsAppUrl(phoneNumber, message, whatsappApp);
    window.open(whatsappUrl, '_blank');
}

function shareMeasurementPNG(customerId, saveLocation = 'downloads') {
    const customer = customers.find(c => c.id === customerId);
    const measurement = measurements.find(m => m.customerId === customerId);
    
    if (!customer || !measurement) {
        alert('Customer or measurement data not found');
        return;
    }
    
    const htmlContent = `
        <div style="font-family: Arial, sans-serif; padding: 20px; background: white; width: 800px;">
            <link href="https://fonts.googleapis.com/css2?family=Jameel+Noori+Nastaleeq+Kasheeda&display=swap" rel="stylesheet">
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Jameel+Noori+Nastaleeq+Kasheeda&display=swap');
                .urdu { font-family: 'Jameel Noori Nastaleeq Kasheeda', Arial, sans-serif !important; }
                table { width: 100%; border-collapse: collapse; margin: 15px 0; }
                td { padding: 8px; border: 1px solid #333; font-size: 16px; }
                th { padding: 10px; border: 1px solid #333; background: #f0f0f0; font-size: 18px; font-weight: bold; }
                h1 { text-align: center; font-size: 24px; margin: 10px 0; }
                h2 { font-size: 20px; margin: 15px 0 10px 0; }
                .customer-info { margin: 20px 0; }
            </style>
            
            <h1>MEASUREMENT SHEET</h1>
            <p style="text-align: center; font-size: 16px;">Date: ${new Date().toLocaleDateString()}</p>
            
            <div class="customer-info">
                <h2>Customer Details</h2>
                <table>
                    <tr><td style="font-weight: bold; width: 30%;">Name:</td><td>${customer.name}</td></tr>
                    <tr><td style="font-weight: bold;">Phone:</td><td>${customer.phone}</td></tr>
                </table>
            </div>
            
            <h2>Measurements (inches)</h2>
            <table>
                <tr><td style="font-weight: bold;" class="urdu">Shirt Lenght(لمبائی قمیض):</td><td>${formatMeasurement(measurement.shirtLength)}</td></tr>
                <tr><td style="font-weight: bold;" class="urdu">Sleeve Length(بازو لمبائی):</td><td>${formatMeasurement(measurement.sleeveLength)}</td></tr>
                <tr><td style="font-weight: bold;" class="urdu">Shoulder(تیرا):</td><td>${formatMeasurement(measurement.shoulder)}</td></tr>
                <tr><td style="font-weight: bold;" class="urdu">Neck(گلہ):</td><td>${formatMeasurement(measurement.neck)}</td></tr>
                <tr><td style="font-weight: bold;" class="urdu">Chest(چھاتی):</td><td>${formatMeasurement(measurement.chest)}</td></tr>
                <tr><td style="font-weight: bold;" class="urdu">Qamar(کمر):</td><td>${formatMeasurement(measurement.waist)}</td></tr>
                <tr><td style="font-weight: bold;" class="urdu">Shalwar Lenght(لمبائی شلوار):</td><td>${formatMeasurement(measurement.shalwarLength)}</td></tr>
                <tr><td style="font-weight: bold;" class="urdu">Pancha(پانچہ):</td><td>${formatMeasurement(measurement.inseam)}</td></tr>
            </table>
            
            <h2>Style Options</h2>
            <table>
                <tr><td style="font-weight: bold;">Collar:</td><td class="urdu">${measurement.collar || 'N/A'}</td></tr>
                <tr><td style="font-weight: bold;">Front Pocket:</td><td class="urdu">${measurement.frontPocket || 'N/A'}</td></tr>
                <tr><td style="font-weight: bold;">Side Pocket:</td><td class="urdu">${measurement.sidePocket || 'N/A'}</td></tr>
                <tr><td style="font-weight: bold;">Shalwar Pocket:</td><td class="urdu">${measurement.shalwarPocket || 'N/A'}</td></tr>
                <tr><td style="font-weight: bold;">Daman:</td><td class="urdu">${measurement.daman || 'N/A'}</td></tr>
                <tr><td style="font-weight: bold;">Cuff:</td><td class="urdu">${measurement.cuff || 'N/A'}</td></tr>
                <tr><td style="font-weight: bold;">Shalwar:</td><td class="urdu">${measurement.shalwar || 'N/A'}</td></tr>
                <tr><td style="font-weight: bold;">Stitching Type:</td><td class="urdu">${measurement.stitching || 'N/A'}</td></tr>
            </table>
            
            ${measurement.instructions ? `
            <h2>Extra Instructions</h2>
            <table>
                <tr><td style="padding: 15px;">${measurement.instructions}</td></tr>
            </table>
            ` : ''}
            

        </div>
    `;
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    document.body.appendChild(tempDiv);
    
    setTimeout(() => {
        html2canvas(tempDiv.firstElementChild, {
            backgroundColor: '#ffffff',
            scale: 2,
            useCORS: true,
            allowTaint: true
        }).then(canvas => {
            document.body.removeChild(tempDiv);
            
            canvas.toBlob(async (blob) => {
                const fileName = `measurement-${customer.name.replace(/\s+/g, '-')}.png`;
                
                // Try to save to custom directory first if selected
                if (saveLocation === 'custom' && selectedDirectoryHandle) {
                    try {
                        const fileHandle = await selectedDirectoryHandle.getFileHandle(fileName, { create: true });
                        const writable = await fileHandle.createWritable();
                        await writable.write(blob);
                        await writable.close();
                        alert(`✓ PNG saved to custom folder: ${selectedDirectoryHandle.name}/${fileName}`);
                        return;
                    } catch (error) {
                        console.error('Failed to save to custom directory:', error);
                        alert('Failed to save to custom folder. Downloading to Downloads folder instead.');
                        saveLocation = 'downloads';
                    }
                }
                
                // Save to selected location
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = fileName;
                
                let folderName = 'Downloads folder';
                if (saveLocation === 'pictures') {
                    folderName = 'Pictures/Camera folder';
                    // For mobile devices, suggest saving to camera/pictures
                    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
                    if (isMobile) {
                        link.setAttribute('download', fileName);
                    }
                }
                
                link.style.display = 'none';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
                
                alert(`PNG saved to ${folderName}`);
            }, 'image/png');
        }).catch(error => {
            document.body.removeChild(tempDiv);
            console.error('Error generating PNG:', error);
            alert('Error generating PNG. Please try again.');
        });
    }, 1000);
}

function shareCustomerMeasurementPhoto(customerId) {
    const customer = customers.find(c => c.id === customerId);
    const measurement = measurements.find(m => m.customerId === customerId);
    
    if (!customer || !measurement) {
        alert('Customer or measurement data not found');
        return;
    }
    
    if (!customer.phone) {
        alert('Customer phone number not available');
        return;
    }
    
    // Create simple measurement sheet
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = measurement.instructions ? 1100 : 1000;
    const ctx = canvas.getContext('2d');
    
    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Set font and colors
    ctx.fillStyle = '#333333';
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    
    // Title
    ctx.fillText('📏 MEASUREMENT SHEET', canvas.width/2, 50);
    
    // Date
    ctx.font = '16px Arial';
    ctx.fillText(`📅 Date: ${new Date().toLocaleDateString()}`, canvas.width/2, 80);
    
    // Customer info
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('👤 Customer Details', 50, 130);
    
    ctx.font = '18px Arial';
    ctx.fillText(`Name: ${customer.name}`, 50, 160);
    ctx.fillText(`📞 Phone: ${customer.phone}`, 50, 190);
    
    // Measurements
    ctx.font = 'bold 24px Arial';
    ctx.fillText('📐 Measurements (inches)', 50, 240);
    
    ctx.font = '16px Arial';
    let y = 270;
    const measurements = [
        [`Shirt Length: ${measurement.shirtLength || 'N/A'}"`, `Sleeve Length: ${measurement.sleeveLength || 'N/A'}"`],
        [`Shoulder: ${measurement.shoulder || 'N/A'}"`, `Neck: ${measurement.neck || 'N/A'}"`],
        [`Chest: ${measurement.chest || 'N/A'}"`, `Waist: ${measurement.waist || 'N/A'}"`],
        [`Shalwar Length: ${measurement.shalwarLength || 'N/A'}"`, `Pancha: ${measurement.inseam || 'N/A'}"`]
    ];
    
    measurements.forEach(([left, right]) => {
        ctx.fillText(left, 50, y);
        ctx.fillText(right, 420, y);
        y += 30;
    });
    
    // Style options
    ctx.font = 'bold 24px Arial';
    ctx.fillText('✨ Style Options', 50, y + 30);
    
    ctx.font = '16px Arial';
    y += 60;
    const styles = [
        [`Collar: ${measurement.collar || 'N/A'}`, `Front Pocket: ${measurement.frontPocket || 'N/A'}`],
        [`Side Pocket: ${measurement.sidePocket || 'N/A'}`, `Shalwar Pocket: ${measurement.shalwarPocket || 'N/A'}`],
        [`Daman: ${measurement.daman || 'N/A'}`, `Cuff: ${measurement.cuff || 'N/A'}`],
        [`Shalwar: ${measurement.shalwar || 'N/A'}`, `Stitching: ${measurement.stitching || 'N/A'}`]
    ];
    
    styles.forEach(([left, right]) => {
        ctx.fillText(left, 50, y);
        ctx.fillText(right, 420, y);
        y += 30;
    });
    
    // Extra Instructions
    if (measurement.instructions) {
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('📝 Extra Instructions', 50, y + 30);
        
        ctx.font = '16px Arial';
        y += 60;
        const words = measurement.instructions.split(' ');
        let line = '';
        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;
            if (testWidth > 700 && n > 0) {
                ctx.fillText(line, 50, y);
                line = words[n] + ' ';
                y += 25;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, 50, y);
        y += 40;
    }
    
    // Footer
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🏪 AL NOOR TAILORS', canvas.width/2, y + 50);
    
    // Convert to blob and download
    canvas.toBlob(async (blob) => {
        const fileName = `measurement-${customer.name.replace(/\s+/g, '-')}.png`;
        
        // Try to save to custom directory first
        if (selectedDirectoryHandle) {
            try {
                const fileHandle = await selectedDirectoryHandle.getFileHandle(fileName, { create: true });
                const writable = await fileHandle.createWritable();
                await writable.write(blob);
                await writable.close();
                alert(`✓ PNG saved to custom folder: ${settings.pngDownloadPath}/${fileName}`);
                return; // Exit here if successful
            } catch (error) {
                console.error('Failed to save to custom directory:', error);
                alert('Failed to save to custom folder. Downloading to Downloads folder instead.');
            }
        }
        
        // Save to appropriate folder based on device
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        
        // For mobile devices, suggest saving to camera/pictures folder
        const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        if (isMobile) {
            link.setAttribute('download', fileName);
        }
        
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Open WhatsApp
        let phoneNumber = customer.phone.replace(/\D/g, '');
        if (!phoneNumber.startsWith('92') && phoneNumber.length === 11) {
            phoneNumber = '92' + phoneNumber.substring(1);
        }
        
        const message = `📏 Measurement Sheet for ${customer.name}\n\nImage downloaded! Please attach and send.\n\nThank you! 🏪`;
        const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
        
        setTimeout(() => {
            window.open(whatsappUrl, '_blank');
            URL.revokeObjectURL(url);
        }, 1000);
        
        const saveLocation = isMobile ? 'Pictures/Camera folder' : 'Downloads folder';
        alert(`✓ Image saved to ${saveLocation}! WhatsApp opening...`);
    }, 'image/png');
}

function deleteCustomer(customerId) {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return;
    
    const customerOrders = orders.filter(o => o.customerId === customerId);
    
    let confirmMessage = `Are you sure you want to delete ${customer.name}?`;
    if (customerOrders.length > 0) {
        confirmMessage += `\n\nThis customer has ${customerOrders.length} order(s). Deleting will also remove all associated orders and measurements.`;
    }
    
    if (confirm(confirmMessage)) {
        customers = customers.filter(c => c.id !== customerId);
        orders = orders.filter(o => o.customerId !== customerId);
        measurements = measurements.filter(m => m.customerId !== customerId);
        
        localStorage.setItem('customers', JSON.stringify(customers));
        localStorage.setItem('orders', JSON.stringify(orders));
        localStorage.setItem('measurements', JSON.stringify(measurements));
        
        loadCustomers();
        updateCustomerSelects();
        updateStats();
        
        showNotification('Customer deleted successfully!', 'success');
    }
}

function createOrderForCustomer(customerId) {
    const customer = customers.find(c => c.id === customerId);
    if (customer) {
        document.getElementById('orderCustomerSearch').value = `${customer.name} - ${customer.phone}`;
        document.getElementById('orderCustomer').value = customerId;
        document.getElementById('customerSearchResults').innerHTML = '';
    }
    document.getElementById('createOrderModal').style.display = 'block';
}

function cancelOrder(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    
    if (confirm(`Are you sure you want to cancel Order #${order.id}?`)) {
        orders = orders.filter(o => o.id !== orderId);
        localStorage.setItem('orders', JSON.stringify(orders));
        
        loadOrders();
        updateStats();
        
        // Refresh customer detail modal if it's open
        const modal = document.getElementById('customerDetailModal');
        if (modal.style.display === 'block') {
            viewCustomerDetails(order.customerId);
        }
        
        showNotification('Order cancelled successfully!', 'success');
    }
}

let currentInvoiceOrderId = null;

function viewOrderInvoice(orderId) {
    const order = orders.find(o => o.id === orderId);
    const customer = customers.find(c => c.id === order.customerId);
    
    if (!order || !customer) {
        alert('Order or customer not found');
        return;
    }
    
    currentInvoiceOrderId = orderId;
    
    // Generate market-standard thermal receipt format
    const invoiceContent = `
        <div class="thermal-receipt">
            <div class="receipt-header">
                <h1>AL NOOR TAILORS</h1>
                <p>Premium Tailoring Services</p>
                <div class="line">================================</div>
            </div>
            
            <div class="receipt-details">
                <div class="detail-row">
                    <span>Receipt No:</span>
                    <span>${order.id}</span>
                </div>
                <div class="detail-row">
                    <span>Date:</span>
                    <span>${new Date().toLocaleDateString()}</span>
                </div>
                <div class="detail-row">
                    <span>Time:</span>
                    <span>${new Date().toLocaleTimeString()}</span>
                </div>
                <div class="line">--------------------------------</div>
            </div>
            
            <div class="customer-details">
                <p><strong>BILL TO:</strong></p>
                <p>Name: ${customer.name}</p>
                <p>Phone: ${customer.phone}</p>
                <div class="line">--------------------------------</div>
            </div>
            
            <div class="items-section">
                <div class="items-header">
                    <span>ITEM</span>
                    <span>QTY</span>
                    <span>RATE</span>
                    <span>AMOUNT</span>
                </div>
                <div class="line">--------------------------------</div>
                <div class="item-row">
                    <span>Custom Tailoring</span>
                    <span>1</span>
                    <span>RS ${order.price}</span>
                    <span>RS ${order.price}</span>
                </div>
                ${order.notes ? `<div class="notes"><p>Notes: ${order.notes}</p></div>` : ''}
                <div class="line">--------------------------------</div>
            </div>
            
            <div class="totals-section">
                <div class="total-row">
                    <span>Sub Total:</span>
                    <span>RS ${order.price}</span>
                </div>
                <div class="total-row">
                    <span>Tax (0%):</span>
                    <span>RS 0</span>
                </div>
                <div class="line">================================</div>
                <div class="grand-total">
                    <span><strong>TOTAL AMOUNT:</strong></span>
                    <span><strong>RS ${order.price}</strong></span>
                </div>
                <div class="line">================================</div>
            </div>
            

            
            <div class="footer">
                <p>Thank you for choosing</p>
                <p><strong>AL NOOR TAILORS</strong></p>
                <p>Visit us again!</p>
                <br>
                <p style="font-size: 10px;">This is a computer generated receipt</p>
            </div>
        </div>
    `;
    
    document.getElementById('invoiceContent').innerHTML = invoiceContent;
    document.getElementById('invoiceModal').style.display = 'block';
}

function printInvoiceFromModal() {
    const invoiceContent = document.getElementById('invoiceContent').innerHTML;
    if (!invoiceContent) return;
    
    // Check if mobile device
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile) {
        const pdfContent = `
            <html>
                <head>
                    <title>Invoice</title>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <style>
                        body { font-family: 'Courier New', monospace; font-size: 12px; line-height: 1.3; margin: 10px; color: #000; }
                        .thermal-receipt { width: 100%; max-width: 320px; margin: 0 auto; }
                        .receipt-header { text-align: center; margin-bottom: 12px; }
                        .receipt-header h1 { font-size: 16px; font-weight: bold; margin: 0 0 4px 0; }
                        .receipt-header p { font-size: 10px; margin: 2px 0; }
                        .line { font-size: 10px; margin: 6px 0; text-align: center; }
                        .detail-row, .total-row, .payment-row { display: flex; justify-content: space-between; margin: 3px 0; font-size: 11px; }
                        .items-header { display: flex; justify-content: space-between; font-size: 10px; font-weight: bold; margin: 4px 0; }
                        .items-header span:nth-child(1) { width: 40%; text-align: left; }
                        .items-header span:nth-child(2) { width: 15%; text-align: center; }
                        .items-header span:nth-child(3) { width: 20%; text-align: right; }
                        .items-header span:nth-child(4) { width: 25%; text-align: right; }
                        .item-row { display: flex; justify-content: space-between; font-size: 10px; margin: 3px 0; }
                        .item-row span:nth-child(1) { width: 40%; text-align: left; }
                        .item-row span:nth-child(2) { width: 15%; text-align: center; }
                        .item-row span:nth-child(3) { width: 20%; text-align: right; }
                        .item-row span:nth-child(4) { width: 25%; text-align: right; }
                        .grand-total { display: flex; justify-content: space-between; font-size: 13px; margin: 6px 0; font-weight: bold; }
                        .notes { margin: 6px 0; font-size: 9px; }
                        .footer { text-align: center; margin-top: 12px; }
                        .footer p { font-size: 10px; margin: 2px 0; }
                        .customer-details p { margin: 2px 0; font-size: 11px; }
                        strong { font-weight: bold; }
                    </style>
                </head>
                <body>${invoiceContent}</body>
            </html>
        `;
        
        // Download PDF
        const blob = new Blob([pdfContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'invoice.html';
        link.click();
        URL.revokeObjectURL(url);
        
        // Open print popup
        const printWindow = window.open('', '_blank');
        printWindow.document.write(pdfContent);
        printWindow.document.close();
        setTimeout(() => printWindow.print(), 1000);
        return;
    }
    
    // Desktop print
    const printDiv = document.createElement('div');
    printDiv.innerHTML = `
        <style>
            @page { size: 80mm auto; margin: 3mm; }
            @media print {
                body * { visibility: hidden; }
                .print-content, .print-content * { visibility: visible; }
                .print-content { position: absolute; left: 0; top: 0; width: 100%; }
                body { font-family: 'Courier New', monospace; font-size: 11px; line-height: 1.2; margin: 0; padding: 3mm; width: 74mm; color: #000; }
                .thermal-receipt { width: 100%; }
                .receipt-header { text-align: center; margin-bottom: 8px; }
                .receipt-header h1 { font-size: 14px; font-weight: bold; margin: 0 0 2px 0; }
                .receipt-header p { font-size: 9px; margin: 1px 0; }
                .line { font-size: 9px; margin: 3px 0; text-align: center; }
                .detail-row, .total-row, .payment-row { display: flex; justify-content: space-between; margin: 2px 0; font-size: 10px; }
                .items-header { display: flex; justify-content: space-between; font-size: 9px; font-weight: bold; }
                .items-header span:nth-child(1) { width: 40%; }
                .items-header span:nth-child(2) { width: 15%; text-align: center; }
                .items-header span:nth-child(3) { width: 20%; text-align: right; }
                .items-header span:nth-child(4) { width: 25%; text-align: right; }
                .item-row { display: flex; justify-content: space-between; font-size: 9px; margin: 2px 0; }
                .item-row span:nth-child(1) { width: 40%; }
                .item-row span:nth-child(2) { width: 15%; text-align: center; }
                .item-row span:nth-child(3) { width: 20%; text-align: right; }
                .item-row span:nth-child(4) { width: 25%; text-align: right; }
                .grand-total { display: flex; justify-content: space-between; font-size: 12px; font-weight: bold; margin: 3px 0; }
                .notes { margin: 3px 0; font-size: 8px; }
                .footer { text-align: center; margin-top: 8px; }
                .footer p { font-size: 9px; margin: 1px 0; }
                .customer-details p, .receipt-details p { margin: 1px 0; font-size: 10px; }
                strong { font-weight: bold; }
            }
        </style>
        <div class="print-content">${invoiceContent}</div>
    `;
    
    document.body.appendChild(printDiv);
    window.print();
    document.body.removeChild(printDiv);
}

function shareInvoiceWhatsAppFromModal() {
    if (!currentInvoiceOrderId) return;
    
    const order = orders.find(o => o.id === currentInvoiceOrderId);
    const customer = customers.find(c => c.id === order.customerId);
    
    if (!order || !customer) {
        alert('Order or customer not found');
        return;
    }
    
    if (!customer.phone) {
        alert('Customer phone number not available');
        return;
    }
    
    const message = `*Invoice - AL NOOR TAILORS*\n\nDear ${customer.name},\n\nInvoice for Order #${order.id}\n\nOrder Details:\n• Price: RS ${order.price}\n• Date: ${new Date().toLocaleDateString()}\n\nThank you for choosing AL NOOR TAILORS!`;
    
    let phoneNumber = customer.phone.replace(/\D/g, '');
    if (!phoneNumber.startsWith('92') && phoneNumber.length === 11) {
        phoneNumber = '92' + phoneNumber.substring(1);
    }
    
    const whatsappApp = settings.whatsappApp || 'regular';
    const whatsappUrl = getWhatsAppUrl(phoneNumber, message, whatsappApp);
    window.open(whatsappUrl, '_blank');
}

function showOrdersByStatus(status) {
    showPage('orders');
    
    setTimeout(() => {
        const orderCards = document.querySelectorAll('.order-card');
        
        orderCards.forEach(card => {
            if (status === 'all') {
                card.style.display = 'block';
            } else if (status === 'completed') {
                const statusElement = card.querySelector('.status.completed');
                card.style.display = statusElement ? 'block' : 'none';
            } else if (status === 'pending') {
                const statusElement = card.querySelector('.status.completed');
                card.style.display = statusElement ? 'none' : 'block';
            }
        });
    }, 100);
}

// Settings functions
function changeMessageLanguage() {
    const language = document.getElementById('messageLanguage').value;
    settings.messageLanguage = language;
    localStorage.setItem('settings', JSON.stringify(settings));
    loadTemplatesForLanguage(language);
}



function selectCustomFolder() {
    handleFolderSelection();
}

function loadTemplatesForLanguage(language) {
    const templates = settings.templates[language] || settings.templates.english;
    
    document.getElementById('templateConfirmed').value = templates.confirmed || '';
    document.getElementById('templateCutting').value = templates.cutting || '';
    document.getElementById('templateStitching').value = templates.stitching || '';
    document.getElementById('templateFinishing').value = templates.finishing || '';
    document.getElementById('templateCompleted').value = templates.completed || '';
}

function loadSettings() {
    const messageLanguage = document.getElementById('messageLanguage');
    const templateConfirmed = document.getElementById('templateConfirmed');
    const templateCutting = document.getElementById('templateCutting');
    const templateStitching = document.getElementById('templateStitching');
    const templateFinishing = document.getElementById('templateFinishing');
    const templateCompleted = document.getElementById('templateCompleted');
    const templateMeasurement = document.getElementById('templateMeasurement');
    const gmailAccount = document.getElementById('gmailAccount');
    const pngDownloadPath = document.getElementById('pngDownloadPath');
    const pngSaveLocation = document.getElementById('pngSaveLocation');
    
    if (messageLanguage) {
        messageLanguage.value = settings.messageLanguage || 'english';
    }
    
    // Check Urdu font status
    checkUrduFont();
    

    
    loadTemplatesForLanguage(settings.messageLanguage || 'english');
    if (templateMeasurement && settings.templates) {
        templateMeasurement.value = settings.templates.measurement || '*MEASUREMENT SHEET*\n\n*Customer:* {customerName}\n*Phone:* {customerPhone}\n\n*Measurements (inches):*\n• *Shirt Length (لمبائی قمیض):* {shirtLength}"\n• *Sleeve Length (بازو لمبائی):* {sleeveLength}"\n• *Shoulder (تیرا):* {shoulder}"\n• *Neck (گلہ):* {neck}"\n• *Chest (چھاتی):* {chest}"\n• *Waist (کمر):* {waist}"\n• *Shalwar Length (لمبائی شلوار):* {shalwarLength}"\n• *Pancha (پانچہ):* {pancha}"\n\n*Style Options:*\n• *Collar:* {collar}\n• *Front Pocket:* {frontPocket}\n• *Side Pocket:* {sidePocket}\n• *Shalwar Pocket:* {shalwarPocket}\n• *Daman:* {daman}\n• *Cuff:* {cuff}\n• *Shalwar:* {sleeve}\n\n*Date:* {date}\n\n*Tailor Shop Management System*';
    }
    if (gmailAccount && settings.gmailAccount) {
        gmailAccount.value = settings.gmailAccount;
    }
    if (pngDownloadPath) {
        pngDownloadPath.value = settings.pngDownloadPath || '';
    }
    
    // Load printer settings
    const thermalPrinter = document.getElementById('thermalPrinter');
    const a4Printer = document.getElementById('a4Printer');
    if (thermalPrinter && settings.thermalPrinter) {
        const option = document.createElement('option');
        option.value = settings.thermalPrinter;
        option.textContent = settings.thermalPrinter;
        option.selected = true;
        thermalPrinter.appendChild(option);
        document.getElementById('thermalStatus').textContent = `Connected: ${settings.thermalPrinter}`;
        document.getElementById('thermalStatus').style.color = '#48bb78';
    }
    if (a4Printer && settings.a4Printer) {
        const option = document.createElement('option');
        option.value = settings.a4Printer;
        option.textContent = settings.a4Printer;
        option.selected = true;
        a4Printer.appendChild(option);
        document.getElementById('a4Status').textContent = `Connected: ${settings.a4Printer}`;
        document.getElementById('a4Status').style.color = '#48bb78';
    }
}

function editTemplate(templateId) {
    const textarea = document.getElementById(templateId);
    const button = textarea.parentElement.querySelector('.edit-btn');
    
    if (textarea.readOnly) {
        textarea.readOnly = false;
        textarea.focus();
        button.textContent = 'Save';
        button.className = 'btn primary edit-btn';
    } else {
        textarea.readOnly = true;
        button.textContent = 'Edit';
        button.className = 'btn secondary edit-btn';
        
        const language = settings.messageLanguage || 'english';
        const templateKey = templateId.replace('template', '').toLowerCase();
        if (!settings.templates[language]) {
            settings.templates[language] = {};
        }
        settings.templates[language][templateKey] = textarea.value;
        localStorage.setItem('settings', JSON.stringify(settings));
        showNotification('Template saved!', 'success');
    }
}

function saveSettings() {
    const templateConfirmed = document.getElementById('templateConfirmed');
    const templateCutting = document.getElementById('templateCutting');
    const templateStitching = document.getElementById('templateStitching');
    const templateFinishing = document.getElementById('templateFinishing');
    const templateCompleted = document.getElementById('templateCompleted');
    const gmailAccount = document.getElementById('gmailAccount');
    const pngDownloadPath = document.getElementById('pngDownloadPath');
    
    const language = settings.messageLanguage || 'english';
    if (!settings.templates[language]) {
        settings.templates[language] = {};
    }
    
    if (templateConfirmed) {
        settings.templates[language].confirmed = templateConfirmed.value;
    }
    if (templateCutting) {
        settings.templates[language].cutting = templateCutting.value;
    }
    if (templateStitching) {
        settings.templates[language].stitching = templateStitching.value;
    }
    if (templateFinishing) {
        settings.templates[language].finishing = templateFinishing.value;
    }
    if (templateCompleted) {
        settings.templates[language].completed = templateCompleted.value;
    }
    
    if (gmailAccount) {
        settings.gmailAccount = gmailAccount.value;
    }
    
    if (pngDownloadPath) {
        settings.pngDownloadPath = pngDownloadPath.value;
    }
    
    // Save printer settings
    const thermalPrinter = document.getElementById('thermalPrinter');
    const a4Printer = document.getElementById('a4Printer');
    if (thermalPrinter) {
        settings.thermalPrinter = thermalPrinter.value;
    }
    if (a4Printer) {
        settings.a4Printer = a4Printer.value;
    }
    
    localStorage.setItem('settings', JSON.stringify(settings));
    showNotification('Settings saved successfully!', 'success');
}

// Gmail API configuration
const GMAIL_CONFIG = {
    CLIENT_ID: 'your-client-id.googleusercontent.com',
    API_KEY: 'your-api-key',
    DISCOVERY_DOC: 'https://www.googleapis.com/discovery/v1/apis/gmail/v1/rest',
    SCOPES: 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.labels'
};

let isGmailConnected = false;
let currentUser = null;
let gapi;

function connectGmail() {
    const connectBtn = document.getElementById('connectGmailBtn');
    if (!connectBtn) {
        console.error('Connect Gmail button not found');
        return;
    }
    
    connectBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
    connectBtn.disabled = true;
    
    // Simulate loading Gmail accounts (demo mode)
    setTimeout(() => {
        try {
            showGmailAccountSelection();
        } catch (error) {
            console.error('Error showing Gmail account selection:', error);
            alert('Error loading Gmail accounts. Please try again.');
        } finally {
            connectBtn.innerHTML = '<i class="fab fa-google"></i> Connect Gmail';
            connectBtn.disabled = false;
        }
    }, 1000);
}

function showGmailAccountSelection() {
    const accountsList = document.getElementById('gmailAccountsList');
    const modal = document.getElementById('gmailAccountModal');
    
    if (!accountsList || !modal) {
        console.error('Gmail modal elements not found');
        alert('Gmail modal not found. Please refresh the page.');
        return;
    }
    
    // Demo Gmail accounts (in real implementation, these would come from Google API)
    const demoAccounts = [
        { email: 'user@gmail.com', name: 'John Doe', avatar: 'https://via.placeholder.com/40/667eea/ffffff?text=JD' },
        { email: 'business@gmail.com', name: 'Business Account', avatar: 'https://via.placeholder.com/40/764ba2/ffffff?text=BA' },
        { email: 'personal@gmail.com', name: 'Personal Account', avatar: 'https://via.placeholder.com/40/48bb78/ffffff?text=PA' }
    ];
    
    accountsList.innerHTML = '';
    
    demoAccounts.forEach(account => {
        const accountDiv = document.createElement('div');
        accountDiv.className = 'gmail-account-item';
        accountDiv.innerHTML = `
            <div class="account-info">
                <img src="${account.avatar}" alt="Avatar" class="account-avatar">
                <div class="account-details">
                    <div class="account-name">${account.name}</div>
                    <div class="account-email">${account.email}</div>
                </div>
            </div>
            <button class="btn primary" onclick="selectGmailAccount('${account.email}', '${account.name}')">
                Select
            </button>
        `;
        accountsList.appendChild(accountDiv);
    });
    
    modal.style.display = 'block';
}

function selectGmailAccount(email, name) {
    const gmailInput = document.getElementById('gmailAccount');
    if (gmailInput) {
        gmailInput.value = email;
    }
    
    closeModal('gmailAccountModal');
    handleGmailConnection(true, true, email, name);
}

function handleGmailConnection(success, demoMode = false, email = '', name = '') {
    const connectBtn = document.getElementById('connectGmailBtn');
    const statusSpan = document.getElementById('connectionStatus');
    const autoBackupBtn = document.getElementById('autoBackupBtn');
    
    if (success) {
        isGmailConnected = true;
        connectBtn.innerHTML = '<i class="fas fa-check"></i> Connected';
        connectBtn.className = 'btn secondary';
        connectBtn.disabled = true;
        
        const statusText = email ? `Connected: ${email}` : (demoMode ? 'Connected (Demo Mode)' : 'Connected');
        statusSpan.textContent = statusText;
        statusSpan.style.color = '#48bb78';
        autoBackupBtn.disabled = false;
        
        showNotification(`Gmail connected successfully! (${email || 'Demo Mode'})`, 'success');
    } else {
        isGmailConnected = false;
        connectBtn.innerHTML = '<i class="fab fa-google"></i> Connect Gmail';
        connectBtn.className = 'btn primary';
        connectBtn.disabled = false;
        statusSpan.textContent = 'Not Connected';
        statusSpan.style.color = '#e53e3e';
        autoBackupBtn.disabled = true;
    }
}

function autoGmailBackup() {
    if (!isGmailConnected) {
        alert('Please connect Gmail first.');
        return;
    }
    
    const backupData = {
        customers,
        orders,
        measurements,
        settings,
        timestamp: new Date().toISOString()
    };
    
    const subject = `AL NOOR TAILORS - Auto Backup ${new Date().toLocaleDateString()}`;
    const body = `Automatic backup from AL NOOR TAILORS Management System\n\nBackup Details:\n- Timestamp: ${backupData.timestamp}\n- Customers: ${customers.length}\n- Orders: ${orders.length}\n- Measurements: ${measurements.length}\n\nThis backup was sent automatically.`;
    
    // Create backup file content
    const backupContent = JSON.stringify(backupData, null, 2);
    const blob = new Blob([backupContent], { type: 'application/json' });
    const fileName = `tailor-backup-${new Date().toISOString().split('T')[0]}.json`;
    
    // For demo mode, just download the file and show success
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    
    showNotification('Backup created and downloaded! (Demo Mode)', 'success');
    
    // In a real implementation, you would send this via Gmail API
    console.log('Backup would be sent to Gmail:', { subject, body, fileName });
}

function manualGmailBackup() {
    const gmailAccount = document.getElementById('gmailAccount').value;
    if (!gmailAccount) {
        alert('Please enter a Gmail account first.');
        return;
    }
    
    const backupData = {
        customers,
        orders,
        measurements,
        settings,
        timestamp: new Date().toISOString()
    };
    
    const subject = `AL NOOR TAILORS - Manual Backup ${new Date().toLocaleDateString()}`;
    const body = `Manual backup from AL NOOR TAILORS Management System\n\nBackup Details:\n- Timestamp: ${backupData.timestamp}\n- Customers: ${customers.length}\n- Orders: ${orders.length}\n- Measurements: ${measurements.length}\n\nPlease save the attached backup file.`;
    
    const mailtoUrl = `mailto:${gmailAccount}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoUrl);
    
    // Also download the backup file
    downloadBackup();
}

function downloadBackup() {
    const backupData = {
        customers,
        orders,
        measurements,
        settings,
        timestamp: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(backupData, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `tailor-shop-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
}

function restoreFromBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const backupData = JSON.parse(e.target.result);
            
            if (confirm('This will replace all current data. Are you sure?')) {
                customers = backupData.customers || [];
                orders = backupData.orders || [];
                measurements = backupData.measurements || [];
                settings = backupData.settings || {};
                
                localStorage.setItem('customers', JSON.stringify(customers));
                localStorage.setItem('orders', JSON.stringify(orders));
                localStorage.setItem('measurements', JSON.stringify(measurements));
                localStorage.setItem('settings', JSON.stringify(settings));
                
                alert('Data restored successfully!');
                location.reload();
            }
        } catch (error) {
            alert('Invalid backup file');
        }
    };
    reader.readAsText(file);
}

function setStoragePath() {
    alert('Custom storage path feature would require desktop app. Using browser localStorage for now.');
}

// Customer token functions
function generateCustomerToken(customer) {
    const nameInitials = customer.name.split(' ')
        .map(word => word.charAt(0).toUpperCase())
        .join('')
        .substring(0, 3);
    
    const customerIndex = customers.findIndex(c => c.id === customer.id) + 1;
    const serialNumber = customerIndex.toString().padStart(3, '0');
    
    return `AN${nameInitials}${serialNumber}`;
}

let currentTokenCustomerId = null;

function showCustomerToken(customerId) {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) {
        alert('Customer not found');
        return;
    }
    
    currentTokenCustomerId = customerId;
    const tokenNumber = generateCustomerToken(customer);
    const currentTime = new Date();
    const timeString = currentTime.toLocaleTimeString('en-US', { hour12: false });
    const dateString = currentTime.toLocaleDateString();
    
    const tokenPreview = document.getElementById('tokenPreview');
    tokenPreview.innerHTML = `
        <div class="token-display">
            <div class="header">AL NOOR TAILORS</div>
            <div class="divider">========================</div>
            <div>CUSTOMER TOKEN</div>
            <div class="token-number">${tokenNumber}</div>
            <div class="customer-name">${customer.name}</div>
            <div class="divider">------------------------</div>
            <div class="datetime">${dateString} ${timeString}</div>
            <div class="footer">Please keep this token safe</div>
            <div class="divider">========================</div>
        </div>
    `;
    
    document.getElementById('tokenModal').style.display = 'block';
}

function printTokenFromModal() {
    if (!currentTokenCustomerId) return;
    printCustomerToken(currentTokenCustomerId);
    closeModal('tokenModal');
}

function printCustomerToken(customerId) {
    const customer = customers.find(c => c.id === customerId);
    if (!customer) {
        alert('Customer not found');
        return;
    }
    
    const tokenNumber = generateCustomerToken(customer);
    const currentTime = new Date();
    const timeString = currentTime.toLocaleTimeString('en-US', { hour12: false });
    const dateString = currentTime.toLocaleDateString();
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile) {
        const pdfContent = `
            <html>
                <head>
                    <title>Customer Token</title>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <style>
                        body { font-family: 'Courier New', monospace; margin: 5px; text-align: center; font-size: 12px; }
                        .token { width: 100%; max-width: 300px; margin: 0 auto; }
                        .header { font-size: 14px; font-weight: bold; margin: 5px 0; }
                        .divider { margin: 5px 0; }
                        .token-number { font-size: 36px; font-weight: bold; margin: 15px 0; }
                        .customer-name { font-size: 14px; margin: 8px 0; }
                        .datetime { font-size: 10px; margin: 5px 0; }
                        .footer { font-size: 10px; margin: 10px 0 5px 0; }
                    </style>
                </head>
                <body>
                    <div class="token">
                        <div class="header">AL NOOR TAILORS</div>
                        <div class="divider">========================</div>
                        <div>CUSTOMER TOKEN</div>
                        <div class="token-number">${tokenNumber}</div>
                        <div class="customer-name">${customer.name}</div>
                        <div class="divider">------------------------</div>
                        <div class="datetime">${dateString} ${timeString}</div>
                        <div class="footer">Please keep this token safe</div>
                        <div class="divider">========================</div>
                    </div>
                </body>
            </html>
        `;
        
        // Download PDF
        const blob = new Blob([pdfContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `token-${customer.name.replace(/\s+/g, '-')}.html`;
        link.click();
        URL.revokeObjectURL(url);
        
        // Open print popup
        const printWindow = window.open('', '_blank');
        printWindow.document.write(pdfContent);
        printWindow.document.close();
        setTimeout(() => printWindow.print(), 1000);
        return;
    }
    
    const printDiv = document.createElement('div');
    printDiv.innerHTML = `
        <style>
            @page { size: 80mm auto; margin: 3mm; }
            @media print {
                body * { visibility: hidden; }
                .print-content, .print-content * { visibility: visible; }
                .print-content { position: absolute; left: 0; top: 0; width: 100%; }
                body { font-family: 'Courier New', monospace; margin: 0; text-align: center; font-size: 12px; width: 74mm; }
                .token { width: 100%; }
                .header { font-size: 14px; font-weight: bold; margin: 5px 0; }
                .divider { margin: 5px 0; font-size: 10px; }
                .token-number { font-size: 36px; font-weight: bold; margin: 15px 0; }
                .customer-name { font-size: 14px; margin: 8px 0; }
                .datetime { font-size: 10px; margin: 5px 0; }
                .footer { font-size: 10px; margin: 10px 0 5px 0; }
            }
        </style>
        <div class="print-content">
            <div class="token">
                <div class="header">AL NOOR TAILORS</div>
                <div class="divider">========================</div>
                <div>CUSTOMER TOKEN</div>
                <div class="token-number">${tokenNumber}</div>
                <div class="customer-name">${customer.name}</div>
                <div class="divider">------------------------</div>
                <div class="datetime">${dateString} ${timeString}</div>
                <div class="footer">Please keep this token safe</div>
                <div class="divider">========================</div>
            </div>
        </div>
    `;
    
    document.body.appendChild(printDiv);
    window.print();
    document.body.removeChild(printDiv);
}

// Measurement formatting function
function formatMeasurement(value) {
    if (!value || value === '') return 'N/A';
    const str = value.toString().trim();
    const lrm = '\u200E'; // Left-to-Right Mark
    
    // Handle format like "1. 1/7" -> "1" 1/7"
    if (str.includes('. ')) {
        const parts = str.split('. ');
        return `${lrm}${parts[0]}" ${parts[1]}`;
    }
    
    // Handle decimal format like "12.5" -> "12" 5"
    const parts = str.split('.');
    if (parts.length === 1) {
        return `${lrm}${value}"`;
    } else {
        return `${lrm}${parts[0]}" ${parts[1]}`;
    }
}

// WhatsApp URL helper function
function getWhatsAppUrl(phoneNumber, message, whatsappApp = 'regular') {
    return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
}

// Utility functions
function updateCustomerSelects() {
    const selects = ['orderCustomer', 'customerSelect'];
    
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (select) {
            const currentValue = select.value;
            select.innerHTML = '<option value="">Select Customer</option>';
            
            customers.forEach(customer => {
                const option = document.createElement('option');
                option.value = customer.id;
                option.textContent = `${customer.name} - ${customer.phone}`;
                select.appendChild(option);
            });
            
            // Restore previous selection if it still exists
            if (currentValue && customers.find(c => c.id === currentValue)) {
                select.value = currentValue;
            }
        }
    });
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        
        // Clear form data if it's a form modal
        if (modalId === 'addCustomerModal') {
            const form = document.getElementById('customerForm');
            if (form) {
                form.reset();
                delete form.dataset.editingId;
            }
        }
        if (modalId === 'createOrderModal') {
            const form = document.getElementById('orderForm');
            if (form) {
                form.reset();
            }
        }
        if (modalId === 'invoiceModal') {
            currentInvoiceOrderId = null;
        }
        if (modalId === 'whatsappUpdateModal') {
            currentUpdateOrderId = null;
        }
        if (modalId === 'gmailAccountModal') {
            // Reset connect button if modal is closed without selection
            const connectBtn = document.getElementById('connectGmailBtn');
            if (connectBtn && !isGmailConnected) {
                connectBtn.innerHTML = '<i class="fab fa-google"></i> Connect Gmail';
                connectBtn.disabled = false;
            }
        }
    }
}

function handleCustomerSearch() {
    const searchTerm = this.value.toLowerCase();
    const customerCards = document.querySelectorAll('.customer-card');
    
    customerCards.forEach(card => {
        const customerName = card.querySelector('h3')?.textContent.toLowerCase() || '';
        const customerPhone = card.querySelector('p:nth-child(2)')?.textContent.toLowerCase() || '';
        const customerToken = card.querySelector('p:nth-child(3)')?.textContent.toLowerCase() || '';
        
        if (customerName.includes(searchTerm) || customerPhone.includes(searchTerm) || customerToken.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

function handleOrderSearch() {
    const searchTerm = this.value.toLowerCase();
    const orderCards = document.querySelectorAll('.order-card');
    
    orderCards.forEach(card => {
        const orderText = card.textContent.toLowerCase();
        
        if (orderText.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Close modals when clicking outside
window.addEventListener('click', function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        
        // Clear form data when closing modals
        if (event.target.id === 'addCustomerModal') {
            const form = document.getElementById('customerForm');
            if (form) {
                form.reset();
                delete form.dataset.editingId;
            }
        }
        if (event.target.id === 'createOrderModal') {
            const form = document.getElementById('orderForm');
            if (form) {
                form.reset();
            }
        }
    }
});

// Add keyboard support for modals
window.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const openModals = document.querySelectorAll('.modal[style*="block"]');
        openModals.forEach(modal => {
            modal.style.display = 'none';
        });
    }
});

// Error handling for missing elements
function safeGetElement(id) {
    const element = document.getElementById(id);
    if (!element) {
        console.warn(`Element with id '${id}' not found`);
    }
    return element;
}

// Notification system
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `backup-notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Enhanced data validation
function validateCustomerData(data) {
    const errors = [];
    
    if (!data.name || data.name.trim().length < 2) {
        errors.push('Name must be at least 2 characters long');
    }
    
    if (!data.phone || !/^[\+]?[\d\s\-\(\)]{10,}$/.test(data.phone)) {
        errors.push('Please enter a valid phone number');
    }
    
    return errors;
}

function validateOrderData(data) {
    const errors = [];
    
    if (!data.customerId) {
        errors.push('Please select a customer');
    }
    
    if (!data.price || isNaN(data.price) || parseFloat(data.price) <= 0) {
        errors.push('Please enter a valid price');
    }
    
    return errors;
}

// Gmail Authentication Functions
function signInWithGmail() {
    document.getElementById('signInModal').style.display = 'block';
    // Re-attach event listener when modal opens
    setTimeout(() => {
        const form = document.getElementById('signInForm');
        if (form) {
            form.onsubmit = handleSignIn;
        }
    }, 100);
}

function signUpWithGmail() {
    document.getElementById('signUpModal').style.display = 'block';
    // Re-attach event listener when modal opens
    setTimeout(() => {
        const form = document.getElementById('signUpForm');
        if (form) {
            form.onsubmit = handleSignUp;
        }
    }, 100);
}

function handleSignUp(e) {
    e.preventDefault();
    
    try {
        const email = document.getElementById('signUpEmail').value.trim();
        const password = document.getElementById('signUpPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const fullName = document.getElementById('fullName').value.trim();
        
        // Validation
        if (!email || !email.endsWith('@gmail.com')) {
            alert('Please enter a valid Gmail address');
            return;
        }
        
        if (!fullName || fullName.length < 2) {
            alert('Please enter your full name');
            return;
        }
        
        if (password !== confirmPassword) {
            alert('Passwords do not match');
            return;
        }
        
        if (password.length < 6) {
            alert('Password must be at least 6 characters');
            return;
        }
        
        // Check if user already exists
        const existingUsers = JSON.parse(localStorage.getItem('gmailUsers') || '[]');
        if (existingUsers.find(u => u.email === email)) {
            alert('Account with this email already exists. Please sign in instead.');
            return;
        }
        
        // Create new user
        const newUser = {
            email: email,
            password: password, // In production, this should be hashed
            name: fullName,
            id: Date.now().toString(),
            createdAt: new Date().toISOString()
        };
        
        existingUsers.push(newUser);
        localStorage.setItem('gmailUsers', JSON.stringify(existingUsers));
        
        closeModal('signUpModal');
        handleGmailAuth(newUser);
        showNotification('Account created successfully!', 'success');
        
        // Clear form
        document.getElementById('signUpForm').reset();
    } catch (error) {
        console.error('Sign up error:', error);
        alert('Error creating account. Please try again.');
    }
}

function handleSignIn(e) {
    e.preventDefault();
    
    try {
        const email = document.getElementById('signInEmail').value.trim();
        const password = document.getElementById('signInPassword').value;
        
        if (!email || !email.endsWith('@gmail.com')) {
            alert('Please enter a valid Gmail address');
            return;
        }
        
        if (!password) {
            alert('Please enter your password');
            return;
        }
        
        // Check credentials
        const existingUsers = JSON.parse(localStorage.getItem('gmailUsers') || '[]');
        const user = existingUsers.find(u => u.email === email && u.password === password);
        
        if (!user) {
            alert('Invalid email or password. Please check your credentials or sign up.');
            return;
        }
        
        closeModal('signInModal');
        handleGmailAuth(user);
        showNotification('Signed in successfully!', 'success');
        
        // Clear form
        document.getElementById('signInForm').reset();
    } catch (error) {
        console.error('Sign in error:', error);
        alert('Error signing in. Please try again.');
    }
}

function handleGmailAuth(user) {
    currentUser = user;
    isGmailConnected = true;
    
    // Update UI
    document.getElementById('userStatus').textContent = 'Signed In';
    document.getElementById('userStatus').style.color = '#48bb78';
    document.getElementById('userEmail').textContent = `Email: ${user.email}`;
    document.getElementById('userEmail').style.display = 'block';
    
    document.getElementById('signInControls').style.display = 'none';
    document.getElementById('signedInControls').style.display = 'flex';
    document.getElementById('autoSyncSection').style.display = 'block';
    
    // Load user preferences
    const savedAutoSync = localStorage.getItem(`autoSync_${user.id}`);
    const savedScheduledSync = localStorage.getItem(`scheduledSync_${user.id}`);
    const savedInterval = localStorage.getItem(`syncInterval_${user.id}`);
    
    if (savedAutoSync === 'true') {
        document.getElementById('autoSyncToggle').checked = true;
        autoSyncEnabled = true;
    }
    
    if (savedScheduledSync === 'true') {
        document.getElementById('scheduledSyncToggle').checked = true;
        scheduledSyncEnabled = true;
        document.getElementById('scheduleOptions').style.display = 'block';
    }
    
    if (savedInterval) {
        syncInterval = parseInt(savedInterval);
        document.getElementById('syncInterval').value = syncInterval;
    }
    
    if (scheduledSyncEnabled) {
        startScheduledSync();
    }
    
    // Store user info
    localStorage.setItem('gmailUser', JSON.stringify(user));
}

function signOutFromGmail() {
    stopScheduledSync();
    
    currentUser = null;
    isGmailConnected = false;
    autoSyncEnabled = false;
    scheduledSyncEnabled = false;
    
    // Update UI
    document.getElementById('userStatus').textContent = 'Not Signed In';
    document.getElementById('userStatus').style.color = '#e53e3e';
    document.getElementById('userEmail').style.display = 'none';
    
    document.getElementById('signInControls').style.display = 'flex';
    document.getElementById('signedInControls').style.display = 'none';
    document.getElementById('autoSyncSection').style.display = 'none';
    
    // Reset toggles
    document.getElementById('autoSyncToggle').checked = false;
    document.getElementById('scheduledSyncToggle').checked = false;
    document.getElementById('scheduleOptions').style.display = 'none';
    
    // Clear stored user info
    localStorage.removeItem('gmailUser');
    
    showNotification('Signed out successfully!', 'success');
}

function syncDataToGmail() {
    if (!currentUser) {
        alert('Please sign in first');
        return;
    }
    
    try {
        const backupData = {
            customers,
            orders,
            measurements,
            settings,
            timestamp: new Date().toISOString(),
            userId: currentUser.id,
            version: '1.0'
        };
        
        // Store backup locally (demo implementation)
        localStorage.setItem(`gmailBackup_${currentUser.id}`, JSON.stringify(backupData));
        
        // Also create downloadable backup
        const dataStr = JSON.stringify(backupData, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `gmail-backup-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(url);
        
        showNotification('Data synced to Gmail and backup downloaded!', 'success');
        console.log('Data synced for user:', currentUser.email);
        
        // Auto sync data when changes are made
        if (autoSyncEnabled) {
            localStorage.setItem('lastSyncTime', new Date().toISOString());
        }
    } catch (error) {
        console.error('Sync error:', error);
        showNotification('Error syncing data to Gmail', 'error');
    }
}

function recoverDataFromGmail() {
    if (!currentUser) {
        alert('Please sign in first');
        return;
    }
    
    try {
        // Demo implementation - in production, fetch from Gmail
        const backupData = localStorage.getItem(`gmailBackup_${currentUser.id}`);
        
        if (!backupData) {
            alert('No backup data found for this account. Please sync data first.');
            return;
        }
        
        const data = JSON.parse(backupData);
        const backupDate = new Date(data.timestamp).toLocaleDateString();
        const backupTime = new Date(data.timestamp).toLocaleTimeString();
        
        if (confirm(`Found backup from ${backupDate} at ${backupTime}\n\nThis will replace all current data. Continue?`)) {
            customers = data.customers || [];
            orders = data.orders || [];
            measurements = data.measurements || [];
            settings = data.settings || {};
            
            localStorage.setItem('customers', JSON.stringify(customers));
            localStorage.setItem('orders', JSON.stringify(orders));
            localStorage.setItem('measurements', JSON.stringify(measurements));
            localStorage.setItem('settings', JSON.stringify(settings));
            
            showNotification('Data recovered from Gmail successfully!', 'success');
            setTimeout(() => location.reload(), 1500);
        }
    } catch (error) {
        console.error('Recovery error:', error);
        alert('Error recovering data from Gmail. Backup file may be corrupted.');
    }
}

let autoSyncEnabled = false;
let scheduledSyncEnabled = false;
let syncInterval = 60;
let syncIntervalId = null;

function toggleAutoSync() {
    if (!currentUser) {
        document.getElementById('autoSyncToggle').checked = false;
        alert('Please sign in first');
        return;
    }
    
    try {
        autoSyncEnabled = document.getElementById('autoSyncToggle').checked;
        localStorage.setItem(`autoSync_${currentUser.id}`, autoSyncEnabled.toString());
        
        if (autoSyncEnabled) {
            showNotification('Auto sync enabled! Data will sync automatically.', 'success');
            // Perform initial sync
            syncDataToGmail();
        } else {
            showNotification('Auto sync disabled.', 'success');
        }
    } catch (error) {
        console.error('Auto sync toggle error:', error);
        showNotification('Error toggling auto sync', 'error');
    }
}

function toggleScheduledSync() {
    if (!currentUser) {
        document.getElementById('scheduledSyncToggle').checked = false;
        alert('Please sign in first');
        return;
    }
    
    scheduledSyncEnabled = document.getElementById('scheduledSyncToggle').checked;
    const scheduleOptions = document.getElementById('scheduleOptions');
    
    if (scheduledSyncEnabled) {
        scheduleOptions.style.display = 'block';
        startScheduledSync();
        showNotification('Scheduled sync enabled!', 'success');
    } else {
        scheduleOptions.style.display = 'none';
        stopScheduledSync();
        showNotification('Scheduled sync disabled!', 'success');
    }
    
    localStorage.setItem(`scheduledSync_${currentUser.id}`, scheduledSyncEnabled.toString());
}

function updateSyncSchedule() {
    syncInterval = parseInt(document.getElementById('syncInterval').value);
    localStorage.setItem(`syncInterval_${currentUser.id}`, syncInterval.toString());
    
    if (scheduledSyncEnabled) {
        stopScheduledSync();
        startScheduledSync();
    }
}

function startScheduledSync() {
    if (syncIntervalId) clearInterval(syncIntervalId);
    
    syncIntervalId = setInterval(() => {
        if (currentUser) {
            syncDataToGmail();
            updateNextSyncTime();
        }
    }, syncInterval * 60 * 1000);
    
    updateNextSyncTime();
}

function stopScheduledSync() {
    if (syncIntervalId) {
        clearInterval(syncIntervalId);
        syncIntervalId = null;
    }
    document.getElementById('nextSyncTime').textContent = '';
}

function updateNextSyncTime() {
    const nextSync = new Date(Date.now() + (syncInterval * 60 * 1000));
    document.getElementById('nextSyncTime').textContent = `Next sync: ${nextSync.toLocaleTimeString()}`;
}

function autoSyncData() {
    if (autoSyncEnabled && currentUser) {
        syncDataToGmail();
    }
}

// Auto sync when data changes
function saveDataWithAutoSync(dataType, data) {
    localStorage.setItem(dataType, JSON.stringify(data));
    
    // Auto sync if enabled
    if (autoSyncEnabled && currentUser) {
        setTimeout(() => {
            syncDataToGmail();
        }, 1000); // Delay to avoid too frequent syncs
    }
}

// Override localStorage setItem for auto sync
const originalSetItem = localStorage.setItem;
localStorage.setItem = function(key, value) {
    originalSetItem.call(this, key, value);
    
    // Auto sync for main data types
    if (['customers', 'orders', 'measurements', 'settings'].includes(key) && autoSyncEnabled && currentUser) {
        clearTimeout(window.autoSyncTimeout);
        window.autoSyncTimeout = setTimeout(() => {
            syncDataToGmail();
        }, 2000); // Debounce auto sync
    }
};





// Check for existing Gmail user on load
function checkGmailUser() {
    const storedUser = localStorage.getItem('gmailUser');
    if (storedUser) {
        try {
            const user = JSON.parse(storedUser);
            handleGmailAuth(user);
        } catch (error) {
            console.error('Error loading stored user:', error);
            localStorage.removeItem('gmailUser');
            showNotification('Session expired. Please sign in again.', 'error');
        }
    }
}

// Improved error handling for Gmail functions
function handleGmailError(error, operation) {
    console.error(`Gmail ${operation} error:`, error);
    
    const errorMessages = {
        'sync': 'Failed to sync data to Gmail. Please try again.',
        'recover': 'Failed to recover data from Gmail. Please check your backup.',
        'signin': 'Sign in failed. Please check your credentials.',
        'signup': 'Account creation failed. Please try again.'
    };
    
    showNotification(errorMessages[operation] || 'An error occurred', 'error');
}

// Font management functions
function checkUrduFont() {
    const fontStatus = document.getElementById('fontStatus');
    const installBtn = document.getElementById('installFontBtn');
    
    if (!fontStatus) return;
    
    document.fonts.ready.then(() => {
        const fontAvailable = document.fonts.check('16px "Jameel Noori Nastaleeq Kasheeda"');
        
        if (fontAvailable) {
            fontStatus.textContent = '✓ Urdu font is installed and working';
            fontStatus.style.color = '#48bb78';
            if (installBtn) installBtn.style.display = 'none';
        } else {
            fontStatus.textContent = '⚠ Urdu font not found on system';
            fontStatus.style.color = '#e53e3e';
            if (installBtn) installBtn.style.display = 'inline-flex';
        }
    });
}

function downloadUrduFont() {
    const fontUrl = 'https://fonts.gstatic.com/s/jameelnoorinastaleeqkasheeda/v1/6qLAKZkOuhnuqlJBaZcISVSWg8JkdAw-HjYEVCE.woff2';
    
    const link = document.createElement('a');
    link.href = fontUrl;
    link.download = 'JameelNooriNastaleeqKasheeda.woff2';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    alert('Font downloaded! To install:\n\n1. Open the downloaded font file\n2. Click "Install" button\n3. Restart your browser\n\nNote: On mobile devices, the font will load automatically from Google Fonts.');
    
    setTimeout(() => {
        checkUrduFont();
    }, 2000);
}

// Restore directory handle on app load


// Printer Management Functions
async function detectPrinters(type) {
    try {
        const printers = await window.navigator.mediaDevices.enumerateDevices();
        const selectElement = document.getElementById(type === 'thermal' ? 'thermalPrinter' : 'a4Printer');
        
        // Clear existing options
        selectElement.innerHTML = `<option value="">Select ${type === 'thermal' ? 'Thermal' : 'A4'} Printer</option>`;
        
        // Add detected printers (simulated for demo)
        const mockPrinters = type === 'thermal' ? 
            ['Thermal Printer TP-58', 'EPSON TM-T20III', 'Star TSP143III'] :
            ['HP LaserJet Pro', 'Canon PIXMA', 'Brother HL-L2350DW', 'EPSON EcoTank'];
            
        mockPrinters.forEach(printer => {
            const option = document.createElement('option');
            option.value = printer;
            option.textContent = printer;
            selectElement.appendChild(option);
        });
        
        showNotification(`Found ${mockPrinters.length} ${type} printers`, 'success');
    } catch (error) {
        showNotification('Error detecting printers. Please check connections.', 'error');
    }
}

function testPrint(type) {
    const printerSelect = document.getElementById(type === 'thermal' ? 'thermalPrinter' : 'a4Printer');
    const selectedPrinter = printerSelect.value;
    
    if (!selectedPrinter) {
        alert('Please select a printer first');
        return;
    }
    
    // Create test print content
    const testContent = type === 'thermal' ? 
        createThermalTestPrint() : createA4TestPrint();
    
    // Print test page
    const printWindow = window.open('', '_blank');
    printWindow.document.write(testContent);
    printWindow.document.close();
    printWindow.print();
    
    // Update status
    const statusElement = document.getElementById(type === 'thermal' ? 'thermalStatus' : 'a4Status');
    statusElement.textContent = `Connected: ${selectedPrinter}`;
    statusElement.style.color = '#48bb78';
    
    showNotification(`Test print sent to ${selectedPrinter}`, 'success');
}

function createThermalTestPrint() {
    return `
        <html>
            <head>
                <title>Thermal Test Print</title>
                <style>
                    @page { size: 58mm auto; margin: 2mm; }
                    body { font-family: monospace; font-size: 10px; line-height: 1.1; margin: 0; padding: 2mm; width: 54mm; }
                    .center { text-align: center; }
                    .line { margin: 2px 0; }
                </style>
            </head>
            <body>
                <div class="center">
                    <h3>AL NOOR TAILORS</h3>
                    <div class="line">========================</div>
                    <p>THERMAL PRINTER TEST</p>
                    <div class="line">------------------------</div>
                    <p>Date: ${new Date().toLocaleDateString()}</p>
                    <p>Time: ${new Date().toLocaleTimeString()}</p>
                    <div class="line">------------------------</div>
                    <p>Printer is working correctly!</p>
                    <div class="line">========================</div>
                </div>
            </body>
        </html>
    `;
}

function createA4TestPrint() {
    return `
        <html>
            <head>
                <title>A4 Test Print</title>
                <style>
                    @page { size: A4; margin: 20mm; }
                    body { font-family: Arial, sans-serif; font-size: 12px; line-height: 1.4; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .content { margin: 20px 0; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>AL NOOR TAILORS</h1>
                    <h2>A4 Printer Test Page</h2>
                </div>
                <div class="content">
                    <p><strong>Test Date:</strong> ${new Date().toLocaleDateString()}</p>
                    <p><strong>Test Time:</strong> ${new Date().toLocaleTimeString()}</p>
                    <p><strong>Purpose:</strong> A4 Printer Connection Test</p>
                    <br>
                    <p>This is a test print to verify that your A4 printer is properly connected and configured.</p>
                    <p>If you can see this page clearly, your printer is working correctly!</p>
                    <br>
                    <p><strong>Printer Features Test:</strong></p>
                    <ul>
                        <li>Text printing: ✓ Working</li>
                        <li>Font rendering: ✓ Working</li>
                        <li>Page margins: ✓ Working</li>
                        <li>Line spacing: ✓ Working</li>
                    </ul>
                </div>
            </body>
        </html>
    `;
}