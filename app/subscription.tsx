import { useMutation } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import { apiPost, handleApiError } from '@/lib/api';

type CheckoutSession = {
  url?: string;
  sessionId?: string;
};

type SubscriptionPlan = {
  id: 'basic' | 'pro';
  name: string;
  price: string;
  period: string;
  description: string;
  features: { text: string; included: boolean }[];
};

const subscriptionPlans: SubscriptionPlan[] = [
  {
    id: 'basic',
    name: 'Basic',
    price: 'Free',
    period: '',
    description: 'Get started with program discovery',
    features: [
      { text: 'Browse all programs & scholarships', included: true },
      { text: 'Save up to 5 programs to shortlist', included: true },
      { text: 'Basic program matching', included: true },
      { text: 'Email alerts for new programs', included: true },
      { text: 'Direct application submission', included: false },
      { text: 'AI chatbot guidance', included: false },
      { text: 'Visa documentation support', included: false },
      { text: 'Priority matching algorithm', included: false },
      { text: 'Unlimited shortlist', included: false },
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$9.99',
    period: '/month',
    description: 'Everything you need for your study abroad journey',
    features: [
      { text: 'Browse all programs & scholarships', included: true },
      { text: 'Unlimited shortlist', included: true },
      { text: 'Priority program matching', included: true },
      { text: 'Email & push alerts', included: true },
      { text: 'Direct application submission', included: true },
      { text: 'AI chatbot guidance 24/7', included: true },
      { text: 'Visa documentation support', included: true },
      { text: 'Document templates library', included: true },
      { text: 'Personal checklist tracking', included: true },
    ],
  },
];

export default function SubscriptionScreen() {
  const { user, refreshMe } = useAuth();

  const upgradeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiPost<CheckoutSession, unknown>(
        '/payments/create-checkout-session',
        {},
      );
      if (!response.success) {
        throw new Error(response.error ?? 'Unable to start checkout.');
      }

      const anyResponse = response as unknown as {
        success: boolean;
        data?: CheckoutSession;
        url?: string;
        sessionId?: string;
      };

      const session: CheckoutSession =
        anyResponse.data ?? {
          url: anyResponse.url,
          sessionId: anyResponse.sessionId,
        };

      if (!session || !session.url) {
        throw new Error('Checkout URL not received from server.');
      }

      return session;
    },
    onSuccess: async (session) => {
      await WebBrowser.openBrowserAsync(session.url as string);
      await refreshMe();
      Alert.alert(
        'Redirected to checkout',
        'Complete your payment in the browser, then return to the app and refresh your status.',
      );
    },
    onError: (error) => {
      Alert.alert('Could not start checkout', handleApiError(error));
    },
  });

  if (!user) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Sign in to manage your subscription.</ThemedText>
      </ThemedView>
    );
  }

  const isPro = user.studentTier === 'pro' && user.subscriptionStatus === 'active';

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <ThemedView>
        <ThemedText type="title" style={styles.title}>
          Subscription
        </ThemedText>
        <ThemedText style={styles.subtitle}>Manage your plan and billing</ThemedText>

        <ThemedView style={styles.currentPlanCard}>
          <View style={styles.currentPlanIcon}>
            <IconSymbol
              size={26}
              name={isPro ? 'sparkles' : 'creditcard.fill'}
              color={isPro ? '#facc15' : '#0f172a'}
            />
          </View>
          <View style={styles.currentPlanInfo}>
            <ThemedText type="defaultSemiBold">
              {isPro ? 'Pro Plan' : 'Basic Plan'}
            </ThemedText>
            <ThemedText style={styles.currentPlanMeta}>
              Current tier: {user.studentTier.toUpperCase()} ({user.subscriptionStatus})
            </ThemedText>
          </View>
        </ThemedView>

        <View style={styles.plansRow}>
          {subscriptionPlans.map((plan) => (
            <ThemedView
              key={plan.id}
              style={[
                styles.planCard,
                plan.id === 'pro' && styles.planCardPro,
                isPro && plan.id === 'pro' && styles.planCardCurrent,
              ]}
            >
              {plan.id === 'pro' && (
                <View style={styles.recommendedBadge}>
                  <ThemedText style={styles.recommendedText}>Recommended</ThemedText>
                </View>
              )}
              <ThemedText style={styles.planName}>{plan.name}</ThemedText>
              <ThemedText style={styles.planPrice}>
                {plan.price}
                {plan.period.length > 0 && <ThemedText> {plan.period}</ThemedText>}
              </ThemedText>
              <ThemedText style={styles.planDescription}>{plan.description}</ThemedText>

              <View style={styles.featuresList}>
                {plan.features.map((feature) => (
                  <View key={feature.text} style={styles.featureRow}>
                    <IconSymbol
                      size={16}
                      name="checkmark.circle.fill"
                      color={feature.included ? '#16a34a' : '#d4d4d8'}
                    />
                    <ThemedText
                      style={[
                        styles.featureText,
                        !feature.included && styles.featureTextMuted,
                      ]}
                    >
                      {feature.text}
                    </ThemedText>
                  </View>
                ))}
              </View>

              {plan.id === 'pro' && !isPro && (
                <Pressable
                  style={styles.primaryButton}
                  onPress={() => upgradeMutation.mutate()}
                  disabled={upgradeMutation.isLoading}
                >
                  <ThemedText style={styles.primaryButtonText}>
                    {upgradeMutation.isLoading ? 'Opening checkout...' : 'Upgrade to Pro'}
                  </ThemedText>
                </Pressable>
              )}

              {plan.id === 'basic' && isPro && (
                <View style={styles.currentBadge}>
                  <ThemedText style={styles.currentBadgeText}>Current Plan</ThemedText>
                </View>
              )}
            </ThemedView>
          ))}
        </View>

        {isPro && (
          <ThemedText style={styles.successText}>
            You are a Pro student. Enjoy your advanced tools.
          </ThemedText>
        )}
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
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    marginBottom: 4,
  },
  subtitle: {
    opacity: 0.7,
  },
  currentPlanCard: {
    marginTop: 8,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  currentPlanIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e5e7eb',
  },
  currentPlanInfo: {
    flex: 1,
    gap: 2,
  },
  currentPlanMeta: {
    fontSize: 12,
    opacity: 0.7,
  },
  plansRow: {
    marginTop: 16,
    gap: 12,
  },
  planCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  planCardPro: {
    borderColor: '#facc15',
  },
  planCardCurrent: {
    borderColor: '#16a34a',
  },
  recommendedBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#facc15',
    marginBottom: 8,
  },
  recommendedText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#854d0e',
  },
  planName: {
    fontSize: 16,
    fontWeight: '600',
  },
  planPrice: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
  },
  planDescription: {
    marginTop: 4,
    fontSize: 13,
    opacity: 0.8,
  },
  featuresList: {
    marginTop: 10,
    gap: 6,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  featureText: {
    flex: 1,
  },
  featureTextMuted: {
    opacity: 0.6,
  },
  primaryButton: {
    marginTop: 12,
    backgroundColor: '#f5a524',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  currentBadge: {
    marginTop: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
  },
  currentBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1d4ed8',
  },
  successText: {
    marginTop: 8,
    color: '#16a34a',
  },
});
