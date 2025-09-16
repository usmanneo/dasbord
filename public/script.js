// ===== GLOBAL VARIABLES =====
let currentSection = 'dashboard';
let serverStats = {};
let toolsData = [];
let currentPage = 1;
let itemsPerPage = 12;
let isEditMode = false;
let currentEditId = null;

// ===== CONFIGURATION =====
const API_BASE = window.location.origin + '/api';
const config = {
    refreshInterval: 30000, // 30 seconds
    autoSaveInterval: 60000, // 1 minute
    maxFileSize: 5 * 1024 * 1024, // 5MB
    allowedImageTypes: ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp']
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 H4K3R Dashboard initializing...');
    
    // Initialize app
    setTimeout(() => {
        hideLoadingScreen();
        initializeApp();
    }, 1500);
    
    // Set up event listeners
    setupEventListeners();
    
    // Start auto-refresh
    startAutoRefresh();
});

// ===== CORE FUNCTIONS =====

function hideLoadingScreen() {
    const loadingScreen = document.getElementById('loadingScreen');
    loadingScreen.classList.add('hidden');
    console.log('✅ Loading screen hidden');
}

async function initializeApp() {
    try {
        console.log('🔄 Initializing application...');
        
        // Load initial data
        await Promise.all([
            loadServerStatus(),
            loadTools(),
            updateDashboardStats()
        ]);
        
        // Update UI
        updateServerStatusIndicator(true);
        populateToolSelects();
        updateApiBaseUrl();
        
        console.log('✅ Application initialized successfully');
        showToast('success', 'Dashboard Ready', 'H4K3R Tools dashboard is now ready to use!');
        
    } catch (error) {
        console.error('❌ Initialization failed:', error);
        updateServerStatusIndicator(false);
        showToast('error', 'Initialization Failed', 'Failed to load dashboard data');
    }
}

function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', (e) => {
            const section = e.currentTarget.dataset.section;
            showSection(section);
        });
    });
    
    // Refresh button
    document.getElementById('refreshBtn').addEventListener('click', () => {
        refreshAllData();
    });
    
    // Tools management
    document.getElementById('addToolBtn').addEventListener('click', () => {
        openToolModal();
    });
    
    document.getElementById('toolsSearch').addEventListener('input', (e) => {
        searchTools(e.target.value);
    });
    
    document.getElementById('categoryFilter').addEventListener('change', (e) => {
        filterToolsByCategory(e.target.value);
    });
    
    // Modal events
    document.getElementById('closeModalBtn').addEventListener('click', closeToolModal);
    document.getElementById('cancelBtn').addEventListener('click', closeToolModal);
    document.getElementById('toolForm').addEventListener('submit', saveTools);
    
    // Modal background click
    document.getElementById('toolModal').addEventListener('click', (e) => {
        if (e.target.id === 'toolModal') {
            closeToolModal();
        }
    });
    
    // Icon upload
    setupIconUpload();
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

function handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + R: Refresh
    if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        e.preventDefault();
        refreshAllData();
    }
    
    // Ctrl/Cmd + N: New tool
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        openToolModal();
    }
    
    // Escape: Close modal
    if (e.key === 'Escape') {
        closeToolModal();
    }
}

function startAutoRefresh() {
    setInterval(async () => {
        try {
            await loadServerStatus();
            updateLastRefreshTime();
        } catch (error) {
            console.warn('⚠️ Auto-refresh failed:', error);
            updateServerStatusIndicator(false);
        }
    }, config.refreshInterval);
}

// ===== API FUNCTIONS =====

async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        }
    };
    
    const config = { ...defaultOptions, ...options };
    
    try {
        console.log(`📡 API Request: ${config.method || 'GET'} ${endpoint}`);
        const response = await fetch(url, config);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        return data;
        
    } catch (error) {
        console.error(`❌ API Error (${endpoint}):`, error);
        throw error;
    }
}

