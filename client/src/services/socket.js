import { io } from 'socket.io-client';

const socketUrl = import.meta.env.VITE_SOCKET_URL?.trim();
if (!socketUrl) throw new Error('VITE_SOCKET_URL is not configured for this frontend build.');

export const socket = io(socketUrl, { autoConnect: false, reconnection: true });
