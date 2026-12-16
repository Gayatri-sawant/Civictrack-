import React, { useState } from 'react';
import MunicipalHeader from './MunicipalHeader';
import MunicipalHeroBanner from './MunicipalHeroBanner';
import MunicipalSidebar from './MunicipalSidebar';

export default function MunicipalLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-auth-surface overflow-x-clip">
      <MunicipalSidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="min-h-screen flex flex-col min-w-0 lg:pl-[250px]">
        <MunicipalHeader onOpenSidebar={() => setMobileOpen(true)} />
        <main className="flex-1 min-w-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
            <MunicipalHeroBanner />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
