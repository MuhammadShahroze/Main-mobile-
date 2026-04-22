import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { apiPost, handleApiError } from '@/lib/api';

type ChatRole = 'user' | 'assistant';

type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
};

type ChatRequest = {
  message: string;
  chatHistory: {
    role: ChatRole;
    content: string;
  }[];
};

type ChatResponse = {
  success: boolean;
  message?: string;
  error?: string;
};

export default function AiScreen() {
  const { user, refreshMe } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');

  const isPro = user?.studentTier === 'pro' && user.subscriptionStatus === 'active';

  useEffect(() => {
    if (user && !isPro) {
      refreshMe();
    }
  }, [isPro, refreshMe, user]);

  const chatMutation = useMutation({
    mutationFn: async (payload: ChatRequest) => {
      const response = await apiPost<ChatResponse, ChatRequest>('/ai/chat', payload);
      if (!response.success) {
        throw new Error(response.error ?? 'AI chat failed');
      }
      return response;
    },
    onError: (error) => {
      const message = handleApiError(error);
      setMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: message,
        },
      ]);
    },
  });

  if (!user) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Sign in to use the AI study assistant.</ThemedText>
      </ThemedView>
    );
  }

  if (!isPro) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText style={styles.lockedText}>
          AI Guidance is a Pro feature. Upgrade to Pro to unlock 24/7 study support.
        </ThemedText>
        <Pressable
          style={styles.upgradeButton}
          onPress={() => router.push('/subscription')}
        >
          <ThemedText style={styles.upgradeButtonText}>Go to subscription</ThemedText>
        </Pressable>
      </ThemedView>
    );
  }

  const sendMessage = () => {
    if (!input.trim()) {
      return;
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input.trim(),
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');

    const history = nextMessages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    chatMutation.mutate(
      {
        message: userMessage.content,
        chatHistory: history,
      },
      {
        onSuccess: (response) => {
          const content =
            response.message ??
            'The AI did not return a message. Please try again in a moment.';
          setMessages((current) => [
            ...current,
            {
              id: `assistant-${Date.now()}`,
              role: 'assistant',
              content,
            },
          ]);
        },
      },
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>
          AI Study Assistant
        </ThemedText>
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View
              style={[
                styles.messageBubble,
                item.role === 'user' ? styles.messageUser : styles.messageAssistant,
              ]}
            >
              <ThemedText style={styles.messageAuthor}>
                {item.role === 'user' ? 'You' : 'Assistant'}
              </ThemedText>
              <ThemedText>{item.content}</ThemedText>
            </View>
          )}
          contentContainerStyle={styles.messages}
        />
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Ask about programs, visas, scholarships..."
            value={input}
            onChangeText={setInput}
            multiline
          />
          <Pressable style={styles.sendButton} onPress={sendMessage} disabled={chatMutation.isLoading}>
            <ThemedText style={styles.sendText}>
              {chatMutation.isLoading ? '...' : 'Send'}
            </ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 16,
    gap: 8,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  lockedText: {
    textAlign: 'center',
    marginBottom: 12,
  },
  upgradeButton: {
    marginTop: 4,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: '#f5a524',
    alignItems: 'center',
  },
  upgradeButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  title: {
    marginBottom: 4,
  },
  messages: {
    flexGrow: 1,
    gap: 8,
    paddingVertical: 8,
  },
  messageBubble: {
    padding: 10,
    borderRadius: 8,
    maxWidth: '80%',
  },
  messageUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563eb',
  },
  messageAssistant: {
    alignSelf: 'flex-start',
    backgroundColor: '#e5e7eb',
  },
  messageAuthor: {
    fontSize: 10,
    marginBottom: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: '#e5e7eb',
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxHeight: 100,
  },
  sendButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
