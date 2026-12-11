import mongoose from 'mongoose';
import { Message } from './models/Message.js';

await mongoose.connect(process.env.MONGODB_URI);
await Message.deleteMany({});
await Message.insertMany([
  { roomId: 'appeal-hub', senderUid: 'system', senderName: 'S3T Moderator', text: 'Welcome to the Community Appeal Hub. Share verified 60fps handcam evidence only.' },
  { roomId: 'hen-ho', senderUid: 'system', senderName: 'S3T Moderator', text: 'Welcome to Hẹn Hò Nhưng Không Yêu – tactical debate room for Khiem & Huong Giang.' },
]);
console.log('Seeded 2 welcome messages');
await mongoose.disconnect();