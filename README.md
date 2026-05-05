# VSCode Editor Clone

A desktop code editor built with Electron, React, Vite, and Monaco Editor.

## 🚀 Features

- **Code Editing**: Powered by Monaco Editor (the same core as VS Code)
- **Integrated Terminal**: Fully functional terminal emulator (xterm.js) with copy/paste support
- **File Explorer**: Browse, create, rename, and delete files/folders
- **Cross-Platform**: Runs on Windows, macOS, and Linux

## 📥 How to Download and Run

There are two ways for others to use this software:

### Method 1: Download the pre-built Application (For normal users)

If you have built the application using `npm run dist` and uploaded the output files (from the `release/` folder) to your GitHub Repository's **Releases** page:

1. Go to the [Releases](../../releases) page of this repository.
2. Download the installer for your operating system:
   - **Windows**: Download the `.exe` file.
   - **macOS**: Download the `.dmg` file.
   - **Linux**: Download the `.AppImage` or `.deb` file.
3. Install and run the application.

### Method 2: Run from Source Code (For developers)

If you want to view the source code, modify it, or build it yourself:

#### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- Git

#### Steps

1. **Clone the repository**
   ```bash
   git clone <YOUR_GITHUB_REPO_URL>
   cd <YOUR_REPO_NAME>
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run in development mode**
   ```bash
   npm run dev
   ```
   *This will start both the Vite development server and the Electron application with hot-reloading enabled.*

4. **Build the executable**
   ```bash
   npm run dist
   ```
   *This will bundle the application and generate installation files for your current operating system in the `release/` directory.*

## 🛠️ Tech Stack

- [Electron](https://www.electronjs.org/) - Desktop application framework
- [React](https://react.dev/) - UI library
- [Vite](https://vitejs.dev/) - Build tool
- [Monaco Editor](https://microsoft.github.io/monaco-editor/) - Code editor component
- [Xterm.js](https://xtermjs.org/) - Terminal component
- [Zustand](https://github.com/pmndrs/zustand) - State management

## 📄 License

MIT
