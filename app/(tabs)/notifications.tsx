import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { router } from 'expo-router';
import { apiDelete, apiGet, apiPut, handleApiError } from '@/lib/api';
import type { Notification } from '@/types/api';

const fetchNotifications = async () => {
  const response = await apiGet<Notification[]>('/notifications');
  if (!response.success) {
    throw new Error(response.error);
  }
  return response.data;
};

export default function NotificationsScreen() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['notifications'],
    queryFn: fetchNotifications,
  });

  const markReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const response = await apiPut<unknown, unknown>(`/notifications/${notificationId}/read`);
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error) => {
      const message = handleApiError(error);
      console.warn(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const response = await apiDelete<unknown>(`/notifications/${notificationId}`);
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error) => {
      const message = handleApiError(error);
      console.warn(message);
    },
  });

  const notifications = data ?? [];

  if (isLoading) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator size="large" color="#16a34a" />
        <ThemedText style={styles.muted}>Loading notifications...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <ThemedView style={styles.cardContainer}>
        <ThemedText type="title" style={styles.title}>
          Notifications
        </ThemedText>

        {isError && (
          <ThemedText style={styles.muted}>Unable to load your notifications.</ThemedText>
        )}

        {notifications.length === 0 && !isError && (
          <ThemedText style={styles.muted}>
            You will see important updates about your applications and scholarships here.
          </ThemedText>
        )}

        <View style={styles.list}>
          {notifications.map((notification) => (
            <Pressable
              key={notification._id}
              style={[styles.card, !notification.isRead && styles.cardUnread]}
              onPress={() => {
                let targetType: 'program' | 'scholarship' | 'application' | null = null;
                let targetId: string | undefined;

                if (notification.linkTargetType && notification.linkTargetId) {
                  targetType = notification.linkTargetType;
                  targetId = notification.linkTargetId;
                } else if (notification.relatedId) {
                  targetId = notification.relatedId;
                  if (notification.type === 'scholarship') {
                    targetType = 'scholarship';
                  } else if (notification.type === 'admission') {
                    targetType = 'program';
                  }
                }

                if (targetType && targetId) {
                  if (targetType === 'program') {
                    router.push({ pathname: '/program/[id]', params: { id: targetId } });
                  } else if (targetType === 'scholarship') {
                    router.push({ pathname: '/scholarship/[id]', params: { id: targetId } });
                  } else if (targetType === 'application') {
                    router.push({ pathname: '/application/[id]', params: { id: targetId } });
                  }
                }

                if (!notification.isRead) {
                  markReadMutation.mutate(notification._id);
                }
              }}
            >
              <ThemedText type="defaultSemiBold">{notification.title}</ThemedText>
              <ThemedText>{notification.message}</ThemedText>
              <ThemedText>
                {notification.type.toUpperCase()} ·{' '}
                {new Date(notification.createdAt).toLocaleDateString()}
              </ThemedText>
              <ThemedView style={styles.actions}>
                {!notification.isRead && !isError && (
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={() => markReadMutation.mutate(notification._id)}
                  >
                    <ThemedText>Mark as read</ThemedText>
                  </Pressable>
                )}
                {!isError && (
                  <Pressable
                    style={styles.deleteButton}
                    onPress={() => deleteMutation.mutate(notification._id)}
                  >
                    <ThemedText style={styles.deleteText}>Delete</ThemedText>
                  </Pressable>
                )}
              </ThemedView>
            </Pressable>
          ))}
        </View>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  container: {
    padding: 16,
    gap: 12,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    marginBottom: 8,
  },
  muted: {
    opacity: 0.7,
  },
  cardContainer: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  list: {
    marginTop: 8,
    gap: 8,
  },
  card: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    marginTop: 8,
    gap: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    overflow: 'hidden',
  },
  cardUnread: {
    borderColor: '#2563eb',
    borderWidth: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  secondaryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  deleteText: {
    color: '#ef4444',
  },
});
