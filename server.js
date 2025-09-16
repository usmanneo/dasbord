const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Global configuration
const config = {
    uploadMaxSize: 5 * 1024 * 1024, // 5MB
    allowedImageTypes: ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'],
    iconSizes: [32, 64, 96, 128, 256],
    defaultIconSize: 64
};

// Server statistics
let serverStats = {
    totalRequests: 0,
    apiRequests: 0,
    toolsRequests: 0,
    iconRequests: 0,
    startTime: Date.now(),
    lastUpdate: Date.now(),
    connectedDevices: new Map(),
    dailyStats: {}
};

// Enhanced tools data with proper icon handling
let toolsData = [
    {
        id: 1,
        name: "SIM Database",
        url: "https://hackertoolkit.netlify.app/sim-database",
        icon: "sim-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/sim-card.png",
        category: "mobile",
        description: "Access comprehensive SIM database information and analysis tools",
        tags: ["sim", "mobile", "database", "telecom"],
        featured: true,
        status: "active"
    },
    {
        id: 2,
        name: "Camera Hack",
        url: "https://hackertoolkit.netlify.app/camera-hack",
        icon: "camera-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/camera.png",
        category: "surveillance",
        description: "Advanced camera penetration and surveillance tools",
        tags: ["camera", "surveillance", "security"],
        featured: true,
        status: "active"
    },
    {
        id: 3,
        name: "Live Location",
        url: "https://hackertoolkit.netlify.app/location-tracker",
        icon: "location-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/location.png",
        category: "tracking",
        description: "Real-time location tracking and geolocation services",
        tags: ["location", "gps", "tracking"],
        featured: true,
        status: "active"
    },
    {
        id: 4,
        name: "Mobile Hack",
        url: "https://hackertoolkit.netlify.app/mobile-hack",
        icon: "mobile-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/smartphone.png",
        category: "mobile",
        description: "Mobile device penetration testing toolkit",
        tags: ["mobile", "android", "ios", "pentest"],
        featured: true,
        status: "active"
    },
    {
        id: 5,
        name: "SMS Bomber",
        url: "https://hackertoolkit.netlify.app/sms-bomber",
        icon: "sms-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/sms.png",
        category: "messaging",
        description: "SMS stress testing and bombing utility",
        tags: ["sms", "messaging", "stress-test"],
        featured: false,
        status: "active"
    },
    {
        id: 6,
        name: "Create Virus",
        url: "https://hackertoolkit.netlify.app/virus-maker",
        icon: "virus-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/virus.png",
        category: "malware",
        description: "Educational virus creation and analysis toolkit",
        tags: ["virus", "malware", "educational"],
        featured: false,
        status: "active"
    },
    {
        id: 7,
        name: "AI Generator",
        url: "https://hackertoolkit.netlify.app/ai-generator",
        icon: "ai-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/artificial-intelligence.png",
        category: "ai",
        description: "AI-powered content generation and automation tools",
        tags: ["ai", "generator", "automation"],
        featured: true,
        status: "active"
    },
    {
        id: 8,
        name: "WhatsApp Bomber",
        url: "https://hackertoolkit.netlify.app/whatsapp-bomber",
        icon: "whatsapp-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/whatsapp.png",
        category: "messaging",
        description: "WhatsApp stress testing and automation tools",
        tags: ["whatsapp", "messaging", "automation"],
        featured: false,
        status: "active"
    },
    {
        id: 9,
        name: "Social Downloader",
        url: "https://hackertoolkit.netlify.app/social-downloader",
        icon: "download-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/download.png",
        category: "social",
        description: "Download content from social media platforms",
        tags: ["download", "social", "media"],
        featured: true,
        status: "active"
    },
    {
        id: 10,
        name: "Network Scanner",
        url: "https://hackertoolkit.netlify.app/network-scanner",
        icon: "network-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/network.png",
        category: "network",
        description: "Advanced network discovery and vulnerability scanner",
        tags: ["network", "scanner", "security"],
        featured: true,
        status: "active"
    },
    {
        id: 11,
        name: "Password Cracker",
        url: "https://hackertoolkit.netlify.app/password-cracker",
        icon: "password-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/password.png",
        category: "security",
        description: "Password strength testing and recovery tools",
        tags: ["password", "security", "cracking"],
        featured: true,
        status: "active"
    },
    {
        id: 12,
        name: "WiFi Hacker",
        url: "https://hackertoolkit.netlify.app/wifi-hacker",
        icon: "wifi-icon.png",
        iconUrl: "https://img.icons8.com/nolan/64/wifi.png",
        category: "network",
        description: "WiFi network penetration testing toolkit",
        tags: ["wifi", "wireless", "pentest"],
        featured: true,
        status: "active"
    }
];

