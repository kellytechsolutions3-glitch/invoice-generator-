import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, LogOut, Loader2, Sparkles, Plus, 
  HelpCircle, MessageSquare, History, LogIn, ChevronRight, Briefcase, AlertCircle
} from 'lucide-react';
import { 
  initAuth, googleSignIn, anonymousSignIn, logout, testConnection, 
  fetchInvoices, saveInvoice, updateInvoiceInDb, deleteInvoiceFromDb, auth
} from './firebase';
import { Invoice } from './types';
import StoryParser from './components/StoryParser';
import InvoiceForm from './components/InvoiceForm';
import InvoiceHistory from './components/InvoiceHistory';
import InvoiceBuddyChat from './components/InvoiceBuddyChat';
import { User } from 'firebase/auth';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [activeFormInvoice, setActiveFormInvoice] = useState<Partial<Invoice> | null>(null);
  const [activeTab, setActiveTab] = useState<'create' | 'chats'>('create');

  // Listen to Auth state at boot
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAccessToken(token);
        setNeedsAuth(false);
        testConnection();
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch invoices once user is authenticated
  useEffect(() => {
    if (user) {
      loadInvoices();
    } else {
      setInvoices([]);
    }
  }, [user]);

  const loadInvoices = async () => {
    if (!user) return;
    setLoadingInvoices(true);
    try {
      const data = await fetchInvoices(user.uid);
      setInvoices(data);
    } catch (err) {
      console.error('Failed to load invoices:', err);
    } finally {
      setLoadingInvoices(false);
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setAccessToken(result.accessToken);
        setNeedsAuth(false);
        testConnection();
      }
    } catch (err: any) {
      console.error('Login failed:', err);
      if (err?.code === 'auth/popup-closed-by-user' || String(err).includes('popup-closed-by-user')) {
        setLoginError('The sign-in popup was closed before completing. Please ensure popups and third-party cookies are allowed for this site and try again.');
      } else {
        setLoginError(err?.message || String(err));
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSandboxLogin = async () => {
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const result = await anonymousSignIn();
      if (result) {
        setUser(result.user);
        setAccessToken(null);
        setNeedsAuth(false);
        testConnection();
      }
    } catch (err: any) {
      console.error('Sandbox login failed:', err);
      setLoginError(err?.message || String(err));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogoutClick = async () => {
    try {
      await logout();
      setUser(null);
      setAccessToken(null);
      setNeedsAuth(true);
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  const handleSave = async (invoiceObj: Omit<Invoice, 'id'>) => {
    if (!user) return;
    try {
      const completeObj = {
        ...invoiceObj,
        userId: user.uid,
      };
      const docId = await saveInvoice(completeObj);
      loadInvoices(); // refresh history
      return docId;
    } catch (err) {
      console.error('Save failed:', err);
      throw err;
    }
  };

  const handleUpdate = async (id: string, invoiceObj: Partial<Invoice>) => {
    try {
      await updateInvoiceInDb(id, invoiceObj);
      loadInvoices(); // refresh history
    } catch (err) {
      console.error('Update failed:', err);
      throw err;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteInvoiceFromDb(id);
      loadInvoices(); // refresh history
      if (activeFormInvoice?.id === id) {
        setActiveFormInvoice(null); // Clear form if active is deleted
      }
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const handleSelectHistoryInvoice = (invoice: Invoice) => {
    setActiveFormInvoice(invoice);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateNew = () => {
    setActiveFormInvoice({
      invoiceNumber: 'INV-0',
      clientName: '',
      clientEmail: '',
      story: '',
      items: [{ description: '', quantity: 0, unitPrice: 0, total: 0 }],
      totalAmount: 0,
      status: 'draft',
      dueDate: '',
    });
  };

  // If loading auth state initially
  const isAuthChecking = !user && !needsAuth && !isLoggingIn;

  if (needsAuth || isLoggingIn || isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] text-slate-300 flex flex-col justify-between overflow-hidden relative">
        {/* Background Grid Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

        {/* Header */}
        <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-2xl text-white shadow-md">
              <Briefcase className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <span className="font-serif tracking-widest text-lg text-white block uppercase">Vanguard</span>
              <span className="text-[9px] text-slate-500 tracking-[0.25em] block uppercase -mt-0.5">INVOICE ENGINE</span>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main className="flex-1 flex items-center justify-center px-6 py-12 z-10">
          <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            
            {/* Info Column */}
            <div className="space-y-6 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-950/30 rounded-full border border-indigo-500/20">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-bold text-indigo-300 tracking-wide">South African Business Toolkit</span>
              </div>
              
              <h1 className="font-serif text-3xl sm:text-4xl text-white leading-tight tracking-tight">
                Create Invoices <br className="hidden sm:inline" />
                Simply by <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">Telling Your Story.</span>
              </h1>

              <p className="text-sm text-slate-400 leading-relaxed max-w-md mx-auto md:mx-0">
                Type or speak the details of your service, and Gemini AI will structure the itemized invoice in South African Rands (ZAR). Connect with Google Contacts, Gmail and Drive to invoice and send instantly.
              </p>

                          <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-4">
                {/* Official Sign-In with Google button layout */}
                <button 
                  id="google-signin-button"
                  onClick={handleLogin}
                  disabled={isLoggingIn || isAuthChecking}
                  className="gsi-material-button cursor-pointer select-none active:scale-95 transition"
                >
                  <div className="gsi-material-button-state"></div>
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                        <path fill="none" d="M0 0h48v48H0z"></path>
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents text-slate-800">
                      {isLoggingIn ? 'Signing in with Google...' : 'Sign in with Google'}
                    </span>
                  </div>
                </button>

                <button
                  id="sandbox-signin-button"
                  onClick={handleSandboxLogin}
                  disabled={isLoggingIn || isAuthChecking}
                  className="w-full sm:w-auto h-[40px] px-5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer shadow-sm"
                >
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span>Sandbox Demo Mode</span>
                </button>
              </div>

              {loginError && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-red-950/20 border border-red-900/40 rounded-2xl text-red-400 text-xs flex items-start gap-3 max-w-md mx-auto md:mx-0 text-left"
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
                  <div className="space-y-1">
                    <p className="font-bold text-red-300">Sign-In Info & Resolution</p>
                    <p className="text-slate-400 leading-relaxed font-sans">{loginError}</p>
                    <div className="pt-2 border-t border-red-900/20 mt-2 space-y-1.5 text-[11px] text-slate-400 font-sans">
                      <p className="font-semibold text-slate-300">💡 Testing Google Sign-In?</p>
                      <p>Because this application is in development, Google blocks access until your email is added as a <strong>Test User</strong> under the <em>OAuth consent screen</em> tab in your Google Cloud Console.</p>
                      <p className="mt-1 font-semibold text-indigo-400">⚡ Want to bypass this?</p>
                      <p>Click the <strong>Sandbox Demo Mode</strong> button above to instantly access all features (including real-time database saving and PDF downloads) without any Google configuration!</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Visual Panel Column */}
            <div className="bg-[#0F0F11] rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4 max-w-sm mx-auto">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-950/40 text-indigo-400 rounded-lg border border-indigo-500/10">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Interactive Preview</span>
              </div>
              <div className="space-y-3">
                <div className="p-3 bg-slate-900/40 border border-slate-800/80 rounded-xl space-y-1">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Input Narrative</p>
                  <p className="text-xs text-slate-400 italic">"I repaired a faulty sink at Sipho's house in Rosebank. Billed 3 hours at R350/hr..."</p>
                </div>
                <div className="p-3 border border-indigo-500/20 bg-indigo-900/10 rounded-xl space-y-1.5">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Extracted Line Items</p>
                  <div className="flex justify-between items-center text-xs text-slate-300">
                    <span>Plumbing repairs (3 hrs)</span>
                    <span className="font-bold text-white">R 1,050.00</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </main>

        {/* Footer */}
        <footer className="w-full text-center py-6 text-[11px] text-slate-600 border-t border-slate-900 z-10">
          ZAR Invoice Generator. Synchronized securely with Firebase Auth & Cloud Firestore.
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-slate-300 flex flex-col justify-between overflow-hidden relative font-sans">
      
      {/* Background grid */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

      {/* Main App Bar */}
      <header className="bg-[#0A0A0B] border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-2xl text-white shadow-sm">
              <Briefcase className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h1 className="font-serif tracking-widest text-lg text-white uppercase leading-none">Vanguard</h1>
              <p className="text-[9px] text-slate-500 tracking-[0.25em] mt-1.5 uppercase leading-none font-semibold flex items-center gap-1">
                <span>Logged in as:</span>
                <span className="text-slate-300">{user?.email}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Nav Tabs */}
            <div className="bg-slate-900/80 border border-slate-800 p-1 rounded-xl flex">
              <button
                id="tab-create-btn"
                onClick={() => setActiveTab('create')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === 'create'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Invoice Builder
              </button>
              <button
                id="tab-chats-btn"
                onClick={() => setActiveTab('chats')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === 'chats'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Invoicing Buddy
              </button>
            </div>

            {/* Logout */}
            <button
              id="logout-button"
              onClick={handleLogoutClick}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 bg-slate-900/40 hover:bg-red-950/20 border border-slate-800 hover:border-red-900/40 px-3.5 py-2 rounded-xl transition font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 z-10">
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Workspace Column (2 Cols wide on desktop) */}
          <div className="lg:col-span-2 space-y-6">
            
            {activeTab === 'create' ? (
              <>
                {/* 1. Parser Panel */}
                <StoryParser onParsed={(data) => setActiveFormInvoice(data)} />

                {/* Create New Blank Invoice Header */}
                <div className="flex items-center justify-between bg-[#0F0F11] border border-slate-800 rounded-2xl p-5 shadow-md">
                  <div>
                    <h3 className="text-sm font-serif text-white tracking-wide">Need a fresh invoice?</h3>
                    <p className="text-xs text-slate-500">Clear previous draft values and start empty.</p>
                  </div>
                  <button
                    id="create-new-blank-btn"
                    onClick={handleCreateNew}
                    className="flex items-center gap-1.5 bg-indigo-950/30 hover:bg-indigo-900/40 text-indigo-400 border border-indigo-500/20 hover:border-indigo-500/40 text-xs font-bold px-4 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Blank Invoice</span>
                  </button>
                </div>

                {/* 2. Main Builder Form */}
                <InvoiceForm 
                  initialData={activeFormInvoice} 
                  onSave={handleSave}
                  onUpdate={handleUpdate}
                  accessToken={accessToken}
                />
              </>
            ) : (
              <InvoiceBuddyChat />
            )}

          </div>

          {/* Sidebar Column (1 Col wide on desktop) */}
          <div className="space-y-6">
            
            {/* Past Saved Invoices list */}
            <InvoiceHistory 
              invoices={invoices}
              onSelect={handleSelectHistoryInvoice}
              onDelete={handleDelete}
              loading={loadingInvoices}
              onRefresh={loadInvoices}
            />

            {/* Quick Informational Guide */}
            <div className="bg-[#0F0F11] border border-slate-800 rounded-3xl p-6 text-slate-300 space-y-4 shadow-lg">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-950/40 border border-indigo-500/20 rounded-lg text-indigo-400">
                  <FileText className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Quick ZAR Tax Tip</h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                In South Africa, standard tax invoices require specific contents. To be fully compliant, ensure your invoices state <strong>"TAX INVOICE"</strong> prominently, have your business name, the client's email, a unique serial invoice number, and clear pricing in South African Rands (ZAR).
              </p>
              <div className="border-t border-slate-800/80 pt-4 flex justify-between items-center text-[11px] text-slate-500">
                <span>Need SARS advice?</span>
                <button 
                  onClick={() => setActiveTab('chats')} 
                  className="text-indigo-400 hover:text-indigo-300 hover:underline font-bold"
                >
                  Ask Buddy &rarr;
                </button>
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* Footer */}
      <footer className="w-full text-center py-6 text-slate-600 text-xs border-t border-slate-900 mt-12 bg-[#0A0A0B]">
        ZAR Invoice Generator &copy; 2026. All Rights Reserved.
      </footer>
    </div>
  );
}
