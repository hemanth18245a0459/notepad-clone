# Notepad Clone (Tauri + React + Vite)

A modern, fast, and feature-rich Notepad clone built using Tauri, React (Vite), and Tailwind CSS. The app provides a powerful text editing experience with features like multi-tab support, syntax highlighting, advanced find/replace, and file-system integration.

## 🚀 Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4, Lucide React (Icons)
- **Editor**: Monaco Editor (`@monaco-editor/react`)
- **State Management**: Zustand
- **Desktop Framework**: Tauri 2.0 (Rust)

## 📦 Prerequisites

Before you can build or run the application, you need to ensure your system has the following installed:

1. **Node.js**: v18 or later (v20+ recommended)
2. **Rust**: The latest stable version of Rust and Cargo. Install it via `rustup`.
3. **OS-specific Dependencies for Tauri**:
   - **Linux**: You will need standard build tools, WebKit2GTK, and other dependencies. On Debian/Ubuntu, run:
     ```bash
     sudo apt update
     sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
     ```
   - **macOS**: CLang and macOS development dependencies (usually included with Xcode Command Line Tools).
   - **Windows**: Visual Studio C++ Build Tools and Windows SDK.

## 🛠️ Getting Started (For developers cloning the repo)

When you pull this code from GitHub into VSCode or Antigravity, follow these steps to download the dependencies and run the app locally.

### 1. Install Node Dependencies

Navigate to the project root and install the JavaScript/TypeScript dependencies. This automatically reads the `package.json` and downloads the needed libraries (React, Monaco Editor, Tailwind, Tauri API plugins, etc.).

```bash
npm install
```

### 2. Run the App in Development Mode

To start the development server and the Tauri wrapper simultaneously:

```bash
npm run tauri dev
```
*Note: The first time you run this command, Cargo (Rust's package manager) will download and compile all the Rust crates required for the backend. This might take a few minutes.*

## 💻 Available Commands

The following scripts are available in the `package.json` and can be run via `npm run <command>`:

- **`npm run tauri dev`**: Starts the Vite dev server and opens the Tauri application window in development mode with Hot Module Replacement (HMR).
- **`npm run tauri build`**: Builds the React frontend into static files and compiles the Rust backend into a standalone, optimized desktop application executable.
- **`npm run build`**: Only builds the frontend (`tsc -b && vite build`), without packaging the Tauri desktop app.
- **`npm run lint`**: Runs ESLint to find and fix any code quality issues.
- **`npm run preview`**: Uses Vite to preview the built frontend code in a browser context.

## 📁 Project Structure

- `src/`: Contains the React frontend code (Components, Hooks, State, UI).
- `src-tauri/`: Contains the Rust backend project that manages the native OS window, OS alerts, file-system writing, and acts as the desktop wrapper.
- `public/`: Static assets.

## 👥 Version Control (Git) Workflow

The project is pre-configured with a `.gitignore` that avoids committing build output, binary folders (`node_modules`, `dist`, `src-tauri/target`), and local logs.
