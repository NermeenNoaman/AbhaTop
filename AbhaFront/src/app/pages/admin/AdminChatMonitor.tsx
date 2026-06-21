import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router';
import { chatService } from '../../services/chatService';
import signalrService from '../../services/signalrService';
import { MessageCircle, User, Clock, Eye, ShieldAlert, Loader2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function AdminChatMonitor() {
  const { isRTL } = useLanguage();
  const { roomId: roomIdParam } = useParams<{ roomId?: string }>();
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    loadRooms();
  }, []);

  // Auto-open the room when navigated from AdminBookings with a roomId param
  useEffect(() => {
    if (roomIdParam) {
      const id = Number(roomIdParam);
      if (!isNaN(id) && id > 0) handleViewMessages(id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomIdParam]);

  // ── Real-time SignalR listener: re-sort room list when any message arrives ──
  useEffect(() => {
    const handleReceiveMessage = (arg1: any, arg2: any, arg3?: any) => {
      // Extract chatRoomId from whichever arg holds it
      let chatRoomId: number | undefined;
      let messageBody: string = '';

      if (typeof arg1 === 'number') {
        chatRoomId = arg1;
        messageBody = typeof arg2 === 'object' ? (arg2?.messageBody || arg2?.text || '') : String(arg2 || '');
      } else {
        chatRoomId = typeof arg3 === 'number' ? arg3 : undefined;
        messageBody = typeof arg2 === 'string' ? arg2 : (arg2?.messageBody || '');
      }

      if (chatRoomId && !isNaN(chatRoomId)) {
        const now = new Date().toISOString();
        setRooms(prev => {
          const updated = prev.map(room =>
            room.roomId === chatRoomId
              ? {
                  ...room,
                  lastMessage: messageBody || room.lastMessage,
                  // Keep both field names in sync so sortRooms always has a value
                  lastMessageTime: now,
                  lastMessageDate: now,
                  messageCount: (room.messageCount || 0) + 1,
                }
              : room
          );
          // Instantly re-sort: active room flies to position 0
          return [...updated].sort((a, b) => {
            const tA = a.lastMessageTime || a.lastMessageDate || a.createdAt || '';
            const tB = b.lastMessageTime || b.lastMessageDate || b.createdAt || '';
            return new Date(tB).getTime() - new Date(tA).getTime();
          });
        });
      }
    };

    signalrService.startConnection().then(() => {
      signalrService.onReceiveMessage(handleReceiveMessage);
    });

    return () => {
      signalrService.offReceiveMessage(handleReceiveMessage);
    };
  }, []);

  // Auto-scroll handled natively by flex-col-reverse

  const loadRooms = async () => {
    try {
      setLoading(true);
      const data = await chatService.getAdminAllRooms();
      // Sort descending by latest message timestamp on initial load
      const sorted = [...data].sort((a, b) => {
        const tA = a.lastMessageTime || a.lastMessageDate || a.createdAt || '';
        const tB = b.lastMessageTime || b.lastMessageDate || b.createdAt || '';
        return new Date(tB).getTime() - new Date(tA).getTime();
      });
      setRooms(sorted);
    } catch (error) {
      console.error('Failed to load rooms:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewMessages = async (roomId: number) => {
    try {
      setSelectedRoomId(roomId);
      setLoadingMessages(true);
      const data = await chatService.getAdminRoomMessages(roomId);
      setMessages(data);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setLoadingMessages(false);
    }
  };

  const formatTime = (dateStr: string) => {
    if (!dateStr) return '';
    const safeDateStr = dateStr.endsWith('Z') ? dateStr : dateStr + 'Z';
    return new Date(safeDateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  /**
   * Returns a human-readable Arabic date label for the chat date separator.
   * - Today     → "اليوم"
   * - Yesterday → "أمس"
   * - Older     → e.g. "الأحد، ٢٤ مايو"
   */
  const formatChatDate = (dateStr: string): string => {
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
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Custom Scrollbar Styles */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #E5E7EB;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: #D1D5DB;
        }
      `}</style>

      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black text-[#1e293b]">
              {isRTL ? 'مراقب المحادثات' : 'Chat Monitor'}
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {isRTL ? 'عرض وإدارة جميع المحادثات النشطة بين السياح والمرشدين' : 'View and oversee all active chats between tourists and guides'}
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 rounded-xl">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-bold text-amber-700">
              {isRTL ? 'وضع المراقبة فقط' : 'Monitoring Mode Only'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Rooms List */}
          <div className="lg:col-span-5 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col" style={{ height: 'calc(100vh - 200px)' }}>
            <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
              <h3 className="font-bold text-gray-700 flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#d4af37]" />
                {isRTL ? 'المحادثات النشطة' : 'Active Chats'}
              </h3>
              <span className="bg-white px-2 py-1 rounded-lg text-[10px] font-bold text-gray-400 border border-gray-100">
                {rooms.length} {isRTL ? 'غرفة' : 'Rooms'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-gray-50">
              {loading ? (
                <div className="p-12 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#d4af37]" />
                </div>
              ) : rooms.length === 0 ? (
                <div className="p-12 text-center">
                  <MessageCircle className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400 text-sm">{isRTL ? 'لا توجد محادثات نشطة' : 'No active chats found'}</p>
                </div>
              ) : (
                rooms.map((room) => (
                  <button
                    key={room.roomId}
                    onClick={() => handleViewMessages(room.roomId)}
                    className={`w-full p-4 flex flex-col gap-2 text-right hover:bg-gray-50 transition-colors ${selectedRoomId === room.roomId ? 'bg-amber-50/50 border-r-4 border-[#d4af37]' : ''}`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-gray-400">{formatTime(room.lastMessageTime || room.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex flex-col items-end">
                          <span className="font-bold text-sm text-[#1e293b]">{room.touristName}</span>
                          <span className="text-[10px] text-gray-400 flex items-center gap-1">
                            {isRTL ? 'مع' : 'with'} {room.guideName}
                          </span>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-[#d4af37]/10 flex items-center justify-center">
                          <User className="w-5 h-5 text-[#d4af37]" />
                        </div>
                      </div>
                    </div>
                    {room.lastMessage && (
                      <p className="text-xs text-gray-500 truncate mt-1">
                        {room.lastMessage}
                      </p>
                    )}
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-[10px] font-bold text-[#1e293b]/60 bg-[#1e293b]/5 px-2 py-0.5 rounded-full">
                        {room.messageCount} {isRTL ? 'رسالة' : 'messages'}
                      </span>
                      <Eye className="w-3 h-3 text-gray-300" />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Messages View */}
          <div className="lg:col-span-7 bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col overflow-hidden" style={{ height: 'calc(100vh - 200px)' }}>
            {selectedRoomId ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#1e293b]/10 flex items-center justify-center">
                      <MessageCircle className="w-4 h-4 text-[#1e293b]" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[#1e293b]">
                        {rooms.find(r => r.roomId === selectedRoomId)?.touristName} & {rooms.find(r => r.roomId === selectedRoomId)?.guideName}
                      </h4>
                      <p className="text-[10px] text-gray-400">{isRTL ? 'مراقبة المحادثة' : 'Chat Monitoring'}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleViewMessages(selectedRoomId)} 
                    className="p-2 hover:bg-white rounded-lg transition-colors text-gray-400"
                    title={isRTL ? 'تحديث' : 'Refresh'}
                  >
                    <Clock className="w-4 h-4" />
                  </button>
                </div>

                {/* Messages List */}
                <div className="flex-1 p-6 overflow-y-auto custom-scrollbar bg-[#f0f2f5] flex flex-col-reverse gap-2">
                  {loadingMessages ? (
                    <div className="flex-1 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 animate-spin text-[#d4af37]" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 italic">
                      {isRTL ? 'لا توجد رسائل بعد' : 'No messages in this chat yet'}
                    </div>
                  ) : (
                    [...messages].reverse().map((msg, idx, arr) => {
                      const isTourist = msg.isTourist;
                      const nextMsg = arr[idx + 1];
                      
                      const safeSentAt = msg.sentAt.endsWith('Z') ? msg.sentAt : msg.sentAt + 'Z';
                      const safeNextSentAt = nextMsg ? (nextMsg.sentAt.endsWith('Z') ? nextMsg.sentAt : nextMsg.sentAt + 'Z') : null;
                      
                      const showDate =
                        !nextMsg ||
                        new Date(safeNextSentAt).toDateString() !== new Date(safeSentAt).toDateString();

                      return (
                        <div key={msg.id || idx}>
                          {/* Date separator — rendered BEFORE the bubble (visually above in reversed layout) */}
                          {showDate && (
                            <div className="flex items-center gap-4 my-4">
                              <div className="flex-1 h-[1px] bg-gray-200"></div>
                              <span className="text-[10px] font-bold text-gray-400 bg-white px-3 py-1 rounded-full border border-gray-100 shadow-sm whitespace-nowrap" dir="rtl">
                                {formatChatDate(msg.sentAt)}
                              </span>
                              <div className="flex-1 h-[1px] bg-gray-200"></div>
                            </div>
                          )}

                          <div className={`flex flex-col ${isTourist ? 'items-end' : 'items-start'} w-full group mb-4`}>
                            {/* Header Info (Name & Time aligned with bubble) */}
                            <div className={`flex items-center gap-2 mb-1 px-1 ${isTourist ? 'flex-row-reverse' : 'flex-row'}`}>
                              <span className="text-[10px] font-black text-gray-500">
                                {msg.senderName}
                              </span>
                              <span className="text-[9px] text-gray-400" dir="ltr">
                                {formatTime(msg.sentAt)}
                              </span>
                            </div>

                            {/* Message Bubble */}
                            <div className={`
                              max-w-[80%] p-3 shadow-sm text-sm leading-relaxed whitespace-pre-wrap
                              ${isTourist 
                                ? 'bg-white text-gray-800 border border-gray-200 rounded-2xl rounded-tr-none text-right' 
                                : 'bg-[#F3F4F6] text-gray-800 rounded-2xl rounded-tl-none text-left'
                              }
                            `}>
                              {msg.messageBody}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Footer - Read Only Notice */}
                <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-gray-400" />
                  <p className="text-xs text-gray-400 font-medium">
                    {isRTL ? 'هذه المحادثة للقراءة فقط لمراقب النظام' : 'This conversation is read-only for system monitors'}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                  <Eye className="w-10 h-10 text-gray-200" />
                </div>
                <h3 className="font-bold text-[#1e293b]">{isRTL ? 'اختر محادثة للمراقبة' : 'Select a chat to monitor'}</h3>
                <p className="text-gray-400 text-sm mt-2 max-w-xs mx-auto">
                  {isRTL ? 'انقر على أي غرفة من القائمة الجانبية لعرض سجل الرسائل الكامل' : 'Click on any room from the side list to view the full message history'}
                </p>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
