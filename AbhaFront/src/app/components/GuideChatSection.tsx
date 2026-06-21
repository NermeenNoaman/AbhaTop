import { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, User, Send, Loader2, ChevronRight, Clock, CheckCircle, Search } from 'lucide-react';
import { chatService, ChatRoom, ChatMessage } from '../services/chatService';
import signalrService from '../services/signalrService';

import { parseUserIdFromToken } from '../services/authService';

/**
 * Gets the logged-in user's ApplicationUser.Id (integer stored as string).
 * Priority:
 *   1. localStorage key 'userId' (set by saveAuthToStorage after the fix)
 *   2. Decode live from the JWT token stored in localStorage
 *
 * If the ID is found via JWT decode and was not yet in localStorage,
 * it is written there so future renders skip the decode step.
 */
const getStoredUserId = (): string => {
  // 1. Try every casing of the stored key
  const direct =
    localStorage.getItem('userId') ??
    localStorage.getItem('UserId') ??
    localStorage.getItem('userid') ??
    null;
  if (direct && direct !== '') return direct;

  // 2. Decode from JWT as a fallback (for users already logged in before the fix)
  const token = localStorage.getItem('token') ?? '';
  const fromToken = parseUserIdFromToken(token);
  if (fromToken) {
    // Cache it so we don't decode on every render
    localStorage.setItem('userId', fromToken);
    console.log('[GuideChatSection] userId was missing from localStorage — extracted from JWT:', fromToken);
  }
  return fromToken;
};

function formatTime(dateStr?: string) {
  if (!dateStr) return '';
  const safeDateStr = dateStr.endsWith('Z') ? dateStr : dateStr + 'Z';
  return new Date(safeDateStr).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/**
 * Returns a human-readable Arabic date label for the chat date separator.
 * - Today     → "اليوم"
 * - Yesterday → "أمس"
 * - Older     → e.g. "الأحد، ٢٤ مايو"
 */
function formatChatDate(dateStr: string): string {
  const safeDateStr = dateStr.endsWith('Z') ? dateStr : dateStr + 'Z';
  const date = new Date(safeDateStr);
  const now  = new Date();

  const startOfToday     = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 86_400_000);
  const startOfDate      = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (startOfDate.getTime() === startOfToday.getTime())     return 'اليوم';
  if (startOfDate.getTime() === startOfYesterday.getTime()) return 'أمس';

  return date.toLocaleDateString('ar-SA', {
    weekday: 'long',
    day:     'numeric',
    month:   'long',
  });
}

/** Formats a date for the sidebar room list (time if today, short date otherwise) */
function formatDate(dateStr?: string) {
  if (!dateStr) return '';
  const safeDateStr = dateStr.endsWith('Z') ? dateStr : dateStr + 'Z';
  const d = new Date(safeDateStr);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return formatTime(dateStr);
  return d.toLocaleDateString('ar-SA', { day: 'numeric', month: 'short' });
}

// Extract subject hint from first message
function extractSubject(firstMsg?: string) {
  if (!firstMsg) return null;
  const match = firstMsg.match(/(?:استفسار عن|عن عرض|بخصوص)\s+(.+)/);
  return match ? match[1].trim() : null;
}

