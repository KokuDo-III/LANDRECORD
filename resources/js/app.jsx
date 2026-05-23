// @refresh reset
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
if (import.meta.hot) import.meta.hot.decline();

// Import all to attach to window
import './icon.jsx';
import './shared.jsx';
import './screens/Login.jsx';
import './screens/PublicSearch.jsx';
import './screens/CitizenDashboard.jsx';
import './screens/PropertyList.jsx';
import './screens/PropertyDetail.jsx';
import './screens/MutationForm.jsx';
import './screens/CitizenDocuments.jsx';
import './screens/CitizenReceipts.jsx';
import './screens/CitizenDisputes.jsx';
import './screens/CitizenPayTaxes.jsx';
import './screens/CitizenMarketplace.jsx';
import './screens/CitizenMutationTracker.jsx';
import './screens/OfficerDashboard.jsx';
import './screens/OfficerMutationQueue.jsx';
import './screens/OfficerDisputes.jsx';
import './screens/OfficerFraudMonitor.jsx';
import './screens/OfficerDocumentReview.jsx';
import './screens/OfficerFieldVisits.jsx';
import './screens/OfficerPropertyRegistrations.jsx';
import './screens/AdminAnalytics.jsx';
import './screens/AdminAuction.jsx';
import './screens/AdminDashboard.jsx';
import './screens/AdminProperties.jsx';
import './screens/AdminZones.jsx';
import './screens/AdminUsers.jsx';
import './screens/AdminTaxEngine.jsx';
import './screens/AdminAuditLog.jsx';
import './screens/AdminSettings.jsx';
import './screens/AdminEscalations.jsx';

import '../css/app.css';

const FLAGS_KEY = 'tl_flags';

function getCachedFlags() {
  try { return JSON.parse(localStorage.getItem(FLAGS_KEY)); } catch { return null; }
}

function cacheFlags(f) {
  try { localStorage.setItem(FLAGS_KEY, JSON.stringify(f)); } catch {}
}

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(e) { return { error: e }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 40, fontFamily: 'Inter,sans-serif', color: '#0e1812', background: '#f4f1e6', minHeight: '100vh' }}>
          <h2 style={{ fontSize: 22, fontWeight: 600 }}>Something went wrong</h2>
          <p style={{ color: '#5a665b', marginTop: 8 }}>{this.state.error.message}</p>
          <button onClick={() => window.location.reload()}
            style={{ marginTop: 20, padding: '10px 20px', background: '#0e1812', color: '#fbf9f0', border: 'none', borderRadius: 999, cursor: 'pointer', fontSize: 14 }}>
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function MaintenanceScreen() {
  return (
    <div className="flex flex-col items-center justify-center w-screen h-screen gap-6" style={{background:'var(--bg)'}}>
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{background:'var(--amber-soft)'}}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#c97a14" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      </div>
      <div className="text-center">
        <h1 className="display text-[32px] text-ink-900 leading-tight">Under maintenance</h1>
        <p className="text-[14px] text-ink-500 mt-2 max-w-sm leading-relaxed">
          TerraLedger is temporarily unavailable for scheduled maintenance. Please check back shortly.
        </p>
      </div>
      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12.5px] font-medium"
           style={{background:'var(--amber-soft)', color:'#a85a0c'}}>
        <span className="w-2 h-2 rounded-full animate-pulse" style={{background:'#c97a14'}}/>
        Estimated downtime: 30 minutes
      </div>
    </div>
  );
}

