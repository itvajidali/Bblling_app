import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule } from '@angular/forms';
import { InvoiceService } from '../services/invoice.service';
import { FirebaseService } from '../services/firebase';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-billing-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './billing-form.html',
  styleUrl: './billing-form.css',
})
export class BillingForm implements OnInit {
  invoiceForm!: FormGroup;
  isSavingDefaults = false;

  constructor(
    private fb: FormBuilder, 
    private invoiceService: InvoiceService,
    private firebaseService: FirebaseService,
    private toastService: ToastService
  ) {}

  ngOnInit() {
    this.invoiceService.invoice$.subscribe(inv => {
      if (!this.invoiceForm) {
        this.invoiceForm = this.fb.group({
          invoiceNumber: [inv.invoiceNumber],
          date: [new Date(inv.date).toISOString().substring(0, 10)],
          transportMode: [inv.transportMode],
          vehicleNumber: [inv.vehicleNumber],
          placeOfSupply: [inv.placeOfSupply],
          
          billTo: this.fb.group({
            name: [inv.billTo.name],
            address: [inv.billTo.address],
            mob: [inv.billTo.mob],
            district: [inv.billTo.district],
            gstin: [inv.billTo.gstin],
            state: [inv.billTo.state],
            code: [inv.billTo.code]
          }),

          shipTo: this.fb.group({
            name: [inv.shipTo.name],
            address: [inv.shipTo.address],
            mob: [inv.shipTo.mob],
            district: [inv.shipTo.district],
            gstin: [inv.shipTo.gstin],
            state: [inv.shipTo.state],
            code: [inv.shipTo.code]
          }),

          items: this.fb.array(inv.items.length ? inv.items.map(item => this.createItemFormGroup(item)) : []),
          
          bankAcNo: [inv.bankAcNo],
          bankName: [inv.bankName],
          bankBranch: [inv.bankBranch],
          bankIfsc: [inv.bankIfsc],
          cgstRate: [inv.cgstRate],
          sgstRate: [inv.sgstRate],
          igstRate: [inv.igstRate],
          isManualOverride: [inv.isManualOverride || false],
          totalTaxableValue: [inv.totalTaxableValue],
          totalCgstAmount: [inv.totalCgstAmount],
          totalSgstAmount: [inv.totalSgstAmount],
          totalIgstAmount: [inv.totalIgstAmount],
          grandTotal: [inv.grandTotal]
        });

        if (this.items.length === 0) {
          this.addItem();
        }
      } else {
        if (!inv.isManualOverride) {
          this.invoiceForm.patchValue({
            totalTaxableValue: inv.totalTaxableValue,
            totalCgstAmount: inv.totalCgstAmount,
            totalSgstAmount: inv.totalSgstAmount,
            totalIgstAmount: inv.totalIgstAmount,
            grandTotal: inv.grandTotal
          }, { emitEvent: false });
        }
      }
    });
    
    this.invoiceForm.valueChanges.subscribe((value: any) => {
      this.invoiceService.updateInvoice({
        ...value,
        date: new Date(value.date)
      });
    });
  }
  get items(): FormArray {
    return this.invoiceForm.get('items') as FormArray;
  }

  createItemFormGroup(item?: any): FormGroup {
    return this.fb.group({
      id: [item?.id || Math.random().toString(36).substring(2, 9)],
      description: [item?.description || ''],
      hsnCode: [item?.hsnCode || ''],
      qty: [item?.qty || 0],
      rate: [item?.rate || 0],
      discount: [item?.discount || 0],
      igstRate: [item?.igstRate || 0],
      qtyUnit: [item?.qtyUnit || ''],
      rateUnit: [item?.rateUnit || ''],
      
      // Disabled informational fields
      amount: [{value: item?.amount || 0, disabled: true}],
      taxableValue: [{value: item?.taxableValue || 0, disabled: true}],
      igstAmount: [{value: item?.igstAmount || 0, disabled: true}],
      total: [{value: item?.total || 0, disabled: true}]
    });
  }

  addItem() {
    this.items.push(this.createItemFormGroup());
    // Force trigger valueChanges
    this.invoiceForm.patchValue({ invoiceNumber: this.invoiceForm.value.invoiceNumber });
  }

  removeItem(index: number) {
    this.items.removeAt(index);
    this.invoiceForm.patchValue({ invoiceNumber: this.invoiceForm.value.invoiceNumber });
  }

  async resetForm() {
    // Fetch guaranteed sequence exclusively from remote DB
    const nextNo = await this.firebaseService.getLastInvoiceNo();
    
    // Clear items completely and reset array
    while(this.items.length !== 0) {
      this.items.removeAt(0);
    }
    
    // Auto-patch the new next number and reset dates
    this.invoiceForm.patchValue({
      invoiceNumber: nextNo,
      date: new Date().toISOString().substring(0, 10),
      isManualOverride: false
    });
    
    this.addItem(); // Reinsert one blank item
    
    // Force a scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async saveDefaults() {
    this.isSavingDefaults = true;
    try {
      const currentValues = this.invoiceForm.value;
      await this.firebaseService.saveSettings(currentValues);
      this.toastService.show('Defaults saved successfully! They will automatically load next time.');
    } catch (e) {
      console.error(e);
      this.toastService.show('Failed to save defaults. Make sure you are logged in.');
    } finally {
      setTimeout(() => {
        this.isSavingDefaults = false;
      }, 0);
    }
  }


  async clearAllFields() {
    try {
      const nextNo = await this.firebaseService.getLastInvoiceNo();

      // Clear arrays completely without triggering mass recalculations
      while(this.items.length !== 0) {
        this.items.removeAt(0, { emitEvent: false });
      }

      // Force explicit blank patching mapped to precise structure
      this.invoiceForm.patchValue({
        invoiceNumber: nextNo,
        date: '',
        transportMode: '',
        vehicleNumber: '',
        placeOfSupply: '',
        bankAcNo: '',
        bankName: '',
        bankBranch: '',
        bankIfsc: '',
        cgstRate: null,
        sgstRate: null,
        igstRate: null,
        isManualOverride: true
      });

      // Explicitly clear deeply nested forms
      this.invoiceForm.get('billTo')?.reset();
      this.invoiceForm.get('shipTo')?.reset();

      this.addItem(); // Give them one empty item box
      window.scrollTo({ top: 0, behavior: 'smooth' });
      this.toastService.show("Form totally cleared");
    } catch (err) {
      console.error(err);
      this.toastService.show("Error clearing form.");
    }
  }
}
