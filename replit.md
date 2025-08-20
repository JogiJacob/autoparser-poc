# Overview

This is a scientific instrument data processing application built specifically for chromatography analysis. The system allows users to upload chromatography files (PDF and CSV), processes them to extract instrument data and chromatograms, and provides visualization and analysis tools. It's designed to handle HPLC (High-Performance Liquid Chromatography) data with real-time processing updates via WebSocket connections.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The frontend uses React with TypeScript, built with Vite as the bundler. It follows a modern component-based architecture with:
- **React Router**: Uses `wouter` for lightweight client-side routing
- **State Management**: React Query (@tanstack/react-query) for server state management and API caching
- **UI Components**: Built with shadcn/ui components based on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming, including a laboratory-specific color scheme
- **Real-time Updates**: WebSocket integration for live processing status updates

## Backend Architecture
The backend is an Express.js server with TypeScript that provides:
- **RESTful API**: Express routes for file upload, data retrieval, and processing
- **File Processing**: Custom file parser service for PDF and CSV chromatography files
- **WebSocket Service**: Real-time communication for processing updates
- **Storage Layer**: Abstracted storage interface with in-memory implementation (designed to be replaceable with database storage)

## Data Storage Solutions
The application uses a flexible storage architecture:
- **Database ORM**: Drizzle ORM configured for PostgreSQL with Neon Database serverless connection
- **Schema Design**: Separate tables for users, instrument data, chromatography data points, and processing jobs
- **Current Implementation**: In-memory storage for development, with database schema ready for production
- **File Handling**: Multer for file upload processing with 50MB size limits

## Authentication and Authorization
Basic user system with:
- User creation and authentication endpoints
- Session management placeholder (connect-pg-simple for PostgreSQL sessions)
- User-scoped data access patterns in the storage layer

## External Dependencies

### Database Services
- **Neon Database**: PostgreSQL serverless database (@neondatabase/serverless)
- **Drizzle ORM**: Database toolkit with migrations support
- **Session Store**: PostgreSQL-backed session storage (connect-pg-simple)

### File Processing Libraries
- **Multer**: Multipart form data handling for file uploads
- **PapaParse**: CSV parsing capabilities (type definitions included)
- **File Validation**: Custom file type and size validation

### UI and Visualization
- **Chart.js**: Charting library for chromatogram visualization with react-chartjs-2
- **React Hook Form**: Form handling with resolver support
- **Date-fns**: Date manipulation and formatting
- **Radix UI**: Comprehensive primitive component library
- **Lucide React**: Icon library

### Real-time Communication
- **WebSocket (ws)**: Native WebSocket implementation for real-time updates
- **Custom WebSocket Service**: Manages client connections and message broadcasting

### Development Tools
- **Vite**: Frontend build tool and development server
- **TypeScript**: Type safety across the entire stack
- **ESBuild**: Backend bundling for production builds
- **Replit Integration**: Development environment optimizations and error handling