// ===== MIDDLEWARE SETUP =====
app.use(cors({
    origin: ['http://localhost:3000', 'https://h4k3rtools.onrender.com', 'https://hackertoolkit.netlify.app'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request tracking middleware
app.use((req, res, next) => {
    serverStats.totalRequests++;
    
    if (req.path.startsWith('/api/')) {
        serverStats.apiRequests++;
    }
    
    if (req.path === '/api/tools') {
        serverStats.toolsRequests++;
    }
    
    if (req.path.includes('/icons/') || req.path.includes('/uploads/')) {
        serverStats.iconRequests++;
    }
    
    // Track daily stats
    const today = new Date().toISOString().split('T')[0];
    if (!serverStats.dailyStats[today]) {
        serverStats.dailyStats[today] = { requests: 0, tools: 0, icons: 0 };
    }
    serverStats.dailyStats[today].requests++;
    
    // Device tracking
    const deviceId = req.headers['x-device-id'] || req.headers['device-id'] || req.ip;
    if (deviceId && req.path.startsWith('/api/')) {
        serverStats.connectedDevices.set(deviceId, {
            id: deviceId,
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            lastAccess: Date.now(),
            endpoint: req.path
        });
    }
    
    console.log(`📊 ${req.method} ${req.path} - Total: ${serverStats.totalRequests}`);
    next();
});

// ===== ICON HANDLING SYSTEM =====

// Create uploads directory
const uploadsDir = path.join(__dirname, 'public', 'uploads', 'icons');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log('📁 Created uploads/icons directory');
}

// Multer configuration for icon uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const toolName = req.body.toolName || 'tool';
        const sanitizedName = toolName.toLowerCase().replace(/[^a-z0-9]/g, '-');
        const timestamp = Date.now();
        const ext = path.extname(file.originalname);
        cb(null, `${sanitizedName}-${timestamp}${ext}`);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: config.uploadMaxSize },
    fileFilter: (req, file, cb) => {
        if (config.allowedImageTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only images are allowed.'), false);
        }
    }
});

// Advanced icon middleware with smart fallbacks
app.use('/uploads/icons', (req, res, next) => {
    const requestedIcon = req.path.substring(1); // Remove leading slash
    const localPath = path.join(uploadsDir, requestedIcon);
    
    // Check if local file exists
    if (fs.existsSync(localPath)) {
        next(); // File exists, serve it
        return;
    }
    
    // Find tool with this icon name
    const tool = toolsData.find(t => t.icon === requestedIcon);
    
    if (tool && tool.iconUrl) {
        // Redirect to external icon
        console.log(`🔄 Redirecting ${requestedIcon} -> ${tool.iconUrl}`);
        res.redirect(302, tool.iconUrl);
        return;
    }
    
    // Generate SVG placeholder
    const svgPlaceholder = generateIconPlaceholder(requestedIcon);
    console.log(`📦 Generated placeholder for ${requestedIcon}`);
    
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(svgPlaceholder);
});

// Static file serving
app.use(express.static('public', {
    maxAge: '1d',
    etag: true
}));

// ===== UTILITY FUNCTIONS =====

