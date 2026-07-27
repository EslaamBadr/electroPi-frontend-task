# Task Flow Pro - Angular Task Manager Frontend

## 🚀 Features
1. **Projects Workspace (`/projects`)**
   - **Project Grid View**: Displays project cards with task counts, creation dates, and descriptions.
   - **Metric Dashboard**: Real-time summary cards for Total Projects, Total Tasks, and Backend Connection status.
   - **Search & Filter**: Real-time filtering by project title or description.
   - **Project Management**: Add new projects, edit existing details, and delete projects with SweetAlert2 confirmation dialogs.

2. **Project Details & Interactive Kanban Board (`/projects/:id`)**
   - **Project Overview**: Displays project ID, creation date, description, and task completion progress bar.
   - **Dual View Modes**: Switch between an interactive **Kanban Board** (3 columns: To Do, In Progress, Done) and a **Tabular List View**.
   - **Quick Status Transitions**: 1-click status transition buttons (`ToDo` $\rightarrow$ `InProgress` $\rightarrow$ `Done`).
   - **Task Management**: Add new tasks for specific projects, edit task details, set due dates with overdue warnings, and delete tasks.

3. **Global Tasks Board (`/tasks`)**
   - View all tasks across all projects using backend endpoints (`/api/Tasks` & `/api/Tasks/status/{status}`).
   - Filter by status tabs (`All`, `ToDo`, `InProgress`, `Done`) and keyword search.

## 🛠️ How to Run and Configure the Project

### Prerequisites
- **Node.js**: `v20.x` or higher
- **npm**: `v10.x` or higher
- **ASP.NET Core Backend API**: Running locally on your preferred port (e.g., `https://localhost:7080`, `http://localhost:5000`, etc.).

### Installation & Setup

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```

2. **Backend Connection & Proxy Configuration:**
   To avoid CORS issues and local self-signed SSL certificate warnings during development, the application uses Angular's development proxy (`proxy.conf.json`).

   By default, it is configured for `https://localhost:7080`:
   ```json
   {
     "/api": {
       "target": "https://localhost:7080",
       "secure": false,
       "changeOrigin": true
     }
   }
   ```
   > 💡 **Configuring your Backend URL:**  
   > If your ASP.NET Core backend is running on a different port or host (e.g., `http://localhost:5000` or `https://localhost:5001`), simply open `proxy.conf.json` and change the `"target"` value to match your backend URL. No frontend code changes are needed!

   - Environment configuration (`src/environments/environment.ts`):
     ```typescript
     export const environment = {
       production: false,
       apiUrl: '/api'
     };
     ```

3. **Run Development Server:**
   ```bash
   npm start
   # or
   ng serve
   ```
   Navigate to **`http://localhost:4200/`** in your browser. The application will auto-reload on source code changes.

4. **Build for Production:**
   ```bash
   npm run build
   ```
   Build output will be stored in the `dist/electroPi-frontend-task` directory.

---

## 🧠 Assumptions & Design Decisions

1. **Angular Standalone Components & Signals**
   - Built using Angular v21 **standalone components** (`imports: [...]`) and modern reactive state management using **Signals** (`signal()`, `computed()`).
   - Signals eliminate boilerplate and optimize change detection for real-time search, metrics calculation, and column filtering.

2. **Development Proxy for HTTPS Self-Signed Certificates**
   - Since ASP.NET Core local development uses self-signed HTTPS certificates (`https://localhost:7080`), browser CORS requests from `http://localhost:4200` can be blocked.
   - **Decision**: Routed API traffic through Angular dev server proxy (`proxy.conf.json`) with `"secure": false`, allowing seamless local API communication without needing custom browser SSL exemptions.

3. **Kanban Board + Tabular List View Experience**
   - **Decision**: Designed both a 3-column Kanban layout and a tabular List view with instant view switching.
   - Included 1-click status pills (`ToDo`, `InProg`, `Done`) on each task card for fast task status updates without opening modals.

4. **User Feedback & Confirmation**
   - Integrated **SweetAlert2** for destructive action confirmations (deleting projects or tasks) and success notifications to avoid accidental data loss.

5. **Clean Service Layer Architecture**
   - Decoupled API calls into dedicated injectable services (`ProjectService`, `TaskService`) mapping strictly to backend REST endpoints (`/api/Projects`, `/api/Tasks`, `/api/Tasks/project/{projectId}`, `/api/Tasks/status/{status}`).

---

## 📁 Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── navbar/             # Top Navigation bar & API status
│   │   ├── project-list/       # Projects list page, metrics, & modal
│   │   ├── project-details/    # Project detail, Kanban board, list view, & task modal
│   │   └── task-list/          # Global tasks overview with status filtering
│   ├── models/
│   │   ├── project.model.ts    # Project & DTO TypeScript interfaces
│   │   └── task.model.ts       # Task & TaskItemStatus interfaces
│   ├── services/
│   │   ├── project.service.ts  # HTTP client service for /api/Projects
│   │   └── task.service.ts     # HTTP client service for /api/Tasks
│   ├── app.config.ts           # Providers (HttpClient, Router, Animations)
│   ├── app.routes.ts           # Route definitions
│   ├── app.ts / app.html       # Root component layout
├── environments/
│   └── environment.ts          # API Base URL config
├── styles.css                  # Global styles & typography
└── proxy.conf.json             # Dev server HTTP/HTTPS proxy config
```
