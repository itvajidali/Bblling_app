import { Component, OnInit, ChangeDetectorRef, Input } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { InvoiceService } from '../services/invoice.service';
import { PdfGeneratorService } from '../services/pdf-generator.service';
import { FirebaseService } from '../services/firebase';
import { ToastService } from '../services/toast.service';
import { Invoice } from '../models/invoice.model';

@Component({
  selector: 'app-invoice-preview',
  standalone: true,
  imports: [CommonModule],
  providers: [CurrencyPipe, DatePipe],
  templateUrl: './invoice-preview.html',
  styleUrl: './invoice-preview.css'
})
export class InvoicePreview implements OnInit {
  	@Input() historicalData?: Invoice;
    @Input() isHistoryView: boolean = false;
  
  invoice!: Invoice;
  isGenerating = false;

  constructor(
    private invoiceService: InvoiceService,
    private pdfService: PdfGeneratorService,
    private firebaseService: FirebaseService,
    private toastService: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    if (this.historicalData) {
      this.invoice = this.historicalData;
      this.cdr.detectChanges();
    } else {
      this.invoiceService.invoice$.subscribe(inv => {
        this.invoice = inv;
        this.cdr.detectChanges();
      });
    }
  }

  async downloadPdf() {
    try {
      this.isGenerating = true;
      this.cdr.detectChanges();
      
      await this.pdfService.downloadInvoice('invoice-print-area', this.invoice.invoiceNumber);
      
      try {
        if (!this.historicalData) {
          // Save history after successful PDF generation natively only for active new bills
          await this.firebaseService.saveInvoiceHistory(this.invoice);
          
          // Auto-increment for next session in DB
          const currentNo = parseInt(this.invoice.invoiceNumber, 10);
          if (!isNaN(currentNo)) {
            await this.firebaseService.updateLastInvoiceNo((currentNo + 1).toString());
          }
        }
      } catch (fbErr) {
        console.error('Firebase save error:', fbErr);
        // We don't alert here to not block the user, as the PDF was already downloaded.
        // It could just be a permission/network issue.
      }
      
    } catch (err) {
      console.error(err);
      this.toastService.show('Failed to generate PDF.');
    } finally {
      this.isGenerating = false;
      this.cdr.detectChanges();
    }
  }
}