async function loadServerStatus() {
    try {
        const response = await apiRequest('/status');
        serverStats = response.data;
        updateServerStatusIndicator(true);
        return serverStats;
    } catch (error) {
        updateServerStatusIndicator(false);
        throw error;
    }
}

async function loadTools() {
    try {
        const response = await apiRequest('/tools?includeStats=true');
        toolsData = response.data;
        
        if (currentSection === 'tools') {
            displayTools();
        }
        
        return toolsData;
    } catch (error) {
        console.error('❌ Failed to load tools:', error);
        throw error;
    }
}

async function createTool(toolData) {
    try {
        const response = await apiRequest('/tools', {
            method: 'POST',
            body: JSON.stringify(toolData)
        });
        
        showToast('success', 'Tool Created', `${toolData.name} has been added successfully!`);
        await loadTools();
        addActivity('tool_created', `Created tool: ${toolData.name}`);
        return response.data;
        
    } catch (error) {
        showToast('error', 'Creation Failed', 'Failed to create tool');
        throw error;
    }
}

async function updateTool(id, toolData) {
    try {
        const response = await apiRequest(`/tools/${id}`, {
            method: 'PUT',
            body: JSON.stringify(toolData)
        });
        
        showToast('success', 'Tool Updated', `${toolData.name} has been updated successfully!`);
        await loadTools();
        addActivity('tool_updated', `Updated tool: ${toolData.name}`);
        return response.data;
        
    } catch (error) {
        showToast('error', 'Update Failed', 'Failed to update tool');
        throw error;
    }
}

async function deleteTool(id) {
    if (!confirm('Are you sure you want to delete this tool?')) {
        return;
    }
    
    try {
        const tool = toolsData.find(t => t.id === id);
        await apiRequest(`/tools/${id}`, { method: 'DELETE' });
        
        showToast('success', 'Tool Deleted', `${tool.name} has been deleted successfully!`);
        await loadTools();
        addActivity('tool_deleted', `Deleted tool: ${tool.name}`);
        
    } catch (error) {
        showToast('error', 'Deletion Failed', 'Failed to delete tool');
        throw error;
    }
}

async function uploadIcon(formData) {
    try {
        const response = await fetch(`${API_BASE}/upload-icon`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        showToast('success', 'Icon Uploaded', 'Icon has been uploaded successfully!');
        addActivity('icon_uploaded', `Uploaded icon: ${data.data.filename}`);
        return data;
        
    } catch (error) {
        showToast('error', 'Upload Failed', 'Failed to upload icon');
        throw error;
    }
}

// ===== UI FUNCTIONS =====

function showSection(sectionName) {
    // Update menu
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');
    
    // Update content
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionName).classList.add('active');
    
    currentSection = sectionName;
    
    // Load section-specific data
    switch (sectionName) {
        case 'dashboard':
            updateDashboardStats();
            break;
        case 'tools':
            displayTools();
            break;
        case 'icons':
            loadIconsGrid();
            break;
        case 'devices':
            loadDevicesData();
            break;
        case 'analytics':
            loadAnalyticsData();
            break;
        case 'api':
            updateApiDocs();
            break;
    }
}

function updateServerStatusIndicator(isOnline) {
    const statusElement = document.getElementById('serverStatus');
    const indicator = statusElement.querySelector('.status-indicator');
    const text = statusElement.querySelector('span');
    
    if (isOnline) {
        indicator.classList.remove('offline');
        indicator.classList.add('online');
        text.textContent = 'Online';
    } else {
        indicator.classList.remove('online');
        indicator.classList.add('offline');
        text.textContent = 'Offline';
    }
}

function updateDashboardStats() {
    if (!serverStats.stats) return;
    
    // Update stat cards
    document.getElementById('totalToolsCount').textContent = serverStats.stats.tools?.total || '0';
    document.getElementById('connectedDevicesCount').textContent = serverStats.stats.devices?.connected || '0';
    document.getElementById('iconsCount').textContent = calculateIconsCount();
    document.getElementById('serverUptime').textContent = formatUptime(serverStats.uptime || 0);
    
    // Update counts in sidebar
    document.getElementById('toolsCount').textContent = serverStats.stats.tools?.total || '0';
    document.getElementById('devicesCount').textContent = serverStats.stats.devices?.connected || '0';
}

