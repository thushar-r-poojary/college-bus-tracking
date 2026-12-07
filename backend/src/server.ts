import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import connectDB from './config/db.js';
import dotenv from 'dotenv';

dotenv.config();

// Connect to Database
connectDB();

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket) => {
  console.log(`Socket Connected: ${socket.id}`);

  // Student joining a room to listen for a specific bus
  socket.on('student:joinBusRoom', ({ busId }) => {
    socket.join(`bus_${busId}`);
    console.log(`Socket ${socket.id} joined room bus_${busId}`);
  });

  // Admin joining a room to listen for all buses
  socket.on('admin:joinRoom', () => {
    socket.join('admin_room');
    console.log(`Socket ${socket.id} joined admin_room`);
  });

  // Driver sending location updates
  socket.on('driver:locationUpdate', (data) => {
    const { busId, latitude, longitude, speed } = data;
    const locationData = {
      busId,
      latitude,
      longitude,
      speed,
      timestamp: new Date().toISOString(),
    };
    
    // Broadcast to all students in this bus's room
    io.to(`bus_${busId}`).emit('bus:location', locationData);
    
    // Broadcast to admins
    io.to('admin_room').emit('admin:busLocation', locationData);
  });

  socket.on('driver:startTrip', ({ busId }) => {
    io.to(`bus_${busId}`).emit('bus:status', { busId, status: 'STARTED' });
  });

  socket.on('driver:endTrip', ({ busId }) => {
    io.to(`bus_${busId}`).emit('bus:status', { busId, status: 'COMPLETED' });
  });

  socket.on('driver:emergency', ({ busId, message }) => {
    io.to(`bus_${busId}`).emit('bus:emergency', { busId, message });
    // Also notify admin room in a real scenario
  });

  socket.on('disconnect', () => {
    console.log(`Socket Disconnected: ${socket.id}`);
  });
});

server.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT} (0.0.0.0)`);
});
