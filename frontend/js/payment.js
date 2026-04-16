/* ═══════════════════════════════════════════
   IRONFORGE GYM — Razorpay Payment Module
   ═══════════════════════════════════════════ */

async function initPayment(planId, planName, onSuccess) {
  try {
    // Step 1: Create order on server
    const orderData = await apiPost('/payment/create-order', { planId });

    // Step 2: Open Razorpay checkout
    const options = {
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: 'IRONFORGE GYM',
      description: `${planName} Membership`,
      order_id: orderData.orderId,
      theme: { color: '#FF562C' },
      modal: {
        ondismiss: function () {
          showToast('Payment cancelled', 'error');
        }
      },
      handler: async function (response) {
        try {
          // Step 3: Verify payment on server
          const result = await apiPost('/payment/verify', {
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
            planId
          });

          if (result.success) {
            showToast('Payment successful!', 'success');
            if (onSuccess) onSuccess(result.receipt);
          }
        } catch (err) {
          showToast('Payment verification failed: ' + err.message, 'error');
        }
      }
    };

    const rzp = new Razorpay(options);
    rzp.on('payment.failed', function (response) {
      showToast('Payment failed: ' + response.error.description, 'error');
    });
    rzp.open();
  } catch (err) {
    showToast('Failed to initiate payment: ' + err.message, 'error');
  }
}