function displayTools() {
    const toolsGrid = document.getElementById('toolsGrid');
    toolsGrid.innerHTML = '';
    
    if (!toolsData || toolsData.length === 0) {
        toolsGrid.innerHTML = `
            <div class="no-tools">
                <i class="fas fa-tools"></i>
                <h3>No Tools Found</h3>
                <p>Start by adding your first tool</p>
                <button class="btn-primary" onclick="openToolModal()">
                    <i class="fas fa-plus"></i> Add Tool
                </button>
            </div>
        `;
        return;
    }
    
    // Calculate pagination
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedTools = toolsData.slice(startIndex, endIndex);
    
    // Display tools
    paginatedTools.forEach(tool => {
        const toolCard = createToolCard(tool);
        toolsGrid.appendChild(toolCard);
    });
    
    // Update pagination
    updatePagination();
}

function createToolCard(tool) {
    const card = document.createElement('div');
    card.className = `tool-card${tool.featured ? ' featured' : ''}`;
    
    card.innerHTML = `
        <div class="tool-header">
            <div class="tool-icon">
                <img src="${tool.iconUrl || '/uploads/icons/default-icon.png'}" 
                     alt="${tool.name}" 
                     onerror="this.src='/uploads/icons/default-icon.png'">
            </div>
            <div class="tool-info">
                <h3>${tool.name}</h3>
                <span class="tool-category">${tool.category}</span>
            </div>
        </div>
        
        <p class="tool-description">${tool.description}</p>
        
        <div class="tool-tags">
            ${tool.tags ? tool.tags.map(tag => `<span class="tool-tag">${tag}</span>`).join('') : ''}
        </div>
        
        <div class="tool-actions">
            <button class="btn btn-secondary" onclick="editTool(${tool.id})">
                <i class="fas fa-edit"></i> Edit
            </button>
            <button class="btn btn-primary" onclick="openTool('${tool.url}')">
                <i class="fas fa-external-link-alt"></i> Open
            </button>
            <button class="btn btn-danger" onclick="deleteTool(${tool.id})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    return card;
}

function openToolModal(tool = null) {
    const modal = document.getElementById('toolModal');
    const form = document.getElementById('toolForm');
    const title = document.getElementById('modalTitle');
    
    // Reset form
    form.reset();
    isEditMode = !!tool;
    currentEditId = tool ? tool.id : null;
    
    // Update modal title
    title.textContent = isEditMode ? 'Edit Tool' : 'Add New Tool';
    
    // Fill form if editing
    if (tool) {
        document.getElementById('toolName').value = tool.name || '';
        document.getElementById('toolCategory').value = tool.category || '';
        document.getElementById('toolUrl').value = tool.url || '';
        document.getElementById('toolDescription').value = tool.description || '';
        document.getElementById('toolIconUrl').value = tool.iconUrl || '';
        document.getElementById('toolTags').value = tool.tags ? tool.tags.join(', ') : '';
        document.getElementById('toolFeatured').checked = tool.featured || false;
    }
    
    // Show modal
    modal.classList.add('active');
    document.getElementById('toolName').focus();
}

function closeToolModal() {
    const modal = document.getElementById('toolModal');
    modal.classList.remove('active');
    isEditMode = false;
    currentEditId = null;
}

async function saveToolFromForm(formData) {
    const toolData = {
        name: formData.get('name'),
        category: formData.get('category'),
        url: formData.get('url'),
        description: formData.get('description'),
        iconUrl: formData.get('iconUrl'),
        tags: formData.get('tags'),
        featured: formData.get('featured') === 'on'
    };
    
    try {
        if (isEditMode) {
            await updateTool(currentEditId, toolData);
        } else {
            await createTool(toolData);
        }
        closeToolModal();
    } catch (error) {
        console.error('❌ Save failed:', error);
    }
}

function saveToolFromFormData(event) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    
    // Convert to object
    const toolData = {
        name: formData.get('toolName') || document.getElementById('toolName').value,
        category: formData.get('toolCategory') || document.getElementById('toolCategory').value,
        url: formData.get('toolUrl') || document.getElementById('toolUrl').value,
        description: formData.get('toolDescription') || document.getElementById('toolDescription').value,
        iconUrl: formData.get('toolIconUrl') || document.getElementById('toolIconUrl').value,
        tags: formData.get('toolTags') || document.getElementById('toolTags').value,
        featured: document.getElementById('toolFeatured').checked
    };
    
    // Validation
    if (!toolData.name || !toolData.category) {
        showToast('error', 'Validation Error', 'Name and category are required');
        return;
    }
    
    // Save
    saveToolFromFormData_internal(toolData);
}

async function saveToolFromFormData_internal(toolData) {
    try {
        if (isEditMode) {
            await updateTool(currentEditId, toolData);
        } else {
            await createTool(toolData);
        }
        closeToolModal();
    } catch (error) {
        console.error('❌ Save failed:', error);
    }
}

// Corrected save function
async function saveTools(event) {
    event.preventDefault();
    
    const toolData = {
        name: document.getElementById('toolName').value,
        category: document.getElementById('toolCategory').value,
        url: document.getElementById('toolUrl').value,
        description: document.getElementById('toolDescription').value,
        iconUrl: document.getElementById('toolIconUrl').value,
        tags: document.getElementById('toolTags').value,
        featured: document.getElementById('toolFeatured').checked
    };
    
    // Validation
    if (!toolData.name || !toolData.category) {
        showToast('error', 'Validation Error', 'Name and category are required');
        return;
    }
    
    try {
        if (isEditMode) {
            await updateTool(currentEditId, toolData);
        } else {
            await createTool(toolData);
        }
        closeToolModal();
    } catch (error) {
        console.error('❌ Save failed:', error);
    }
}

// Fix the event listener
function setupCorrectEventListeners() {
    document.getElementById('toolForm').removeEventListener('submit', saveToolFromFormData);
    document.getElementById('toolForm').addEventListener('submit', saveTools);
}

// Call this after DOM is loaded
setTimeout(setupCorrectEventListeners, 100);

function editTool(id) {
    const tool = toolsData.find(t => t.id === id);
    if (tool) {
        openToolModal(tool);
    }
}

function openTool(url) {
    window.open(url, '_blank');
    addActivity('tool_opened', `Opened tool: ${url}`);
}

function searchTools(query) {
    const filteredTools = toolsData.filter(tool => 
        tool.name.toLowerCase().includes(query.toLowerCase()) ||
        tool.description.toLowerCase().includes(query.toLowerCase()) ||
        (tool.tags && tool.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase())))
    );
    
    displayFilteredTools(filteredTools);
}

function filterToolsByCategory(category) {
    const filteredTools = category ? 
        toolsData.filter(tool => tool.category === category) : 
        toolsData;
    
    displayFilteredTools(filteredTools);
}

function displayFilteredTools(filteredTools) {
    const toolsGrid = document.getElementById('toolsGrid');
    toolsGrid.innerHTML = '';
    
    if (filteredTools.length === 0) {
        toolsGrid.innerHTML = `
            <div class="no-tools">
                <i class="fas fa-search"></i>
                <h3>No Tools Found</h3>
                <p>Try adjusting your search or filters</p>
            </div>
        `;
        return;
    }
    
    filteredTools.forEach(tool => {
        const toolCard = createToolCard(tool);
        toolsGrid.appendChild(toolCard);
    });
}

// ===== ICON UPLOAD =====

function setupIconUpload() {
    const uploadArea = document.getElementById('iconUploadArea');
    const fileInput = document.getElementById('iconInput');
    
    // Click to upload
    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });
    
    // File input change
    fileInput.addEventListener('change', (e) => {
        handleIconFiles(e.target.files);
    });
    
    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        handleIconFiles(e.dataTransfer.files);
    });
}

async function handleIconFiles(files) {
    for (const file of files) {
        if (!config.allowedImageTypes.includes(file.type)) {
            showToast('error', 'Invalid File', `${file.name} is not a valid image file`);
            continue;
        }
        
        if (file.size > config.maxFileSize) {
            showToast('error', 'File Too Large', `${file.name} exceeds the 5MB limit`);
            continue;
        }
        
        await uploadIconFile(file);
    }
}

async function uploadIconFile(file) {
    const formData = new FormData();
    formData.append('icon', file);
    
    const toolId = document.getElementById('iconToolSelect').value;
    if (toolId) {
        formData.append('toolId', toolId);
    }
    
    try {
        await uploadIcon(formData);
        await loadTools(); // Refresh tools data
        loadIconsGrid(); // Refresh icons grid
    } catch (error) {
        console.error('❌ Icon upload failed:', error);
    }
}

function loadIconsGrid() {
    const iconsGrid = document.getElementById('iconsGrid');
    iconsGrid.innerHTML = '';
    
    // Show uploaded icons (placeholder for now)
    const placeholder = document.createElement('div');
    placeholder.className = 'text-center text-muted';
    placeholder.innerHTML = `
        <i class="fas fa-images" style="font-size: 48px; margin-bottom: 16px; opacity: 0.5;"></i>
        <p>Uploaded icons will appear here</p>
    `;
    iconsGrid.appendChild(placeholder);
}

// ===== UTILITY FUNCTIONS =====

function populateToolSelects() {
    const toolSelect = document.getElementById('iconToolSelect');
    toolSelect.innerHTML = '<option value="">Select a tool (optional)</option>';
    
    if (toolsData) {
        toolsData.forEach(tool => {
            const option = document.createElement('option');
            option.value = tool.id;
            option.textContent = tool.name;
            toolSelect.appendChild(option);
        });
    }
    
    // Populate category filter
    const categoryFilter = document.getElementById('categoryFilter');
    const categories = [...new Set(toolsData.map(t => t.category))];
    
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category;
        option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
        categoryFilter.appendChild(option);
    });
}

function updateApiBaseUrl() {
    const apiBaseElement = document.getElementById('apiBaseUrl');
    if (apiBaseElement) {
        apiBaseElement.textContent = API_BASE;
    }
}

function formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) {
        return `${days}d ${hours}h`;
    } else if (hours > 0) {
        return `${hours}h ${minutes}m`;
    } else {
        return `${minutes}m`;
    }
}

function calculateIconsCount() {
    if (!toolsData) return 0;
    return toolsData.filter(tool => 
        tool.iconStatus === 'uploaded' || tool.iconStatus === 'external'
    ).length;
}

function updatePagination() {
    const pagination = document.getElementById('toolsPagination');
    const totalPages = Math.ceil(toolsData.length / itemsPerPage);
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Previous button
    if (currentPage > 1) {
        paginationHTML += `<button class="btn-secondary" onclick="changePage(${currentPage - 1})">Previous</button>`;
    }
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === currentPage) {
            paginationHTML += `<button class="btn-primary">${i}</button>`;
        } else {
            paginationHTML += `<button class="btn-secondary" onclick="changePage(${i})">${i}</button>`;
        }
    }
    
    // Next button
    if (currentPage < totalPages) {
        paginationHTML += `<button class="btn-secondary" onclick="changePage(${currentPage + 1})">Next</button>`;
    }
    
    pagination.innerHTML = paginationHTML;
}

function changePage(page) {
    currentPage = page;
    displayTools();
}

// ===== TOAST NOTIFICATIONS =====

function showToast(type, title, message, duration = 5000) {
    const toastContainer = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: 'fas fa-check-circle',
        error: 'fas fa-times-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };
    
    toast.innerHTML = `
        <div class="toast-icon">
            <i class="${icons[type]}"></i>
        </div>
        <div class="toast-content">
            <h4>${title}</h4>
            <p>${message}</p>
        </div>
        <button class="toast-close" onclick="removeToast(this)">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto remove
    setTimeout(() => {
        removeToast(toast.querySelector('.toast-close'));
    }, duration);
}

