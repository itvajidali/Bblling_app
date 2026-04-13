import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BillingForm } from './billing-form/billing-form';
import { InvoicePreview } from './invoice-preview/invoice-preview';
import { FirebaseService, InvoiceHistory } from './services/firebase';
import { InvoiceService } from './services/invoice.service';
import { ToastService } from './services/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, BillingForm, InvoicePreview],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  isLoggedIn = false;
  currentTab: 'new' | 'history' = 'new';
  historyData: InvoiceHistory[] = [];
  toastMessage: string | null = null;
  deletingHistoryId: string | null = null;
  
  viewingHistoryItem: InvoiceHistory | null = null;

  constructor(
    public firebaseService: FirebaseService,
    private invoiceService: InvoiceService,
    private toastService: ToastService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.toastService.toast$.subscribe(msg => {
      this.toastMessage = msg;
      this.cdr.detectChanges();
      setTimeout(() => {
        this.toastMessage = null;
        this.cdr.detectChanges();
      }, 3000);
    });
    this.firebaseService.user$.subscribe(async user => {
      this.isLoggedIn = !!user;
      if (this.isLoggedIn) {
        if (this.currentTab === 'history') {
          this.loadHistory();
        }
        const settings = await this.firebaseService.getSettings();
        if (settings) {
          this.invoiceService.applySettings(settings);
        }
      }
      this.cdr.detectChanges();
    });
  }

  async login() {
    try {
      await this.firebaseService.loginWithGoogle();
      this.cdr.detectChanges();
    } catch (e) {
      console.error(e);
      this.toastService.show('Login failed');
    }
  }

  async logout() {
    await this.firebaseService.logout();
    this.cdr.detectChanges();
  }

  setTab(tab: 'new' | 'history') {
    this.currentTab = tab;
    if (tab === 'history') {
      this.loadHistory();
    }
  }

  async loadHistory() {
    this.historyData = await this.firebaseService.getHistory();
    this.cdr.detectChanges();
  }

  triggerDelete(id: string) {
    this.deletingHistoryId = id;
  }

  cancelDelete() {
    this.deletingHistoryId = null;
  }

  viewHistoryDetails(item: InvoiceHistory) {
    if (item.invoiceData) {
      this.viewingHistoryItem = item;
    } else {
      this.toastService.show("Detailed data not available for this legacy record.");
    }
  }

  closeHistoryDetails() {
    this.viewingHistoryItem = null;
  }

  async executeDelete() {
    if (!this.deletingHistoryId) return;
    try {
      await this.firebaseService.deleteHistoryItem(this.deletingHistoryId);
      this.deletingHistoryId = null;
      await this.loadHistory();
      this.toastService.show("Invoice deleted successfully!");
    } catch (err) {
      console.error(err);
      this.toastService.show("Failed to delete invoice.");
    }
  }
}
