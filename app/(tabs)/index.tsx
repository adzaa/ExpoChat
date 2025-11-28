import { ThemedText } from "@/components/themed-text";
import React, { useContext, useState } from "react";
import {
  FlatList,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { AuthContext } from "@/providers/Auth";
import { ChatContext } from "@/providers/Chat";

type User = {
  uid: string;
  email: string;
};

type Message = {
  id: string;
  text: string;
  userId: string;
  userEmail: string;
  timestamp: Date;
};

export default function HomeScreen() {
  const { user, logout } = useContext(AuthContext);
  const { users, messagesByChat, sendMessage, openChat, currentChatId } =
    useContext(ChatContext);

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [inputText, setInputText] = useState("");

  const handleSend = async () => {
    if (!inputText.trim() || !selectedUser) return;

    await sendMessage(user?.uid, selectedUser.uid, inputText);
    setInputText("");
  };

  const currentMessages = currentChatId
    ? messagesByChat[currentChatId] || []
    : [];

  const renderMessage = ({ item }: { item: Message }) => {
    const isCurrentUser = item.userId === user?.uid;

    return (
      <View
        style={[
          styles.messageContainer,
          isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
        ]}
      >
        <View style={styles.messageHeader}>
          <ThemedText style={styles.userEmail}>{item.userEmail}</ThemedText>
          <ThemedText style={styles.timestamp}>
            {item.timestamp.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </ThemedText>
        </View>
        <View
          style={[
            styles.messageBubble,
            isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble,
          ]}
        >
          <ThemedText
            style={[
              styles.messageText,
              isCurrentUser && styles.currentUserText,
            ]}
          >
            {item.text}
          </ThemedText>
        </View>
      </View>
    );
  };

  const renderUsersItem = ({ item }: { item: User }) => {
    const displayName = item.email ? item.email.split("@")[0] : "Unknown";
    return (
      <TouchableOpacity
        style={[
          styles.chatItem,
          selectedUser?.uid === item.uid && styles.selectedChatItem,
        ]}
        onPress={async () => {
          await openChat(user?.uid, item.uid);
          setSelectedUser(item);
        }}
      >
        <ThemedText style={styles.chatName}>{displayName}</ThemedText>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            justifyContent: "space-between",
          }}
        >
          <ThemedText style={styles.headerTitle}>
            {selectedUser
              ? `Chat with ${selectedUser.email.split("@")[0]}`
              : "Select user to chat with"}
          </ThemedText>
          <TouchableOpacity onPress={() => logout()}>
            <ThemedText style={styles.dropdownIcon}>Logout</ThemedText>
          </TouchableOpacity>
        </View>

        {users.length > 0 ? (
          <FlatList
            data={users.filter((u) => u.uid !== user?.uid)}
            horizontal
            showsHorizontalScrollIndicator={false}
            renderItem={renderUsersItem}
            keyExtractor={(item) => item.uid}
            contentContainerStyle={{ paddingVertical: 10 }}
          />
        ) : (
          <View style={{ paddingVertical: 10 }}>
            <ThemedText style={styles.noUsersText}>
              No other users available
            </ThemedText>
          </View>
        )}

        <ThemedText style={styles.userInfo}>
          Logged in as: {user?.email}
        </ThemedText>
      </View>

      {selectedUser ? (
        <FlatList
          data={currentMessages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <ThemedText style={styles.emptyText}>
                Select a user to start chatting
              </ThemedText>
            </View>
          }
        />
      ) : (
        <View style={styles.emptyContainer}>
          <ThemedText style={styles.emptyText}>
            Select a user to start chatting
          </ThemedText>
        </View>
      )}

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder={
            selectedUser
              ? "Type a message..."
              : "Select a user to start chatting"
          }
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
          placeholderTextColor="#999"
          editable={!!selectedUser}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!inputText.trim() || !selectedUser) && styles.sendButtonDisabled,
          ]}
          onPress={handleSend}
          disabled={!inputText.trim() || !selectedUser}
        >
          <ThemedText style={styles.sendButtonText}>Send</ThemedText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    padding: 16,
    paddingTop: 60,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
    flex: 1,
  },
  dropdownIcon: {
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "600",
  },
  userInfo: {
    fontSize: 12,
    marginTop: 4,
    color: "#666",
  },
  noUsersText: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  messagesList: {
    padding: 16,
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    textAlign: "center",
  },
  messageContainer: {
    marginBottom: 16,
    maxWidth: "80%",
  },
  currentUserMessage: {
    alignSelf: "flex-end",
  },
  otherUserMessage: {
    alignSelf: "flex-start",
  },
  messageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  userEmail: {
    fontSize: 12,
    fontWeight: "600",
    color: "#000",
  },
  timestamp: {
    fontSize: 10,
    color: "#666",
  },
  messageBubble: {
    padding: 12,
    borderRadius: 16,
  },
  currentUserBubble: {
    backgroundColor: "#007AFF",
    borderBottomRightRadius: 4,
  },
  otherUserBubble: {
    backgroundColor: "#E5E5EA",
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    color: "#000",
  },
  currentUserText: {
    color: "#FFFFFF",
  },
  inputContainer: {
    flexDirection: "row",
    padding: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    alignItems: "flex-end",
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    fontSize: 16,
    backgroundColor: "#fff",
    color: "#000",
  },
  sendButton: {
    backgroundColor: "#007AFF",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    justifyContent: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "#ccc",
  },
  sendButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  chatItem: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#fff",
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  selectedChatItem: {
    backgroundColor: "#E3F2FD",
    borderColor: "#007AFF",
  },
  chatInfo: {
    flex: 1,
  },
  chatName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
});