function generateIconPlaceholder(iconName) {
    const toolName = iconName.replace('-icon.png', '').replace(/-/g, ' ');
    const initials = toolName.split(' ').map(word => word.charAt(0).toUpperCase()).join('').substring(0, 2);
    
    return `
        <svg width="64" height="64" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
                    <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
                </linearGradient>
            </defs>
            <rect width="64" height="64" rx="8" fill="url(#grad)"/>
            <text x="32" y="32" font-family="Arial, sans-serif" font-size="18" font-weight="bold" 
                  fill="white" text-anchor="middle" dominant-baseline="middle">${initials}</text>
            <text x="32" y="52" font-family="Arial, sans-serif" font-size="6" 
                  fill="rgba(255,255,255,0.8)" text-anchor="middle">H4K3R</text>
        </svg>
    `;
}

function processToolIcon(tool, req) {
    let iconUrl, iconStatus, hasLocalFile = false;
    
    if (tool.icon && tool.icon.startsWith('/uploads/')) {
        // Uploaded icon
        iconUrl = `${req.protocol}://${req.get('host')}${tool.icon}`;
        iconStatus = 'uploaded';
        hasLocalFile = fs.existsSync(path.join(__dirname, 'public', tool.icon));
    } else if (tool.iconUrl) {
        // External icon URL
        iconUrl = tool.iconUrl;
        iconStatus = 'external';
    } else if (tool.icon) {
        // Local icon in uploads folder
        iconUrl = `${req.protocol}://${req.get('host')}/uploads/icons/${tool.icon}`;
        iconStatus = 'local';
        hasLocalFile = fs.existsSync(path.join(uploadsDir, tool.icon));
    } else {
        // Default icon
        iconUrl = `${req.protocol}://${req.get('host')}/uploads/icons/default-icon.png`;
        iconStatus = 'default';
    }
    
    return {
        ...tool,
        iconUrl,
        iconStatus,
        hasLocalFile
    };
}

// ===== API ROUTES =====

// Get all tools with enhanced icon handling
app.get('/api/tools', (req, res) => {
    try {
        const { category, featured, search, includeStats } = req.query;
        
        let filteredTools = [...toolsData];
        
        // Apply filters
        if (category && category !== 'all') {
            filteredTools = filteredTools.filter(tool => tool.category === category);
        }
        
        if (featured === 'true') {
            filteredTools = filteredTools.filter(tool => tool.featured);
        }
        
        if (search) {
            const searchTerm = search.toLowerCase();
            filteredTools = filteredTools.filter(tool => 
                tool.name.toLowerCase().includes(searchTerm) ||
                tool.description.toLowerCase().includes(searchTerm) ||
                tool.tags.some(tag => tag.toLowerCase().includes(searchTerm))
            );
        }
        
        // Process icons for each tool
        const processedTools = filteredTools.map(tool => processToolIcon(tool, req));
        
        const response = {
            success: true,
            message: 'Tools retrieved successfully',
            data: processedTools,
            meta: {
                total: processedTools.length,
                filtered: filteredTools.length !== toolsData.length,
                categories: [...new Set(toolsData.map(t => t.category))],
                timestamp: new Date().toISOString()
            }
        };
        
        if (includeStats === 'true') {
            response.stats = {
                totalTools: toolsData.length,
                activeTools: toolsData.filter(t => t.status === 'active').length,
                featuredTools: toolsData.filter(t => t.featured).length,
                categoriesCount: [...new Set(toolsData.map(t => t.category))].length,
                iconsStats: {
                    uploaded: toolsData.filter(t => t.icon && t.icon.startsWith('/uploads/')).length,
                    external: toolsData.filter(t => t.iconUrl).length,
                    local: toolsData.filter(t => t.icon && !t.icon.startsWith('/uploads/')).length
                }
            };
        }
        
        res.json(response);
        
    } catch (error) {
        console.error('❌ Error fetching tools:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve tools',
            error: error.message
        });
    }
});

// Get single tool by ID
app.get('/api/tools/:id', (req, res) => {
    try {
        const toolId = parseInt(req.params.id);
        const tool = toolsData.find(t => t.id === toolId);
        
        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Tool not found'
            });
        }
        
        const processedTool = processToolIcon(tool, req);
        
        res.json({
            success: true,
            message: 'Tool retrieved successfully',
            data: processedTool
        });
        
    } catch (error) {
        console.error('❌ Error fetching tool:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve tool',
            error: error.message
        });
    }
});

