import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import { apiGet } from '@/lib/api';
import type { Program, StudentUser } from '@/types/api';

type DashboardSummary = {
  user: StudentUser;
  featuredPrograms: Program[];
};

const fetchDashboard = async () => {
  const me = await apiGet<StudentUser>('/auth/me');
  const programs = await apiGet<Program[]>('/programs', { limit: 5 });

  return {
    user: me.success ? me.data : null,
    featuredPrograms: programs.success ? programs.data : [],
  } as DashboardSummary;
};

export default function HomeScreen() {
  const { user } = useAuth();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: fetchDashboard,
  });

  const programs = data?.featuredPrograms ?? [];

  const subjectOptions = Array.from(new Set(programs.map((program) => program.title).filter(Boolean)));
  const countryOptions = Array.from(
    new Set(programs.map((program) => program.country).filter(Boolean)),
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="subtitle" style={styles.quickOverviewTitle}>
        Quick overview
      </ThemedText>

      {isLoading && (
        <ThemedView style={styles.section}>
          <ThemedText>Loading your dashboard...</ThemedText>
        </ThemedView>
      )}

      {isError && (
        <ThemedView style={styles.section}>
          <ThemedText>Unable to load dashboard data right now.</ThemedText>
        </ThemedView>
      )}

      <View style={styles.tiles}>
        <View style={styles.tileRow}>
          <Pressable
            style={styles.tilePressable}
            onPress={() => router.push('/explore')}
          >
            <ThemedView style={styles.tile}>
              <View style={styles.tileHeader}>
                <View style={styles.tileIcon}>
                  <IconSymbol size={20} name="graduationcap.fill" color="#16a34a" />
                </View>
                <ThemedText type="defaultSemiBold">Programs</ThemedText>
              </View>
              <ThemedText>Find degrees that match your profile.</ThemedText>
            </ThemedView>
          </Pressable>
          <Pressable
            style={styles.tilePressable}
            onPress={() => router.push('/explore')}
          >
            <ThemedView style={styles.tile}>
              <View style={styles.tileHeader}>
                <View style={styles.tileIcon}>
                  <IconSymbol size={20} name="creditcard.fill" color="#16a34a" />
                </View>
                <ThemedText type="defaultSemiBold">Scholarships</ThemedText>
              </View>
              <ThemedText>Discover funding opportunities.</ThemedText>
            </ThemedView>
          </Pressable>
        </View>
        <View style={styles.tileRow}>
          <Pressable
            style={styles.tilePressable}
            onPress={() => router.push('/visa')}
          >
            <ThemedView style={styles.tile}>
              <View style={styles.tileHeader}>
                <View style={styles.tileIcon}>
                  <IconSymbol size={20} name="globe" color="#16a34a" />
                </View>
                <ThemedText type="defaultSemiBold">Visa guides</ThemedText>
              </View>
              <ThemedText>Understand requirements step by step.</ThemedText>
            </ThemedView>
          </Pressable>
          <Pressable
            style={styles.tilePressable}
            onPress={() => router.push('/ai')}
          >
            <ThemedView style={styles.tile}>
              <View style={styles.tileHeader}>
                <View style={styles.tileIcon}>
                  <IconSymbol size={20} name="sparkles" color="#16a34a" />
                </View>
                <View style={styles.tileHeaderRight}>
                  <ThemedText type="defaultSemiBold">AI assistant</ThemedText>
                  {user && !(user.studentTier === 'pro' && user.subscriptionStatus === 'active') && (
                    <ThemedText style={styles.proPill}>Pro</ThemedText>
                  )}
                </View>
              </View>
              <ThemedText>Ask study abroad questions 24/7.</ThemedText>
            </ThemedView>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="subtitle">Featured programs</ThemedText>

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
                ? 'Select program'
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

        {filteredPrograms.length === 0 && !isLoading && !isError && (
          <ThemedText>No programs to show yet.</ThemedText>
        )}
        {filteredPrograms.map((program) => (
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
              {program.deadline && (
                <ThemedText>
                  Deadline: {new Date(program.deadline).toDateString()}
                </ThemedText>
              )}
            </ThemedView>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  quickOverviewTitle: {
    marginBottom: 8,
  },
  section: {
    gap: 8,
    marginBottom: 16,
    backgroundColor: 'transparent',
  },
  tiles: {
    gap: 12,
    marginBottom: 16,
    backgroundColor: 'transparent',
  },
  tileRow: {
    flexDirection: 'row',
    gap: 12,
  },
  tilePressable: {
    flex: 1,
  },
  tile: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#ecfdf3',
    borderWidth: 0,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
    gap: 6,
  },
  tileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  tileHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tileIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  proPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '600',
    backgroundColor: '#facc15',
    color: '#854d0e',
  },
  cardPressable: {
    marginTop: 10,
  },
  card: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#ffffff',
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
