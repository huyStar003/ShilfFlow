import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { db, auth } from '../../utils/firebaseConfig';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc, Timestamp, getDoc } from 'firebase/firestore';
import { useResponsive } from '../../utils/responsive';
import { getUserRole } from '../../utils/auth';

export default function ShiftSwapApprovalScreen({ navigation }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const r = useResponsive();

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const role = await getUserRole();
      if (role !== 'admin') {
        Alert.alert('Lỗi', 'Chỉ quản lý mới có thể xem yêu cầu đổi ca');
        navigation.goBack();
        return;
      }

      const requestsRef = collection(db, 'shiftSwapRequests');
      const q = query(requestsRef, where('status', '==', 'pending'));
      const querySnapshot = await getDocs(q);

      const requestsData = [];
      for (const docSnap of querySnapshot.docs) {
        const requestData = { id: docSnap.id, ...docSnap.data() };
        
        // Load thông tin người gửi và người nhận
        try {
          const [fromUserDoc, toUserDoc] = await Promise.all([
            getDoc(doc(db, 'users', requestData.fromUserId)),
            getDoc(doc(db, 'users', requestData.toUserId)),
          ]);

          requestData.fromUser = fromUserDoc.exists() ? {
            displayName: fromUserDoc.data().displayName || fromUserDoc.data().email?.split('@')[0] || 'User',
            email: fromUserDoc.data().email,
          } : null;

          requestData.toUser = toUserDoc.exists() ? {
            displayName: toUserDoc.data().displayName || toUserDoc.data().email?.split('@')[0] || 'User',
            email: toUserDoc.data().email,
          } : null;
        } catch (error) {
          console.error('Error loading user info:', error);
        }

        requestsData.push(requestData);
      }

      // Sắp xếp theo thời gian tạo (mới nhất trước)
      requestsData.sort((a, b) => {
        const aTime = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
        const bTime = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
        return bTime - aTime;
      });

      setRequests(requestsData);
    } catch (error) {
      console.error('Error loading swap requests:', error);
      Alert.alert('Lỗi', 'Không thể tải danh sách yêu cầu đổi ca');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleApprove = async (requestId) => {
    setProcessingId(requestId);
    try {
      const requestDoc = await getDoc(doc(db, 'shiftSwapRequests', requestId));
      if (!requestDoc.exists()) {
        Alert.alert('Lỗi', 'Không tìm thấy yêu cầu');
        return;
      }

      const requestData = requestDoc.data();
      const shiftId = requestData.shiftId;

      // Cập nhật shift với assignedUserId mới
      await updateDoc(doc(db, 'shifts', shiftId), {
        assignedUserId: requestData.toUserId,
        updatedAt: Timestamp.now(),
      });

      // Cập nhật status của request
      await updateDoc(doc(db, 'shiftSwapRequests', requestId), {
        status: 'approved',
        approvedAt: Timestamp.now(),
        approvedBy: auth.currentUser.uid,
      });

      Alert.alert('Thành công', 'Đã duyệt yêu cầu đổi ca');
      loadRequests();
    } catch (error) {
      console.error('Error approving request:', error);
      Alert.alert('Lỗi', 'Không thể duyệt yêu cầu. Vui lòng thử lại.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (requestId) => {
    setProcessingId(requestId);
    try {
      await updateDoc(doc(db, 'shiftSwapRequests', requestId), {
        status: 'rejected',
        rejectedAt: Timestamp.now(),
        rejectedBy: auth.currentUser.uid,
      });

      Alert.alert('Thành công', 'Đã từ chối yêu cầu đổi ca');
      loadRequests();
    } catch (error) {
      console.error('Error rejecting request:', error);
      Alert.alert('Lỗi', 'Không thể từ chối yêu cầu. Vui lòng thử lại.');
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('vi-VN', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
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
    requestCard: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 16,
      padding: r.spacing.lg,
      marginBottom: r.spacing.md,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    requestHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: r.spacing.md,
    },
    requestTitle: {
      fontSize: r.fontSize.lg,
      fontWeight: '700',
      color: '#FFFFFF',
      flex: 1,
    },
    timeBadge: {
      backgroundColor: 'rgba(99, 102, 241, 0.2)',
      paddingHorizontal: r.spacing.sm,
      paddingVertical: 4,
      borderRadius: 6,
    },
    timeText: {
      fontSize: r.fontSize.xs,
      color: '#6366F1',
      fontWeight: '600',
    },
    swapInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: r.spacing.md,
    },
    swapArrow: {
      marginHorizontal: r.spacing.md,
    },
    userCard: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      borderRadius: 12,
      padding: r.spacing.md,
    },
    userName: {
      fontSize: r.fontSize.base,
      fontWeight: '600',
      color: '#FFFFFF',
      marginBottom: 4,
    },
    userEmail: {
      fontSize: r.fontSize.sm,
      color: '#94A3B8',
    },
    reasonSection: {
      marginTop: r.spacing.md,
      paddingTop: r.spacing.md,
      borderTopWidth: 1,
      borderTopColor: 'rgba(148, 163, 184, 0.1)',
    },
    reasonLabel: {
      fontSize: r.fontSize.sm,
      color: '#64748B',
      marginBottom: r.spacing.xs,
      fontWeight: '600',
    },
    reasonText: {
      fontSize: r.fontSize.base,
      color: '#CBD5E1',
      lineHeight: 20,
    },
    actions: {
      flexDirection: 'row',
      gap: r.spacing.sm,
      marginTop: r.spacing.md,
    },
    actionButton: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      overflow: 'hidden',
    },
    approveGradient: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: r.spacing.xs,
    },
    rejectButton: {
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(239, 68, 68, 0.3)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    actionButtonText: {
      fontSize: r.fontSize.sm,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    rejectButtonText: {
      color: '#EF4444',
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: r.spacing.xxl,
    },
    emptyText: {
      fontSize: r.fontSize.base,
      color: '#64748B',
      textAlign: 'center',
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
            <Text style={styles.headerTitle}>Duyệt yêu cầu đổi ca</Text>
          </View>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color="#CBD5E1" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Duyệt yêu cầu đổi ca</Text>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadRequests} tintColor="#6366F1" />
        }
      >
        {requests.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-circle-outline" size={64} color="#64748B" />
            <Text style={styles.emptyText}>Không có yêu cầu đổi ca nào đang chờ duyệt</Text>
          </View>
        ) : (
          requests.map((request) => (
            <View key={request.id} style={styles.requestCard}>
              <View style={styles.requestHeader}>
                <Text style={styles.requestTitle}>{request.shiftData?.title || 'Ca làm việc'}</Text>
                <View style={styles.timeBadge}>
                  <Text style={styles.timeText}>{formatDate(request.createdAt)}</Text>
                </View>
              </View>

              <View style={styles.swapInfo}>
                <View style={styles.userCard}>
                  <Text style={styles.userName}>{request.fromUser?.displayName || 'Người gửi'}</Text>
                  <Text style={styles.userEmail}>{request.fromUser?.email || ''}</Text>
                </View>
                <View style={styles.swapArrow}>
                  <Ionicons name="arrow-forward" size={24} color="#6366F1" />
                </View>
                <View style={styles.userCard}>
                  <Text style={styles.userName}>{request.toUser?.displayName || 'Người nhận'}</Text>
                  <Text style={styles.userEmail}>{request.toUser?.email || ''}</Text>
                </View>
              </View>

              <View style={styles.reasonSection}>
                <Text style={styles.reasonLabel}>Lý do:</Text>
                <Text style={styles.reasonText}>{request.reason}</Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleApprove(request.id)}
                  disabled={processingId === request.id}
                >
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.approveGradient}
                  >
                    <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                    <Text style={styles.actionButtonText}>Duyệt</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.rejectButton]}
                  onPress={() => handleReject(request.id)}
                  disabled={processingId === request.id}
                >
                  <Ionicons name="close" size={18} color="#EF4444" />
                  <Text style={[styles.actionButtonText, styles.rejectButtonText]}>Từ chối</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

