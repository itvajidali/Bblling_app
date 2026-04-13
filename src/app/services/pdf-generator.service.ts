import { Injectable } from '@angular/core';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

@Injectable({
  providedIn: 'root'
})
export class PdfGeneratorService {

  constructor() { }

  public downloadInvoice(elementId: string, invoiceNumber: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const originalElement = document.getElementById(elementId);
      if (!originalElement) {
        reject(new Error(`Element with id ${elementId} not found`));
        return;
      }

      // Create an off-screen clone to bypass any CSS zoom/transform applied to the UI
      const hiddenContainer = document.createElement('div');
      hiddenContainer.style.position = 'absolute';
      hiddenContainer.style.top = '-9999px';
      hiddenContainer.style.left = '-9999px';
      hiddenContainer.style.width = '794px'; // Force strict A4 width container
      hiddenContainer.style.zoom = '1'; // Force override any browser zoom
      
      const clone = originalElement.cloneNode(true) as HTMLElement;
      clone.style.transform = 'none'; // Ensure no transforms
      clone.style.zoom = '1'; // Ensure no zoom
      clone.style.margin = '0';
      
      hiddenContainer.appendChild(clone);
      document.body.appendChild(hiddenContainer);

      html2canvas(clone, { 
        scale: 2, 
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: 794,
        windowWidth: 794,
        scrollY: 0
      }).then((canvas) => {
        const imgData = canvas.toDataURL('image/jpeg', 0.98);
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        const pdfWidth = 210; // Exact A4 mm
        const pageHeight = 297; // Exact A4 mm
        const imgHeight = (canvas.height * pdfWidth) / canvas.width;
        
        let heightLeft = imgHeight;
        let position = 0;
        
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pageHeight;
        
        while (heightLeft > 0) {
          position -= pageHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight);
          heightLeft -= pageHeight;
        }
        
        pdf.save(`Invoice_${invoiceNumber}.pdf`);
        document.body.removeChild(hiddenContainer); // Cleanup
        resolve();
      }).catch(err => {
        document.body.removeChild(hiddenContainer); // Cleanup on error
        console.error('Error generating PDF', err);
        reject(err);
      });
    });
  }
}
