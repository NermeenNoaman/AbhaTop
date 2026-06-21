import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, ArrowLeft, MessageCircle, User, Shield, Loader2, Calendar } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { useLanguage } from '../context/LanguageContext';
import { guideService } from '../services/guideService';
import { getFullImageUrl } from '../services/api';

/**
 * Returns a human-readable Arabic date label for the chat date separator.
 * - Today   → "اليوم"
 * - Yesterday → "أمس"
 * - Older   → e.g. "الأحد، ٢٤ مايو"
 */
function formatChatDate(dateStr: string): string {
  const date = new Date(dateStr);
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

export function ChatWidget() {
  const { isOpen, setIsOpen, rooms, currentRoom, messages, isLoading, openRoom, closeRoom, sendMessage } = useChat();
  const { t, isRTL } = useLanguage();
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const userRole = localStorage.getItem('userRole')?.toLowerCase();
  const isAdmin = userRole === 'admin';

  // Auto-scroll handled natively by flex-col-reverse
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isAdmin) return;
    
    const text = inputText;
    setInputText('');
    await sendMessage(text);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] md:inset-auto md:bottom-24 md:right-8 md:w-[400px] md:h-[600px] flex flex-col bg-white shadow-2xl md:rounded-3xl overflow-hidden border border-gray-100 animate-in fade-in zoom-in duration-300">
        
        {/* Header */}
        <div className="bg-[#111827] text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {currentRoom ? (
              <button onClick={closeRoom} className="hover:bg-white/10 p-1 rounded-full transition-colors">
                <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
              </button>
            ) : (
              <div className="w-10 h-10 bg-[var(--luxury-gold)] rounded-full flex items-center justify-center text-[#111827]">
                <MessageCircle className="w-6 h-6" />
              </div>
            )}
            <div>
              <h3 className="font-bold text-lg">
                {currentRoom 
                  ? ((isAdmin ? currentRoom.touristName : (currentRoom.guideName || guideService.getGuideById(currentRoom.guideId)?.nameAr)) || (isRTL ? 'محادثة' : 'Chat')) 
                  : t('chat.title')}
              </h3>
              <p className="text-xs text-gray-400">
                {currentRoom ? t('chat.activeNow') : t('chat.subtitle')}
              </p>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="hover:bg-white/10 p-2 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-gray-50 flex flex-col">
          {!currentRoom ? (
            /* Rooms List */
            <div className="flex-1 p-4 space-y-3">
              {rooms.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <MessageCircle className="w-8 h-8 text-gray-300" />
                  </div>
                  <h4 className="font-bold text-gray-600 mb-2">{t('chat.noChats')}</h4>
                  <p className="text-sm text-gray-400">{t('chat.noChatsDesc')}</p>
                </div>
              ) : (
                rooms.map(room => {
                  const guide = !isAdmin ? guideService.getGuideById(room.guideId) : null;
                  const roomName = isAdmin ? room.touristName : (room.guideName || (isRTL ? guide?.nameAr : guide?.name));
                  const roomImage = !isAdmin ? guide?.image : null;

                  return (
                    <button
                      key={room.id}
                      onClick={() => openRoom(room)}
                      className="w-full flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-100 hover:border-[var(--luxury-gold)] hover:shadow-md transition-all text-left"
                      dir={isRTL ? 'rtl' : 'ltr'}
                    >
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-[var(--luxury-gold)] shrink-0 overflow-hidden border border-gray-50">
                        {roomImage ? (
                          <img src={getFullImageUrl(roomImage)} alt="" className="w-full h-full object-cover" />
                        ) : (
                          isAdmin ? <User className="w-6 h-6" /> : <Shield className="w-6 h-6" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="font-bold text-gray-900 truncate">
                            {roomName || (isRTL ? 'مستخدم' : 'User')}
                          </h4>
                          <span className="text-[10px] text-gray-400 whitespace-nowrap ml-2">
                            {room.lastMessageTime ? new Date(room.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 truncate">
                          {room.lastMessage || (isRTL ? 'انقر لبدء المحادثة' : 'Click to start chatting')}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 p-4 flex flex-col-reverse gap-4 overflow-y-auto">
                {isLoading ? (
                  <div className="h-full flex items-center justify-center">
                    <Loader2 className="w-8 h-8 text-[var(--luxury-gold)] animate-spin" />
                  </div>
                ) : (
                  <>
                    {(() => {
                      const renderedMessages = [...messages].reverse();
                      return renderedMessages.map((msg, idx) => {
                        const isMe = msg.senderId === localStorage.getItem('userId');

                        // Compare with the next item in the reversed array (= chronologically older message)
                        const nextMsg = renderedMessages[idx + 1];
                        const currentDateString = new Date(msg.sentAt).toDateString();
                        const nextDateString    = nextMsg ? new Date(nextMsg.sentAt).toDateString() : null;
                        const showDateDivider   = currentDateString !== nextDateString;

                        return (
                          <div key={idx} className="flex flex-col w-full">
                            {/* Message Bubble */}
                            <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                              <div
                                className={`max-w-[80%] p-3 rounded-2xl shadow-sm ${
                                  isMe
                                    ? 'bg-[var(--luxury-gold)] text-black rounded-tr-none'
                                    : 'bg-white text-gray-800 rounded-tl-none border border-gray-100'
                                }`}
                              >
                                <p className="text-sm leading-relaxed">{msg.messageBody}</p>
                                <span className={`text-[10px] mt-1 block ${isMe ? 'text-black/50' : 'text-gray-400'}`}>
                                  {new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>

                            {/* Date Separator — rendered BELOW bubble (visually ABOVE in flex-col-reverse) */}
                            {showDateDivider && (
                              <div className="flex items-center justify-center my-4 w-full">
                                <div className="flex-grow border-t border-gray-200" />
                                <span className="mx-3 text-[10px] font-bold text-gray-400 bg-gray-100 px-3 py-1 rounded-full shadow-sm whitespace-nowrap" dir="rtl">
                                  {formatChatDate(msg.sentAt)}
                                </span>
                                <div className="flex-grow border-t border-gray-200" />
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </>
                )}
              </div>

              {/* Input Area */}
              <div className="p-4 bg-white border-t border-gray-100">
                {isAdmin ? (
                  <div className="p-3 bg-red-50 text-red-600 rounded-xl text-center text-sm font-medium flex items-center justify-center gap-2 border border-red-100">
                    <Shield className="w-4 h-4" />
                    {t('chat.adminNote')}
                  </div>
                ) : (
                  <form onSubmit={handleSend} className="flex gap-2">
                    <input
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder={t('chat.typeMessage')}
                      className={`flex-1 bg-gray-100 border-none rounded-xl py-3 px-4 focus:ring-2 focus:ring-[var(--luxury-gold)] outline-none text-sm font-medium ${isRTL ? 'text-right' : 'text-left'}`}
                    />
                    <button
                      type="submit"
                      disabled={!inputText.trim()}
                      className="bg-[var(--luxury-gold)] text-black p-3 rounded-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100"
                    >
                      <Send className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </AnimatePresence>
  );
}
