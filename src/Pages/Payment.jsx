import { useState } from "react";
import { useNavigate } from "react-router-dom";
import emailjs from "@emailjs/browser";
import {
  Banknote,
  QrCode,
  Wallet,
  Copy,
  Check,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { useOrders } from "../context/OrderContext.jsx";
import { paymentDetails } from "../config/paymentDetails";
import "./Checkout.css";
import "./Payment.css";

export default function Payment() {
  const { cart, cartTotal, clearCart } = useCart();
  const { createOrder } = useOrders();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrError, setQrError] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  let savedOrder = null;

  try {
    const storedOrder = localStorage.getItem("geets-pending-order");

    if (storedOrder) {
      savedOrder = JSON.parse(storedOrder);
    }
  } catch (error) {
    console.error("Unable to read pending order:", error);
  }

  if (!savedOrder) {
    return (
      <main className="page-container checkout-page">
        <div className="checkout-login">
          <p className="eyebrow">Phewa Glow</p>

          <h1>No Order Found</h1>

          <p>
            Please add products to your cart and continue checkout.
          </p>

          <button
            type="button"
            className="primary-button"
            onClick={() => navigate("/shop")}
          >
            Continue Shopping
          </button>
        </div>
      </main>
    );
  }

  if (!cart || cart.length === 0) {
    return (
      <main className="page-container checkout-page">
        <div className="checkout-login">
          <p className="eyebrow">Phewa Glow</p>

          <h1>Cart is Empty</h1>

          <p>Your shopping cart is empty.</p>

          <button
            type="button"
            className="primary-button"
            onClick={() => navigate("/shop")}
          >
            Continue Shopping
          </button>
        </div>
      </main>
    );
  }

  const subtotal = Number(
    savedOrder.subtotal ?? cartTotal ?? 0
  );

  const deliveryCharge = Number(
    savedOrder.deliveryCharge ?? 0
  );

  const finalTotal = Number(
    savedOrder.total ?? subtotal + deliveryCharge
  );

  const orderItems = cart
    .map((item) => {
      const itemTotal =
        Number(item.price || 0) *
        Number(item.quantity || 0);

      return `${item.name} - Qty: ${item.quantity} - Rs. ${itemTotal.toLocaleString()}`;
    })
    .join("\n");


  /* ========================================
     PAYMENT SCREENSHOT UPLOAD & VALIDATION
  ======================================== */

  const validateAndProcessFile = (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError("Please upload a valid image file (PNG, JPG, JPEG, WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Payment screenshot must be less than 5 MB in size.");
      return;
    }

    setUploadError("");
    setPaymentScreenshot(file);

    const reader = new FileReader();

    reader.onloadend = () => {
      const result = reader.result;

      setScreenshotPreview(result);

      try {
        localStorage.setItem(
          "geets-payment-screenshot",
          result
        );
      } catch (error) {
        console.warn(
          "Screenshot could not be saved locally.",
          error
        );
      }
    };

    reader.readAsDataURL(file);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    validateAndProcessFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    validateAndProcessFile(file);
  };

  const handleRemoveScreenshot = () => {
    setPaymentScreenshot(null);
    setScreenshotPreview("");
    setUploadError("");
    try {
      localStorage.removeItem("geets-payment-screenshot");
    } catch (e) {}
  };


  /* ========================================
     COPY ACCOUNT NUMBER
  ======================================== */

  const handleCopyAccountNumber = () => {
    navigator.clipboard.writeText(paymentDetails.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };


  /* ========================================
     PAYMENT METHOD CHANGE
  ======================================== */

  const handlePaymentMethodChange = (method) => {
    setPaymentMethod(method);

    if (method === "cod") {
      setPaymentScreenshot(null);
      setScreenshotPreview("");
      setUploadError("");
    }
  };


  /* ========================================
     CONFIRM ORDER
  ======================================== */

  const handleConfirmOrder = async () => {

    if (
      paymentMethod === "online" &&
      !paymentScreenshot
    ) {
      alert(
        "Please upload your successful payment screenshot before confirming the order."
      );

      return;
    }

    setLoading(true);

    const orderId =
      savedOrder.orderId ||
      `GBW-${Date.now()}`;

    const customer =
      savedOrder.customer || {};


    console.log(
      "SAVED ORDER:",
      savedOrder
    );

    console.log(
      "CUSTOMER:",
      customer
    );


    const customerEmail =
      customer.email ||
      customer.user_email ||
      customer.customer_email ||
      "yourtestemail@gmail.com";


    console.log(
      "CUSTOMER EMAIL:",
      customerEmail
    );


    const paymentName =
      paymentMethod === "cod"
        ? "Cash on Delivery"
        : "Online Payment - Bank QR";


    const deliveryName =
      savedOrder.deliveryMethod === "courier"
        ? "Courier Delivery"
        : "Home Delivery";


    /* ========================================
       EMAILJS TEMPLATE
    ======================================== */

    const templateParams = {

      to_email: customerEmail,

      customer_email: customerEmail,

      customer_name:
        customer.fullName ||
        customer.name ||
        "Customer",

      order_id: orderId,

      order_items: orderItems,

      subtotal:
        `Rs. ${subtotal.toLocaleString()}`,

      delivery_charge:
        deliveryCharge === 0
          ? "FREE"
          : `Rs. ${deliveryCharge.toLocaleString()}`,

      total:
        `Rs. ${finalTotal.toLocaleString()}`,

      payment_method: paymentName,

      delivery_method: deliveryName,

      phone: customer.phone || "",

      province: customer.province || "",

      city: customer.city || "",

      area: customer.area || "",

      address: customer.address || "",

      message:
        `Your order has been confirmed successfully!

Order ID: ${orderId}

Payment Method: ${paymentName}

Total: Rs. ${finalTotal.toLocaleString()}

Thank you for shopping with Phewa Glow!`,
    };


    try {

      console.log(
        "EMAIL PARAMS:",
        templateParams
      );


      /* ========================================
         SEND EMAIL
      ======================================== */

      const result = await emailjs.send(
        "service_ci4mjcm",
        "template_glxkxpr",
        templateParams,
        {
          publicKey: "_JLOcyJjdNYh7qTRp",
        }
      );


      console.log(
        "EmailJS success:",
        result
      );


      /* ========================================
         CONFIRMED ORDER
      ======================================== */

      const confirmedOrder = {

        ...savedOrder,

        orderId,

        paymentMethod:
          paymentName,

        paymentStatus:
          paymentMethod === "cod"
            ? "Pay on Delivery"
            : "Payment Screenshot Submitted",

        paymentScreenshotUploaded:
          paymentMethod === "online",

        confirmed: true,

        confirmedAt:
          new Date().toISOString(),
      };


      /* ========================================
         SAVE CONFIRMED ORDER
      ======================================== */

      createOrder(confirmedOrder);

      localStorage.setItem(
        "geets-confirmed-order",
        JSON.stringify(confirmedOrder)
      );

      localStorage.removeItem(
        "geets-pending-order"
      );

      localStorage.removeItem(
        "geets-payment-screenshot"
      );


      /* ========================================
         CLEAR CART
      ======================================== */

      clearCart();


      /* ========================================
         GO TO ORDER SUCCESS PAGE
      ======================================== */

      navigate(
        "/order-success",
        {
          state: {
            order: confirmedOrder,
          },
        }
      );


    } catch (error) {

      console.error(
        "EmailJS full error:",
        error
      );

      console.error(
        "status:",
        error?.status
      );

      console.error(
        "text:",
        error?.text
      );


      alert(
        `EmailJS failed: ${
          error?.text ||
          "Unknown error"
        }`
      );


    } finally {

      setLoading(false);

    }
  };


  /* ========================================
     PAYMENT PAGE
  ======================================== */

  return (
    <main className="page-container checkout-page">

      {/* =========================
          PAGE HEADER
      ========================= */}

      <div className="page-heading left-heading">

        <p className="eyebrow">
          Phewa Glow
        </p>

        <h1>
          Payment
        </h1>

        <p>
          Choose your payment method and complete your order.
        </p>

      </div>


      {/* =========================
          CHECKOUT LAYOUT
      ========================= */}

      <div className="checkout-layout">

        <div>

          {/* =========================
              PAYMENT METHOD SELECTOR (3 CARDS)
          ========================= */}

          <section className="checkout-section">

            <h2>
              Select Payment Method
            </h2>

            <div className="payment-methods-grid">

              {/* CARD 1: CASH ON DELIVERY */}
              <div
                className={`payment-method-card ${
                  paymentMethod === "cod" ? "active" : ""
                }`}
                onClick={() => handlePaymentMethodChange("cod")}
                role="button"
                tabIndex={0}
              >
                <div className="payment-method-header">
                  <div className="payment-method-radio">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === "cod"}
                      onChange={() => handlePaymentMethodChange("cod")}
                    />
                  </div>

                  <div className="payment-method-icon">
                    <Banknote size={22} />
                  </div>
                </div>

                <div className="payment-method-content">
                  <strong>Cash on Delivery</strong>
                  <p>
                    Pay in cash when your beauty package arrives at your doorstep.
                  </p>
                </div>
              </div>

              {/* CARD 2: BANK QR */}
              <div
                className={`payment-method-card ${
                  paymentMethod === "online" ? "active" : ""
                }`}
                onClick={() => handlePaymentMethodChange("online")}
                role="button"
                tabIndex={0}
              >
                <div className="payment-method-header">
                  <div className="payment-method-radio">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="online"
                      checked={paymentMethod === "online"}
                      onChange={() => handlePaymentMethodChange("online")}
                    />
                  </div>

                  <div className="payment-method-icon">
                    <QrCode size={22} />
                  </div>

                  <span className="payment-badge-popular">
                    Instant
                  </span>
                </div>

                <div className="payment-method-content">
                  <strong>Bank QR</strong>
                  <p>
                    Scan & pay instantly with any Nepal mobile banking or wallet app.
                  </p>
                </div>
              </div>

              {/* CARD 3: KHALTI (COMING SOON) */}
              <div
                className="payment-method-card disabled"
                title="Khalti payment coming soon"
              >
                <div className="payment-method-header">
                  <div className="payment-method-radio">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="khalti"
                      disabled
                      checked={false}
                    />
                  </div>

                  <div className="payment-method-icon khalti-icon">
                    <Wallet size={22} />
                  </div>

                  <span className="payment-badge-soon">
                    Coming Soon
                  </span>
                </div>

                <div className="payment-method-content">
                  <strong>Khalti</strong>
                  <p>
                    Direct digital wallet checkout arriving soon.
                  </p>
                </div>
              </div>

            </div>

          </section>


          {/* =========================
              BANK QR PAYMENT SECTION
          ========================= */}

          {paymentMethod === "online" && (

            <section className="checkout-section qr-payment-card">

              <h2>
                🏦 {paymentDetails.accountName} Bank QR
              </h2>

              <p className="qr-card-subtitle">
                Scan the QR code below using your mobile banking or wallet app, then upload the confirmation screenshot.
              </p>

              {/* BANK DETAILS WITH COPY BUTTON */}
              <div className="bank-account-details-card">

                <div className="bank-detail-row">
                  <span className="detail-label">Bank Name</span>
                  <strong className="detail-value">{paymentDetails.bankName}</strong>
                </div>

                <div className="bank-detail-row">
                  <span className="detail-label">Account Name</span>
                  <strong className="detail-value">{paymentDetails.accountName}</strong>
                </div>

                <div className="bank-detail-row">
                  <span className="detail-label">Account Number</span>
                  <div className="account-number-wrapper">
                    <strong className="detail-value account-num">{paymentDetails.accountNumber}</strong>
                    <button
                      type="button"
                      className={`copy-btn ${copied ? "copied" : ""}`}
                      onClick={handleCopyAccountNumber}
                      title="Copy account number"
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copied ? "Copied!" : "Copy"}</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* CENTERED QR (ABOUT 250px) WITH FALLBACK */}
              <div className="bank-qr-center-container">

                <div className="bank-qr-frame">
                  {qrError ? (
                    <div className="qr-fallback-card">
                      <p><strong>QR Code Unavailable</strong></p>
                      <p>
                        Please transfer manually using the bank account details above.
                      </p>
                    </div>
                  ) : (
                    <img
                      src={paymentDetails.qrImagePath || "/bank-qr.png"}
                      alt={`${paymentDetails.accountName} Bank QR`}
                      className="bank-qr-img"
                      onError={() => setQrError(true)}
                    />
                  )}
                </div>

                <span className="qr-caption">
                  Scan with any mobile banking app (Fonepay / NepalPay)
                </span>

              </div>


              {/* AMOUNT TO PAY ROW (FLEX ROW WITH JUSTIFY-BETWEEN) */}
              <div className="payment-amount-row">

                <span className="payment-amount-label">
                  Amount to Pay
                </span>

                <strong className="payment-amount-val">
                  Rs. {finalTotal.toLocaleString()}
                </strong>

              </div>


              {/* STYLED PAYMENT SCREENSHOT UPLOAD */}
              <div className="styled-upload-container">

                <h3 className="upload-section-title">
                  <UploadCloud size={20} />
                  <span>Upload Payment Screenshot</span>
                </h3>

                <p className="upload-section-desc">
                  After completing your bank payment, upload the success screenshot here to verify your order.
                </p>

                <input
                  type="file"
                  id="payment-screenshot-file"
                  accept="image/*"
                  className="hidden-file-input"
                  onChange={handleFileChange}
                />

                {!screenshotPreview ? (
                  <label
                    htmlFor="payment-screenshot-file"
                    className={`upload-dropzone ${isDragging ? "dragging" : ""}`}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                  >
                    <div className="upload-icon-wrapper">
                      <UploadCloud size={30} />
                    </div>

                    <div className="upload-dropzone-text">
                      <strong className="upload-prompt">
                        Click to browse or drag & drop screenshot
                      </strong>
                      <span className="upload-subtext">
                        PNG, JPG, JPEG, WEBP (Max: 5 MB)
                      </span>
                    </div>
                  </label>
                ) : (
                  <div className="upload-preview-box">
                    <div className="upload-preview-header">
                      <div className="upload-preview-meta">
                        <CheckCircle2 size={18} color="#059669" />
                        <strong>Screenshot Selected</strong>
                        <span className="upload-filename">
                          {paymentScreenshot?.name || "screenshot.png"}
                          {paymentScreenshot?.size &&
                            ` (${(
                              paymentScreenshot.size /
                              (1024 * 1024)
                            ).toFixed(2)} MB)`}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn-change-screenshot"
                        onClick={handleRemoveScreenshot}
                      >
                        Change Screenshot
                      </button>
                    </div>

                    <div className="upload-preview-thumb">
                      <img
                        src={screenshotPreview}
                        alt="Payment screenshot preview"
                      />
                    </div>
                  </div>
                )}

                {/* INLINE ERROR FOR WRONG FILE TYPE / SIZE */}
                {uploadError && (
                  <div className="upload-error-message">
                    <AlertCircle size={16} />
                    <span>{uploadError}</span>
                  </div>
                )}

              </div>


              {!paymentScreenshot && (

                <div className="payment-warning">

                  ⚠️ Please upload your successful payment screenshot before confirming the order.

                </div>

              )}


              {paymentScreenshot && (

                <div className="payment-success">

                  ✓ Payment screenshot uploaded and ready for verification.

                </div>

              )}

            </section>

          )}


          {/* =========================
              CASH ON DELIVERY BOX
          ========================= */}

          {paymentMethod === "cod" && (

            <section className="checkout-section cod-box">

              <h2>
                💵 Cash on Delivery
              </h2>

              <p>
                Your order will be packed and dispatched. You can pay cash directly to the delivery person when the order arrives at your address.
              </p>

              <div className="cod-note">

                💡 Please keep the exact amount of <strong>Rs. {finalTotal.toLocaleString()}</strong> ready when your delivery partner arrives.

              </div>

            </section>

          )}


          {/* =========================
              CONFIRM ORDER BUTTON
          ========================= */}

          <button
            type="button"
            className="primary-button full-width"
            onClick={
              handleConfirmOrder
            }
            disabled={
              loading ||
              (
                paymentMethod === "online" &&
                !paymentScreenshot
              )
            }
          >

            {loading
              ? "Confirming Order..."
              : paymentMethod === "online" &&
                !paymentScreenshot
              ? "Upload Payment Screenshot"
              : "Confirm Order"}

          </button>

        </div>


        {/* =========================
            ORDER SUMMARY
        ========================= */}

        <aside className="cart-summary checkout-summary">

          <h2>
            Order Summary
          </h2>


          {cart.map((item) => (

            <div
              className="summary-product"
              key={item.id}
            >

              <span>
                {item.name}
                {" × "}
                {item.quantity}
              </span>

              <strong>
                Rs.{" "}
                {(
                  Number(item.price || 0) *
                  Number(item.quantity || 0)
                ).toLocaleString()}
              </strong>

            </div>

          ))}


          <hr />


          <div className="summary-row">

            <span>
              Subtotal
            </span>

            <strong>
              Rs. {subtotal.toLocaleString()}
            </strong>

          </div>


          <div className="summary-row">

            <span>
              Delivery
            </span>

            <strong>

              {deliveryCharge === 0
                ? "FREE"
                : `Rs. ${deliveryCharge.toLocaleString()}`}

            </strong>

          </div>


          <hr />


          <div className="summary-total">

            <span>
              Total
            </span>

            <strong>
              Rs. {finalTotal.toLocaleString()}
            </strong>

          </div>


          {/* PAYMENT ROW (FLEX ROW WITH JUSTIFY-BETWEEN) */}
          <div className="summary-row payment-summary-row">

            <span>
              Payment
            </span>

            <strong>
              {paymentMethod === "cod"
                ? "Cash on Delivery"
                : "Bank QR"}
            </strong>

          </div>

        </aside>

      </div>

    </main>
  );
}
