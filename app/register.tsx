import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { z } from 'zod';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/AuthContext';

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  nationality: z.string().optional(),
  dateOfBirth: z.string().optional(),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const { register, status } = useAuth();
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [dobModalVisible, setDobModalVisible] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      nationality: '',
      dateOfBirth: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    const error = await register(values);
    if (error) {
      Alert.alert('Registration failed', error);
      return;
    }
    router.replace('/(tabs)');
  };

  const isSubmitting = status === 'loading';

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={80}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedView style={styles.container}>
          <View style={styles.card}>
            <ThemedText type="title" style={styles.title}>
              Create your account
            </ThemedText>
            <ThemedText style={styles.subtitle}>
              Join EduDuctor – Global Study Navigator
            </ThemedText>

            <View style={styles.field}>
              <ThemedText>Full name</ThemedText>
              <Controller
                control={control}
                name="name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={styles.input}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    placeholder="John Doe"
                  />
                )}
              />
              {errors.name?.message && (
                <ThemedText style={styles.error}>{errors.name.message}</ThemedText>
              )}
            </View>

            <View style={styles.field}>
              <ThemedText>Email</ThemedText>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={styles.input}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    onBlur={onBlur}
                    onChangeText={onChange}
                    value={value}
                    placeholder="you@example.com"
                  />
                )}
              />
              {errors.email?.message && (
                <ThemedText style={styles.error}>{errors.email.message}</ThemedText>
              )}
            </View>

            <View style={styles.field}>
              <ThemedText>Password</ThemedText>
              <View style={styles.passwordWrapper}>
                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      style={[styles.input, styles.passwordInput]}
                      secureTextEntry={!showPassword}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      placeholder="••••••••"
                    />
                  )}
                />
                <Pressable
                  style={styles.passwordToggle}
                  onPress={() => {
                    Keyboard.dismiss();
                    setShowPassword((prev) => !prev);
                  }}
                  hitSlop={10}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color="#6b7280"
                  />
                </Pressable>
              </View>
              {errors.password?.message && (
                <ThemedText style={styles.error}>{errors.password.message}</ThemedText>
              )}
            </View>

            <View style={styles.inlineFields}>
              <View style={[styles.field, styles.inlineField]}>
                <ThemedText>Nationality</ThemedText>
                <Controller
                  control={control}
                  name="nationality"
                  render={({ field: { onChange, onBlur, value } }) => (
                <>
                  <Pressable
                    onPress={() => setCountryModalVisible(true)}
                    style={styles.selectWrapper}
                  >
                    <TextInput
                      style={[styles.input, styles.inputWithIcon]}
                      onBlur={onBlur}
                      value={value}
                      placeholder="Pakistan"
                      editable={false}
                      pointerEvents="none"
                    />
                    <ThemedText style={styles.selectIcon}>▾</ThemedText>
                  </Pressable>
                  <Modal
                    transparent
                    visible={countryModalVisible}
                    animationType="fade"
                    onRequestClose={() => setCountryModalVisible(false)}
                  >
                    <Pressable
                      style={styles.modalBackdrop}
                      onPress={() => setCountryModalVisible(false)}
                    >
                      <View style={styles.modalCard}>
                        {['Pakistan', 'India', 'United Kingdom', 'Canada', 'Australia'].map(
                          (country) => (
                            <Pressable
                              key={country}
                              style={styles.modalOption}
                              onPress={() => {
                                onChange(country);
                                setCountryModalVisible(false);
                              }}
                            >
                              <ThemedText>{country}</ThemedText>
                            </Pressable>
                          ),
                        )}
                      </View>
                    </Pressable>
                  </Modal>
                </>
                  )}
                />
              </View>
              <View style={[styles.field, styles.inlineField]}>
                <ThemedText>Date of birth</ThemedText>
                <Controller
                  control={control}
                  name="dateOfBirth"
                  render={({ field: { onChange, onBlur, value } }) => (
                <>
                  <Pressable
                    onPress={() => setDobModalVisible(true)}
                    style={styles.selectWrapper}
                  >
                    <TextInput
                      style={[styles.input, styles.inputWithIcon]}
                      onBlur={onBlur}
                      value={value}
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
                          value={value ? new Date(value) : new Date(2000, 0, 1)}
                          mode="date"
                          display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
                          maximumDate={new Date()}
                          onChange={(event, selectedDate) => {
                            if (Platform.OS === 'android') {
                              setDobModalVisible(false);
                            }
                            if (selectedDate) {
                              const iso = selectedDate.toISOString().slice(0, 10);
                              onChange(iso);
                            }
                          }}
                        />
                      </View>
                    </Pressable>
                  </Modal>
                </>
                  )}
                />
              </View>
            </View>

            <Pressable
              onPress={handleSubmit(onSubmit)}
              style={[styles.button, isSubmitting && styles.buttonDisabled]}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <View style={styles.buttonContent}>
                  <ActivityIndicator color="#ffffff" />
                  <ThemedText style={styles.buttonText}>Creating account...</ThemedText>
                </View>
              ) : (
                <ThemedText style={styles.buttonText}>Sign up</ThemedText>
              )}
            </Pressable>

            <View style={styles.footer}>
              <ThemedText>Already have an account?</ThemedText>
              <Link href="/login">
                <ThemedText type="link">Sign in</ThemedText>
              </Link>
            </View>
          </View>
        </ThemedView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  card: {
    width: '100%',
    maxWidth: 480,
    gap: 16,
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    marginBottom: 24,
  },
  title: {
    textAlign: 'left',
  },
  subtitle: {
    opacity: 0.7,
  },
  field: {
    gap: 4,
  },
  inlineFields: {
    flexDirection: 'row',
    gap: 12,
  },
  inlineField: {
    flex: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  passwordWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 70,
  },
  passwordToggle: {
    position: 'absolute',
    right: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  error: {
    color: '#d00',
    fontSize: 12,
  },
  button: {
    marginTop: 12,
    backgroundColor: '#f5a524',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  footer: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  modalOption: {
    paddingVertical: 8,
  },
});
