import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import { apiGet } from '@/lib/api';
import type { Program, Scholarship } from '@/types/api';

const fetchPrograms = async () => {
  const response = await apiGet<Program[]>('/programs');
  return response.success ? response.data : [];
};

const fetchScholarships = async () => {
  const response = await apiGet<Scholarship[]>('/scholarships');
  return response.success ? response.data : [];
};

export default function ExploreScreen() {
  const { user } = useAuth();
  const isPro = user?.studentTier === 'pro' && user.subscriptionStatus === 'active';

  const { data: programs = [], isLoading: loadingPrograms, isError: errorPrograms } = useQuery({
    queryKey: ['programs'],
    queryFn: fetchPrograms,
  });

  const {
    data: scholarships = [],
    isLoading: loadingScholarships,
    isError: errorScholarships,
  } = useQuery({
    queryKey: ['scholarships'],
    queryFn: fetchScholarships,
  });

  const subjectOptions = Array.from(
    new Set([
      ...programs.map((program) => program.title).filter(Boolean),
      ...scholarships.map((scholarship) => scholarship.title).filter(Boolean),
    ]),
  );
  const countryOptions = Array.from(
    new Set([
      ...programs.map((program) => program.country).filter(Boolean),
      ...scholarships.map((scholarship) => scholarship.country).filter(Boolean),
    ]),
  );
  const degreeOptions = Array.from(
    new Set(programs.map((program) => program.degreeLevel).filter(Boolean)),
  );

  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);
  const [countryFilter, setCountryFilter] = useState<string | null>(null);
  const [degreeFilter, setDegreeFilter] = useState<string | null>(null);
  const [activeFilterPicker, setActiveFilterPicker] = useState<
    'subject' | 'country' | 'degree' | null
  >(null);
  const [activeTab, setActiveTab] = useState<'programs' | 'scholarships'>('programs');

  const filteredPrograms = programs.filter((program) => {
    if (subjectFilter && program.title !== subjectFilter) {
      return false;
    }
    if (countryFilter && program.country !== countryFilter) {
      return false;
    }
    if (degreeFilter && program.degreeLevel !== degreeFilter) {
      return false;
    }
    return true;
  });

  const filteredScholarships = scholarships.filter((scholarship) => {
    if (subjectFilter && scholarship.title !== subjectFilter) {
      return false;
    }
    if (countryFilter && scholarship.country !== countryFilter) {
      return false;
    }
    return true;
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedView style={styles.headerCard}>
        <View style={styles.headerRow}>
          <ThemedText type="title">Explore</ThemedText>
          {user && (
            <ThemedText style={styles.tierText}>
              Tier: {user.studentTier.toUpperCase()} ({user.subscriptionStatus})
            </ThemedText>
          )}
        </View>
        <ThemedText>Browse programs and scholarships tailored for you.</ThemedText>
      </ThemedView>

      <View style={styles.toggleRow}>
        <Pressable
          style={[
            styles.toggleButton,
            activeTab === 'programs' && styles.toggleButtonActive,
          ]}
          onPress={() => setActiveTab('programs')}
        >
          <ThemedText
            style={[
              styles.toggleButtonText,
              activeTab === 'programs' && styles.toggleButtonTextActive,
            ]}
          >
            Programs
          </ThemedText>
        </Pressable>
        <Pressable
          style={[
            styles.toggleButton,
            activeTab === 'scholarships' && styles.toggleButtonActive,
          ]}
          onPress={() => setActiveTab('scholarships')}
        >
          <ThemedText
            style={[
              styles.toggleButtonText,
              activeTab === 'scholarships' && styles.toggleButtonTextActive,
            ]}
          >
            Scholarships
          </ThemedText>
        </Pressable>
      </View>

      <View style={styles.filterRow}>
        <Pressable
          style={styles.filterChip}
          onPress={() => subjectOptions.length > 0 && setActiveFilterPicker('subject')}
          disabled={subjectOptions.length === 0}
        >
          <IconSymbol size={16} name="line.3.horizontal.decrease.circle" color="#16a34a" />
          <ThemedText style={styles.filterChipLabel}>Subject</ThemedText>
          <ThemedText style={styles.filterChipValue}>
            All
          </ThemedText>
          <View style={styles.filterChipRightIcon}>
            <IconSymbol size={14} name="chevron.down" color="#6b7280" />
          </View>
        </Pressable>
        <Pressable
          style={styles.filterChip}
          onPress={() => countryOptions.length > 0 && setActiveFilterPicker('country')}
          disabled={countryOptions.length === 0}
        >
          <IconSymbol size={16} name="globe" color="#16a34a" />
          <ThemedText style={styles.filterChipLabel}>Country</ThemedText>
          <ThemedText style={styles.filterChipValue}>
            All
          </ThemedText>
          <View style={styles.filterChipRightIcon}>
            <IconSymbol size={14} name="chevron.down" color="#6b7280" />
          </View>
        </Pressable>
        <Pressable
          style={styles.filterChip}
          onPress={() => degreeOptions.length > 0 && setActiveFilterPicker('degree')}
          disabled={degreeOptions.length === 0}
        >
          <IconSymbol size={16} name="graduationcap.fill" color="#16a34a" />
          <ThemedText style={styles.filterChipLabel}>Degree</ThemedText>
          <ThemedText style={styles.filterChipValue}>
            All
          </ThemedText>
          <View style={styles.filterChipRightIcon}>
            <IconSymbol size={14} name="chevron.down" color="#6b7280" />
          </View>
        </Pressable>
      </View>

      {activeFilterPicker && (
        <ThemedView style={styles.filterDropdown}>
          <ThemedText type="subtitle">
            {activeFilterPicker === 'subject'
              ? 'Select program or scholarship'
              : activeFilterPicker === 'country'
              ? 'Select country'
              : 'Select degree'}
          </ThemedText>

          <Pressable
            style={styles.filterOption}
            onPress={() => {
              if (activeFilterPicker === 'subject') setSubjectFilter(null);
              if (activeFilterPicker === 'country') setCountryFilter(null);
              if (activeFilterPicker === 'degree') setDegreeFilter(null);
              setActiveFilterPicker(null);
            }}
          >
            <ThemedText>All</ThemedText>
          </Pressable>

          {activeFilterPicker === 'subject' &&
            subjectOptions.map((option) => (
              <Pressable
                key={option}
                style={styles.filterOption}
                onPress={() => {
                  setSubjectFilter(option);
                  setActiveFilterPicker(null);
                }}
              >
                <ThemedText>{option}</ThemedText>
              </Pressable>
            ))}

          {activeFilterPicker === 'country' &&
            countryOptions.map((option) => (
              <Pressable
                key={option}
                style={styles.filterOption}
                onPress={() => {
                  setCountryFilter(option);
                  setActiveFilterPicker(null);
                }}
              >
                <ThemedText>{option}</ThemedText>
              </Pressable>
            ))}

          {activeFilterPicker === 'degree' &&
            degreeOptions.map((option) => (
              <Pressable
                key={option}
                style={styles.filterOption}
                onPress={() => {
                  setDegreeFilter(option);
                  setActiveFilterPicker(null);
                }}
              >
                <ThemedText>{option}</ThemedText>
              </Pressable>
            ))}
        </ThemedView>
      )}

      {activeTab === 'programs' && (
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle">Programs</ThemedText>
          {loadingPrograms && <ThemedText>Loading programs...</ThemedText>}
          {errorPrograms && <ThemedText>Unable to load programs.</ThemedText>}
          {!loadingPrograms && !errorPrograms && filteredPrograms.length === 0 && (
            <ThemedText>No programs to show yet.</ThemedText>
          )}
          {!loadingPrograms &&
            !errorPrograms &&
            filteredPrograms.map((program) => (
              <Pressable
                key={program._id}
                style={styles.cardPressable}
                onPress={() =>
                  router.push({
                    pathname: '/program/[id]',
                    params: { id: program._id },
                  })
                }
              >
                <ThemedView style={styles.card}>
                  <ThemedText type="defaultSemiBold" style={styles.cardTitle}>
                    {program.title}
                  </ThemedText>
                  <ThemedText>
                    {program.university} · {program.country}
                  </ThemedText>
                  {program.degreeLevel && <ThemedText>{program.degreeLevel}</ThemedText>}
                </ThemedView>
              </Pressable>
            ))}
        </ThemedView>
      )}

      {activeTab === 'scholarships' && (
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle">Scholarships</ThemedText>
          {loadingScholarships && <ThemedText>Loading scholarships...</ThemedText>}
          {errorScholarships && <ThemedText>Unable to load scholarships.</ThemedText>}
          {!loadingScholarships && !errorScholarships && filteredScholarships.length === 0 && (
            <ThemedText>No scholarships to show yet.</ThemedText>
          )}
          {!loadingScholarships &&
            !errorScholarships &&
            filteredScholarships.map((scholarship) => (
              <Pressable
                key={scholarship._id}
                style={styles.cardPressable}
                onPress={() =>
                  router.push({
                    pathname: '/scholarship/[id]',
                    params: { id: scholarship._id },
                  })
                }
              >
                <ThemedView style={styles.card}>
                  <ThemedText type="defaultSemiBold" style={styles.cardTitle}>
                    {scholarship.title}
                  </ThemedText>
                  <ThemedText>
                    {scholarship.organization} · {scholarship.country}
                  </ThemedText>
                  {scholarship.type && <ThemedText>{scholarship.type}</ThemedText>}
                </ThemedView>
              </Pressable>
            ))}
        </ThemedView>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
    backgroundColor: '#f3f4f6',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#ecfdf3',
    marginBottom: 16,
    gap: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  tierText: {
    fontSize: 12,
    color: '#4b5563',
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#ecfdf3',
    borderRadius: 999,
    padding: 4,
    marginBottom: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#16a34a',
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  toggleButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#166534',
  },
  toggleButtonTextActive: {
    color: '#ffffff',
  },
  section: {
    gap: 8,
    marginBottom: 16,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  cardPressable: {
    marginTop: 10,
  },
  card: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    gap: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cardTitle: {
    color: '#16a34a',
    marginBottom: 2,
  },
  filterRow: {
    flexDirection: 'row',
    marginTop: 8,
    marginBottom: 4,
    gap: 8,
  },
  filterChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  filterChipLabel: {
    fontSize: 11,
    opacity: 0.7,
  },
  filterChipValue: {
    fontSize: 12,
    fontWeight: '500',
  },
  filterChipRightIcon: {
    marginLeft: 'auto',
  },
  filterDropdown: {
    marginTop: 6,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  filterOption: {
    paddingVertical: 10,
  },
});
