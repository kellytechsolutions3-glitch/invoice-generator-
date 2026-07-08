// Global Shared Types for the South African Invoice System (ZAR)

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id?: string;
  userId: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  story?: string;
  items: InvoiceItem[];
  totalAmount: number;
  currency: string; // "ZAR"
  status: 'draft' | 'sent' | 'paid' | 'cancelled';
  dueDate?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface GoogleContact {
  name: string;
  email: string;
}