function removeToast(button) {
    const toast = button.closest('.toast');
    toast.style.animation = 'toastSlideOut 0.3s ease';
    setTimeout(() => {
        toast.remove();
    }, 300);
}

// ===== ACTIVITY TRACKING =====

function addActivity(type, message) {
    const activityList = document.getElementById('activityList');
    
    if (!activityList) return;
    
    const activityItem = document.createElement('div');
    activityItem.className = 'activity-item';
    
    const icons = {
        tool_created: 'fas fa-plus',
        tool_updated: 'fas fa-edit',
        tool_deleted: 'fas fa-trash',
        tool_opened: 'fas fa-external-link-alt',
        icon_uploaded: 'fas fa-upload'
    };
    
    activityItem.innerHTML = `
        <div class="activity-icon">
            <i class="${icons[type] || 'fas fa-info'}"></i>
        </div>
        <div class="activity-content">
            <p>${message}</p>
            <span>${new Date().toLocaleTimeString()}</span>
        </div>
    `;
    
    activityList.prepend(activityItem);
    
    // Limit to 10 items
    const items = activityList.querySelectorAll('.activity-item');
    if (items.length > 10) {
        items[items.length - 1].remove();
    }
}

// ===== DATA REFRESH =====

async function refreshAllData() {
    try {
        console.log('🔄 Refreshing all data...');
        showToast('info', 'Refreshing', 'Updating dashboard data...');
        
        await Promise.all([
            loadServerStatus(),
            loadTools()
        ]);
        
        updateDashboardStats();
        
        if (currentSection === 'tools') {
            displayTools();
        }
        
        showToast('success', 'Data Refreshed', 'Dashboard data has been updated');
        
    } catch (error) {
        console.error('❌ Refresh failed:', error);
        showToast('error', 'Refresh Failed', 'Failed to update dashboard data');
    }
}

