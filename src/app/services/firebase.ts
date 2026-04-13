import { Injectable, inject, EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { Auth, GoogleAuthProvider, signInWithPopup, signOut, user, User } from '@angular/fire/auth';
import { Firestore, collection, addDoc, getDocs, query, orderBy, where, Timestamp, doc, setDoc, getDoc, deleteDoc } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { Invoice } from '../models/invoice.model';

export interface InvoiceHistory {
  id?: string;
  invoiceNo: string;
  amount: number;
  date: Date;
  uid: string;
  invoiceData?: Invoice;
}

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  private auth: Auth = inject(Auth);
  private firestore: Firestore = inject(Firestore);
  private injector = inject(EnvironmentInjector);
  
  user$: Observable<User | null> = user(this.auth);

  constructor() {}

  private runInContext<T>(fn: () => T): T {
    return runInInjectionContext(this.injector, fn);
  }

  async loginWithGoogle(): Promise<void> {
    await this.runInContext(async () => {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(this.auth, provider);
    });
  }

  async logout(): Promise<void> {
    await this.runInContext(async () => {
      await signOut(this.auth);
    });
  }

  async saveInvoiceHistory(invoice: Invoice): Promise<void> {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return;

    await this.runInContext(async () => {
      const historyRef = collection(this.firestore, 'invoice_history');
      await addDoc(historyRef, {
        invoiceNo: invoice.invoiceNumber,
        amount: invoice.grandTotal,
        date: Timestamp.fromDate(new Date()),
        uid: currentUser.uid,
        invoiceData: JSON.parse(JSON.stringify(invoice)) // deep copy preservation
      });
    });
  }

  async getHistory(): Promise<InvoiceHistory[]> {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return [];

    return this.runInContext(async () => {
      const historyRef = collection(this.firestore, 'invoice_history');
      const q = query(
        historyRef, 
        where('uid', '==', currentUser.uid)
      );
      
      try {
        const querySnapshot = await getDocs(q);
        
        const results = querySnapshot.docs.map(docSnap => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            invoiceNo: data['invoiceNo'],
            amount: data['amount'],
            date: data['date'].toDate(),
            uid: data['uid'],
            invoiceData: data['invoiceData'] || null
          } as InvoiceHistory;
        });

        // Sort locally to avoid Firebase composite index requirement
        return results.sort((a, b) => b.date.getTime() - a.date.getTime());
      } catch (err) {
        console.error("Error fetching history: ", err);
        return [];
      }
    });
  }

  async deleteHistoryItem(id: string): Promise<void> {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return;

    await this.runInContext(async () => {
      await deleteDoc(doc(this.firestore, 'invoice_history', id));
    });
  }

  async saveSettings(invoice: Partial<Invoice>): Promise<void> {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return;

    await this.runInContext(async () => {
      const settingsRef = doc(this.firestore, 'user_settings', currentUser.uid);
      await setDoc(settingsRef, {
        transportMode: invoice.transportMode || '',
        vehicleNumber: invoice.vehicleNumber || '',
        placeOfSupply: invoice.placeOfSupply || '',
        billTo: invoice.billTo || null,
        shipTo: invoice.shipTo || null,
        bankAcNo: invoice.bankAcNo || '',
        bankName: invoice.bankName || '',
        bankBranch: invoice.bankBranch || '',
        bankIfsc: invoice.bankIfsc || '',
        cgstRate: invoice.cgstRate || 9,
        sgstRate: invoice.sgstRate || 9,
        igstRate: invoice.igstRate || 0
      }, { merge: true });
    });
  }

  async updateLastInvoiceNo(nextNo: string): Promise<void> {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return;
    
    await this.runInContext(async () => {
      const settingsRef = doc(this.firestore, 'user_settings', currentUser.uid);
      await setDoc(settingsRef, { lastInvoiceNo: nextNo }, { merge: true });
    });
  }

  async getLastInvoiceNo(): Promise<string> {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return '1';
    
    return this.runInContext(async () => {
      const settingsRef = doc(this.firestore, 'user_settings', currentUser.uid);
      const snap = await getDoc(settingsRef);
      if (snap.exists() && snap.data()['lastInvoiceNo']) {
        return snap.data()['lastInvoiceNo'];
      }
      return '1';
    });
  }

  async getSettings(): Promise<Partial<Invoice> | null> {
    const currentUser = this.auth.currentUser;
    if (!currentUser) return null;

    return this.runInContext(async () => {
      const settingsRef = doc(this.firestore, 'user_settings', currentUser.uid);
      const snap = await getDoc(settingsRef);
      if (snap.exists()) {
        return snap.data() as Partial<Invoice>;
      }
      return null;
    });
  }
}