// Add new tool
app.post('/api/tools', (req, res) => {
    try {
        const { name, url, category, description, iconUrl, tags, featured } = req.body;
        
        if (!name || !category) {
            return res.status(400).json({
                success: false,
                message: 'Name and category are required'
            });
        }
        
        const newTool = {
            id: Math.max(...toolsData.map(t => t.id), 0) + 1,
            name: name.trim(),
            url: url || `https://hackertoolkit.netlify.app/${name.toLowerCase().replace(/\s+/g, '-')}`,
            icon: `${name.toLowerCase().replace(/\s+/g, '-')}-icon.png`,
            iconUrl: iconUrl || null,
            category: category.toLowerCase(),
            description: description || 'No description provided',
            tags: tags ? tags.split(',').map(tag => tag.trim().toLowerCase()) : [],
            featured: featured === true || featured === 'true',
            status: 'active'
        };
        
        toolsData.push(newTool);
        serverStats.lastUpdate = Date.now();
        
        console.log(`✅ Tool added: ${newTool.name}`);
        
        res.status(201).json({
            success: true,
            message: 'Tool added successfully',
            data: processToolIcon(newTool, req)
        });
        
    } catch (error) {
        console.error('❌ Error adding tool:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add tool',
            error: error.message
        });
    }
});

// Update tool
app.put('/api/tools/:id', (req, res) => {
    try {
        const toolId = parseInt(req.params.id);
        const toolIndex = toolsData.findIndex(t => t.id === toolId);
        
        if (toolIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Tool not found'
            });
        }
        
        const { name, url, category, description, iconUrl, tags, featured, status } = req.body;
        
        // Update tool
        const updatedTool = {
            ...toolsData[toolIndex],
            ...(name && { name: name.trim() }),
            ...(url && { url }),
            ...(category && { category: category.toLowerCase() }),
            ...(description && { description }),
            ...(iconUrl !== undefined && { iconUrl }),
            ...(tags && { tags: tags.split(',').map(tag => tag.trim().toLowerCase()) }),
            ...(featured !== undefined && { featured: featured === true || featured === 'true' }),
            ...(status && { status })
        };
        
        toolsData[toolIndex] = updatedTool;
        serverStats.lastUpdate = Date.now();
        
        console.log(`✅ Tool updated: ${updatedTool.name}`);
        
        res.json({
            success: true,
            message: 'Tool updated successfully',
            data: processToolIcon(updatedTool, req)
        });
        
    } catch (error) {
        console.error('❌ Error updating tool:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update tool',
            error: error.message
        });
    }
});

// Delete tool
app.delete('/api/tools/:id', (req, res) => {
    try {
        const toolId = parseInt(req.params.id);
        const toolIndex = toolsData.findIndex(t => t.id === toolId);
        
        if (toolIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Tool not found'
            });
        }
        
        const deletedTool = toolsData.splice(toolIndex, 1)[0];
        serverStats.lastUpdate = Date.now();
        
        console.log(`🗑️ Tool deleted: ${deletedTool.name}`);
        
        res.json({
            success: true,
            message: 'Tool deleted successfully',
            data: deletedTool
        });
        
    } catch (error) {
        console.error('❌ Error deleting tool:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete tool',
            error: error.message
        });
    }
});

// Upload icon
app.post('/api/upload-icon', upload.single('icon'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No icon file uploaded'
            });
        }
        
        const { toolId } = req.body;
        const iconPath = `/uploads/icons/${req.file.filename}`;
        
        // Auto-associate with tool if toolId provided
        if (toolId) {
            const toolIndex = toolsData.findIndex(t => t.id === parseInt(toolId));
            if (toolIndex !== -1) {
                toolsData[toolIndex].icon = iconPath;
                serverStats.lastUpdate = Date.now();
                console.log(`🔗 Icon associated with ${toolsData[toolIndex].name}`);
            }
        }
        
        console.log(`🎨 Icon uploaded: ${req.file.filename}`);
        
        res.json({
            success: true,
            message: 'Icon uploaded successfully',
            data: {
                filename: req.file.filename,
                path: iconPath,
                size: req.file.size,
                toolId: toolId ? parseInt(toolId) : null,
                url: `${req.protocol}://${req.get('host')}${iconPath}`
            }
        });
        
    } catch (error) {
        console.error('❌ Icon upload error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to upload icon',
            error: error.message
        });
    }
});

