# H4K3R Tools API Server v3.0

🚀 **Modern API Server with Advanced Web Dashboard and Icon Management**

## ✨ Features

### 🎯 Core Features
- **Modern Web Dashboard** - Responsive, dark-themed admin interface
- **Robust Icon System** - Smart fallbacks, external URLs, and upload support
- **RESTful API** - Complete CRUD operations for tools management
- **Real-time Stats** - Server monitoring and analytics
- **Device Tracking** - Monitor connected Android devices
- **File Upload** - Icon upload with automatic processing

### 🔧 Technical Features
- **Smart Icon Handling** - Automatic fallbacks to external URLs
- **SVG Placeholders** - Generated when icons are missing
- **Error Handling** - Comprehensive error management
- **CORS Support** - Configured for multiple domains
- **Mobile Responsive** - Works perfectly on all devices

## 🚀 Quick Start

### 1. Installation
```bash
# Clone or navigate to project directory
cd H4K3R-API-Server

# Install dependencies
npm install

# Start the server
npm start
```

### 2. Development Mode
```bash
# Start with auto-reload
npm run dev
```

### 3. Environment Setup (Optional)
Create `.env` file for Firebase integration:
```env
FIREBASE_SERVICE_ACCOUNT_KEY={"type": "service_account", ...}
FIREBASE_DATABASE_URL=https://your-project.firebaseio.com
```

## 📡 API Endpoints

### Tools Management
- `GET /api/tools` - Get all tools
- `GET /api/tools/:id` - Get single tool
- `POST /api/tools` - Create new tool
- `PUT /api/tools/:id` - Update tool
- `DELETE /api/tools/:id` - Delete tool

### Icon Management
- `POST /api/upload-icon` - Upload icon file
- `GET /uploads/icons/:filename` - Get icon (with smart fallbacks)

### System
- `GET /api/status` - Server status and statistics
- `GET /api/health` - Health check
- `GET /api` - API documentation

## 🎨 Icon System

### Icon Priority Order:
1. **Uploaded Icons** - `/uploads/icons/filename.png`
2. **External URLs** - From `iconUrl` field  
3. **SVG Placeholders** - Auto-generated with tool initials

### Example Tool Object:
```json
{
  "id": 1,
  "name": "SIM Database",
  "url": "https://hackertoolkit.netlify.app/sim-database",
  "icon": "sim-icon.png",
  "iconUrl": "https://img.icons8.com/nolan/64/sim-card.png",
  "category": "mobile",
  "description": "Access comprehensive SIM database information",
  "tags": ["sim", "mobile", "database"],
  "featured": true,
  "status": "active",
  "iconStatus": "external"
}
```

## 🌐 Web Dashboard

Access at: `http://localhost:3000` or `https://h4k3rtools.onrender.com`

### Dashboard Sections:
- **📊 Dashboard** - Overview and statistics
- **🔧 Tools Management** - Add, edit, delete tools
- **🎨 Icons Manager** - Upload and manage icons
- **📱 Connected Devices** - Monitor API usage
- **📈 Analytics** - Usage statistics
- **📚 API Documentation** - Complete API reference

## 🎯 Android App Integration

### API Response for Android:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Tool Name",
      "iconUrl": "https://h4k3rtools.onrender.com/uploads/icons/tool-icon.png",
      "iconStatus": "external",
      "hasLocalFile": false,
      "url": "https://example.com",
      "category": "mobile"
    }
  ]
}
```

### Key Android Features:
- ✅ **No More 404 Errors** - Smart icon fallbacks
- ✅ **External Icon Support** - Direct download from icons8.com
- ✅ **SVG Placeholders** - Always get a valid icon
- ✅ **Proper Error Handling** - Graceful degradation

## 🔧 Configuration

### Server Configuration:
```javascript
const config = {
    uploadMaxSize: 5 * 1024 * 1024, // 5MB
    allowedImageTypes: ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'],
    iconSizes: [32, 64, 96, 128, 256],
    defaultIconSize: 64
};
```

### CORS Origins:
- `http://localhost:3000`
- `https://h4k3rtools.onrender.com`
- `https://hackertoolkit.netlify.app`

## 🚀 Deployment

### Render.com (Recommended):
1. Connect GitHub repository
2. Set build command: `npm install`
3. Set start command: `npm start`
4. Add environment variables if using Firebase

### Environment Variables:
- `PORT` - Server port (default: 3000)
- `FIREBASE_SERVICE_ACCOUNT_KEY` - Firebase credentials (optional)
- `FIREBASE_DATABASE_URL` - Firebase database URL (optional)

## 📊 Features Overview

### ✅ Completed Features:
- [x] Modern web dashboard with dark theme
- [x] Robust icon management system
- [x] Smart icon fallbacks (external URLs + SVG placeholders)
- [x] RESTful API with proper error handling
- [x] File upload with automatic processing
- [x] Real-time server monitoring
- [x] Device tracking for Android apps
- [x] Responsive design for all screen sizes
- [x] Toast notifications system
- [x] Search and filter functionality
- [x] Pagination for large datasets
- [x] Export functionality
- [x] API documentation

### 🔜 Future Enhancements:
- [ ] Charts and advanced analytics
- [ ] User authentication
- [ ] Database integration
- [ ] Automated backups
- [ ] Rate limiting
- [ ] Caching system

## 🛠️ Development

### Project Structure:
```
H4K3R-API-Server/
├── server.js              # Main server file
├── package.json           # Dependencies
├── README.md             # This file
└── public/               # Static files
    ├── index.html        # Web dashboard
    ├── style.css         # Modern styling
    ├── script.js         # Dashboard functionality
    ├── favicon.ico       # Site icon
    └── uploads/          # Uploaded files
        └── icons/        # Icon storage
```

### Code Quality:
- ES6+ JavaScript
- Modular architecture
- Comprehensive error handling
- Clean, readable code
- Extensive comments

## 📞 Support

- **API Base URL**: `https://h4k3rtools.onrender.com/api`
- **Web Dashboard**: `https://h4k3rtools.onrender.com`
- **Status Page**: `https://h4k3rtools.onrender.com/api/status`

---

**H4K3R Tools v3.0** - Built with ❤️ for the hacker community
