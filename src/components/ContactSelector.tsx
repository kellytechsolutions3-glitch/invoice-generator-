import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Search, Loader2, X, Check } from 'lucide-react';
import { GoogleContact } from '../types';

interface ContactSelectorProps {
  accessToken: string | null;
  onSelect: (contact: GoogleContact) => void;
}

export default function ContactSelector({ accessToken, onSelect }: ContactSelectorProps) {
  const [contacts, setContacts] = useState<GoogleContact[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchContacts = async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses&pageSize=100',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch your Google Contacts. Please ensure permissions are granted.');
      }

      const data = await response.json();
      
      const mappedContacts: GoogleContact[] = (data.connections || [])
        .map((connection: any) => {
          const name = connection.names?.[0]?.displayName || 'Unnamed';
          const email = connection.emailAddresses?.[0]?.value || '';
          return { name, email };
        })
        .filter((c: GoogleContact) => c.email !== ''); // Only keep contacts with emails

      setContacts(mappedContacts);
    } catch (err: any) {
      console.error('Failed to load Google Contacts:', err);
      setError(err.message || 'Error loading Google Contacts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && contacts.length === 0 && accessToken) {
      fetchContacts();
    }
  }, [isOpen, accessToken]);

  const filteredContacts = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div id="contact-selector-container" className="relative">
      <button
        id="toggle-contacts-btn"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={!accessToken}
        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
          !accessToken
            ? 'bg-[#0A0A0B] text-slate-600 border-slate-800/80 cursor-not-allowed'
            : 'bg-indigo-950/40 hover:bg-indigo-900/40 text-indigo-400 border-indigo-500/20'
        }`}
      >
        <Users className="w-3.5 h-3.5" />
        <span>Import from Google Contacts</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setIsOpen(false)} 
            />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute left-0 mt-2 w-80 bg-[#0F0F11] rounded-2xl border border-slate-800 shadow-2xl z-50 overflow-hidden"
            >
              <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-[#0A0A0B]">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Google Contacts</span>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 border-b border-slate-800">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search contacts..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-1.5 bg-slate-900/40 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-600 outline-none focus:border-indigo-500 focus:bg-slate-900/80 transition"
                  />
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center py-8 gap-2 text-slate-500 text-xs">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    <span>Loading your contacts...</span>
                  </div>
                ) : error ? (
                  <div className="p-4 text-xs text-center text-red-400 font-medium">
                    {error}
                  </div>
                ) : filteredContacts.length === 0 ? (
                  <div className="p-6 text-xs text-center text-slate-500">
                    No contacts found with emails.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/50">
                    {filteredContacts.map((contact, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          onSelect(contact);
                          setIsOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-indigo-950/20 flex items-center justify-between transition group cursor-pointer"
                      >
                        <div className="min-w-0 pr-4">
                          <p className="text-xs font-semibold text-slate-300 group-hover:text-indigo-400 truncate">
                            {contact.name}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {contact.email}
                          </p>
                        </div>
                        <span className="text-[10px] text-indigo-400 font-semibold opacity-0 group-hover:opacity-100 transition flex items-center gap-0.5 shrink-0">
                          <Check className="w-3 h-3" /> Select
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
