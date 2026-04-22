import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, FlatList, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { apiDelete, handleApiError } from '@/lib/api';
import type { ShortlistEntry } from '@/types/api';

export default function ShortlistScreen() {
  const { user, refreshMe } = useAuth();
  const queryClient = useQueryClient();

  const entries = user?.shortlist ?? [];

  const removeMutation = useMutation({
    mutationFn: async (entry: ShortlistEntry) => {
      const id = entry._id ?? entry.itemId;
      const response = await apiDelete<unknown>(`/users/shortlist/${id}`);
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    },
    onSuccess: async () => {
      await refreshMe();
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) => {
      Alert.alert('Could not remove from shortlist', handleApiError(error));
    },
  });

  if (!user) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Sign in to see your shortlist.</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>
        My Shortlist
      </ThemedText>

      <FlatList
        data={entries}
        keyExtractor={(item, index) => item._id ?? `${item.itemType}-${item.itemId}-${index}`}
        ListEmptyComponent={
          <ThemedText>You have not shortlisted any programs or scholarships yet.</ThemedText>
        }
        ItemSeparatorComponent={() => <ThemedView style={styles.separator} />}
        renderItem={({ item }) => (
          <ThemedView style={styles.row}>
            <ThemedView style={styles.rowText}>
              <ThemedText type="defaultSemiBold">{item.itemType.toUpperCase()}</ThemedText>
              <ThemedText>{item.itemId}</ThemedText>
              <ThemedText>Added at {new Date(item.addedAt).toLocaleDateString()}</ThemedText>
            </ThemedView>
            <Pressable style={styles.removeButton} onPress={() => removeMutation.mutate(item)}>
              <ThemedText style={styles.removeText}>Remove</ThemedText>
            </Pressable>
          </ThemedView>
        )}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  separator: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowText: {
    flex: 1,
    gap: 4,
  },
  removeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  removeText: {
    color: '#ef4444',
  },
});

