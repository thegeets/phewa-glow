/**
 * Payment & Bank QR Details Configuration for Phewa Glow
 * 
 * Edit these values whenever you need to update your bank account information.
 * Any changes here will automatically reflect on the /payment checkout page.
 */
export const paymentDetails = {
  // Bank Name (e.g. Garima Bikas Bank, Nabil Bank, Global IME Bank)
  bankName: "Garima Bikas Bank",

  // Official Account Holder Name
  accountName: "Phewa Glow",

  // Bank Account Number (used for display and the one-click copy button)
  accountNumber: "04500100123456000001",

  // Static QR Image Path (placed in public/)
  qrImagePath: "/bank-qr.png",
};

export default paymentDetails;
