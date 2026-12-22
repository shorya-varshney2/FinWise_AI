import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import Header from './Header';
import Sidebar from './Sidebar';

const THEME_BG_CLASSES = {
  'warm-cream': 'bg-[#FFF8EC]',
  'burgundy-classic': 'bg-[#FAF0E6]',
  'soft-ivory': 'bg-[#FDFBF7]',
};

/**
 * Primary application shell pairing the persistent sidebar with the sticky header and route outlet.
 */
export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { preferences } = useSettings();
  const bgClass =
    THEME_BG_CLASSES[preferences.theme] || THEME_BG_CLASSES['warm-cream'];

  return (
    <div className={`flex min-h-screen ${bgClass} text-[#241017] transition-colors duration-200`}>
      <Sidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMenu={() => setMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
