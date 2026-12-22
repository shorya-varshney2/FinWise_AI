import app from './app.js';
import { connectToDatabase } from './config/db.js';
import { env } from './config/env.js';

try {
  await connectToDatabase();
  console.log('MongoDB connected successfully');
} catch (error) {
  const errorType = error instanceof Error ? error.name : 'Unknown error';
  console.error(
    `MongoDB connection failed (${errorType}). Verify MONGODB_URI and Atlas Network Access.`,
  );
  process.exit(1);
}

const server = app.listen(env.port, () => {
  console.log(`FinWise AI Backend listening on http://localhost:${env.port}`);
});

server.on('error', (error) => {
  console.error('Failed to start FinWise AI Backend:', error);
  process.exitCode = 1;
});
