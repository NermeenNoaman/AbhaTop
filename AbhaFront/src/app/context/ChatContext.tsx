import React, {
  createContext, useContext, useState,
  useEffect, useCallback, useRef,
} from 'react';
import { chatService, ChatRoom } from '../services/chatService';
import signalrService from '../services/signalrService';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChatContextType {
  rooms: ChatRoom[];
  refreshRooms: () => Promise<void>;
  startChatWithGuide: (guideId: string | number) => Promise<void>;

  /** Set of roomIds that have messages the user hasn't opened yet */
  unreadRoomIds: Set<number>;
  /** Convenience: total number of rooms with unread messages */
  totalUnread: number;
  /** Call this when the user opens a room so its badge clears */
  markRoomRead: (roomId: number) => void;
  /** True whenever totalUnread > 0 – drives the navbar red dot */
  hasUnreadMessages: boolean;
  /** Instantly update a room's latest message text and time, and re-sort it to the top */
  updateRoomLatestMessage: (roomId: number, message: string) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Local storage removed in favor of backend unreadCount

// ─── Provider ─────────────────────────────────────────────────────────────────

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);

  // We need a stable ref to rooms inside the SignalR callback
  const roomsRef = useRef<ChatRoom[]>([]);
  roomsRef.current = rooms;

  // ── Refresh rooms from API ──────────────────────────────────────────────────
  const refreshRooms = useCallback(async () => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const userRole = localStorage.getItem('userRole')?.toLowerCase();
    if (!isLoggedIn) return;

    try {
      let fetched: ChatRoom[];
      if (userRole === 'admin' || userRole === 'employee') {
        fetched = await chatService.getAdminAllRooms();
      } else {
        fetched = await chatService.getMyRooms();
      }

      // Sort descending by latest message time — handles both field names returned by the two endpoints
      const sorted = [...fetched].sort((a, b) => {
        const tA = a.lastMessageTime || a.lastMessageDate || a.createdAt || '';
        const tB = b.lastMessageTime || b.lastMessageDate || b.createdAt || '';
        return new Date(tB).getTime() - new Date(tA).getTime();
      });

      setRooms(sorted);
    } catch (err) {
      console.error('Failed to fetch rooms', err);
    }
  }, []);

  // ── Mark a room as read ─────────────────────────────────────────────────────
  const markRoomRead = useCallback((roomId: number) => {
    setRooms(prev => prev.map(r => r.roomId === roomId ? { ...r, unreadCount: 0 } : r));
  }, []);

  // ── Update Room Latest Message (for when current user sends a message) ──
  const updateRoomLatestMessage = useCallback((roomId: number, message: string) => {
    setRooms(prevRooms => {
      const updated = prevRooms.map(r => 
        r.roomId === roomId
          ? { ...r, lastMessage: message, lastMessageTime: new Date().toISOString(), lastMessageDate: new Date().toISOString() }
          : r
      );
      // Re-sort so the just-updated room jumps to the top
      return updated.sort((a, b) => {
        const tA = a.lastMessageTime || a.lastMessageDate || a.createdAt || '';
        const tB = b.lastMessageTime || b.lastMessageDate || b.createdAt || '';
        return new Date(tB).getTime() - new Date(tA).getTime();
      });
    });
  }, []);

  // ── Start chat with guide (legacy helper) ───────────────────────────────────
  const startChatWithGuide = async (guideId: string | number) => {
    if (!guideId) return;
    try {
      const room = await chatService.createRoom(Number(guideId));
      window.location.href = `/chat?roomId=${room.roomId ?? (room as any).id ?? ''}`;
    } catch (err) {
      console.error('Failed to start chat', err);
    }
  };

  // ── Bootstrap: connect SignalR, fetch rooms, listen for new messages ────────
  useEffect(() => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    if (!isLoggedIn) return;

    const userRole = localStorage.getItem('userRole')?.replace(/['"]+/g, '');
    if (userRole === 'Pending' || userRole === 'PendingPayment') {
      console.log('[ChatContext] Skipping SignalR connection because user role is', userRole);
      return;
    }

    signalrService.startConnection();
    refreshRooms();

    // When a real-time message arrives, mark the relevant room as unread
    // (unless it's the currently active room — we can't know that here,
    //  so we always mark it unread; Chat.tsx calls markRoomRead on open)
    const handleReceiveMessage = (arg1: any, arg2: any, arg3?: any) => {
      // Safely extract the payload regardless of backend signature variations:
      // Case 1: (chatRoomId: number, message: any)
      // Case 2: (senderId: string, messageBody: string, roomId?: number)
      let chatRoomId: number | undefined;
      let messageObj: any;

      if (typeof arg1 === 'number') {
        chatRoomId = arg1;
        messageObj = arg2;
      } else {
        chatRoomId = typeof arg3 === 'number' ? arg3 : Number(arg1);
        messageObj = typeof arg2 === 'string' ? { messageBody: arg2, createdAt: new Date().toISOString() } : arg2;
      }

      if (chatRoomId && !isNaN(chatRoomId)) {
        const now = new Date().toISOString();
        // Dynamically push or update the message inside the local rooms list dropdown state
        setRooms(prevRooms => {
          const updatedRooms = prevRooms.map(room => {
            if (room.roomId === chatRoomId) {
              const incrementUnread = (!window.location.pathname.startsWith('/chat') || room.roomId !== chatRoomId);
              return {
                ...room,
                unreadCount: incrementUnread ? (room.unreadCount || 0) + 1 : 0,
                messages: [...((room as any).messages || []), messageObj],
                // Update BOTH timestamp field names so sort works regardless of which API populated the room
                lastMessageTime: now,
                lastMessageDate: now,
                lastMessage: messageObj.messageBody || messageObj.text || room.lastMessage
              };
            }
            return room;
          });
          // Resort instantly so this updated room flies to the absolute top!
          return updatedRooms.sort((a, b) => {
            const tA = a.lastMessageTime || a.lastMessageDate || a.createdAt || '';
            const tB = b.lastMessageTime || b.lastMessageDate || b.createdAt || '';
            return new Date(tB).getTime() - new Date(tA).getTime();
          });
        });
      } else {
        // Fallback: full refresh if we somehow miss the roomId
        setTimeout(() => refreshRooms(), 1000);
      }
    };

    signalrService.onReceiveMessage(handleReceiveMessage);
    return () => signalrService.offReceiveMessage(handleReceiveMessage);
  }, [refreshRooms]);

  const unreadRoomIds = new Set(rooms.filter(r => (r.unreadCount || 0) > 0).map(r => r.roomId));
  const totalUnread = rooms.reduce((sum, room) => sum + (room.unreadCount || 0), 0);
  const hasUnreadMessages = totalUnread > 0;

  return (
    <ChatContext.Provider value={{
      rooms,
      refreshRooms,
      startChatWithGuide,
      unreadRoomIds,
      totalUnread,
      markRoomRead,
      hasUnreadMessages,
      updateRoomLatestMessage,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useChat = () => {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
