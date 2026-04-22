import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import { apiGet } from '@/lib/api';
import type { Template, VisaGuide } from '@/types/api';

const fetchVisaGuides = async () => {
  const response = await apiGet<VisaGuide[]>('/visas');
  if (!response.success) {
    throw new Error(response.error);
  }
  return response.data;
};

const fetchTemplates = async () => {
  const response = await apiGet<Template[]>('/templates');
  if (!response.success) {
    throw new Error(response.error);
  }
  return response.data;
};

export default function VisaScreen() {
  const { user } = useAuth();
  const isPro = user?.studentTier === 'pro' && user.subscriptionStatus === 'active';

  const { data: visas = [], isLoading: loadingVisas } = useQuery({
    queryKey: ['visas'],
    queryFn: fetchVisaGuides,
  });

  const { data: templates = [], isLoading: loadingTemplates } = useQuery({
    queryKey: ['templates'],
    queryFn: fetchTemplates,
    enabled: isPro,
  });

  if (loadingVisas) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#16a34a" />
        <ThemedText style={styles.loadingText}>Loading visa guides...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title" style={styles.title}>
        Visa guides
      </ThemedText>

      {visas.map((guide) => (
        <ThemedView key={guide._id} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.countryPill}>
              <IconSymbol size={16} name="globe" color="#16a34a" />
              <ThemedText style={styles.countryText}>{guide.country}</ThemedText>
            </View>
            <ThemedText style={styles.visaType}>{guide.visaType}</ThemedText>
          </View>

          <View style={styles.metaRow}>
            {guide.processingTime && (
              <View style={styles.metaItem}>
                <IconSymbol size={16} name="clock" color="#4b5563" />
                <ThemedText style={styles.metaLabel}>Processing</ThemedText>
                <ThemedText style={styles.metaValue}>{guide.processingTime}</ThemedText>
              </View>
            )}
            {guide.cost && (
              <View style={styles.metaItem}>
                <IconSymbol size={16} name="creditcard.fill" color="#4b5563" />
                <ThemedText style={styles.metaLabel}>Cost</ThemedText>
                <ThemedText style={styles.metaValue}>{guide.cost}</ThemedText>
              </View>
            )}
          </View>

          <View style={styles.sectionRow}>
            <View style={styles.sectionColumn}>
              <View style={styles.sectionHeader}>
                <IconSymbol size={16} name="doc.richtext" color="#16a34a" />
                <ThemedText type="subtitle">Requirements</ThemedText>
              </View>
              {guide.requirements.map((req, index) => (
                <View key={`${guide._id}-req-${index}`} style={styles.bulletRow}>
                  <View style={styles.bulletDot} />
                  <ThemedText style={styles.bulletText}>{req}</ThemedText>
                </View>
              ))}
            </View>

            <View style={styles.sectionColumn}>
              <View style={styles.sectionHeader}>
                <IconSymbol size={16} name="clipboard.list" color="#16a34a" />
                <ThemedText type="subtitle">Steps</ThemedText>
              </View>
              {guide.steps.map((step, index) => (
                <View key={`${guide._id}-step-${index}`} style={styles.stepRow}>
                  <View style={styles.stepNumber}>
                    <ThemedText style={styles.stepNumberText}>{index + 1}</ThemedText>
                  </View>
                  <ThemedText style={styles.bulletText}>{step}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        </ThemedView>
      ))}

      <ThemedText type="title" style={styles.title}>
        Document templates
      </ThemedText>

      {!isPro && (
        <ThemedText>
          Upgrade to Pro to access downloadable document templates for CVs, motivation letters, and
          more.
        </ThemedText>
      )}

      {isPro && loadingTemplates && (
        <View style={styles.templatesLoading}>
          <ActivityIndicator size="small" color="#16a34a" />
          <ThemedText style={styles.loadingText}>Loading templates...</ThemedText>
        </View>
      )}

      {isPro &&
        !loadingTemplates &&
        templates.map((template) => (
          <ThemedView key={template._id} style={styles.templateCard}>
            <View style={styles.templateHeader}>
              <IconSymbol size={18} name="doc.richtext" color="#16a34a" />
              <View style={styles.templateTitle}>
                <ThemedText type="defaultSemiBold">{template.name}</ThemedText>
                <ThemedText style={styles.templateCategory}>{template.category}</ThemedText>
              </View>
            </View>
            {template.description && <ThemedText>{template.description}</ThemedText>}
            <ThemedText style={styles.templateUrl}>{template.fileUrl}</ThemedText>
          </ThemedView>
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    opacity: 0.7,
  },
  container: {
    padding: 16,
    gap: 12,
  },
  title: {
    marginBottom: 4,
  },
  card: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginTop: 8,
    gap: 10,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  cardHeader: {
    gap: 4,
  },
  countryPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#dcfce7',
  },
  countryText: {
    fontWeight: '600',
    color: '#166534',
  },
  visaType: {
    fontSize: 13,
    color: '#4b5563',
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '500',
  },
  sectionRow: {
    gap: 16,
    marginTop: 10,
  },
  sectionColumn: {
    gap: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  bulletDot: {
    marginTop: 6,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#16a34a',
  },
  bulletText: {
    flex: 1,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  stepNumber: {
    marginTop: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#15803d',
  },
  templateUrl: {
    marginTop: 4,
    fontSize: 12,
    opacity: 0.7,
  },
  templatesLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  templateCard: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginTop: 8,
    gap: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  templateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  templateTitle: {
    flex: 1,
    gap: 2,
  },
  templateCategory: {
    fontSize: 12,
    opacity: 0.7,
  },
});