// Get server status and statistics
app.get('/api/status', (req, res) => {
    const uptime = Date.now() - serverStats.startTime;
    const connectedDevicesArray = Array.from(serverStats.connectedDevices.values());
    
    res.json({
        success: true,
        message: 'H4K3R Tools API Server is running',
        data: {
            version: '3.0.0',
            status: 'online',
            uptime: Math.floor(uptime / 1000),
            timestamp: Date.now(),
            lastUpdate: serverStats.lastUpdate,
            stats: {
                requests: {
                    total: serverStats.totalRequests,
                    api: serverStats.apiRequests,
                    tools: serverStats.toolsRequests,
                    icons: serverStats.iconRequests
                },
                tools: {
                    total: toolsData.length,
                    active: toolsData.filter(t => t.status === 'active').length,
                    featured: toolsData.filter(t => t.featured).length,
                    categories: [...new Set(toolsData.map(t => t.category))].length
                },
                devices: {
                    connected: connectedDevicesArray.length,
                    recent: connectedDevicesArray.filter(d => Date.now() - d.lastAccess < 300000).length
                },
                daily: serverStats.dailyStats
            },
            endpoints: {
                tools: '/api/tools',
                status: '/api/status',
                upload: '/api/upload-icon',
                health: '/api/health'
            }
        }
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        status: 'healthy',
        timestamp: Date.now(),
        uptime: Math.floor((Date.now() - serverStats.startTime) / 1000)
    });
});

// ===== WEB DASHBOARD ROUTES =====

// Serve main dashboard
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API documentation
app.get('/api', (req, res) => {
    res.json({
        success: true,
        message: 'H4K3R Tools API Server',
        version: '3.0.0',
        documentation: {
            tools: {
                getAll: 'GET /api/tools',
                getById: 'GET /api/tools/:id',
                create: 'POST /api/tools',
                update: 'PUT /api/tools/:id',
                delete: 'DELETE /api/tools/:id'
            },
            icons: {
                upload: 'POST /api/upload-icon'
            },
            system: {
                status: 'GET /api/status',
                health: 'GET /api/health'
            }
        },
        examples: {
            getAllTools: `${req.protocol}://${req.get('host')}/api/tools`,
            getFeaturedTools: `${req.protocol}://${req.get('host')}/api/tools?featured=true`,
            getToolsByCategory: `${req.protocol}://${req.get('host')}/api/tools?category=mobile`
        }
    });
});

// ===== ERROR HANDLING =====

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint not found',
        path: req.originalUrl,
        method: req.method,
        timestamp: Date.now()
    });
});

// Global error handler
app.use((error, req, res, next) => {
    console.error('❌ Server Error:', error);
    
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: 'File too large. Maximum size is 5MB.',
                error: 'FILE_TOO_LARGE'
            });
        }
    }
    
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong',
        timestamp: Date.now()
    });
});

// ===== SERVER STARTUP =====

app.listen(PORT, () => {
    console.log(`🚀 H4K3R Tools API Server v3.0.0 running on port ${PORT}`);
    console.log(`📡 API Base URL: http://localhost:${PORT}/api`);
    console.log(`🌐 Web Dashboard: http://localhost:${PORT}/`);
    console.log(`📊 Server Status: http://localhost:${PORT}/api/status`);
    console.log(`🎯 Total Tools: ${toolsData.length}`);
    console.log(`📁 Uploads Directory: ${uploadsDir}`);
    console.log(`⚡ Ready to serve requests!`);
});

module.exports = app;
