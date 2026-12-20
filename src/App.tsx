import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AdminShell } from './components/admin/AdminShell.tsx';
import { CustomerApp } from './components/customer/CustomerApp.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { EASE_OUT_EXPO } from './components/MotionPrimitives.tsx';
import { OfflineIndicator } from './components/PWAControls.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { CatalogProvider } from './context/CatalogContext.tsx';
import { normalizeTableCode } from './utils/format.ts';

interface ParsedRoute {
  mode: 'customer' | 'admin';
  tableCode: string | null;
  trackingToken: string | null;
}

function parseLocation(): ParsedRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);

  if (path === '/admin' || path.startsWith('/admin/')) {
    return { mode: 'admin', tableCode: null, trackingToken: null };
  }

  let tableCode: string | null = null;
  const queryMeja = params.get('meja') || params.get('table');
  if (queryMeja) {
    tableCode = normalizeTableCode(queryMeja) || null;
  } else {
    const mejaMatch = path.match(/^\/meja\/([a-zA-Z0-9_-]+)$/);
    if (mejaMatch) {
      tableCode = normalizeTableCode(mejaMatch[1]) || null;
    }
  }

  let trackingToken: string | null = params.get('pesanan') || null;
  const trackMatch = path.match(/^\/pesanan\/([a-zA-Z0-9_-]+)$/);
  if (trackMatch) {
    trackingToken = trackMatch[1];
  }

  return { mode: 'customer', tableCode, trackingToken };
}

export default function App() {
  const [route, setRoute] = useState<ParsedRoute>(() => parseLocation());

  useEffect(() => {
    const onPopState = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((url: string) => {
    window.history.pushState({}, '', url);
    setRoute(parseLocation());
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <CatalogProvider>
            <AnimatePresence mode="wait">
              {route.mode === 'admin' ? (
                <motion.div
                  key="route-admin"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  className="min-h-screen w-full max-w-full overflow-x-clip"
                >
                  <AdminShell
                    onBackToSite={() => navigate('/')}
                    onTestTable={(tableNumber) =>
                      navigate(`/?meja=${encodeURIComponent(tableNumber)}`)
                    }
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="route-customer"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  className="min-h-screen w-full max-w-full overflow-x-clip"
                >
                  <CustomerApp
                    initialTableCode={route.tableCode}
                    initialTrackingToken={route.trackingToken}
                    onNavigateAdmin={() => navigate('/admin')}
                    onClearTableParam={() => navigate('/')}
                  />
                </motion.div>
              )}
            </AnimatePresence>
            <OfflineIndicator />
          </CatalogProvider>
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
