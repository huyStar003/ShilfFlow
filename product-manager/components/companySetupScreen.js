import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { db, auth } from '../utils/firebaseConfig';
import { doc, updateDoc } from 'firebase/firestore';
import { useResponsive } from '../utils/responsive';

export default function CompanySetupScreen({ navigation }) {
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [companyNameFocused, setCompanyNameFocused] = useState(false);
  const r = useResponsive();

  const handleSaveCompanyName = async () => {
    if (!companyName.trim()) {
      alert('Vui lòng nhập tên công ty/cửa hàng để tiếp tục');
      return;
    }

    if (companyName.trim().length < 2) {
      alert('Tên công ty/cửa hàng phải có ít nhất 2 ký tự');
      return;
    }

    const userId = auth.currentUser?.uid;
    if (!userId) {
      alert('Bạn chưa đăng nhập');
      navigation.replace('Login');
      return;
    }

    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', userId), {
        companyName: companyName.trim(),
      });

      // Chuyển đến màn hình chính
      navigation.replace('Shifts');
    } catch (error) {
      console.error('Error saving company name:', error);
      alert('Không thể lưu tên công ty. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#0F172A',
    },
    content: {
      flex: 1,
      paddingHorizontal: r.containerPadding.horizontal,
      justifyContent: 'center',
    },
    glowCircle1: {
      position: 'absolute',
      top: -100,
      right: -50,
      width: 250,
      height: 250,
      borderRadius: 125,
      backgroundColor: '#6366F1',
      opacity: 0.2,
    },
    glowCircle2: {
      position: 'absolute',
      bottom: -80,
      left: -80,
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: '#EC4899',
      opacity: 0.15,
    },
    headerContainer: {
      alignItems: 'center',
      marginBottom: r.spacing.xl,
    },
    logoIconContainer: {
      width: 64,
      height: 64,
      borderRadius: 16,
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      borderWidth: 2,
      borderColor: 'rgba(99, 102, 241, 0.3)',
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: r.spacing.md,
    },
    logoImage: {
      width: "100%",
      height: "100%",
      resizeMode: 'contain',
      tintColor: '#6366F1',
    },
    welcomeTitle: {
      fontSize: r.fontSize.xxl,
      fontWeight: '800',
      color: '#FFFFFF',
      marginBottom: r.spacing.xs,
      textAlign: 'center',
      letterSpacing: -1,
    },
    welcomeSubtitle: {
      fontSize: r.fontSize.base,
      color: '#94A3B8',
      textAlign: 'center',
      lineHeight: 24,
      paddingHorizontal: r.spacing.md,
    },
    formContainer: {
      backgroundColor: 'rgba(30, 41, 59, 0.7)',
      borderRadius: 24,
      padding: r.spacing.xl,
      borderWidth: 1,
      borderColor: 'rgba(99, 102, 241, 0.25)',
      maxWidth: 420,
      alignSelf: 'center',
      width: '100%',
      ...Platform.select({
        ios: {
          shadowColor: '#6366F1',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
        },
        android: {
          elevation: 8,
        },
      }),
    },
    inputWrapper: {
      marginBottom: r.spacing.lg,
    },
    inputLabel: {
      fontSize: r.fontSize.sm,
      fontWeight: '600',
      color: '#CBD5E1',
      marginBottom: r.spacing.xs,
      marginLeft: 4,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      borderRadius: 14,
      borderWidth: 1.5,
      paddingHorizontal: r.spacing.md,
      height: 52,
    },
    inputFocused: {
      borderColor: '#6366F1',
      backgroundColor: 'rgba(99, 102, 241, 0.05)',
    },
    inputUnfocused: {
      borderColor: 'rgba(148, 163, 184, 0.2)',
    },
    inputIconContainer: {
      marginRight: r.spacing.xs,
    },
    textInput: {
      flex: 1,
      fontSize: r.fontSize.base,
      color: '#FFFFFF',
      outlineStyle: 'none',
      paddingVertical: 0,
    },
    helperText: {
      fontSize: r.fontSize.xs,
      color: '#64748B',
      marginTop: r.spacing.xs,
      marginLeft: 4,
      fontStyle: 'italic',
    },
    required: {
      color: '#EF4444',
      fontSize: r.fontSize.sm,
    },
    saveButton: {
      height: 52,
      borderRadius: 14,
      overflow: 'hidden',
      marginTop: r.spacing.md,
    },
    saveGradient: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: r.spacing.xs,
    },
    saveButtonText: {
      fontSize: r.fontSize.base,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    buttonDisabled: {
      opacity: 0.5,
    },
    skipButton: {
      marginTop: r.spacing.md,
      paddingVertical: r.spacing.md,
      alignItems: 'center',
    },
    skipButtonText: {
      fontSize: r.fontSize.sm,
      color: '#64748B',
      fontWeight: '600',
    },
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.glowCircle1} />
      <View style={styles.glowCircle2} />

      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <View style={styles.logoIconContainer}>
            <Image
              source={require('../assets/logo.png')}
              style={styles.logoImage}
            />
          </View>
          <Text style={styles.welcomeTitle}>Thiết lập công ty</Text>
          <Text style={styles.welcomeSubtitle}>
            Để bắt đầu sử dụng ShiftFlow, vui lòng nhập tên công ty, cửa hàng hoặc chi nhánh của bạn. Đây là bước bắt buộc để quản lý ca làm việc.
          </Text>
        </View>

        <View style={styles.formContainer}>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>
              Tên công ty/cửa hàng <Text style={styles.required}>*</Text>
            </Text>
            <View style={[
              styles.inputContainer,
              companyNameFocused ? styles.inputFocused : styles.inputUnfocused
            ]}>
              <View style={styles.inputIconContainer}>
                <Ionicons
                  name="business-outline"
                  size={18}
                  color={companyNameFocused ? '#6366F1' : '#64748B'}
                />
              </View>
              <TextInput
                style={styles.textInput}
                placeholder="Ví dụ: Cửa hàng ABC, Chi nhánh XYZ"
                placeholderTextColor="#475569"
                onChangeText={setCompanyName}
                value={companyName}
                editable={!loading}
                onFocus={() => setCompanyNameFocused(true)}
                onBlur={() => setCompanyNameFocused(false)}
                autoCapitalize="words"
              />
            </View>
            <Text style={styles.helperText}>
              Tên này sẽ hiển thị xuyên suốt ứng dụng và không thể bỏ qua
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.saveButton, (loading || !companyName.trim()) && styles.buttonDisabled]}
            onPress={handleSaveCompanyName}
            disabled={loading || !companyName.trim()}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#6366F1', '#8B5CF6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveGradient}
            >
              <Text style={styles.saveButtonText}>
                {loading ? 'Đang lưu...' : 'Tiếp tục'}
              </Text>
              {!loading && <Ionicons name="arrow-forward" size={16} color="#fff" />}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

