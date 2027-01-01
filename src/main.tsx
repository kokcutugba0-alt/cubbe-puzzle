import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __CUBE_PUZZLE_BACKUP_ACTIVE__?: boolean;
    __CUBE_PUZZLE_ROOT_MOUNTED__?: boolean;
    __activateCubePuzzleBackup?: () => void;
  }
}

interface ErrorBoundaryProps {
  children: ReactNode;
  isBackup?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

const IS_BACKUP_BUNDLE =
  typeof import.meta !== 'undefined' &&
  typeof import.meta.url === 'string' &&
  import.meta.url.includes('/assets/backup/');

function getMountContainer(isBackup: boolean): HTMLElement {
  if (isBackup) {
    const existingBackup = document.getElementById('cube-backup-root');
    if (existingBackup) return existingBackup;
    const oldRoot = document.getElementById('root');
    if (oldRoot) {
      if (oldRoot.childElementCount === 0 && !window.__CUBE_PUZZLE_ROOT_MOUNTED__) {
        return oldRoot;
      }
      oldRoot.style.display = 'none';
    }
    const backupRoot = document.createElement('div');
    backupRoot.id = 'cube-backup-root';
    backupRoot.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;height:100dvh;overflow:hidden;background:#06133a;z-index:2147483000;';
    document.body.appendChild(backupRoot);
    return backupRoot;
  }
  return document.getElementById('root')!;
}

class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: ErrorBoundaryProps;
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App error boundary:', error, info);
    if (!this.props.isBackup && typeof window.__activateCubePuzzleBackup === 'function') {
      window.__activateCubePuzzleBackup();
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            width: '100vw',
            height: '100vh',
            background: '#06133a',
          }}
        />
      );
    }
    return this.props.children;
  }
}

function mountApp(isBackup: boolean) {
  const container = getMountContainer(isBackup);
  window.__CUBE_PUZZLE_ROOT_MOUNTED__ = true;
  createRoot(container).render(
    <StrictMode>
      <AppErrorBoundary isBackup={isBackup}>
        <App />
      </AppErrorBoundary>
    </StrictMode>,
  );
}

if (IS_BACKUP_BUNDLE) {
  mountApp(true);
} else if (!window.__CUBE_PUZZLE_BACKUP_ACTIVE__ && !window.__CUBE_PUZZLE_ROOT_MOUNTED__) {
  mountApp(false);
}
