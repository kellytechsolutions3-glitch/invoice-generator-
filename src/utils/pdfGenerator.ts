import { jsPDF } from 'jspdf';
import { Invoice } from '../types';

export function generateInvoicePDF(invoice: Invoice, businessName: string = "My Business"): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Color Palette
  const primaryColor = [30, 41, 59]; // Slate 800
  const secondaryColor = [100, 116, 139]; // Slate 500
  const lightGrey = [248, 250, 252]; // Slate 50
  const borderColor = [226, 232, 240]; // Slate 200

  // Margins
  const marginX = 20;
  let currentY = 20;

  // Header - Title
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 8, 'F'); // Top accent bar

  currentY += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('TAX INVOICE', marginX, currentY);

  // Invoice Number
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, 210 - marginX - 50, currentY, { align: 'right' });

  currentY += 8;
  doc.setFontSize(9);
  const formattedDate = invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString('en-ZA') : new Date().toLocaleDateString('en-ZA');
  doc.text(`Date of Issue: ${formattedDate}`, 210 - marginX - 50, currentY, { align: 'right' });

  if (invoice.dueDate) {
    currentY += 5;
    doc.text(`Payment Due: ${invoice.dueDate}`, 210 - marginX - 50, currentY, { align: 'right' });
  }

  // Divider Line
  currentY += 10;
  doc.setDrawColor(borderColor[0], borderColor[1], borderColor[2]);
  doc.setLineWidth(0.5);
  doc.line(marginX, currentY, 210 - marginX, currentY);

  // Parties info (From & To)
  currentY += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('PREPARED BY', marginX, currentY);
  doc.text('INVOICED TO', 110, currentY);

  currentY += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(businessName, marginX, currentY);
  doc.text(invoice.clientName, 110, currentY);

  currentY += 5;
  doc.setFontSize(9);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text('South Africa', marginX, currentY);
  doc.text(invoice.clientEmail, 110, currentY);

  // Story Description if present
  if (invoice.story) {
    currentY += 15;
    doc.setFillColor(lightGrey[0], lightGrey[1], lightGrey[2]);
    doc.setDrawColor(borderColor[0], borderColor[1], borderColor[2]);
    
    // Draw background block
    const storyText = `Narrative: ${invoice.story}`;
    const splitStory = doc.splitTextToSize(storyText, 170);
    const boxHeight = (splitStory.length * 4.5) + 6;
    
    doc.rect(marginX, currentY, 170, boxHeight, 'FD');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(splitStory, marginX + 4, currentY + 5);
    
    currentY += boxHeight + 5;
  } else {
    currentY += 15;
  }

  // Items Table Header
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(marginX, currentY, 170, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('Service / Description', marginX + 3, currentY + 5.5);
  doc.text('Qty', marginX + 95, currentY + 5.5, { align: 'center' });
  doc.text('Rate', marginX + 120, currentY + 5.5, { align: 'right' });
  doc.text('Total (ZAR)', marginX + 165, currentY + 5.5, { align: 'right' });

  currentY += 8;

  // Table Body Rows
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);

  invoice.items.forEach((item, index) => {
    // Zebra striping
    if (index % 2 === 0) {
      doc.setFillColor(lightGrey[0], lightGrey[1], lightGrey[2]);
      doc.rect(marginX, currentY, 170, 8, 'F');
    }

    doc.setFontSize(9);
    // Draw description, wrap text if too long
    const itemDesc = item.description || 'Service Rendered';
    const truncatedDesc = doc.splitTextToSize(itemDesc, 80);
    doc.text(truncatedDesc[0], marginX + 3, currentY + 5.5);

    doc.text(item.quantity.toString(), marginX + 95, currentY + 5.5, { align: 'center' });
    doc.text(`R ${item.unitPrice.toFixed(2)}`, marginX + 120, currentY + 5.5, { align: 'right' });
    doc.text(`R ${item.total.toFixed(2)}`, marginX + 165, currentY + 5.5, { align: 'right' });

    currentY += 8;
  });

  // Line separating totals
  doc.setDrawColor(borderColor[0], borderColor[1], borderColor[2]);
  doc.setLineWidth(0.5);
  doc.line(marginX, currentY + 2, 210 - marginX, currentY + 2);

  currentY += 8;

  // Totals Area
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text('TOTAL AMOUNT DUE:', marginX + 95, currentY);
  doc.setFontSize(11);
  doc.text(`R ${invoice.totalAmount.toFixed(2)}`, marginX + 165, currentY, { align: 'right' });

  // Footer Message
  currentY += 25;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text('Thank you for your business!', 105, currentY, { align: 'center' });
  
  currentY += 5;
  doc.setFontSize(8);
  doc.text('All payments must be made in South African Rands (ZAR). This is a professional invoice copy generated on your account.', 105, currentY, { align: 'center' });

  return doc;
}
