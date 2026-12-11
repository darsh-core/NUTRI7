const app = require('./app');
const { ensureQwenWarm } = require('./routes/foodRoutes');
const { exec } = require('child_process');

const PORT = process.env.PORT || 5005;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Nutri7 Backend API is running on http://0.0.0.0:${PORT}`);

  // Auto-reverse port 5005 for USB-connected Android devices
  exec('adb reverse tcp:5005 tcp:5005', (err) => {
    if (!err) {
      console.log('📱 adb reverse tcp:5005 active for connected Android devices');
    }
  });

  // Pre-warm Qwen 2.5 in Ollama GPU VRAM in background for instant responses
  ensureQwenWarm().then((ok) => {
    if (ok) {
      console.log('⚡ Qwen 2.5 is armed and running in background');
    }
  });
});
