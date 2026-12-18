import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useArqSimulation } from './engine/useArqSimulation';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Dashboard from './components/Dashboard';
import LiveSimulation from './components/LiveSimulation';
import NetworkTopology from './components/NetworkTopology';
import PacketMonitor from './components/PacketMonitor';
import Statistics from './components/Statistics';
import LearnProtocol from './components/LearnProtocol';
import AboutProject from './components/AboutProject';

export default function App() {
  const [activeTab, setActiveTab] = useState('simulation');
  const [darkMode, setDarkMode] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sim = useArqSimulation();

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const renderView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard sim={sim} onNavigate={setActiveTab} />;
      case 'simulation':
        return <LiveSimulation sim={sim} />;
      case 'topology':
        return <NetworkTopology sim={sim} />;
      case 'monitor':
        return <PacketMonitor sim={sim} />;
      case 'statistics':
        return <Statistics sim={sim} />;
      case 'learn':
        return (
          <LearnProtocol
            onStartSim={() => {
              setActiveTab('simulation');
            }}
          />
        );
      case 'about':
        return <AboutProject />;
      default:
        return <Dashboard sim={sim} onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900 transition-colors duration-300 dark:bg-[#050914] dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isRunning={sim.isRunning}
        senderState={sim.simState.senderState}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onReset={sim.reset}
          senderState={sim.simState.senderState}
          isRunning={sim.isRunning}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
