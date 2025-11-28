import { db } from "@/firebaseConfig";
import { get, onValue, push, ref, set } from "firebase/database";
import React, { createContext, ReactNode, useEffect, useState } from "react";

export const ChatContext = createContext<{
  users: any[];
  messagesByChat: Record<string, any[]>;
  sendMessage: (
    senderId: string,
    receiverId: string,
    text: string
  ) => Promise<void>;
  openChat: (senderId: string, receiverId: string) => void;
  currentChatId: string | null;
}>({
  users: [],
  messagesByChat: {},
  sendMessage: async () => {},
  openChat: () => {},
  currentChatId: null,
});

export const ChatProvider = ({ children }: { children: ReactNode }) => {
  const [users, setUsers] = useState<any[]>([]);
  const [messagesByChat, setMessagesByChat] = useState<Record<string, any[]>>(
    {}
  );
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [unsubscribeFn, setUnsubscribeFn] = useState<(() => void) | null>(null);

  async function getOrCreateChat(uid1: string, uid2: string) {
    const chatId = [uid1, uid2].sort().join("_");
    const chatRef = ref(db, `chats/${chatId}`);
    const chatSnapshot = await get(chatRef);

    if (!chatSnapshot.exists()) {
      await set(chatRef, {
        participants: {
          [uid1]: true,
          [uid2]: true,
        },
        createdAt: Date.now(),
      });
    }

    return chatId;
  }

  const openChat = async (senderId: string, receiverId: string) => {
    if (!senderId || !receiverId) return;
    if (unsubscribeFn) {
      unsubscribeFn();
    }

    const chatId = await getOrCreateChat(senderId, receiverId);
    setCurrentChatId(chatId);

    const messagesRef = ref(db, `chats/${chatId}/messages`);
    const unsubscribe = onValue(messagesRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const msgs = Object.entries(data).map(([id, msg]: [string, any]) => ({
          id,
          text: msg.text,
          userId: msg.senderId,
          userEmail: msg.userEmail,
          timestamp: new Date(msg.timestamp),
        }));
        msgs.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
        setMessagesByChat((prev) => ({ ...prev, [chatId]: msgs }));
      } else {
        setMessagesByChat((prev) => ({ ...prev, [chatId]: [] }));
      }
    });

    setUnsubscribeFn(() => unsubscribe);
  };

  const sendMessage = async (
    senderId: string,
    receiverId: string,
    text: string
  ) => {
    if (!receiverId) return;

    const chatId = await getOrCreateChat(senderId, receiverId);
    const messagesRef = ref(db, `chats/${chatId}/messages`);

    const newMessage = {
      senderId: senderId,
      text,
      timestamp: Date.now(),
    };

    await push(messagesRef, newMessage);
  };

  useEffect(() => {
    const usersRef = ref(db, "users");
    const unsubscribe = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const usersList = Object.entries(data).map(
          ([uid, userData]: [string, any]) => ({
            uid,
            email: userData.email,
          })
        );

        setUsers(usersList);
      } else {
        setUsers([]);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    return () => {
      if (unsubscribeFn) {
        unsubscribeFn();
      }
    };
  }, [unsubscribeFn]);

  return (
    <ChatContext.Provider
      value={{
        users,
        messagesByChat,
        sendMessage,
        openChat,
        currentChatId,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};
