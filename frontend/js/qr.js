/* ═══════════════════════════════════════════
   IRONFORGE GYM — QR Code Module
   ═══════════════════════════════════════════ */

// Generate QR code for member check-in
function generateMemberQR(containerId, userId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Clear previous QR
  container.innerHTML = '';

  // Create today's payload: userId_YYYY-MM-DD
  const today = new Date();
  const dateStr = today.getFullYear() + '-' +
    String(today.getMonth() + 1).padStart(2, '0') + '-' +
    String(today.getDate()).padStart(2, '0');
  const payload = `${userId}_${dateStr}`;

  // Create canvas for QR
  const canvas = document.createElement('canvas');
  container.appendChild(canvas);

  // Generate QR using qrcode.js library
  if (typeof QRCode !== 'undefined') {
    QRCode.toCanvas(canvas, payload, {
      width: window.innerWidth < 768 ? 200 : 280,
      margin: 2,
      color: {
        dark: '#F5F5F5',
        light: '#252525'
      }
    }, function (error) {
      if (error) {
        console.error('QR generation error:', error);
        container.innerHTML = '<p style="color:#FF562C;">Failed to generate QR code</p>';
      }
    });
  } else {
    container.innerHTML = '<p style="color:#888;">QR library not loaded</p>';
  }
}

// Initialize QR Scanner (for admin)
function initQRScanner(containerId, onScan) {
  if (typeof Html5QrcodeScanner === 'undefined') {
    document.getElementById(containerId).innerHTML =
      '<p style="color:#FF562C;">QR Scanner library not loaded</p>';
    return null;
  }

  const scanner = new Html5QrcodeScanner(containerId, {
    fps: 10,
    qrbox: { width: 250, height: 250 },
    rememberLastUsedCamera: true
  });

  scanner.render(
    // Success callback
    async (decodedText) => {
      scanner.pause(true);
      if (onScan) {
        await onScan(decodedText);
      }
      // Resume after 3 seconds
      setTimeout(() => {
        try { scanner.resume(); } catch (e) { /* ignore */ }
      }, 3000);
    },
    // Error callback
    (error) => {
      // Ignore scan errors (they fire continuously while searching)
    }
  );

  return scanner;
}
