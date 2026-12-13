/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppErrorBoundary } from './components/AppErrorBoundary';
import { AppSettingsProvider, useAppSettings } from './context/AppSettingsContext';
import { FirebaseAuthProvider } from './context/FirebaseAuthContext';
import { FloatingAiChat } from './modules/ai/FloatingAiChat';
import { AnalysisPage } from './modules/analysis/AnalysisPage';
import { HomePage } from './modules/home/HomePage';
import { Navbar } from './modules/navbar/Navbar';

function AppShell() {
  const { route } = useAppSettings();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07111f] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Navbar />
      {route === 'analysis' ? <AnalysisPage /> : <HomePage />}
      <FloatingAiChat />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <FirebaseAuthProvider>
        <AppSettingsProvider>
          <AppShell />
        </AppSettingsProvider>
      </FirebaseAuthProvider>
    </AppErrorBoundary>
  );
}