export function GuideChatSection() {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [activeRoomId, setActiveRoomId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Read userId inside component so it's always fresh after login
  const currentUserId = getStoredUserId();
  console.log('[GuideChatSection] Current Logged In ID:', currentUserId);

  // Fetch rooms
  useEffect(() => {
    const load = async () => {
      try {
        await signalrService.startConnection();
        const myRooms = await chatService.getMyRooms();
        const rooms = Array.isArray(myRooms) ? myRooms : [];
        // Sort descending by latest message timestamp right after fetching
        const sorted = [...rooms].sort((a, b) => {
          const tA = a.lastMessageTime || a.lastMessageDate || a.createdAt || '';
          const tB = b.lastMessageTime || b.lastMessageDate || b.createdAt || '';
          return new Date(tB).getTime() - new Date(tA).getTime();
        });
        setRooms(sorted);
      } catch (e) {
        console.error('Failed to fetch rooms', e);
      } finally {
        setLoadingRooms(false);
      }
    };
    load();

    // Real-time incoming messages
    const onMessage = (userId: string, messageBody: string) => {
      const incoming: ChatMessage = {
        id: Date.now(),
        roomId: activeRoomId || 0,
        senderId: userId,
        messageBody,
        sentAt: new Date().toISOString(),
      };
      setMessages(prev => {
        if (String(userId) === String(currentUserId)) {
          const isDupe = prev.some(m => m.messageBody === messageBody && (Date.now() - new Date(m.sentAt.endsWith('Z') ? m.sentAt : m.sentAt + 'Z').getTime()) < 5000);
          if (isDupe) return prev;
        }
        return [...prev, incoming];
      });

      // Update room's last message timestamp and re-sort so it jumps to the top
      const now = new Date().toISOString();
      setRooms(prev => {
        const updated = prev.map(r =>
          r.roomId === (activeRoomId || 0)
            ? { ...r, lastMessage: messageBody, lastMessageTime: now, lastMessageDate: now }
            : r
        );
        return [...updated].sort((a, b) => {
          const tA = a.lastMessageTime || a.lastMessageDate || a.createdAt || '';
          const tB = b.lastMessageTime || b.lastMessageDate || b.createdAt || '';
          return new Date(tB).getTime() - new Date(tA).getTime();
        });
      });
    };
    signalrService.onReceiveMessage(onMessage);

    const handleLiveNotificationForGuide = (incomingRoomId: number) => {
      // If the guide is not currently viewing this specific room, update the badge count live
      if (activeRoomId !== incomingRoomId) {
        const now = new Date().toISOString();
        setRooms((prevRooms) => {
          const updated = prevRooms.map((room) => {
            if (room.roomId === incomingRoomId) {
              return {
                ...room,
                unreadCount: (room.unreadCount || 0) + 1,
                // Stamp the latest time so the sort places this room at the top
                lastMessageTime: now,
                lastMessageDate: now,
              };
            }
            return room;
          });
          // Sort by lastMessageTime descending (not unreadCount) — most recent activity wins
          return [...updated].sort((a, b) => {
            const tA = a.lastMessageTime || a.lastMessageDate || a.createdAt || '';
            const tB = b.lastMessageTime || b.lastMessageDate || b.createdAt || '';
            return new Date(tB).getTime() - new Date(tA).getTime();
          });
        });
      }
    };
    signalrService.on("UpdateUnreadNotification", handleLiveNotificationForGuide);

    return () => {
      signalrService.offReceiveMessage(onMessage);
      signalrService.off("UpdateUnreadNotification", handleLiveNotificationForGuide);
    };
  }, [activeRoomId]);

  // Auto scroll handled natively by flex-col-reverse

  const handleSelectRoom = useCallback(async (room: ChatRoom) => {
    if (activeRoomId === room.roomId) return;
    
    try {
      setLoadingMessages(true);
      setActiveRoom(room);
      setActiveRoomId(room.roomId);
      setMessages([]);
      
      // Auto-reset count immediately locally
      setRooms(prev => prev.map(r => r.roomId === room.roomId ? { ...r, unreadCount: 0 } : r));
      
      const history = await chatService.getRoomHistory(room.roomId);
      setMessages(Array.isArray(history) ? history : []);
      
      await signalrService.joinRoom(room.roomId);
    } catch (e) {
      console.error('Failed to load history', e);
    } finally {
      setLoadingMessages(false);
    }
  }, [activeRoomId]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeRoomId || !newMessage.trim() || sending) return;
    const text = newMessage.trim();
    setNewMessage('');
    setSending(true);

    const tempId = Date.now();
    const tempMsg: ChatMessage = {
      id: tempId,
      roomId: activeRoomId,
      senderId: currentUserId,
      messageBody: text,
      sentAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      await chatService.sendMessage(activeRoomId, text);
    } catch (err) {
      console.error('Send failed', err);
      setNewMessage(text);
      setMessages(prev => prev.filter(m => m.id !== tempId));
    } finally {
      setSending(false);
    }
  };

  const filteredRooms = rooms.filter(r =>
    (r.otherPartyName || r.touristName || '').toLowerCase().includes(search.toLowerCase())
  );

  const subject = extractSubject(messages[0]?.messageBody);

  return (
    <div className="flex rounded-3xl overflow-hidden border border-gray-100 shadow-xl bg-white" style={{ height: '75vh', minHeight: 520 }}>

      {/* ─── Sidebar ─── */}
      <div className="w-72 flex-shrink-0 border-l border-gray-100 flex flex-col bg-[#fafafa]">
        {/* Search */}
        <div className="p-4 border-b border-gray-100">
          <h3 className="text-base font-medium text-gray-800 mb-3 flex items-center gap-2">
            <MessageCircle className="w-4 h-4" />
            رسائل السياح
          </h3>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث..."
              className="w-full bg-white border border-gray-100 rounded-xl px-4 py-2 pr-9 text-sm outline-none focus:border-[#d4af37]/50 text-right"
              style={{ fontFamily: 'var(--font-sans)' }}
            />
          </div>
        </div>

        {/* Room List */}
        <div className="flex-1 overflow-y-auto">
          {loadingRooms ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-[#d4af37]" />
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="text-center py-16 px-4">
              <MessageCircle className="w-10 h-10 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 text-sm" style={{ fontFamily: 'var(--font-sans)' }}>لا توجد محادثات بعد</p>
            </div>
          ) : (
            filteredRooms.map(room => (
              <button
                key={room.roomId}
                onClick={() => handleSelectRoom(room)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 border-b border-gray-50 hover:bg-white transition-all text-right relative ${activeRoomId === room.roomId ? 'bg-white border-r-2 border-r-[#d4af37]' : ''}`}
              >
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1e293b]/10 to-[#d4af37]/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-[#1e293b]/40" />
                  </div>
                  {(room.unreadCount || 0) > 0 && (
                    <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold ring-2 ring-white animate-pulse shadow-sm">
                      {room.unreadCount}
                    </div>
                  )}
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-gray-400 flex-shrink-0">
                      {formatDate(room.lastMessageTime || room.createdAt)}
                    </span>
                    <span className="font-medium text-gray-800 text-sm truncate" style={{ fontFamily: 'var(--font-sans)' }}>
                      {room.otherPartyName || room.touristName || 'سائح'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 truncate mt-0.5 text-right" style={{ fontFamily: 'var(--font-sans)' }}>
                    {room.lastMessage || 'اضغط لفتح المحادثة'}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ─── Chat Window ─── */}
      {activeRoom && activeRoomId ? (
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Chat Header */}
          <div className="px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1e293b]/10 to-[#d4af37]/10 flex items-center justify-center">
                <User className="w-5 h-5 text-[#1e293b]/50" />
              </div>
              <div className="text-right">
                <h4 className="font-medium text-gray-800 text-sm" style={{ fontFamily: 'var(--font-sans)' }}>
                  {activeRoom.otherPartyName || activeRoom.touristName || 'سائح'}
                </h4>
                <p className="text-[11px] text-gray-400" style={{ fontFamily: 'var(--font-sans)' }}>
                  منذ {formatDate(activeRoom.createdAt)}
                </p>
              </div>
            </div>
            {/* Subject Badge */}
            {subject && (
              <div className="px-3 py-1.5 bg-[#d4af37]/10 border border-[#d4af37]/20 rounded-xl">
                <span className="text-xs font-bold text-[#b8860b]" style={{ fontFamily: 'var(--font-sans)' }}>
                  📍 {subject}
                </span>
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col-reverse gap-4 bg-[#fafaf7]">
            {loadingMessages ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-[#d4af37]" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                <MessageCircle className="w-12 h-12 text-gray-200" />
                <p className="text-gray-400 text-sm" style={{ fontFamily: 'var(--font-sans)' }}>لا توجد رسائل بعد. ابدأ المحادثة!</p>
              </div>
            ) : (
              (() => {
                const renderedMessages = [...messages].reverse();
                return renderedMessages.map((msg, idx) => {
                  // Strict string comparison — avoids false positives from Number('') === Number('') = 0
                  const isMe = String(msg.senderId) === String(currentUserId);

                  console.log('Comparison:', {
                    msgSender: msg.senderId,
                    me: currentUserId,
                    result: isMe,
                  });

                  // Compare with next item in reversed array (= chronologically older message)
                  const nextMsg = renderedMessages[idx + 1];
                  
                  const safeSentAt = msg.sentAt.endsWith('Z') ? msg.sentAt : msg.sentAt + 'Z';
                  const safeNextSentAt = nextMsg ? (nextMsg.sentAt.endsWith('Z') ? nextMsg.sentAt : nextMsg.sentAt + 'Z') : null;
                  
                  const currentDateString = new Date(safeSentAt).toDateString();
                  const nextDateString    = safeNextSentAt ? new Date(safeNextSentAt).toDateString() : null;
                  const showDateDivider   = currentDateString !== nextDateString;

                  return (
                    // Outer wrapper: holds bubble + optional date separator
                    <div key={msg.id ?? idx} className="flex flex-col w-full">

                      {/* Date Separator — rendered BEFORE bubble (visually ABOVE in flex-col-reverse) */}
                      {showDateDivider && (
                        <div className="flex items-center justify-center my-4 w-full">
                          <div className="flex-grow border-t border-gray-200" />
                          <span
                            className="mx-3 text-[10px] font-bold text-gray-500 bg-white border border-gray-100 px-3 py-1 rounded-full shadow-sm whitespace-nowrap"
                            dir="rtl"
                          >
                            {formatChatDate(msg.sentAt)}
                          </span>
                          <div className="flex-grow border-t border-gray-200" />
                        </div>
                      )}

                      {/* Outer row: pushes the whole group left or right */}
                      <div className={`flex w-full mb-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                        {/* Inner column: bubble + timestamp, shrinks to content width */}
                        <div className={`flex flex-col max-w-[70%] ${
                          isMe ? 'items-end' : 'items-start'
                        }`}>

                          {/* Bubble — w-fit shrinks to text length */}
                          <div className={`w-fit px-3 py-2 rounded-lg shadow-sm ${
                            isMe
                              ? 'bg-gray-200 text-black rounded-br-none'                    // ME → right, gray
                              : 'bg-white text-black border border-gray-200 rounded-bl-none' // OTHER → left, white
                          }`}>
                            <p style={{ fontFamily: 'var(--font-sans)' }} className="text-sm leading-relaxed whitespace-pre-wrap">
                              {msg.messageBody}
                            </p>
                          </div>

                          {/* Timestamp — always visible, below the bubble */}
                          <div className={`flex items-center gap-1 mt-0.5 ${
                            isMe ? 'justify-end' : 'justify-start'
                          }`}>
                            <Clock className="w-2.5 h-2.5 text-gray-400" />
                            <span className="text-[10px] text-gray-400" style={{ fontFamily: 'var(--font-sans)' }} dir="ltr">
                              {formatTime(msg.sentAt)}
                            </span>
                          </div>

                        </div>
                      </div>

                    </div>
                  );
                });
              })()
            )}
          </div>

          {/* Input */}
          <div className="px-6 py-4 bg-white border-t border-gray-100">
            <form onSubmit={handleSend} className="flex items-center gap-3 bg-gray-50 rounded-2xl border border-gray-100 px-4 py-2 focus-within:border-[#d4af37]/40 transition-all">
              <input
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                placeholder="اكتب ردك على السائح..."
                className="flex-1 bg-transparent outline-none text-sm text-right py-1.5"
                style={{ fontFamily: 'var(--font-sans)' }}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              />
              <button
                type="submit"
                disabled={!newMessage.trim() || sending}
                className="w-9 h-9 bg-gradient-to-r from-[#c5a45e] to-[#d4b26f] text-white rounded-xl flex items-center justify-center hover:opacity-90 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 rotate-180" />}
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="flex-1 flex flex-col items-center justify-center gap-4 bg-[#fafaf7]">
          <div className="w-20 h-20 rounded-3xl bg-white border border-gray-100 shadow-lg flex items-center justify-center">
            <MessageCircle className="w-10 h-10 text-[#d4af37]/30" />
          </div>
          <div className="text-center">
            <h4 className="font-medium text-gray-800 text-lg mb-1" style={{ fontFamily: 'var(--font-sans)' }}>اختر محادثة</h4>
            <p className="text-gray-400 text-sm" style={{ fontFamily: 'var(--font-sans)' }}>اختر محادثة من القائمة لعرض الرسائل</p>
          </div>
        </div>
      )}
    </div>
  );
}
