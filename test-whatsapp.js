const { WhatsAppWebJsAdapter } = require('./dist/engine/adapters/whatsapp-web-js.adapter');

console.log('Testing WhatsAppWebJsAdapter initialization with Chrome executable...');

const config = {
  sessionId: 'test-session',
  sessionDataPath: './sessions',
  puppeteer: {
    headless: true,
    args: ['--no-sandbox'],
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  }
};

const adapter = new WhatsAppWebJsAdapter(config);

adapter.initialize({
  onStateChanged: (status) => {
    console.log('Status changed:', status);
  },
  onQRCode: (qr) => {
    console.log('QR Code received (as data URL):', qr ? '(data URL present)' : 'null');
  },
  onReady: (phoneNumber, pushName) => {
    console.log('Ready! Phone:', phoneNumber, 'PushName:', pushName);
  },
  onAuthenticated: () => {
    console.log('Authenticated');
  },
  onDisconnected: (reason) => {
    console.log('Disconnected:', reason);
  },
  onError: (error) => {
    console.log('Error:', error);
  },
  onMessageCreate: (msg) => {
    console.log('Message created:', msg);
  },
  onMessage: (msg) => {
    console.log('Message received:', msg);
  },
  onMessageAck: (id, ack) => {
    console.log('Message ack:', id, ack);
  }
}).catch(err => {
  console.log('Initialization failed with error:', err);
});

process.on('unhandledRejection', (reason) => {
  console.log('Unhandled rejection:', reason);
});