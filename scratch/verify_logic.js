
const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function numberToWords(num) {
    const inWords = (n) => {
        if ((n = n.toString().length > 9 ? 0 : n) === 0) return '';
        const numStr = ('000000000' + n).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
        if (!numStr) return '';
        let str = '';
        str += (Number(numStr[1]) != 0) ? (a[Number(numStr[1])] || b[numStr[1][0]] + ' ' + a[numStr[1][1]]) + 'Crore ' : '';
        str += (Number(numStr[2]) != 0) ? (a[Number(numStr[2])] || b[numStr[2][0]] + ' ' + a[numStr[2][1]]) + 'Lakh ' : '';
        str += (Number(numStr[3]) != 0) ? (a[Number(numStr[3])] || b[numStr[3][0]] + ' ' + a[numStr[3][1]]) + 'Thousand ' : '';
        str += (Number(numStr[4]) != 0) ? (a[Number(numStr[4])] || b[numStr[4][0]] + ' ' + a[numStr[4][1]]) + 'Hundred ' : '';
        str += (Number(numStr[5]) != 0) ? ((str != '') ? 'and ' : '') + (a[Number(numStr[5])] || b[numStr[5][0]] + ' ' + a[numStr[5][1]]) : '';
        return str.trim();
    };
    return num === 0 ? 'Zero' : inWords(num);
}

const testData = {
    items: [
        { qty: 10, rate: 100, discount: 50, igstRate: 18 }, // Taxable: 950, IGST: 171, Total: 1121
        { qty: 5, rate: 200, discount: 0, igstRate: 12 }    // Taxable: 1000, IGST: 120, Total: 1120
    ],
    cgstRate: 9,
    sgstRate: 9
};

function calculate(data) {
    let tTaxVal = 0;
    let tIgst = 0;
    let gTotal = 0;

    data.items.forEach(item => {
        item.amount = item.qty * item.rate;
        item.taxableValue = item.amount - item.discount;
        item.igstAmount = item.taxableValue * item.igstRate / 100;
        item.total = item.taxableValue + item.igstAmount;

        tTaxVal += item.taxableValue;
        tIgst += item.igstAmount;
        gTotal += item.total;
    });

    console.log("--- Calculation Result ---");
    console.log("Total Taxable Value:", tTaxVal);
    console.log("Total IGST Amount:", tIgst);
    console.log("Grand Total (Unrounded):", gTotal);
    console.log("Grand Total (Rounded):", Math.round(gTotal));
    console.log("Amount in Words:", numberToWords(Math.round(gTotal)));
}

calculate(testData);
