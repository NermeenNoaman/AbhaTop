import api from './api';

export interface ChatMessage {
  id: number;
  roomId: number;
  senderId: string;
  senderName?: string;
  messageBody: string;
  sentAt: string;
}

export interface ChatRoom {
  roomId: number; 
  guideId: number;
  guideUserId?: string;
  guideName: string;
  guideNameEn?: string;
  guidePhoto?: string;
  touristId: string;
  touristUserId?: string;
  touristName: string;
  touristPhoto?: string;
  otherPartyName: string; 
  lastMessage?: string;
  /** Populated by /Chat/my-rooms */
  lastMessageTime?: string;
  /** Populated by /AdminChat/all-rooms (same semantic value, different field name) */
  lastMessageDate?: string;
  createdAt?: string;
  unreadCount?: number;
  messageCount?: number;
}

export const chatService = {
  // 1. Create/Get a Room
  createRoom: async (guideId: number): Promise<ChatRoom> => {
    const response = await api.post('/Chat/rooms', { guideId });
    return response.data;
  },

  // 2. Send a Message
  sendMessage: async (roomId: number | string, messageBody: string): Promise<ChatMessage> => {
    // Force a clean integer ID
    const cleanRoomId = parseInt(String(roomId).split(':')[0].trim());
    
    const response = await api.post('/Chat/messages', {
      roomId: cleanRoomId,
      messageBody
    });
    return response.data;
  },

  // 3. Get Chat History
  getRoomHistory: async (id: number | string): Promise<ChatMessage[]> => {
    // Force the ID to be a clean string and remove any suffixes like ':1'
    const cleanId = parseInt(String(id).split(':')[0].trim());
    
    // Use the exact stable 'history' route with the CLEAN ID as requested
    const response = await api.get(`Chat/history/${cleanId}`);
    
    console.log("Fetching History for Clean ID:", cleanId);
    return response.data;
  },

  // 4. Get My Rooms
  getMyRooms: async (): Promise<ChatRoom[]> => {
    const response = await api.get('/Chat/my-rooms');
    return response.data;
  },

  // 5. Admin View All Rooms
  getAdminAllRooms: async (): Promise<any[]> => {
    const response = await api.get('/AdminChat/all-rooms');
    return response.data;
  },

  // 6. Admin View Room Messages
  getAdminRoomMessages: async (roomId: number): Promise<any[]> => {
    const response = await api.get(`AdminChat/room-messages/${roomId}`);
    return response.data;
  }
};