function ModuleDisabledScreen({ label, portal, dashboardPath }) {
  const navigate = useNavigate();
  const portalLabel = portal === 'officer' ? 'Officer' : portal === 'admin' ? 'Admin' : 'Citizen';
  return (
    <div className="flex flex-col items-center justify-center w-screen h-screen gap-5" style={{background:'var(--bg)'}}>
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#8a8f82" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
        </svg>
      </div>
      <div className="text-center">
        <div className="text-[17px] font-semibold text-ink-900">{label || 'Module'} is disabled</div>
        <div className="text-[13.5px] text-ink-400 mt-1.5 max-w-xs leading-relaxed">
          This feature has been turned off by an administrator and is currently unavailable.
        </div>
      </div>
      <div className="flex gap-2.5 mt-1">
        <button onClick={() => navigate(-1)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] font-medium text-ink-700 hover:text-ink-900 transition-colors"
                style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>
          Go back
        </button>
        <button onClick={() => navigate(dashboardPath || '/')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] font-medium"
                style={{background:'var(--ink)', color:'#fbf9f0'}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          {portalLabel} dashboard
        </button>
      </div>
    </div>
  );
}

// Flags are loaded BEFORE any route is rendered.
// We use localStorage as a synchronous cache so flags are available instantly
// on every reload — no async gap where maintenance mode is bypassed.
function ProtectedRoute({ children, flagKey, flagLabel, portal, dashboardPath, flags, flagsReady }) {
  const token = localStorage.getItem('tl_token');
  if (!token) return <Navigate to="/login" replace />;

  // Wait for flags to be confirmed before rendering anything
  if (!flagsReady) {
    return (
      <div className="flex items-center justify-center w-screen h-screen" style={{background:'var(--bg)'}}>
        <div className="w-6 h-6 border-2 border-ink-200 border-t-ink-700 rounded-full animate-spin"/>
      </div>
    );
  }

  // Maintenance mode — block citizens and officers; admin portal always passes through
  if (flags.maintenance_mode && portal !== 'admin') return <MaintenanceScreen/>;

  // Feature flag gate
  if (flagKey && flags[flagKey] === false) {
    return (
      <ModuleDisabledScreen
        label={flagLabel}
        portal={portal}
        dashboardPath={dashboardPath}
      />
    );
  }

  return children;
}

function App() {
  // Always start ready — use cache if available, empty object otherwise.
  // Flags update silently in background; never block rendering.
  const [flags, setFlags]           = React.useState(() => getCachedFlags() || {});
  const [flagsReady, setFlagsReady] = React.useState(true);

  React.useEffect(() => {
    fetch('/api/platform/flags', { headers: { Accept: 'application/json' } })
      .then(r => r.json())
      .then(d => {
        cacheFlags(d);
        setFlags(d);
        setFlagsReady(true);
        window.dispatchEvent(new CustomEvent('tl:flags-updated', { detail: d }));
      })
      .catch(() => {
        // If fetch fails, use whatever cache we have — don't lock the app forever
        setFlagsReady(true);
      });
  }, []);

  // Keep App flags state in sync when admin saves settings mid-session
  React.useEffect(() => {
    const handler = (e) => setFlags(f => ({ ...f, ...e.detail }));
    window.addEventListener('tl:flags-updated', handler);
    return () => window.removeEventListener('tl:flags-updated', handler);
  }, []);

  const PR = ({ children, flagKey, flagLabel, portal, dashboardPath }) => (
    <ProtectedRoute
      flags={flags}
      flagsReady={flagsReady}
      flagKey={flagKey}
      flagLabel={flagLabel}
      portal={portal}
      dashboardPath={dashboardPath}
    >
      {children}
    </ProtectedRoute>
  );

  const {
    LoginScreen, PublicSearch,
    CitizenDashboard, PropertyList, PropertyDetail, MutationForm,
    CitizenDocuments, CitizenReceipts, CitizenDisputes, CitizenPayTaxes, CitizenMarketplace, CitizenMutationTracker,
    OfficerDashboard, OfficerMutationQueue, OfficerDisputes,
    OfficerFraudMonitor, OfficerDocumentReview, OfficerFieldVisits, OfficerPropertyRegistrations,
    AdminAnalytics, AdminAuction, AdminDashboard, AdminProperties, AdminZones,
    AdminUsers, AdminTaxEngine, AdminAuditLog, AdminSettings, AdminEscalations,
  } = window;

  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<ErrorBoundary><LoginScreen /></ErrorBoundary>} />
          <Route path="/search" element={<ErrorBoundary><PublicSearch /></ErrorBoundary>} />

          {/* Citizen */}
          <Route path="/citizen/dashboard"      element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><CitizenDashboard /></ErrorBoundary></PR>} />
          <Route path="/citizen/properties"     element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><PropertyList /></ErrorBoundary></PR>} />
          <Route path="/citizen/properties/:id" element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><PropertyDetail /></ErrorBoundary></PR>} />
          <Route path="/citizen/mutations/new"  element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><MutationForm /></ErrorBoundary></PR>} />
          <Route path="/citizen/mutations"      element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><CitizenMutationTracker /></ErrorBoundary></PR>} />
          <Route path="/citizen/taxes"          element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><CitizenPayTaxes /></ErrorBoundary></PR>} />
          <Route path="/citizen/marketplace"    element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><CitizenMarketplace /></ErrorBoundary></PR>} />
          <Route path="/citizen/documents"      element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><CitizenDocuments /></ErrorBoundary></PR>} />
          <Route path="/citizen/receipts"       element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><CitizenReceipts /></ErrorBoundary></PR>} />
          <Route path="/citizen/disputes"       element={<PR portal="citizen" dashboardPath="/citizen/dashboard"><ErrorBoundary><CitizenDisputes /></ErrorBoundary></PR>} />

          {/* Officer */}
          <Route path="/officer/dashboard"      element={<PR portal="officer" dashboardPath="/officer/dashboard"><ErrorBoundary><OfficerDashboard /></ErrorBoundary></PR>} />
          <Route path="/officer/mutations"      element={<PR portal="officer" dashboardPath="/officer/dashboard"><ErrorBoundary><OfficerMutationQueue /></ErrorBoundary></PR>} />
          <Route path="/officer/disputes"       element={<PR portal="officer" dashboardPath="/officer/dashboard"><ErrorBoundary><OfficerDisputes /></ErrorBoundary></PR>} />
          <Route path="/officer/fraud"          element={<PR portal="officer" dashboardPath="/officer/dashboard" flagKey="fraud_detection" flagLabel="Fraud detection"><ErrorBoundary><OfficerFraudMonitor /></ErrorBoundary></PR>} />
          <Route path="/officer/registrations"  element={<PR portal="officer" dashboardPath="/officer/dashboard"><ErrorBoundary><OfficerPropertyRegistrations /></ErrorBoundary></PR>} />
          <Route path="/officer/docs"           element={<PR portal="officer" dashboardPath="/officer/dashboard"><ErrorBoundary><OfficerDocumentReview /></ErrorBoundary></PR>} />
          <Route path="/officer/visits"         element={<PR portal="officer" dashboardPath="/officer/dashboard"><ErrorBoundary><OfficerFieldVisits /></ErrorBoundary></PR>} />

          {/* Admin */}
          <Route path="/admin/dashboard"        element={<PR portal="admin" dashboardPath="/admin/dashboard"><ErrorBoundary><AdminDashboard /></ErrorBoundary></PR>} />
          <Route path="/admin/analytics"        element={<PR portal="admin" dashboardPath="/admin/dashboard"><ErrorBoundary><AdminAnalytics /></ErrorBoundary></PR>} />
          <Route path="/admin/properties"       element={<PR portal="admin" dashboardPath="/admin/dashboard"><ErrorBoundary><AdminProperties /></ErrorBoundary></PR>} />
          <Route path="/admin/zones"            element={<PR portal="admin" dashboardPath="/admin/dashboard"><ErrorBoundary><AdminZones /></ErrorBoundary></PR>} />
          <Route path="/admin/users"            element={<PR portal="admin" dashboardPath="/admin/dashboard"><ErrorBoundary><AdminUsers /></ErrorBoundary></PR>} />
          <Route path="/admin/tax"              element={<PR portal="admin" dashboardPath="/admin/dashboard"><ErrorBoundary><AdminTaxEngine /></ErrorBoundary></PR>} />
          <Route path="/admin/auctions"         element={<PR portal="admin" dashboardPath="/admin/dashboard" flagKey="auction_module" flagLabel="Auction module"><ErrorBoundary><AdminAuction /></ErrorBoundary></PR>} />
          <Route path="/admin/audit"            element={<PR portal="admin" dashboardPath="/admin/dashboard"><ErrorBoundary><AdminAuditLog /></ErrorBoundary></PR>} />
          <Route path="/admin/escalations"      element={<PR portal="admin" dashboardPath="/admin/dashboard"><ErrorBoundary><AdminEscalations /></ErrorBoundary></PR>} />
          <Route path="/admin/settings"         element={<PR portal="admin" dashboardPath="/admin/dashboard"><ErrorBoundary><AdminSettings /></ErrorBoundary></PR>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

// Reuse existing root across HMR reloads to avoid DOM conflicts
const container = document.getElementById('root');
if (!window.__tlRoot__) {
  window.__tlRoot__ = ReactDOM.createRoot(container);
}
window.__tlRoot__.render(<App />);
