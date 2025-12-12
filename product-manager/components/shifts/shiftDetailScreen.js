import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { db, auth } from '../../utils/firebaseConfig';
import { doc, getDoc, deleteDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { useResponsive } from '../../utils/responsive';
import { getUserRole } from '../../utils/auth';

export default function ShiftDetailScreen({ route, navigation }) {
  const { shiftId } = route.params;
  const [shift, setShift] = useState(null);
  const [loading, setLoading] = useState(true);
  const [assignedEmployee, setAssignedEmployee] = useState(null);
  const [isAssignedUser, setIsAssignedUser] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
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
        
        // Kiểm tra xem user hiện tại có phải là người được gán ca không
        const currentUserId = auth.currentUser?.uid;
        const assignedUserId = shiftData.assignedUserId || shiftData.userId;
        setIsAssignedUser(currentUserId === assignedUserId);
        
        // Load thông tin nhân viên được gán
        if (shiftData.assignedUserId) {
          try {
            const employeeDoc = await getDoc(doc(db, 'users', shiftData.assignedUserId));
            if (employeeDoc.exists()) {
              const employeeData = employeeDoc.data();
              setAssignedEmployee({
                id: shiftData.assignedUserId,
                displayName: employeeData.displayName || employeeData.email?.split('@')[0] || 'User',
                email: employeeData.email,
                role: employeeData.role,
              });
            }
          } catch (error) {
            console.error('Error loading assigned employee:', error);
          }
        }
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

  const handleDelete = () => {
    Alert.alert(
      'Xóa ca làm việc',
      'Bạn có chắc chắn muốn xóa ca làm việc này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'shifts', shiftId));
              Alert.alert('Thành công', 'Đã xóa ca làm việc', [
                { text: 'OK', onPress: () => navigation.goBack() },
              ]);
            } catch (error) {
              Alert.alert('Lỗi', 'Không thể xóa ca làm việc');
            }
          },
        },
      ]
    );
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

  const getStatusColor = (status) => {
    switch (status) {
      case 'Đã lên lịch':
        return '#6366F1';
      case 'Đang diễn ra':
        return '#10B981';
      case 'Hoàn thành':
        return '#64748B';
      case 'Đã hủy':
        return '#EF4444';
      default:
        return '#64748B';
    }
  };

  // Kiểm tra xem có thể check-in không (cho phép check-in 15 phút trước ca)
  const canCheckIn = () => {
    if (!shift) return false;
    const now = new Date();
    const startTime = shift.startTime?.toDate ? shift.startTime.toDate() : new Date(shift.startTime);
    const endTime = shift.endTime?.toDate ? shift.endTime.toDate() : new Date(shift.endTime);
    
    // Cho phép check-in 15 phút trước ca và trong khoảng thời gian ca
    const checkInAllowedTime = new Date(startTime.getTime() - 15 * 60 * 1000);
    return now >= checkInAllowedTime && now <= endTime && !shift.checkInTime;
  };

  // Kiểm tra xem có thể check-out không
  const canCheckOut = () => {
    if (!shift) return false;
    const now = new Date();
    const startTime = shift.startTime?.toDate ? shift.startTime.toDate() : new Date(shift.startTime);
    
    // Chỉ cho phép check-out sau khi đã check-in và sau thời gian bắt đầu ca
    return shift.checkInTime && now >= startTime && !shift.checkOutTime;
  };

  const handleCheckIn = async () => {
    if (!canCheckIn()) {
      Alert.alert('Không thể check-in', 'Bạn chỉ có thể check-in từ 15 phút trước khi ca bắt đầu');
      return;
    }

    setCheckingIn(true);
    try {
      const now = Timestamp.now();
      const shiftRef = doc(db, 'shifts', shiftId);
      
      await updateDoc(shiftRef, {
        checkInTime: now,
        status: 'Đang diễn ra',
      });

      // Reload shift data
      await loadShift();
      Alert.alert('Thành công', 'Đã check-in thành công');
    } catch (error) {
      console.error('Error checking in:', error);
      Alert.alert('Lỗi', 'Không thể check-in. Vui lòng thử lại.');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckOut = async () => {
    if (!canCheckOut()) {
      Alert.alert('Không thể check-out', 'Bạn cần check-in trước khi check-out');
      return;
    }

    setCheckingOut(true);
    try {
      const now = Timestamp.now();
      const shiftRef = doc(db, 'shifts', shiftId);
      
      await updateDoc(shiftRef, {
        checkOutTime: now,
        status: 'Hoàn thành',
      });

      // Reload shift data
      await loadShift();
      Alert.alert('Thành công', 'Đã check-out thành công');
    } catch (error) {
      console.error('Error checking out:', error);
      Alert.alert('Lỗi', 'Không thể check-out. Vui lòng thử lại.');
    } finally {
      setCheckingOut(false);
    }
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
      justifyContent: 'space-between',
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
      flex: 1,
      fontSize: r.fontSize.xl,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    deleteButton: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    content: {
      flex: 1,
      paddingHorizontal: r.containerPadding.horizontal,
      paddingTop: r.spacing.lg,
    },
    detailCard: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 16,
      padding: r.spacing.lg,
      marginBottom: r.spacing.md,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    title: {
      fontSize: r.fontSize.xxl,
      fontWeight: '800',
      color: '#FFFFFF',
      marginBottom: r.spacing.md,
    },
    statusBadge: {
      alignSelf: 'flex-start',
      paddingHorizontal: r.spacing.md,
      paddingVertical: r.spacing.xs,
      borderRadius: 8,
      marginBottom: r.spacing.md,
    },
    statusText: {
      fontSize: r.fontSize.sm,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginBottom: r.spacing.md,
    },
    detailIcon: {
      width: 40,
      height: 40,
      borderRadius: 10,
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: r.spacing.md,
    },
    detailContent: {
      flex: 1,
    },
    detailLabel: {
      fontSize: r.fontSize.xs,
      color: '#64748B',
      marginBottom: 4,
      fontWeight: '600',
    },
    detailValue: {
      fontSize: r.fontSize.base,
      color: '#FFFFFF',
      fontWeight: '500',
    },
    descriptionSection: {
      marginTop: r.spacing.md,
      paddingTop: r.spacing.md,
      borderTopWidth: 1,
      borderTopColor: 'rgba(148, 163, 184, 0.1)',
    },
    descriptionLabel: {
      fontSize: r.fontSize.sm,
      color: '#64748B',
      marginBottom: r.spacing.xs,
      fontWeight: '600',
    },
    descriptionText: {
      fontSize: r.fontSize.base,
      color: '#CBD5E1',
      lineHeight: 24,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    actionCard: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 16,
      padding: r.spacing.lg,
      marginBottom: r.spacing.md,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    actionButton: {
      height: 56,
      borderRadius: 14,
      overflow: 'hidden',
    },
    actionGradient: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: r.spacing.xs,
    },
    checkInButton: {
      marginBottom: 0,
    },
    checkOutButton: {
      marginBottom: 0,
    },
    actionButtonText: {
      fontSize: r.fontSize.base,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    buttonDisabled: {
      opacity: 0.5,
    },
    completedBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: r.spacing.md,
      gap: r.spacing.xs,
    },
    completedText: {
      fontSize: r.fontSize.base,
      fontWeight: '600',
      color: '#10B981',
    },
    swapButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: r.spacing.sm,
      paddingHorizontal: r.spacing.md,
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(99, 102, 241, 0.3)',
      gap: r.spacing.xs,
    },
    swapButtonText: {
      fontSize: r.fontSize.sm,
      fontWeight: '600',
      color: '#6366F1',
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
            <Text style={styles.headerTitle}>Chi tiết ca làm việc</Text>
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
          <Text style={styles.headerTitle}>Chi tiết ca làm việc</Text>
          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
            <Ionicons name="trash-outline" size={20} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.detailCard}>
          <Text style={styles.title}>{shift.title}</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(shift.status) }]}>
            <Text style={styles.statusText}>{shift.status}</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="calendar-outline" size={20} color="#6366F1" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Ngày</Text>
              <Text style={styles.detailValue}>{formatDate(shift.date)}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="time-outline" size={20} color="#6366F1" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Thời gian</Text>
              <Text style={styles.detailValue}>
                {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="location-outline" size={20} color="#6366F1" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Địa điểm</Text>
              <Text style={styles.detailValue}>{shift.location}</Text>
            </View>
          </View>

          {assignedEmployee && (
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Ionicons name="person-outline" size={20} color="#6366F1" />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Nhân viên được gán</Text>
                <Text style={styles.detailValue}>{assignedEmployee.displayName}</Text>
                {assignedEmployee.email && (
                  <Text style={[styles.detailLabel, { marginTop: 2, fontSize: r.fontSize.xs }]}>
                    {assignedEmployee.email}
                  </Text>
                )}
              </View>
            </View>
          )}

          {shift.description && (
            <View style={styles.descriptionSection}>
              <Text style={styles.descriptionLabel}>Mô tả</Text>
              <Text style={styles.descriptionText}>{shift.description}</Text>
            </View>
          )}

          {/* Check-in/Check-out Section */}
          {shift.checkInTime && (
            <View style={styles.descriptionSection}>
              <Text style={styles.descriptionLabel}>Thời gian check-in</Text>
              <Text style={styles.detailValue}>
                {formatTime(shift.checkInTime)} - {formatDate(shift.checkInTime)}
              </Text>
            </View>
          )}

          {shift.checkOutTime && (
            <View style={styles.descriptionSection}>
              <Text style={styles.descriptionLabel}>Thời gian check-out</Text>
              <Text style={styles.detailValue}>
                {formatTime(shift.checkOutTime)} - {formatDate(shift.checkOutTime)}
              </Text>
            </View>
          )}

          {/* Swap Request Button - Chỉ hiển thị cho người được gán ca và chưa check-in */}
          {isAssignedUser && !shift.checkInTime && (
            <View style={styles.descriptionSection}>
              <TouchableOpacity
                style={styles.swapButton}
                onPress={() => navigation.navigate('ShiftSwapRequest', { shiftId: shift.id })}
              >
                <Ionicons name="swap-horizontal-outline" size={18} color="#6366F1" />
                <Text style={styles.swapButtonText}>Xin đổi ca</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Check-in/Check-out Buttons - Chỉ hiển thị cho người được gán ca */}
        {isAssignedUser && (
          <View style={styles.actionCard}>
            {!shift.checkInTime ? (
              <TouchableOpacity
                style={[styles.actionButton, styles.checkInButton, !canCheckIn() && styles.buttonDisabled]}
                onPress={handleCheckIn}
                disabled={!canCheckIn() || checkingIn}
              >
                <LinearGradient
                  colors={['#10B981', '#059669']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.actionGradient}
                >
                  <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>
                    {checkingIn ? 'Đang xử lý...' : 'Check-in'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            ) : !shift.checkOutTime ? (
              <TouchableOpacity
                style={[styles.actionButton, styles.checkOutButton, !canCheckOut() && styles.buttonDisabled]}
                onPress={handleCheckOut}
                disabled={!canCheckOut() || checkingOut}
              >
                <LinearGradient
                  colors={['#6366F1', '#4F46E5']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.actionGradient}
                >
                  <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.actionButtonText}>
                    {checkingOut ? 'Đang xử lý...' : 'Check-out'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <View style={styles.completedBadge}>
                <Ionicons name="checkmark-done-circle" size={24} color="#10B981" />
                <Text style={styles.completedText}>Đã hoàn thành ca làm việc</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

