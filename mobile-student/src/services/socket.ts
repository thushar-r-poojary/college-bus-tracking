import { io, Socket } from 'socket.io-client';
import { API_URL } from '../api/axios';

const SOCKET_URL = API_URL.replace('/api', '');

let socket: Socket | null = null;

export const initializeSocket = (token: string) => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      auth: { token },
    });
    
    socket.on('connect', () => console.log('Student Socket Connected'));
  }
  return socket;
};

export const getSocket = () => socket;
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
