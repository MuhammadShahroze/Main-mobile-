import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { apiGet } from '@/lib/api';
import type { Application } from '@/types/api';

const fetchApplications = async () => {
  const response = await apiGet<Application[]>('/applications/me');
  if (!response.success) {
    throw new Error(response.error);
  }
  return response.data;
};

export default function ApplicationsScreen() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['applications'],
    queryFn: fetchApplications,
  });

  const applications = data ?? [];

  const sampleApplications: Application[] = [
    {
      _id: 'sample-application-1',
      studentId: 'me',
      targetType: 'program',
      targetId: 'BSc Computer Science at ABC University',
      status: 'under_review',
      documents: [],
      appliedDate: new Date().toISOString(),
    },
    {
      _id: 'sample-application-2',
      studentId: 'me',
      targetType: 'scholarship',
      targetId: 'Global Talent Scholarship',
      status: 'pending',
      documents: [],
      appliedDate: new Date().toISOString(),
    },
  ];

  const displayedApplications =
    !isError && applications.length > 0 ? applications : sampleApplications;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedView style={styles.cardContainer}>
        <ThemedText type="title" style={styles.title}>
          My Applications
        </ThemedText>

        {isLoading && (
          <ThemedText style={styles.muted}>Loading applications...</ThemedText>
        )}

        {isError && (
          <ThemedText style={styles.muted}>
            Unable to load your real applications. Showing a sample timeline.
          </ThemedText>
        )}

        {applications.length === 0 && !isError && !isLoading && (
          <ThemedText style={styles.muted}>
            You have not submitted any applications yet. Your first one will appear here.
          </ThemedText>
        )}

        <View style={styles.list}>
          {displayedApplications.map((application) => (
            <Pressable
              key={application._id}
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: '/application/[id]',
                  params: { id: application._id },
                })
              }
            >
              <ThemedText type="defaultSemiBold">
                {application.targetType === 'program'
                  ? 'Program application'
                  : 'Scholarship application'}
              </ThemedText>
              <ThemedText>Status: {application.status}</ThemedText>
              <ThemedText>
                Applied on {new Date(application.appliedDate).toLocaleDateString()}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
    backgroundColor: '#f3f4f6',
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
  },
  list: {
    marginTop: 8,
    gap: 12,
  },
});
