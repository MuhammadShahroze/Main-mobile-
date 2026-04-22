import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { apiGet } from '@/lib/api';
import type { Application, Program, Scholarship } from '@/types/api';

type Params = {
  id?: string;
};

const fetchApplication = async (id: string) => {
  const response = await apiGet<Application>(`/applications/${id}`);
  if (!response.success) {
    throw new Error(response.error);
  }
  return response.data;
};

export default function ApplicationDetailScreen() {
  const { id } = useLocalSearchParams<Params>();
  const applicationId = typeof id === 'string' ? id : '';

  const { data: application, isLoading } = useQuery({
    queryKey: ['application', applicationId],
    queryFn: () => fetchApplication(applicationId),
    enabled: Boolean(applicationId),
  });

  const { data: targetName } = useQuery({
    queryKey: ['applicationTarget', application?.targetType, application?.targetId],
    enabled: Boolean(application?.targetId && application?.targetType),
    queryFn: async () => {
      if (!application) {
        throw new Error('Application not loaded');
      }
      if (application.targetType === 'program') {
        const response = await apiGet<Program>(`/programs/${application.targetId}`);
        if (!response.success) {
          throw new Error(response.error);
        }
        return response.data.title;
      }
      const response = await apiGet<Scholarship>(`/scholarships/${application.targetId}`);
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data.title;
    },
  });

  if (!applicationId) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Application not found.</ThemedText>
      </ThemedView>
    );
  }

  if (isLoading || !application) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator size="large" color="#16a34a" />
        <ThemedText style={styles.loadingText}>Loading application...</ThemedText>
      </ThemedView>
    );
  }

  const isMongoId = /^[0-9a-f]{24}$/i.test(application.targetId);
  const targetDisplayName =
    targetName || (!isMongoId && application.targetId ? application.targetId : '');

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedView style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.iconCircle}>
            <IconSymbol size={24} name="doc.richtext" color="#16a34a" />
          </View>
          <View style={styles.headerText}>
            <ThemedText type="title">Application</ThemedText>
            <ThemedText style={styles.headerMeta}>
              {application.targetType === 'program' ? 'Program' : 'Scholarship'}
            </ThemedText>
            {targetDisplayName && (
              <ThemedText style={styles.headerTarget} numberOfLines={2}>
                {targetDisplayName}
              </ThemedText>
            )}
          </View>
        </View>

        <View style={styles.infoRow}>
          <ThemedText style={styles.label}>Status</ThemedText>
          <View style={styles.statusBadge}>
            <ThemedText style={styles.statusText}>{application.status}</ThemedText>
          </View>
        </View>

        <View style={styles.infoRow}>
          <ThemedText style={styles.label}>Applied on</ThemedText>
          <ThemedText style={styles.value}>
            {new Date(application.appliedDate).toLocaleDateString()}
          </ThemedText>
        </View>

        <ThemedView style={styles.section}>
          <View style={styles.sectionHeader}>
            <IconSymbol size={18} name="doc.richtext" color="#16a34a" />
            <ThemedText type="subtitle">Documents</ThemedText>
          </View>

          {application.documents.length === 0 && (
            <ThemedText style={styles.emptyDocuments}>
              No documents attached for this application.
            </ThemedText>
          )}

          {application.documents.map((doc, index) => (
            <ThemedView key={`${doc.url}-${index}`} style={styles.documentRow}>
              <IconSymbol size={18} name="doc.richtext" color="#4b5563" />
              <View style={styles.documentInfo}>
                <ThemedText>{doc.name}</ThemedText>
                <ThemedText style={styles.documentMeta}>{doc.type}</ThemedText>
              </View>
            </ThemedView>
          ))}
        </ThemedView>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    backgroundColor: '#f3f4f6',
  },
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    opacity: 0.7,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  headerMeta: {
    fontSize: 12,
    opacity: 0.7,
  },
  headerTarget: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '500',
  },
  infoRow: {
    marginTop: 8,
  },
  label: {
    fontSize: 12,
    opacity: 0.7,
  },
  value: {
    fontWeight: '500',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#dbeafe',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1d4ed8',
  },
  section: {
    marginTop: 20,
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyDocuments: {
    opacity: 0.7,
  },
  documentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  documentInfo: {
    flex: 1,
  },
  documentMeta: {
    fontSize: 12,
    opacity: 0.7,
  },
});
