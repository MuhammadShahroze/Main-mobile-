import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';
import { apiGet, apiPost, handleApiError } from '@/lib/api';
import type { Program, StudentUser } from '@/types/api';

type Params = {
  id?: string;
};

const fetchProgram = async (id: string) => {
  const response = await apiGet<Program>(`/programs/${id}`);
  if (!response.success) {
    throw new Error(response.error);
  }
  return response.data;
};

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<Params>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigation = useNavigation();
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [documentFiles, setDocumentFiles] = useState<
    Record<string, { name: string; type: string; url: string }>
  >({});

  const programId = typeof id === 'string' ? id : '';

  const { data: program, isLoading } = useQuery({
    queryKey: ['program', programId],
    queryFn: () => fetchProgram(programId),
    enabled: Boolean(programId),
  });

  const applyMutation = useMutation({
    mutationFn: async (documents: { name: string; type: string; url: string }[]) => {
      const response = await apiPost<
        unknown,
        { targetId: string; targetType: 'program'; documents: { name: string; type: string; url: string }[] }
      >('/applications', {
        targetId: programId,
        targetType: 'program',
        documents,
      });
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    },
    onSuccess: () => {
      Alert.alert('Application created', 'Your application has been submitted.');
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (error) => {
      Alert.alert('Could not create application', handleApiError(error));
    },
  });

  useEffect(() => {
    if (program) {
      const words = program.title.trim().split(/\s+/);
      const shouldTruncate = program.title.length > 20 || words.length > 3;
      const displayTitle = shouldTruncate ? words.slice(0, 2).join(' ') : program.title;
      navigation.setOptions({ title: displayTitle });
    }
  }, [navigation, program]);

  if (!programId) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Program not found.</ThemedText>
      </ThemedView>
    );
  }

  if (isLoading || !program) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator size="large" color="#16a34a" />
      </ThemedView>
    );
  }

  const normalizedRequiredDocuments: string[] = (Array.isArray(program.requiredDocuments)
    ? program.requiredDocuments
    : []
  )
    .flatMap((doc: string) => `${doc || ''}`.split(','))
    .map((doc: string) => doc.trim())
    .filter(Boolean);

  const isProfileCompleteForApply = (candidate?: StudentUser | null) => {
    const hasCombinedProfilePdf =
      Array.isArray(candidate?.documents) &&
      candidate.documents.some(
        (doc) => `${doc?.type || ''}`.toLowerCase() === 'combined_profile_pdf' && doc?.url,
      );
    const hasCompleteAcademicRecord =
      Array.isArray(candidate?.academicInfo) &&
      candidate.academicInfo.some(
        (record) => record?.degree && record?.institution && record?.cgpa && record?.graduationYear,
      );
    const hasCompletePreferences =
      (candidate?.preferences?.countries?.length || 0) > 0 &&
      (candidate?.preferences?.subjects?.length || 0) > 0 &&
      (candidate?.preferences?.degreeLevels?.length || 0) > 0;

    return Boolean(
      candidate?.phone &&
        candidate?.nationality &&
        candidate?.dateOfBirth &&
        hasCompleteAcademicRecord &&
        hasCompletePreferences &&
        hasCombinedProfilePdf,
    );
  };

  const onApply = async () => {
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in to apply.');
      return;
    }
    const isPro = user.studentTier === 'pro' && user.subscriptionStatus === 'active';
    if (!isPro) {
      Alert.alert(
        'Upgrade to Pro',
        'Upgrade to Pro to apply for programs directly from the app.',
        [
          { text: 'Not now', style: 'cancel' },
          {
            text: 'Go to subscription',
            onPress: () => router.push('/subscription'),
          },
        ],
      );
      return;
    }

    try {
      const me = await apiGet<StudentUser>('/auth/me');
      if (!me.success) {
        throw new Error(me.error);
      }
      const latestUser = me.data;

      if (!isProfileCompleteForApply(latestUser)) {
        Alert.alert(
          'Complete your profile first',
          'Add personal info, academic record, preferences, and one combined profile PDF in your Profile before applying.',
          [
            { text: 'Later', style: 'cancel' },
            {
              text: 'Go to profile',
              onPress: () => router.push('/profile'),
            },
          ],
        );
        return;
      }
    } catch (error) {
      Alert.alert('Profile check failed', handleApiError(error));
      return;
    }

    setShowApplyForm(true);
  };

  const onPickDocument = async (docLabel: string) => {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      multiple: false,
      copyToCacheDirectory: true,
    });

    // @ts-expect-error
    const canceled = result.canceled ?? result.type === 'cancel';
    if (canceled) {
      return;
    }

    // @ts-expect-error
    const file = result.assets ? result.assets[0] : result;
    if (!file) {
      return;
    }

    const next = {
      name: file.name ?? docLabel,
      type: file.mimeType ?? 'document',
      url: file.uri,
    };

    setDocumentFiles((current) => ({
      ...current,
      [docLabel]: next,
    }));
  };

  const onSubmitApplication = () => {
    const requiredDocuments = normalizedRequiredDocuments;
    const missing = requiredDocuments.filter((doc) => !documentFiles[doc]);
    if (missing.length > 0) {
      Alert.alert(
        'Missing documents',
        `Please upload the following before submitting: ${missing.join(', ')}`,
      );
      return;
    }

    const documents =
      requiredDocuments.length > 0
        ? requiredDocuments.map((doc) => {
            const file = documentFiles[doc];
            return {
              name: doc,
              type: file.type,
              url: file.url,
            };
          })
        : Object.values(documentFiles);

    applyMutation.mutate(documents, {
      onSuccess: () => {
        setShowApplyForm(false);
        setDocumentFiles({});
      },
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title" style={styles.title}>
        {program.title}
      </ThemedText>
      <ThemedText>
        {program.university} · {program.country}
      </ThemedText>
      {program.degreeLevel && <ThemedText>{program.degreeLevel}</ThemedText>}
      {program.cgpaRequirement && (
        <ThemedText>CGPA requirement: {program.cgpaRequirement}</ThemedText>
      )}
      {program.deadline && (
        <ThemedText>Deadline: {new Date(program.deadline).toDateString()}</ThemedText>
      )}

      {program.description && (
        <View style={styles.section}>
          <ThemedText type="subtitle">Description</ThemedText>
          <ThemedText>{program.description}</ThemedText>
        </View>
      )}

      {program.requirements && (
        <View style={styles.section}>
          <ThemedText type="subtitle">Requirements</ThemedText>
          <ThemedText>{program.requirements}</ThemedText>
        </View>
      )}

      {user && !(user.studentTier === 'pro' && user.subscriptionStatus === 'active') && (
        <ThemedText style={styles.proBadgeText}>Pro required</ThemedText>
      )}

      {showApplyForm && (
        <ThemedView style={styles.applyCard}>
          <ThemedText type="subtitle">Submit required documents</ThemedText>
          {normalizedRequiredDocuments.length === 0 ? (
            <ThemedText>
              No specific documents are required for this program. You can submit your application
              directly.
            </ThemedText>
          ) : (
            <View style={styles.documentList}>
              {normalizedRequiredDocuments.map((doc) => (
                <View key={doc} style={styles.documentRow}>
                  <ThemedText>{doc}</ThemedText>
                  <Pressable style={styles.documentButton} onPress={() => onPickDocument(doc)}>
                    <ThemedText style={styles.documentButtonText}>
                      {documentFiles[doc]?.name ? 'Change file' : 'Upload'}
                    </ThemedText>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {normalizedRequiredDocuments.some((doc) => documentFiles[doc]?.name) && (
            <View style={styles.selectedFiles}>
              {normalizedRequiredDocuments.map((doc) =>
                documentFiles[doc]?.name ? (
                  <ThemedText key={doc} style={styles.selectedFileText}>
                    {doc}: {documentFiles[doc].name}
                  </ThemedText>
                ) : null,
              )}
            </View>
          )}

          <View style={styles.applyActionsRow}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => {
                setShowApplyForm(false);
                setDocumentFiles({});
              }}
            >
              <ThemedText>Cancel</ThemedText>
            </Pressable>
            <Pressable
              style={[
                styles.primaryButton,
                applyMutation.isPending && styles.primaryButtonDisabled,
              ]}
              disabled={applyMutation.isPending}
              onPress={onSubmitApplication}
            >
              {applyMutation.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <ThemedText style={styles.primaryButtonText}>Submit application</ThemedText>
              )}
            </Pressable>
          </View>
        </ThemedView>
      )}

      <View style={styles.actions}>
        <Pressable
          style={[styles.primaryButton, applyMutation.isPending && styles.primaryButtonDisabled]}
          disabled={applyMutation.isPending}
          onPress={onApply}
        >
          {applyMutation.isPending ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <ThemedText style={styles.primaryButtonText}>Apply</ThemedText>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 8,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    marginBottom: 4,
  },
  section: {
    marginTop: 16,
    gap: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  primaryButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#f5a524',
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  applyCard: {
    marginTop: 24,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
    gap: 12,
  },
  documentList: {
    gap: 8,
    marginTop: 8,
  },
  documentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  documentButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#f3f4f6',
  },
  documentButtonText: {
    fontWeight: '500',
  },
  selectedFiles: {
    marginTop: 8,
    gap: 4,
  },
  selectedFileText: {
    fontSize: 12,
    color: '#4b5563',
  },
  applyActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  proBadgeText: {
    marginTop: 8,
    fontSize: 12,
    color: '#6b7280',
  },
});
