import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { db, auth } from '../../utils/firebaseConfig';
import { collection, addDoc, doc, getDoc, Timestamp, query, where, getDocs } from 'firebase/firestore';
import { useResponsive } from '../../utils/responsive';
import { useEmployees } from './hooks/useEmployees';
import EmployeeSelector from './components/EmployeeSelector';

export default function ShiftSwapRequestScreen({ route, navigation }) {
  const { shiftId } = route.params;
  const [shift, setShift] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reason, setReason] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showEmployeeSelector, setShowEmployeeSelector] = useState(false);
  const { employees, loading: employeesLoading } = useEmployees();
  const r = useResponsive();

  useEffect(() => {
    loadShift();
  }, [shiftId]);

  const loadShift = async () => {
    try {
      const shiftDoc = await getDoc(doc(db, 'shifts', shiftId));
      if (shiftDoc.exists()) {
        const shiftData = { id: shiftDoc.id, ...shiftDoc.data() };
        setShift(shiftData);
      } else {
        Alert.alert('Lỗi', 'Không tìm thấy ca làm việc');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error loading shift:', error);
      Alert.alert('Lỗi', 'Không thể tải thông tin ca làm việc');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRequest = async () => {
    if (!selectedEmployee) {
      Alert.alert('Lỗi', 'Vui lòng chọn nhân viên muốn đổi ca');
      return;
    }

    if (!reason.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập lý do đổi ca');
      return;
    }

    const currentUserId = auth.currentUser?.uid;
    if (!currentUserId) {
      Alert.alert('Lỗi', 'Bạn chưa đăng nhập');
      return;
    }

    // Kiểm tra xem đã có yêu cầu đổi ca nào cho shift này chưa
    try {
      const existingRequestsQuery = query(
        collection(db, 'shiftSwapRequests'),
        where('shiftId', '==', shiftId),
        where('status', '==', 'pending')
      );
      const existingRequests = await getDocs(existingRequestsQuery);
      
      if (!existingRequests.empty) {
        Alert.alert('Thông báo', 'Đã có yêu cầu đổi ca đang chờ duyệt cho ca làm việc này');
        return;
      }

      setSubmitting(true);
      await addDoc(collection(db, 'shiftSwapRequests'), {
        shiftId,
        fromUserId: currentUserId,
        toUserId: selectedEmployee.id,
        reason: reason.trim(),
        status: 'pending',
        createdAt: Timestamp.now(),
        shiftData: {
          title: shift.title,
          location: shift.location,
          startTime: shift.startTime,
          endTime: shift.endTime,
        },
      });

      Alert.alert('Thành công', 'Đã gửi yêu cầu đổi ca. Vui lòng chờ quản lý duyệt.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      console.error('Error submitting swap request:', error);
      Alert.alert('Lỗi', 'Không thể gửi yêu cầu đổi ca. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#0F172A',
    },
    header: {
      paddingTop: 50,
      paddingBottom: r.spacing.md,
      paddingHorizontal: r.containerPadding.horizontal,
      backgroundColor: 'rgba(15, 23, 42, 0.95)',
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(148, 163, 184, 0.1)',
    },
    headerContent: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: r.spacing.sm,
    },
    headerTitle: {
      fontSize: r.fontSize.xl,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    content: {
      flex: 1,
      paddingHorizontal: r.containerPadding.horizontal,
      paddingTop: r.spacing.lg,
    },
    shiftInfoCard: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 16,
      padding: r.spacing.lg,
      marginBottom: r.spacing.lg,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    shiftTitle: {
      fontSize: r.fontSize.lg,
      fontWeight: '700',
      color: '#FFFFFF',
      marginBottom: r.spacing.md,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: r.spacing.sm,
    },
    infoIcon: {
      marginRight: r.spacing.sm,
    },
    infoText: {
      fontSize: r.fontSize.base,
      color: '#94A3B8',
    },
    formGroup: {
      marginBottom: r.spacing.lg,
    },
    label: {
      fontSize: r.fontSize.sm,
      fontWeight: '600',
      color: '#CBD5E1',
      marginBottom: r.spacing.xs,
      marginLeft: 4,
    },
    employeeButton: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 12,
      paddingHorizontal: r.spacing.md,
      paddingVertical: r.spacing.md,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    employeeButtonText: {
      fontSize: r.fontSize.base,
      color: selectedEmployee ? '#FFFFFF' : '#64748B',
      fontWeight: selectedEmployee ? '500' : '400',
    },
    textArea: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 12,
      paddingHorizontal: r.spacing.md,
      paddingVertical: r.spacing.md,
      fontSize: r.fontSize.base,
      color: '#FFFFFF',
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      minHeight: 120,
      textAlignVertical: 'top',
    },
    submitButton: {
      height: 52,
      borderRadius: 14,
      overflow: 'hidden',
      marginTop: r.spacing.md,
      marginBottom: r.spacing.xl,
    },
    submitGradient: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: r.spacing.xs,
    },
    submitButtonText: {
      fontSize: r.fontSize.base,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    buttonDisabled: {
      opacity: 0.5,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={20} color="#CBD5E1" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Xin đổi ca</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
        </View>
      </View>
    );
  }

  if (!shift) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color="#CBD5E1" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Xin đổi ca</Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.shiftInfoCard}>
          <Text style={styles.shiftTitle}>{shift.title}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={18} color="#64748B" style={styles.infoIcon} />
            <Text style={styles.infoText}>{formatDate(shift.date)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={18} color="#64748B" style={styles.infoIcon} />
            <Text style={styles.infoText}>
              {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={18} color="#64748B" style={styles.infoIcon} />
            <Text style={styles.infoText}>{shift.location}</Text>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>
            Chọn nhân viên muốn đổi ca <Text style={{ color: '#EF4444' }}>*</Text>
          </Text>
          <TouchableOpacity
            style={styles.employeeButton}
            onPress={() => setShowEmployeeSelector(true)}
          >
            <Text style={styles.employeeButtonText}>
              {selectedEmployee ? selectedEmployee.displayName : 'Chọn nhân viên'}
            </Text>
            <Ionicons name="chevron-forward" size={20} color="#64748B" />
          </TouchableOpacity>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>
            Lý do đổi ca <Text style={{ color: '#EF4444' }}>*</Text>
          </Text>
          <TextInput
            style={styles.textArea}
            placeholder="Nhập lý do bạn muốn đổi ca..."
            placeholderTextColor="#64748B"
            value={reason}
            onChangeText={setReason}
            multiline
            numberOfLines={5}
          />
        </View>

        <TouchableOpacity
          style={[styles.submitButton, (submitting || !selectedEmployee || !reason.trim()) && styles.buttonDisabled]}
          onPress={handleSubmitRequest}
          disabled={submitting || !selectedEmployee || !reason.trim()}
        >
          <LinearGradient
            colors={['#6366F1', '#8B5CF6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.submitGradient}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? 'Đang gửi...' : 'Gửi yêu cầu đổi ca'}
            </Text>
            {!submitting && <Ionicons name="send" size={16} color="#FFFFFF" />}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      <EmployeeSelector
        visible={showEmployeeSelector}
        onClose={() => setShowEmployeeSelector(false)}
        onSelect={setSelectedEmployee}
        selectedEmployeeId={selectedEmployee?.id}
      />
    </View>
  );
}

