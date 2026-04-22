import { useMutation } from '@tanstack/react-query';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import { apiPut, handleApiError } from '@/lib/api';
import type { AcademicInfo, Preference, StudentUser, UserDocument } from '@/types/api';

type ProfileSection = 'personal' | 'academic' | 'preferences' | 'documents' | null;
type PreferenceField = 'countries' | 'subjects' | 'degreeLevels';

const COUNTRY_OPTIONS = ['Pakistan', 'United Kingdom', 'Canada', 'Germany', 'Netherlands', 'Sweden'];
const PROGRAM_OPTIONS = ['Computer Science', 'Business & Management', 'Engineering', 'Medicine', 'Law'];
const DEGREE_OPTIONS = ['Diploma', 'BS', 'MS', 'PhD'];

export default function ProfileScreen() {
  const { user, refreshMe, logout } = useAuth();
  const [section, setSection] = useState<ProfileSection>(null);

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [nationality, setNationality] = useState(user?.nationality ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth ?? '');

  const [academicInfo, setAcademicInfo] = useState<AcademicInfo[]>(
    user?.academicInfo ?? [],
  );

  const [preferences, setPreferences] = useState<Preference>({
    countries: (user?.preferences?.countries ?? []).slice(0, 3),
    subjects: (user?.preferences?.subjects ?? []).slice(0, 3),
    degreeLevels: (user?.preferences?.degreeLevels ?? []).slice(0, 3),
  });

  const [openDropdown, setOpenDropdown] = useState<PreferenceField | null>(null);

  const [documents, setDocuments] = useState<UserDocument[]>(user?.documents ?? []);
  const [dobModalVisible, setDobModalVisible] = useState(false);

  const updateMutation = useMutation({
    mutationFn: async (payload: Partial<StudentUser>) => {
      const response = await apiPut<StudentUser, Partial<StudentUser>>('/users/profile', payload);
      if (!response.success) {
        throw new Error(response.error);
      }
      return response.data;
    },
    onSuccess: () => {
      refreshMe();
      Alert.alert('Profile updated', 'Your profile has been saved.');
    },
    onError: (error) => {
      Alert.alert('Could not update profile', handleApiError(error));
    },
  });

  if (!user) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Sign in to manage your profile.</ThemedText>
      </ThemedView>
    );
  }

  const onSavePersonal = () => {
    updateMutation.mutate({
      name,
      phone,
      nationality,
      dateOfBirth,
    } as Partial<StudentUser>);
  };

  const onSaveAcademic = () => {
    const normalizedAcademic = academicInfo.map((entry) => ({
      degree: entry.degree,
      field: entry.field,
      institution: entry.institution,
      cgpa: entry.cgpa,
      graduationYear: String(entry.graduationYear),
      subjects: Array.isArray(entry.subjects)
        ? entry.subjects.join(', ')
        : (entry.subjects as unknown as string) ?? '',
      transcript: entry.transcript,
    }));

    updateMutation.mutate({
      academicInfo: normalizedAcademic,
    } as Partial<StudentUser>);
  };

  const onSavePreferences = () => {
    updateMutation.mutate({
      preferences,
    } as Partial<StudentUser>);
  };

  const onSaveDocuments = () => {
    const payload = documents.map((doc) => ({
      name: doc.name,
      type: doc.type,
      url: doc.url,
      size: doc.size,
      uploadedAt: doc.uploadedAt ?? new Date().toISOString(),
    }));

    updateMutation.mutate({
      documents: payload as unknown as StudentUser['documents'],
    } as Partial<StudentUser>);
  };

  const addAcademicEntry = () => {
    setAcademicInfo((current) => [
      ...current,
      {
        degree: '',
        field: '',
        institution: '',
        cgpa: '',
        graduationYear: new Date().getFullYear(),
        subjects: [],
      },
    ]);
  };

  const updateAcademicEntry = (index: number, patch: Partial<AcademicInfo>) => {
    setAcademicInfo((current) =>
      current.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)),
    );
  };

  const removeAcademicEntry = (index: number) => {
    setAcademicInfo((current) => current.filter((_, i) => i !== index));
  };

  const canAddDocument = documents.length < 5;

  const onAddDocument = async () => {
    if (!canAddDocument) {
      Alert.alert('Limit reached', 'You can upload up to 5 documents.');
      return;
    }

    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      multiple: false,
      copyToCacheDirectory: true,
    });

    // Support both new and legacy result shapes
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

    const sizeNumber = typeof file.size === 'number' ? file.size : 0;

    const next: UserDocument = {
      name: file.name ?? 'Document',
      type: file.mimeType ?? 'document',
      url: file.uri,
      size: sizeNumber,
      uploadedAt: new Date().toISOString(),
    };

    setDocuments((current) => [...current, next]);
  };

  const onRemoveDocument = (index: number) => {
    setDocuments((current) => current.filter((_, i) => i !== index));
  };

  const onReplaceDocument = async (index: number) => {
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

    const sizeNumber = typeof file.size === 'number' ? file.size : 0;

    const next: UserDocument = {
      name: file.name ?? 'Document',
      type: file.mimeType ?? 'document',
      url: file.uri,
      size: sizeNumber,
      uploadedAt: new Date().toISOString(),
    };

    setDocuments((current) => current.map((doc, i) => (i === index ? next : doc)));
  };

  const togglePreferenceValue = (field: PreferenceField, value: string) => {
    setPreferences((current) => {
      const currentList = current[field];
      const exists = currentList.includes(value);
      if (exists) {
        return {
          ...current,
          [field]: currentList.filter((item) => item !== value),
        };
      }
      if (currentList.length >= 3) {
        return current;
      }
      return {
        ...current,
        [field]: [...currentList, value],
      };
    });
  };

  const hasPersonalInfo = Boolean(name && phone && nationality && dateOfBirth);
  const hasAcademicRecord =
    Array.isArray(academicInfo) &&
    academicInfo.some(
      (entry) =>
        entry.degree && entry.institution && entry.cgpa && entry.graduationYear,
    );
  const hasPreferences =
    (preferences.countries.length || 0) > 0 &&
    (preferences.subjects.length || 0) > 0 &&
    (preferences.degreeLevels.length || 0) > 0;
  const hasCombinedProfilePdf =
    Array.isArray(documents) &&
    documents.some(
      (doc) =>
        `${doc.type || ''}`.toLowerCase() === 'combined_profile_pdf' && doc.url,
    );

  const totalSteps = 4;
  const completedSteps = [
    hasPersonalInfo,
    hasAcademicRecord,
    hasPreferences,
    hasCombinedProfilePdf,
  ].filter(Boolean).length;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <ThemedView style={styles.cardContainer}>
        <ThemedView style={styles.headerCard}>
          <View style={styles.headerIconRow}>
            <IconSymbol size={32} name="person.crop.circle" color="#ffffff" />
            <Pressable
              style={styles.avatarEdit}
              onPress={() =>
                setSection((current) => (current === 'personal' ? null : 'personal'))
              }
            >
              <IconSymbol size={16} name="pencil" color="#ffffff" />
            </Pressable>
          </View>
          <View style={styles.headerInfo}>
            <ThemedText type="defaultSemiBold">{user.name}</ThemedText>
            <ThemedText>{user.email}</ThemedText>
            <ThemedText style={styles.headerMeta}>
              Tier {user.studentTier.toUpperCase()} · Subscription {user.subscriptionStatus}
            </ThemedText>
            <View style={styles.progressContainer}>
              <View style={styles.progressRow}>
                <ThemedText style={styles.progressLabel}>
                  Profile completeness: {completedSteps}/{totalSteps} steps
                </ThemedText>
                <ThemedText style={styles.progressStatus}>
                  {completedSteps === totalSteps ? 'Ready to apply' : 'Complete your profile'}
                </ThemedText>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${(completedSteps / totalSteps) * 100}%` },
                  ]}
                />
              </View>
            </View>
          </View>
        </ThemedView>

        {section === 'personal' && (
          <ThemedView style={styles.section}>
            <ThemedText type="subtitle">Personal information</ThemedText>

            <ThemedText>Name</ThemedText>
            <TextInput style={styles.input} value={name} onChangeText={setName} />

            <ThemedText>Email</ThemedText>
            <ThemedText>{user.email}</ThemedText>

            <ThemedText>Phone</ThemedText>
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} />

            <ThemedText>Nationality</ThemedText>
            <TextInput style={styles.input} value={nationality} onChangeText={setNationality} />

            <ThemedText>Date of birth</ThemedText>
            <Pressable
              onPress={() => setDobModalVisible(true)}
              style={styles.selectWrapper}
            >
              <TextInput
                style={[styles.input, styles.inputWithIcon]}
                value={dateOfBirth}
                placeholder="2000-01-01"
                editable={false}
                pointerEvents="none"
              />
              <ThemedText style={styles.selectIcon}>📅</ThemedText>
            </Pressable>
            <Modal
              transparent
              visible={dobModalVisible}
              animationType="fade"
              onRequestClose={() => setDobModalVisible(false)}
            >
              <Pressable
                style={styles.modalBackdrop}
                onPress={() => setDobModalVisible(false)}
              >
                <View
                  style={styles.modalCard}
                  onStartShouldSetResponder={() => true}
                >
                  <DateTimePicker
                    value={dateOfBirth ? new Date(dateOfBirth) : new Date(2000, 0, 1)}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
                    maximumDate={new Date()}
                    onChange={(event, selectedDate) => {
                      if (Platform.OS === 'android') {
                        setDobModalVisible(false);
                      }
                      if (selectedDate) {
                        const iso = selectedDate.toISOString().slice(0, 10);
                        setDateOfBirth(iso);
                      }
                    }}
                  />
                </View>
              </Pressable>
            </Modal>

            <Pressable
              style={[
                styles.primaryButton,
                updateMutation.isPending && styles.primaryButtonDisabled,
              ]}
              disabled={updateMutation.isPending}
              onPress={onSavePersonal}
            >
              {updateMutation.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <ThemedText style={styles.primaryButtonText}>Save personal info</ThemedText>
              )}
            </Pressable>

          </ThemedView>
        )}

        {section === 'academic' && (
          <ThemedView style={styles.section}>
            <ThemedText type="subtitle">Academic background</ThemedText>

            {academicInfo.map((entry, index) => (
              <ThemedView key={index.toString()} style={styles.card}>
                <ThemedText type="defaultSemiBold">Entry {index + 1}</ThemedText>

                <ThemedText>Degree</ThemedText>
                <TextInput
                  style={styles.input}
                  value={entry.degree}
                  onChangeText={(text) => updateAcademicEntry(index, { degree: text })}
                />

                <ThemedText>Field</ThemedText>
                <TextInput
                  style={styles.input}
                  value={entry.field}
                  onChangeText={(text) => updateAcademicEntry(index, { field: text })}
                />

                <ThemedText>Institution</ThemedText>
                <TextInput
                  style={styles.input}
                  value={entry.institution}
                  onChangeText={(text) => updateAcademicEntry(index, { institution: text })}
                />

                <ThemedText>CGPA</ThemedText>
                <TextInput
                  style={styles.input}
                  value={entry.cgpa}
                  onChangeText={(text) => updateAcademicEntry(index, { cgpa: text })}
                />

                <ThemedText>Graduation year</ThemedText>
                <TextInput
                  style={styles.input}
                  value={entry.graduationYear.toString()}
                  onChangeText={(text) =>
                    updateAcademicEntry(index, {
                      graduationYear: Number(text) || entry.graduationYear,
                    })
                  }
                />

                <Pressable
                  style={styles.removeButton}
                  onPress={() => removeAcademicEntry(index)}
                >
                  <ThemedText style={styles.removeButtonText}>Remove entry</ThemedText>
                </Pressable>
              </ThemedView>
            ))}

            <Pressable
              style={[
                styles.secondaryButton,
                updateMutation.isPending && styles.secondaryButtonDisabled,
              ]}
              disabled={updateMutation.isPending}
              onPress={addAcademicEntry}
            >
              <ThemedText>Add academic entry</ThemedText>
            </Pressable>

            <Pressable
              style={[
                styles.primaryButton,
                updateMutation.isPending && styles.primaryButtonDisabled,
              ]}
              disabled={updateMutation.isPending}
              onPress={onSaveAcademic}
            >
              {updateMutation.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <ThemedText style={styles.primaryButtonText}>Save academic info</ThemedText>
              )}
            </Pressable>
          </ThemedView>
        )}

        {section === 'preferences' && (
          <ThemedView style={styles.section}>
            <ThemedText type="subtitle">Study preferences</ThemedText>

            <View style={styles.dropdownGroup}>
              <ThemedText>Preferred countries</ThemedText>
              <Pressable
                style={styles.dropdownTrigger}
                onPress={() =>
                  setOpenDropdown((current) => (current === 'countries' ? null : 'countries'))
                }
              >
                <View style={styles.chipsRow}>
                  {preferences.countries.length === 0 && (
                    <ThemedText style={styles.placeholderText}>
                      Select up to 3 countries
                    </ThemedText>
                  )}
                  {preferences.countries.map((country) => (
                    <View key={country} style={styles.chip}>
                      <ThemedText style={styles.chipText}>{country}</ThemedText>
                    </View>
                  ))}
                </View>
                <IconSymbol size={16} name="chevron.down" color="#4b5563" />
              </Pressable>
              {openDropdown === 'countries' && (
                <ThemedView style={styles.dropdownList}>
                  {COUNTRY_OPTIONS.map((option) => {
                    const selected = preferences.countries.includes(option);
                    return (
                      <Pressable
                        key={option}
                        style={styles.dropdownItem}
                        onPress={() => togglePreferenceValue('countries', option)}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            selected && styles.checkboxSelected,
                          ]}
                        />
                        <ThemedText
                          style={selected ? styles.dropdownItemTextSelected : undefined}
                        >
                          {option}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                  <ThemedText style={styles.dropdownHint}>
                    You can select up to 3 countries.
                  </ThemedText>
                </ThemedView>
              )}
            </View>

            <View style={styles.dropdownGroup}>
              <ThemedText>Preferred programs</ThemedText>
              <Pressable
                style={styles.dropdownTrigger}
                onPress={() =>
                  setOpenDropdown((current) => (current === 'subjects' ? null : 'subjects'))
                }
              >
                <View style={styles.chipsRow}>
                  {preferences.subjects.length === 0 && (
                    <ThemedText style={styles.placeholderText}>
                      Select up to 3 programs
                    </ThemedText>
                  )}
                  {preferences.subjects.map((subject) => (
                    <View key={subject} style={styles.chip}>
                      <ThemedText style={styles.chipText}>{subject}</ThemedText>
                    </View>
                  ))}
                </View>
                <IconSymbol size={16} name="chevron.down" color="#4b5563" />
              </Pressable>
              {openDropdown === 'subjects' && (
                <ThemedView style={styles.dropdownList}>
                  {PROGRAM_OPTIONS.map((option) => {
                    const selected = preferences.subjects.includes(option);
                    return (
                      <Pressable
                        key={option}
                        style={styles.dropdownItem}
                        onPress={() => togglePreferenceValue('subjects', option)}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            selected && styles.checkboxSelected,
                          ]}
                        />
                        <ThemedText
                          style={selected ? styles.dropdownItemTextSelected : undefined}
                        >
                          {option}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                  <ThemedText style={styles.dropdownHint}>
                    You can select up to 3 programs.
                  </ThemedText>
                </ThemedView>
              )}
            </View>

            <View style={styles.dropdownGroup}>
              <ThemedText>Preferred degree levels</ThemedText>
              <Pressable
                style={styles.dropdownTrigger}
                onPress={() =>
                  setOpenDropdown((current) =>
                    current === 'degreeLevels' ? null : 'degreeLevels',
                  )
                }
              >
                <View style={styles.chipsRow}>
                  {preferences.degreeLevels.length === 0 && (
                    <ThemedText style={styles.placeholderText}>
                      Select up to 3 levels
                    </ThemedText>
                  )}
                  {preferences.degreeLevels.map((degree) => (
                    <View key={degree} style={styles.chip}>
                      <ThemedText style={styles.chipText}>{degree}</ThemedText>
                    </View>
                  ))}
                </View>
                <IconSymbol size={16} name="chevron.down" color="#4b5563" />
              </Pressable>
              {openDropdown === 'degreeLevels' && (
                <ThemedView style={styles.dropdownList}>
                  {DEGREE_OPTIONS.map((option) => {
                    const selected = preferences.degreeLevels.includes(option);
                    return (
                      <Pressable
                        key={option}
                        style={styles.dropdownItem}
                        onPress={() => togglePreferenceValue('degreeLevels', option)}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            selected && styles.checkboxSelected,
                          ]}
                        />
                        <ThemedText
                          style={selected ? styles.dropdownItemTextSelected : undefined}
                        >
                          {option}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                  <ThemedText style={styles.dropdownHint}>
                    You can select up to 3 degree levels.
                  </ThemedText>
                </ThemedView>
              )}
            </View>

            <Pressable
              style={[
                styles.primaryButton,
                updateMutation.isPending && styles.primaryButtonDisabled,
              ]}
              disabled={updateMutation.isPending}
              onPress={onSavePreferences}
            >
              {updateMutation.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <ThemedText style={styles.primaryButtonText}>Save preferences</ThemedText>
              )}
            </Pressable>
          </ThemedView>
        )}

        {section === 'documents' && (
          <ThemedView style={styles.section}>
            <ThemedText type="subtitle">Documents</ThemedText>

            <ThemedText>
              Upload up to 5 documents such as transcripts, resume, or passport scans.
            </ThemedText>

            <Pressable
              style={[
                styles.secondaryButton,
                (!canAddDocument || updateMutation.isPending) && styles.secondaryButtonDisabled,
              ]}
              disabled={!canAddDocument || updateMutation.isPending}
              onPress={onAddDocument}
            >
              <ThemedText>
                {canAddDocument ? 'Add document' : 'Maximum of 5 documents reached'}
              </ThemedText>
            </Pressable>

            {documents.length === 0 && (
              <ThemedText style={styles.muted}>
                You have not uploaded any documents yet.
              </ThemedText>
            )}

            {documents.map((doc, index) => (
              <ThemedView key={`${doc.url}-${index}`} style={styles.documentCard}>
                <View style={styles.documentHeader}>
                  <IconSymbol size={20} name="doc.richtext" color="#16a34a" />
                  <View style={styles.documentTitle}>
                    <ThemedText type="defaultSemiBold">
                      {doc.name || 'Untitled document'}
                    </ThemedText>
                    <ThemedText style={styles.documentMeta}>
                      {doc.type || 'Document'}
                      {typeof doc.size === 'number' && doc.size > 0
                        ? ` · ${(doc.size / 1024).toFixed(1)} KB`
                        : ''}
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.documentActions}>
                  <Pressable
                    style={[
                      styles.secondaryButton,
                      updateMutation.isPending && styles.secondaryButtonDisabled,
                    ]}
                    disabled={updateMutation.isPending}
                    onPress={() => onReplaceDocument(index)}
                  >
                    <ThemedText>Replace</ThemedText>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.secondaryButton,
                      updateMutation.isPending && styles.secondaryButtonDisabled,
                    ]}
                    disabled={updateMutation.isPending}
                    onPress={() => onRemoveDocument(index)}
                  >
                    <ThemedText>Remove</ThemedText>
                  </Pressable>
                </View>
              </ThemedView>
            ))}

            {documents.length > 0 && (
              <Pressable
                style={[
                  styles.primaryButton,
                  updateMutation.isPending && styles.primaryButtonDisabled,
                ]}
                disabled={updateMutation.isPending}
                onPress={onSaveDocuments}
              >
                {updateMutation.isPending ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <ThemedText style={styles.primaryButtonText}>Save documents</ThemedText>
                )}
              </Pressable>
            )}
          </ThemedView>
        )}

        <Pressable
          style={styles.preferencesButton}
          onPress={() =>
            setSection((current) => (current === 'documents' ? null : 'documents'))
          }
        >
          <IconSymbol
            size={18}
            name="doc.richtext"
            color="#16a34a"
          />
          <ThemedText style={styles.preferencesButtonText}>Add your documents</ThemedText>
        </Pressable>

        <Pressable
          style={styles.preferencesButton}
          onPress={() =>
            setSection((current) => (current === 'personal' ? null : 'personal'))
          }
        >
          <IconSymbol
            size={18}
            name="person.crop.circle"
            color="#16a34a"
          />
          <ThemedText style={styles.preferencesButtonText}>Add your personal info</ThemedText>
        </Pressable>

        <Pressable
          style={styles.preferencesButton}
          onPress={() =>
            setSection((current) => (current === 'preferences' ? null : 'preferences'))
          }
        >
          <IconSymbol
            size={18}
            name="line.3.horizontal.decrease.circle"
            color="#16a34a"
          />
          <ThemedText style={styles.preferencesButtonText}>Add your preferences</ThemedText>
        </Pressable>

        <Pressable
          style={styles.manageSubscriptionButton}
          onPress={() => router.push('/subscription')}
        >
          <IconSymbol size={18} name="creditcard.fill" color="#ffffff" />
          <ThemedText style={styles.manageSubscriptionText}>Manage your subscription</ThemedText>
        </Pressable>

        <Pressable
          style={styles.logoutButton}
          onPress={async () => {
            await logout();
            router.replace('/login');
          }}
        >
          <ThemedText style={styles.logoutText}>Sign out</ThemedText>
        </Pressable>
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
    gap: 16,
    alignItems: 'center',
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
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderColor: '#e5e7eb',
    marginBottom: 8,
  },
  primaryButton: {
    marginTop: 8,
    backgroundColor: '#f5a524',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  secondaryButton: {
    marginTop: 8,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
  },
  secondaryButtonDisabled: {
    opacity: 0.6,
  },
  card: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginTop: 8,
    gap: 4,
  },
  muted: {
    opacity: 0.7,
  },
  removeButton: {
    marginTop: 8,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ef4444',
    alignItems: 'center',
  },
  removeButtonText: {
    color: '#ef4444',
  },
  logoutButton: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  logoutText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  manageSubscriptionButton: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#f5a524',
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  manageSubscriptionText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  cardContainer: {
    width: '100%',
    maxWidth: 520,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  headerCard: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#16a34a',
  },
  headerIconRow: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#15803d',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    position: 'relative',
  },
  avatarEdit: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ffffff',
    backgroundColor: 'rgba(22, 163, 74, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    gap: 2,
    alignItems: 'center',
  },
  headerMeta: {
    opacity: 0.7,
  },
  progressContainer: {
    marginTop: 8,
    width: '100%',
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  progressLabel: {
    fontSize: 12,
    color: '#e5e7eb',
  },
  progressStatus: {
    fontSize: 12,
    color: '#bbf7d0',
    fontWeight: '500',
  },
  progressBar: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 118, 110, 0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#bbf7d0',
  },
  documentCard: {
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    gap: 8,
  },
  documentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  documentTitle: {
    flex: 1,
    gap: 2,
  },
  documentMeta: {
    fontSize: 12,
    opacity: 0.7,
  },
  documentActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  settingsCard: {
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    gap: 8,
  },
  settingsRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  preferencesButton: {
    marginTop: 24,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    backgroundColor: '#ecfdf3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  preferencesButtonText: {
    color: '#166534',
    fontWeight: '600',
  },
  dropdownGroup: {
    marginTop: 4,
    gap: 6,
  },
  dropdownTrigger: {
    marginTop: 2,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipsRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#dcfce7',
  },
  chipText: {
    fontSize: 12,
    color: '#166534',
  },
  placeholderText: {
    fontSize: 12,
    color: '#9ca3af',
  },
  dropdownList: {
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
    paddingVertical: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 14,
    height: 14,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#d4d4d8',
    backgroundColor: '#ffffff',
  },
  checkboxSelected: {
    backgroundColor: '#16a34a',
    borderColor: '#16a34a',
  },
  dropdownItemTextSelected: {
    fontWeight: '600',
  },
  dropdownHint: {
    paddingHorizontal: 12,
    paddingTop: 2,
    paddingBottom: 6,
    fontSize: 11,
    color: '#6b7280',
  },
  selectWrapper: {
    width: '100%',
  },
  inputWithIcon: {
    paddingRight: 32,
  },
  selectIcon: {
    position: 'absolute',
    right: 12,
    top: '50%',
    marginTop: -8,
    fontSize: 14,
    opacity: 0.6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '80%',
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#ffffff',
    gap: 8,
  },
});
