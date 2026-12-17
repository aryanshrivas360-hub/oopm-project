import { createApp } from './app';

const PORT = Number(process.env.PORT) || 4000;

async function bootstrap(): Promise<void> {
  const app = await createApp();
  app.listen(PORT, () => {
    console.log(`🚗 DriveFlow OOP Backend listening on http://localhost:${PORT}`);
    console.log(`📦 Health endpoint: http://localhost:${PORT}/api/health`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start DriveFlow server:', err);
  process.exit(1);
});
