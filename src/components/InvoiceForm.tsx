import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Trash2, Download, Send, FileText, 
  HelpCircle, CheckCircle, AlertCircle, Loader2, Save, Cloud, Check
} from 'lucide-react';
import { Invoice, InvoiceItem, GoogleContact } from '../types';
import { generateInvoicePDF } from '../utils/pdfGenerator';
import ContactSelector from './ContactSelector';

interface InvoiceFormProps {
  initialData: Partial<Invoice> | null;
  onSave: (invoice: Omit<Invoice, 'id'>) => Promise<string | undefined>;
  onUpdate: (id: string, invoice: Partial<Invoice>) => Promise<void>;
  accessToken: string | null;
}

export default function InvoiceForm({ initialData, onSave, onUpdate, accessToken }: InvoiceFormProps) {
  const [businessName, setBusinessName] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('INV-0');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [storyText, setStoryText] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([
    { description: '', quantity: 0, unitPrice: 0, total: 0 }
  ]);
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<'draft' | 'sent' | 'paid' | 'cancelled'>('draft');

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync with initialData (when filled by StoryParser or when clicking history)
  useEffect(() => {
    if (initialData) {
      if (initialData.invoiceNumber) setInvoiceNumber(initialData.invoiceNumber);
      if (initialData.clientName) setClientName(initialData.clientName);
      if (initialData.clientEmail) setClientEmail(initialData.clientEmail);
      if (initialData.story) setStoryText(initialData.story);
      if (initialData.items) setItems(initialData.items);
      if (initialData.dueDate) setDueDate(initialData.dueDate);
      if (initialData.status) setStatus(initialData.status);
    }
  }, [initialData]);

  // Recalculate row totals and total invoice amount
  const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
    const updatedItems = [...items];
    const item = updatedItems[index];

    if (field === 'description') {
      item.description = value;
    } else {
      const numValue = Math.max(0, Number(value) || 0);
      if (field === 'quantity') item.quantity = numValue;
      if (field === 'unitPrice') item.unitPrice = numValue;
      item.total = item.quantity * item.unitPrice;
    }

    setItems(updatedItems);
  };

  const addItemRow = () => {
    setItems([...items, { description: '', quantity: 0, unitPrice: 0, total: 0 }]);
  };

  const removeItemRow = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const totalAmount = items.reduce((sum, item) => sum + item.total, 0);

  // Helper for safe Base64 URL Encoding
  const base64UrlEncode = (str: string) => {
    // Correct base64 encoding for Unicode characters
    const b64 = btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) => {
      return String.fromCharCode(parseInt(p1, 16));
    }));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };

  // 1. Export PDF
  const handleExportPDF = () => {
    try {
      const invoiceObj: Invoice = {
        userId: 'temp',
        invoiceNumber,
        clientName: clientName || 'Client Name',
        clientEmail: clientEmail || 'client@email.com',
        story: storyText,
        items,
        totalAmount,
        currency: 'ZAR',
        status,
        dueDate,
      };
      const doc = generateInvoicePDF(invoiceObj, businessName);
      doc.save(`Invoice_${invoiceNumber}.pdf`);
      showSuccess('PDF Invoice downloaded successfully.');
    } catch (err: any) {
      showError('Failed to export PDF.');
    }
  };

  // 2. Upload PDF to Google Drive
  const handleUploadToDrive = async () => {
    if (!accessToken) {
      showError('Please sign in with Google to use Drive.');
      return;
    }

    const confirmed = window.confirm(
      `Do you want to save a PDF copy of Invoice ${invoiceNumber} to your Google Drive? This will create 'Invoice_${invoiceNumber}.pdf' with your permission.`
    );
    if (!confirmed) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const invoiceObj: Invoice = {
        userId: 'temp',
        invoiceNumber,
        clientName: clientName || 'Client Name',
        clientEmail: clientEmail || 'client@email.com',
        story: storyText,
        items,
        totalAmount,
        currency: 'ZAR',
        status,
        dueDate,
      };
      
      const doc = generateInvoicePDF(invoiceObj, businessName);
      const pdfBinary = doc.output();
      
      // Construct a Multipart Request Body to upload Binary Blob + Metadata
      const metadata = {
        name: `Invoice_${invoiceNumber}.pdf`,
        mimeType: 'application/pdf',
      };
      
      const boundary = 'zar_invoice_boundary_drive';
      const delimiter = `\r\n--${boundary}\r\n`;
      const close_delim = `\r\n--${boundary}--`;

      const multipartRequestBody =
        delimiter +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify(metadata) +
        delimiter +
        'Content-Type: application/pdf\r\n' +
        'Content-Transfer-Encoding: base64\r\n\r\n' +
        btoa(pdfBinary) +
        close_delim;

      const response = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: multipartRequestBody,
        }
      );

      if (!response.ok) {
        throw new Error('Drive API returned an error.');
      }

      showSuccess(`Saved 'Invoice_${invoiceNumber}.pdf' to your Google Drive successfully!`);
    } catch (err: any) {
      console.error(err);
      showError('Failed to save file to Google Drive.');
    } finally {
      setLoading(false);
    }
  };

  // 3. Send Email via Gmail
  const handleSendEmail = async () => {
    if (!accessToken) {
      showError('Please sign in with Google to send emails.');
      return;
    }
    if (!clientEmail) {
      showError('Please enter a valid client email address.');
      return;
    }

    const confirmed = window.confirm(
      `Send Invoice ${invoiceNumber} to ${clientName} (${clientEmail})? This will send an itemized HTML email containing the South African Rand rates and an attached PDF copy via your Gmail account with your permission.`
    );
    if (!confirmed) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const invoiceObj: Invoice = {
        userId: 'temp',
        invoiceNumber,
        clientName: clientName || 'Client Name',
        clientEmail: clientEmail || 'client@email.com',
        story: storyText,
        items,
        totalAmount,
        currency: 'ZAR',
        status,
        dueDate,
      };

      const doc = generateInvoicePDF(invoiceObj, businessName);
      const pdfBinary = doc.output();
      const pdfBase64 = btoa(pdfBinary);

      const emailBoundary = 'zar_email_boundary';
      
      const mailParts = [
        `To: ${clientEmail}`,
        `Subject: Tax Invoice ${invoiceNumber} from ${businessName}`,
        'MIME-Version: 1.0',
        `Content-Type: multipart/mixed; boundary="${emailBoundary}"`,
        '',
        `--${emailBoundary}`,
        'Content-Type: text/html; charset="UTF-8"',
        'Content-Transfer-Encoding: 7bit',
        '',
        `<div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; color: #334155; line-height: 1.6; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Tax Invoice ${invoiceNumber}</h2>
          <p>Dear <strong>${clientName}</strong>,</p>
          <p>Please find attached our tax invoice for services rendered, billed in South African Rands (ZAR).</p>
          
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
            <thead>
              <tr style="background-color: #f8fafc; text-align: left;">
                <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #475569;">Service / Description</th>
                <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #475569; text-align: center;">Qty</th>
                <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #475569; text-align: right;">Rate</th>
                <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #475569; text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${items.map(item => `
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${item.description || 'Service Rendered'}</td>
                  <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: center;">${item.quantity}</td>
                  <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right;">R ${item.unitPrice.toFixed(2)}</td>
                  <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">R ${item.total.toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div style="text-align: right; margin-top: 20px;">
            <p style="font-size: 16px; font-weight: bold; color: #1e293b;">Total Amount Due: <span style="font-size: 20px; color: #d97706;">R ${totalAmount.toFixed(2)}</span></p>
            ${dueDate ? `<p style="font-size: 12px; color: #64748b;">Due Date: ${dueDate}</p>` : ''}
          </div>

          <p style="margin-top: 30px; font-size: 13px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 15px;">
            Thank you for your business. Please refer to the attached PDF invoice for tax details and standard notes.
          </p>
          <p style="font-size: 13px; font-weight: bold; color: #1e293b; margin: 0;">${businessName}</p>
        </div>`,
        '',
        `--${emailBoundary}`,
        `Content-Type: application/pdf; name="Invoice_${invoiceNumber}.pdf"`,
        'Content-Transfer-Encoding: base64',
        `Content-Disposition: attachment; filename="Invoice_${invoiceNumber}.pdf"`,
        '',
        pdfBase64,
        `--${emailBoundary}--`
      ];

      const emailMime = mailParts.join('\r\n');
      const encodedMessage = base64UrlEncode(emailMime);

      const response = await fetch(
        'https://www.googleapis.com/gmail/v1/users/me/messages/send',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ raw: encodedMessage }),
        }
      );

      if (!response.ok) {
        throw new Error('Gmail API returned an error.');
      }

      setStatus('sent');
      showSuccess(`Invoice email sent successfully to ${clientEmail}!`);
    } catch (err: any) {
      console.error(err);
      showError('Failed to send invoice email via Gmail.');
    } finally {
      setLoading(false);
    }
  };

  // 4. Save Invoice to Firestore
  const handleSaveToDb = async () => {
    if (!clientName || !clientEmail) {
      showError('Client name and email are required to save.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const invoiceObj: Omit<Invoice, 'id'> = {
        userId: 'temp', // will be replaced in App.tsx
        invoiceNumber,
        clientName,
        clientEmail,
        story: storyText,
        items,
        totalAmount,
        currency: 'ZAR',
        status,
        dueDate,
      };

      if (initialData?.id) {
        await onUpdate(initialData.id, invoiceObj);
        showSuccess(`Invoice ${invoiceNumber} updated successfully in database!`);
      } else {
        const docId = await onSave(invoiceObj);
        if (docId) {
          showSuccess(`Invoice ${invoiceNumber} saved successfully to database!`);
        }
      }
    } catch (err: any) {
      console.error(err);
      showError('Failed to save invoice to the database.');
    } finally {
      setLoading(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 5000);
  };

  return (
    <div id="invoice-form-panel" className="bg-[#0F0F11] rounded-2xl border border-slate-800 p-6 shadow-md space-y-6">
      
      {/* Messages */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-3.5 bg-emerald-950/20 text-emerald-400 border border-emerald-900/40 text-xs font-semibold rounded-xl flex items-center gap-2"
          >
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-3.5 bg-red-950/20 text-red-400 border border-red-900/40 text-xs font-semibold rounded-xl flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-serif text-white tracking-wide">Invoice Details</h2>
          <p className="text-xs text-slate-400">Edit elements or fill the blanks. Billed in South African Rands (ZAR).</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 font-mono uppercase tracking-wider">Status:</span>
          <select
            id="status-select"
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
            className="text-xs font-bold bg-[#0A0A0B] border border-slate-800 text-slate-200 px-3 py-1.5 rounded-lg outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          >
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Grid Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-wider font-mono">Business Name (Provider)</label>
          <input
            id="business-name-input"
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Your Business / Full Name"
            className="w-full p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-slate-200 placeholder-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-wider font-mono">Invoice Number</label>
          <input
            id="invoice-number-input"
            type="text"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            placeholder="INV-1001"
            className="w-full p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-slate-200 placeholder-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition font-mono"
          />
        </div>

        <div className="md:col-span-2 space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Client Details</label>
            <ContactSelector 
              accessToken={accessToken} 
              onSelect={(contact) => {
                setClientName(contact.name);
                setClientEmail(contact.email);
                showSuccess(`Imported contact '${contact.name}' successfully!`);
              }}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              id="client-name-input"
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Client Name (e.g. Sipho Sithole)"
              className="w-full p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-slate-200 placeholder-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
            />
            <input
              id="client-email-input"
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="Client Email (e.g. sipho@sithole.co.za)"
              className="w-full p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-slate-200 placeholder-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-wider font-mono">Payment Due Date</label>
          <input
            id="due-date-input"
            type="text"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            placeholder="e.g., 2026-07-22 (14 Days)"
            className="w-full p-3 rounded-xl bg-slate-900/50 border border-slate-800 text-slate-200 placeholder-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
          />
        </div>
      </div>

      {/* Itemized Services Rendered */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Services & Rates (ZAR)</h3>
          <button
            id="add-item-row-btn"
            type="button"
            onClick={addItemRow}
            className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Row
          </button>
        </div>

        <div className="border border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-800 bg-[#0A0A0B]/30">
          <div className="bg-[#0A0A0B]/60 p-3 grid grid-cols-12 gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-wider hidden sm:grid border-b border-slate-800/80">
            <div className="col-span-6">Service Rendered Description</div>
            <div className="col-span-2 text-center">Qty / Hrs</div>
            <div className="col-span-2 text-right">Unit Rate (R)</div>
            <div className="col-span-2 text-right">Total (R)</div>
          </div>

          <div className="divide-y divide-slate-800">
            {items.map((item, idx) => (
              <div key={idx} className="p-3 grid grid-cols-12 gap-2 items-center">
                <div className="col-span-12 sm:col-span-6">
                  <span className="sm:hidden text-[10px] font-bold text-slate-500 block mb-1">Description</span>
                  <input
                    id={`item-desc-${idx}`}
                    type="text"
                    value={item.description}
                    onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                    placeholder="e.g. Fixed Geyser Water Valves"
                    className="w-full p-2 bg-slate-900/40 border border-slate-800 text-slate-200 rounded-lg text-xs outline-none focus:border-indigo-500 focus:bg-slate-900/80 transition"
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <span className="sm:hidden text-[10px] font-bold text-slate-500 block mb-1">Qty</span>
                  <input
                    id={`item-qty-${idx}`}
                    type="number"
                    value={item.quantity}
                    onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                    placeholder="1"
                    className="w-full p-2 bg-slate-900/40 border border-slate-800 text-slate-200 rounded-lg text-xs outline-none text-center focus:border-indigo-500 focus:bg-slate-900/80 transition"
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <span className="sm:hidden text-[10px] font-bold text-slate-500 block mb-1">Rate (R)</span>
                  <input
                    id={`item-rate-${idx}`}
                    type="number"
                    value={item.unitPrice}
                    onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                    placeholder="0"
                    className="w-full p-2 bg-slate-900/40 border border-slate-800 text-slate-200 rounded-lg text-xs outline-none text-right focus:border-indigo-500 focus:bg-slate-900/80 transition"
                  />
                </div>
                <div className="col-span-4 sm:col-span-2 flex items-center justify-between gap-1">
                  <div className="w-full">
                    <span className="sm:hidden text-[10px] font-bold text-slate-500 block mb-1">Total (R)</span>
                    <p className="text-xs font-semibold text-slate-300 text-right pr-2 font-mono">
                      R {item.total.toFixed(2)}
                    </p>
                  </div>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      className="text-slate-500 hover:text-red-400 p-1.5 hover:bg-red-950/20 rounded-lg transition shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Totals Section */}
      <div className="bg-[#0A0A0B] rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-800">
        <div>
          <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider font-mono block">Summary Amount Due</span>
          <div className="flex items-baseline gap-1 text-white">
            <span className="text-sm font-bold text-slate-400 font-sans">R</span>
            <span className="text-2xl font-bold font-serif">{totalAmount.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            <span className="text-xs text-slate-500 font-semibold ml-1 font-mono">ZAR</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {/* Save to Firestore */}
          <button
            id="save-invoice-btn"
            type="button"
            onClick={handleSaveToDb}
            disabled={loading}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-md shadow-indigo-950/30 cursor-pointer"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{initialData?.id ? 'Update Database' : 'Save Invoice'}</span>
          </button>

          {/* Export PDF locally */}
          <button
            id="export-pdf-btn"
            type="button"
            onClick={handleExportPDF}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 bg-[#0F0F11]/60 hover:bg-slate-900 text-slate-300 border border-slate-800 font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>

          {/* Upload to Google Drive */}
          <button
            id="upload-drive-btn"
            type="button"
            onClick={handleUploadToDrive}
            disabled={!accessToken || loading}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm cursor-pointer ${
              !accessToken 
                ? 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                : 'bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-400 border border-emerald-500/20'
            }`}
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cloud className="w-3.5 h-3.5" />}
            <span>Save to Drive</span>
          </button>

          {/* Send via Gmail */}
          <button
            id="send-email-btn"
            type="button"
            onClick={handleSendEmail}
            disabled={!accessToken || loading}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-sm cursor-pointer ${
              !accessToken 
                ? 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                : 'bg-violet-600 hover:bg-violet-500 text-white'
            }`}
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Send Email</span>
          </button>
        </div>
      </div>
    </div>
  );
}
