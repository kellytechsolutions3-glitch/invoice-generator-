import React from 'react';
import { motion } from 'motion/react';
import { FileText, Calendar, Mail, CheckCircle, RefreshCw, Trash2, Eye, Circle } from 'lucide-react';
import { Invoice } from '../types';

interface InvoiceHistoryProps {
  invoices: Invoice[];
  onSelect: (invoice: Invoice) => void;
  onDelete: (id: string) => Promise<void>;
  loading: boolean;
  onRefresh: () => void;
}

export default function InvoiceHistory({ invoices, onSelect, onDelete, loading, onRefresh }: InvoiceHistoryProps) {
  
  const getStatusColor = (status: Invoice['status']) => {
    switch (status) {
      case 'paid':
        return 'bg-emerald-950/20 text-emerald-400 border-emerald-900/40';
      case 'sent':
        return 'bg-indigo-950/20 text-indigo-400 border-indigo-900/40';
      case 'draft':
        return 'bg-slate-900 text-slate-400 border-slate-800';
      case 'cancelled':
        return 'bg-red-950/20 text-red-400 border-red-900/40';
      default:
        return 'bg-slate-900 text-slate-400 border-slate-800';
    }
  };

  const getStatusIcon = (status: Invoice['status']) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" />;
      case 'sent':
        return <Mail className="w-3 h-3 text-indigo-400 shrink-0" />;
      case 'draft':
        return <FileText className="w-3 h-3 text-slate-400 shrink-0" />;
      case 'cancelled':
        return <Circle className="w-3 h-3 text-red-400 shrink-0" />;
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string, invoiceNumber: string) => {
    e.stopPropagation();
    const confirmed = window.confirm(`Are you sure you want to delete Invoice ${invoiceNumber} from the database? This action cannot be undone.`);
    if (confirmed) {
      await onDelete(id);
    }
  };

  return (
    <div id="invoice-history-container" className="bg-[#0F0F11] rounded-2xl border border-slate-800 p-6 shadow-md space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-serif text-white tracking-wide">Saved Invoices</h2>
          <p className="text-xs text-slate-400">Track and manage past invoices synchronized with Firestore cloud.</p>
        </div>
        <button
          id="refresh-invoices-btn"
          onClick={onRefresh}
          disabled={loading}
          className="p-2 hover:bg-slate-800/60 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition cursor-pointer"
          title="Refresh database list"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && invoices.length === 0 ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
          <RefreshCw className="w-6 h-6 animate-spin text-indigo-400" />
          <span className="text-xs font-medium">Fetching invoices...</span>
        </div>
      ) : invoices.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-slate-800 rounded-xl space-y-2">
          <FileText className="w-8 h-8 text-slate-700 mx-auto" />
          <p className="text-sm font-semibold text-slate-300">No invoices saved yet</p>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">Create an invoice using the form or AI story parse, then save it to see your logs here.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
                <th className="pb-3 pr-2">Invoice No.</th>
                <th className="pb-3 pr-2">Client / Email</th>
                <th className="pb-3 pr-2">Issued</th>
                <th className="pb-3 pr-2">Amount Due</th>
                <th className="pb-3 pr-2 text-center">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {invoices.map((invoice) => (
                <tr
                  key={invoice.id}
                  id={`history-row-${invoice.invoiceNumber}`}
                  onClick={() => onSelect(invoice)}
                  className="hover:bg-slate-900/40 cursor-pointer transition group"
                >
                  <td className="py-3.5 pr-2 font-mono text-xs font-bold text-slate-300">
                    {invoice.invoiceNumber}
                  </td>
                  <td className="py-3.5 pr-2 min-w-0 max-w-[150px]">
                    <p className="text-xs font-semibold text-slate-300 truncate">{invoice.clientName}</p>
                    <p className="text-[10px] text-slate-500 truncate">{invoice.clientEmail}</p>
                  </td>
                  <td className="py-3.5 pr-2 text-[11px] text-slate-400 font-medium">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-600" />
                      {invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString('en-ZA') : 'N/A'}
                    </span>
                  </td>
                  <td className="py-3.5 pr-2 text-xs font-bold text-white font-mono">
                    R {invoice.totalAmount.toFixed(2)}
                  </td>
                  <td className="py-3.5 pr-2">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusColor(invoice.status)}`}>
                      {getStatusIcon(invoice.status)}
                      <span className="capitalize">{invoice.status}</span>
                    </span>
                  </td>
                  <td className="py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition">
                      <button
                        type="button"
                        className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-indigo-400 rounded-lg transition cursor-pointer"
                        title="Load into builder"
                        onClick={() => onSelect(invoice)}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        className="p-1.5 hover:bg-red-950/20 text-slate-500 hover:text-red-400 rounded-lg transition cursor-pointer"
                        title="Delete record"
                        onClick={(e) => handleDelete(e, invoice.id!, invoice.invoiceNumber)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