function updateLastRefreshTime() {
    // Could add a last refresh indicator in the UI
    console.log('📊 Auto-refresh completed');
}

// ===== PLACEHOLDER FUNCTIONS =====

function loadDevicesData() {
    console.log('📱 Loading devices data...');
    // Placeholder for devices functionality
}

function loadAnalyticsData() {
    console.log('📊 Loading analytics data...');
    // Placeholder for analytics functionality
}

function updateApiDocs() {
    console.log('📚 Updating API documentation...');
    // API docs are static for now
}

function exportData() {
    const data = {
        tools: toolsData,
        stats: serverStats,
        timestamp: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `h4k3r-tools-export-${Date.now()}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    showToast('success', 'Data Exported', 'Data has been exported successfully');
}

function showApiDocs() {
    showSection('api');
}

function copyToClipboard(elementId) {
    const element = document.getElementById(elementId);
    const text = element.textContent;
    
    navigator.clipboard.writeText(text).then(() => {
        showToast('success', 'Copied', 'API URL copied to clipboard');
    }).catch(() => {
        showToast('error', 'Copy Failed', 'Failed to copy to clipboard');
    });
}

// ===== GLOBAL FUNCTIONS FOR HTML =====
window.showSection = showSection;
window.editTool = editTool;
window.deleteTool = deleteTool;
window.openTool = openTool;
window.changePage = changePage;
window.removeToast = removeToast;
window.exportData = exportData;
window.showApiDocs = showApiDocs;
window.copyToClipboard = copyToClipboard;
window.refreshAllData = refreshAllData;
window.openToolModal = openToolModal;
window.saveTools = saveTools;

// ===== ERROR HANDLING =====
window.addEventListener('error', (e) => {
    console.error('❌ Global error:', e.error);
    showToast('error', 'Application Error', 'An unexpected error occurred');
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('❌ Unhandled promise rejection:', e.reason);
    showToast('error', 'Network Error', 'A network error occurred');
});

console.log('✅ H4K3R Dashboard script loaded successfully');
