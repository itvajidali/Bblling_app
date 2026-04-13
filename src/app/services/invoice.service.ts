import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Invoice, InvoiceItem } from '../models/invoice.model';

@Injectable({
  providedIn: 'root'
})
export class InvoiceService {
  private initialInvoice: Invoice = {
    invoiceNumber: '1',
    date: new Date(),
    transportMode: '',
    vehicleNumber: '',
    placeOfSupply: '',
    billTo: {
      name: '',
      address: '',
      mob: '',
      district: '',
      gstin: '',
      state: '',
      code: ''
    },
    shipTo: {
      name: '',
      address: '',
      mob: '',
      district: '',
      gstin: '',
      state: '',
      code: ''
    },
    items: [],
    cgstRate: 9,
    sgstRate: 9,
    igstRate: 0,
    totalQty: 0,
    totalAmount: 0,
    totalDiscount: 0,
    totalTaxableValue: 0,
    totalCgstAmount: 0,
    totalSgstAmount: 0,
    totalIgstAmount: 0,
    grandTotal: 0,
    amountInWords: '',
    bankAcNo: '',
    bankIfsc: '',
    bankName: '',
    bankBranch: ''
  };

  private invoiceSubject = new BehaviorSubject<Invoice>(this.initialInvoice);
  invoice$ = this.invoiceSubject.asObservable();

  constructor() {}

  updateInvoice(invoiceData: Partial<Invoice>) {
    const current = this.invoiceSubject.value;
    const updated = { ...current, ...invoiceData };
    this.calculateTotals(updated);
  }

  applySettings(settings: any) {
    const current = this.invoiceSubject.value;
    const updated = { ...current, ...settings };
    if (settings.lastInvoiceNo) {
      updated.invoiceNumber = settings.lastInvoiceNo;
    }
    this.invoiceSubject.next(updated);
  }

  addItem(item: InvoiceItem) {
    const current = this.invoiceSubject.value;
    const items = [...current.items, item];
    this.calculateTotals({ ...current, items });
  }

  removeItem(id: string) {
    const current = this.invoiceSubject.value;
    const items = current.items.filter(i => i.id !== id);
    this.calculateTotals({ ...current, items });
  }

  updateItem(updatedItem: InvoiceItem) {
    const current = this.invoiceSubject.value;
    const items = current.items.map(i => i.id === updatedItem.id ? updatedItem : i);
    this.calculateTotals({ ...current, items });
  }

  private calculateTotals(invoice: Invoice) {
    let tQty = 0;
    let tAmt = 0;
    let tDisc = 0;
    let tTaxVal = 0;
    let tCgst = 0;
    let tSgst = 0;
    let tIgst = 0;
    let gTotal = 0;

    invoice.items.forEach((item, idx) => {
      item.sNo = idx + 1;
      item.amount = (item.qty || 0) * (item.rate || 0);
      item.taxableValue = item.amount - (item.discount || 0);
      
      let cgst = item.taxableValue * (invoice.cgstRate || 0) / 100;
      let sgst = item.taxableValue * (invoice.sgstRate || 0) / 100;
      let igst = item.taxableValue * (item.igstRate || 0) / 100;
      
      item.igstAmount = igst;
      item.total = item.taxableValue + cgst + sgst + igst;

      tQty += item.qty || 0;
      tAmt += item.amount;
      tDisc += item.discount || 0;
      tTaxVal += item.taxableValue;
      tCgst += cgst;
      tSgst += sgst;
      tIgst += item.igstAmount;
      gTotal += item.total;
    });

    if (invoice.isManualOverride) {
      invoice.amountInWords = this.numberToWords(invoice.grandTotal || 0) + ' Only.';
      this.invoiceSubject.next(invoice);
      return;
    }

    invoice.totalQty = tQty;
    invoice.totalAmount = tAmt;
    invoice.totalDiscount = tDisc;
    invoice.totalTaxableValue = tTaxVal;
    invoice.totalCgstAmount = tCgst;
    invoice.totalSgstAmount = tSgst;
    invoice.totalIgstAmount = tIgst;
    invoice.grandTotal = Number(gTotal.toFixed(2));
    invoice.amountInWords = this.numberToWords(invoice.grandTotal) + ' Only.';

    this.invoiceSubject.next(invoice);
  }

  private numberToWords(num: number): string {
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const getWords = (n: number) => {
      return (a[n] || (b[Math.floor(n / 10)] + ' ' + a[n % 10])).trim();
    };

    const inWords = (n: number): string => {
      if (n === 0) return '';
      const s = Math.floor(n).toString();
      if (s.length > 9) return 'Amount too large';
      const numStr = ('000000000' + s).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
      if (!numStr) return '';
      let str = '';
      str += (Number(numStr[1]) != 0) ? getWords(Number(numStr[1])) + ' Crore ' : '';
      str += (Number(numStr[2]) != 0) ? getWords(Number(numStr[2])) + ' Lakh ' : '';
      str += (Number(numStr[3]) != 0) ? getWords(Number(numStr[3])) + ' Thousand ' : '';
      str += (Number(numStr[4]) != 0) ? getWords(Number(numStr[4])) + ' Hundred ' : '';
      str += (Number(numStr[5]) != 0) ? ((str != '') ? 'and ' : '') + getWords(Number(numStr[5])) : '';
      return str.trim();
    };

    if (num === 0) return 'Zero';

    const integerPart = Math.floor(num);
    const decimalPart = Math.round((num - integerPart) * 100);

    let result = inWords(integerPart);
    if (result === '') result = 'Zero';
    
    if (decimalPart > 0) {
      result += ' Rupees and ' + getWords(decimalPart) + ' Paise';
    } else {
      result += ' Rupees';
    }

    return result;
  }
}
