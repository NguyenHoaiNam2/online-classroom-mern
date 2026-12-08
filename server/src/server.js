const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const http = require('http');
const { Server } = require('socket.io');

const app = require('./app');
const connectDB = require('./config/db');
const { ensureUploadDirs } = require('./utils/fileHelper');
const { registerChatSocket } = require('./socket/chatSocket');

const User = require('./models/User');
const Subject = require('./models/Subject');
const Course = require('./models/Course');
const Enrollment = require('./models/Enrollment');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');
const Message = require('./models/Message');

const ensureModelsAndIndexes = async () => {
  const models = [User, Subject, Course, Enrollment, Assignment, Submission, Message];
  for (const Model of models) {
    try {
      await Model.createCollection();
    } catch (err) {
      if (err.code !== 48 && err.codeName !== 'NamespaceExists') {
        throw err;
      }
    }
    await Model.syncIndexes();
  }
};

const startServer = async () => {
  ensureUploadDirs();
  await connectDB();
  await ensureModelsAndIndexes();

  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true
    }
  });

  app.set('io', io);
  registerChatSocket(io);

  const PORT = Number(process.env.PORT) || 5001;
  await new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(PORT, () => {
      httpServer.removeListener('error', reject);
      console.log(`Server running on port ${PORT}`);
      resolve();
    });
  });

  return { app, server: httpServer, io };
};

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
