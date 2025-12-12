import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../utils/responsive';
import { useTheme } from '../../utils/theme';
import { db, auth } from '../../utils/firebaseConfig';
import { collection, query, where, getDocs, orderBy, limit, Timestamp } from 'firebase/firestore';
import { getUserInfo, getUserRole } from '../../utils/auth';

export default function HomeScreen({ navigation }) {
  const [userInfo, setUserInfo] = useState(null);
  const [nextShift, setNextShift] = useState(null);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const r = useResponsive();
  const { theme } = useTheme();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      await Promise.all([
        loadUserInfo(),
        loadNextShift(),
        loadRecentNotifications(),
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadUserInfo = async () => {
    try {
      const info = await getUserInfo();
      setUserInfo(info);
    } catch (error) {
      console.error('Error loading user info:', error);
    }
  };

  const loadNextShift = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const shiftsRef = collection(db, 'shifts');
      const now = Timestamp.now();
      const q = query(
        shiftsRef,
        where('assignedUserId', '==', userId),
        where('date', '>=', now),
        orderBy('date', 'asc'),
        limit(1)
      );

      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const shiftDoc = querySnapshot.docs[0];
        setNextShift({ id: shiftDoc.id, ...shiftDoc.data() });
      }
    } catch (error) {
      console.error('Error loading next shift:', error);
    }
  };

  const loadRecentNotifications = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const notificationsRef = collection(db, 'notifications');
      const q = query(
        notificationsRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(2)
      );

      const querySnapshot = await getDocs(q);
      const notifications = [];
      querySnapshot.forEach((doc) => {
        notifications.push({ id: doc.id, ...doc.data() });
      });
      setRecentNotifications(notifications);
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Hôm nay';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Hôm qua';
    }
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    return formatDate(timestamp);
  };

  const getDateCards = () => {
    const cards = [];
    const today = new Date();
    for (let i = 0; i < 5; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      cards.push(date);
    }
    return cards;
  };

  const getDayLabel = (date) => {
    if (date.toDateString() === new Date().toDateString()) {
      return 'H.Nay';
    }
    const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    return days[date.getDay()];
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      paddingTop: 50,
      paddingBottom: r.spacing.md,
      paddingHorizontal: r.containerPadding.horizontal,
      backgroundColor: theme.colors.background,
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: r.spacing.md,
    },
    profileSection: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    profileImage: {
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: theme.colors.primary,
      marginRight: r.spacing.sm,
      justifyContent: 'center',
      alignItems: 'center',
    },
    profileImageText: {
      fontSize: r.fontSize.xl,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    profileInfo: {
      flex: 1,
    },
    greeting: {
      fontSize: r.fontSize.sm,
      color: theme.colors.textSecondary,
      marginBottom: 2,
    },
    userName: {
      fontSize: r.fontSize.lg,
      fontWeight: '700',
      color: theme.colors.text,
    },
    notificationIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: theme.colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
    },
    notificationBadge: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: '#EF4444',
    },
    dateSelector: {
      flexDirection: 'row',
      gap: r.spacing.sm,
      marginTop: r.spacing.md,
    },
    dateCard: {
      width: 60,
      paddingVertical: r.spacing.sm,
      borderRadius: 12,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    dateCardActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    dateDayLabel: {
      fontSize: r.fontSize.xs,
      color: theme.colors.textSecondary,
      marginBottom: 4,
    },
    dateDayLabelActive: {
      color: '#FFFFFF',
    },
    dateNumber: {
      fontSize: r.fontSize.lg,
      fontWeight: '700',
      color: theme.colors.text,
    },
    dateNumberActive: {
      color: '#FFFFFF',
    },
    dateDot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.primary,
      marginTop: 4,
    },
    shiftCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: 16,
      padding: r.spacing.md,
      marginTop: r.spacing.lg,
      marginHorizontal: r.containerPadding.horizontal,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    shiftHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: r.spacing.md,
    },
    shiftTag: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: 'rgba(99, 102, 241, 0.2)',
      paddingHorizontal: r.spacing.sm,
      paddingVertical: 4,
      borderRadius: 12,
    },
    shiftTagDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.colors.primary,
      marginRight: 6,
    },
    shiftTagText: {
      fontSize: r.fontSize.xs,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    shiftDate: {
      fontSize: r.fontSize.sm,
      color: theme.colors.textSecondary,
    },
    shiftTitle: {
      fontSize: r.fontSize.base,
      color: theme.colors.textSecondary,
      marginBottom: r.spacing.xs,
    },
    shiftTime: {
      fontSize: r.fontSize.xxxl,
      fontWeight: '800',
      color: theme.colors.text,
      marginBottom: r.spacing.sm,
    },
    shiftLocation: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: r.spacing.md,
    },
    shiftLocationText: {
      fontSize: r.fontSize.sm,
      color: theme.colors.textSecondary,
      marginLeft: r.spacing.xs,
    },
    shiftButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 12,
      paddingVertical: r.spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    shiftButtonText: {
      fontSize: r.fontSize.md,
      fontWeight: '700',
      color: '#FFFFFF',
      marginLeft: r.spacing.xs,
    },
    quickAccess: {
      marginTop: r.spacing.xl,
      paddingHorizontal: r.containerPadding.horizontal,
    },
    quickAccessTitle: {
      fontSize: r.fontSize.lg,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: r.spacing.md,
    },
    quickAccessGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: r.spacing.md,
    },
    quickAccessItem: {
      flex: 1,
      alignItems: 'center',
    },
    quickAccessIcon: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: theme.colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: r.spacing.xs,
    },
    quickAccessLabel: {
      fontSize: r.fontSize.xs,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    notificationsSection: {
      marginTop: r.spacing.xl,
      paddingHorizontal: r.containerPadding.horizontal,
    },
    notificationsHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: r.spacing.md,
    },
    notificationsTitle: {
      fontSize: r.fontSize.lg,
      fontWeight: '700',
      color: theme.colors.text,
    },
    viewAllButton: {
      fontSize: r.fontSize.sm,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    notificationCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: r.spacing.md,
      marginBottom: r.spacing.md,
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    notificationIconContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(99, 102, 241, 0.2)',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: r.spacing.md,
    },
    notificationContent: {
      flex: 1,
    },
    notificationTitle: {
      fontSize: r.fontSize.md,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 4,
    },
    notificationMessage: {
      fontSize: r.fontSize.sm,
      color: theme.colors.textSecondary,
      marginBottom: 4,
    },
    notificationTime: {
      fontSize: r.fontSize.xs,
      color: theme.colors.textTertiary,
    },
    emptyShiftCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: 16,
      padding: r.spacing.xl,
      marginTop: r.spacing.lg,
      marginHorizontal: r.containerPadding.horizontal,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    emptyShiftText: {
      fontSize: r.fontSize.md,
      color: theme.colors.textSecondary,
      marginTop: r.spacing.md,
      textAlign: 'center',
    },
  });

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyShiftCard}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.profileSection}>
              <View style={styles.profileImage}>
                <Text style={styles.profileImageText}>
                  {userInfo?.displayName?.charAt(0)?.toUpperCase() || userInfo?.email?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.greeting}>Xin chào,</Text>
                <Text style={styles.userName}>
                  {userInfo?.displayName || userInfo?.email?.split('@')[0] || 'Người dùng'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.notificationIcon}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications-outline" size={24} color={theme.colors.text} />
              <View style={styles.notificationBadge} />
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateSelector}>
            {getDateCards().map((date, index) => {
              const isActive = index === 0;
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.dateCard, isActive && styles.dateCardActive]}
                  onPress={() => setSelectedDate(date)}
                >
                  <Text style={[styles.dateDayLabel, isActive && styles.dateDayLabelActive]}>
                    {getDayLabel(date)}
                  </Text>
                  <Text style={[styles.dateNumber, isActive && styles.dateNumberActive]}>
                    {date.getDate()}
                  </Text>
                  {index === 3 && <View style={styles.dateDot} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {nextShift ? (
          <View style={styles.shiftCard}>
            <View style={styles.shiftHeader}>
              <View style={styles.shiftTag}>
                <View style={styles.shiftTagDot} />
                <Text style={styles.shiftTagText}>Sắp diễn ra</Text>
              </View>
              <Text style={styles.shiftDate}>
                {formatDate(nextShift.date)}, {nextShift.date?.toDate ? nextShift.date.toDate().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : ''}
              </Text>
            </View>
            <Text style={styles.shiftTitle}>Ca làm việc tiếp theo</Text>
            <Text style={styles.shiftTime}>
              {formatTime(nextShift.startTime)} - {formatTime(nextShift.endTime)}
            </Text>
            <View style={styles.shiftLocation}>
              <Ionicons name="business-outline" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.shiftLocationText}>{nextShift.location || 'Chưa có địa điểm'}</Text>
            </View>
            <TouchableOpacity style={styles.shiftButton}>
              <Ionicons name="finger-print-outline" size={20} color="#FFFFFF" />
              <Text style={styles.shiftButtonText}>Chấm công vào ca</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.emptyShiftCard}>
            <Ionicons name="calendar-outline" size={48} color={theme.colors.textSecondary} />
            <Text style={styles.emptyShiftText}>Không có ca làm việc sắp tới</Text>
          </View>
        )}

        <View style={styles.quickAccess}>
          <Text style={styles.quickAccessTitle}>Truy cập nhanh</Text>
          <View style={styles.quickAccessGrid}>
            <TouchableOpacity
              style={styles.quickAccessItem}
              onPress={() => navigation.navigate('ShiftSwapRequest')}
            >
              <View style={[styles.quickAccessIcon, { backgroundColor: 'rgba(99, 102, 241, 0.2)' }]}>
                <Ionicons name="swap-horizontal" size={24} color={theme.colors.primary} />
              </View>
              <Text style={styles.quickAccessLabel}>Đổi ca</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickAccessItem}>
              <View style={[styles.quickAccessIcon, { backgroundColor: 'rgba(245, 158, 11, 0.2)' }]}>
                <Ionicons name="umbrella-outline" size={24} color="#F59E0B" />
              </View>
              <Text style={styles.quickAccessLabel}>Xin nghỉ</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickAccessItem}
              onPress={() => navigation.navigate('Calendar')}
            >
              <View style={[styles.quickAccessIcon, { backgroundColor: 'rgba(139, 92, 246, 0.2)' }]}>
                <Ionicons name="calendar-outline" size={24} color="#8B5CF6" />
              </View>
              <Text style={styles.quickAccessLabel}>Lịch ca</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickAccessItem}>
              <View style={[styles.quickAccessIcon, { backgroundColor: 'rgba(16, 185, 129, 0.2)' }]}>
                <Ionicons name="cash-outline" size={24} color="#10B981" />
              </View>
              <Text style={styles.quickAccessLabel}>Bảng lương</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.notificationsSection}>
          <View style={styles.notificationsHeader}>
            <Text style={styles.notificationsTitle}>Thông báo mới</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Notifications')}>
              <Text style={styles.viewAllButton}>Xem tất cả</Text>
            </TouchableOpacity>
          </View>
          {recentNotifications.length > 0 ? (
            recentNotifications.map((notification) => (
              <TouchableOpacity
                key={notification.id}
                style={styles.notificationCard}
                onPress={() => navigation.navigate('Notifications')}
              >
                <View style={styles.notificationIconContainer}>
                  <Ionicons
                    name={getNotificationIcon(notification.type)}
                    size={20}
                    color={getNotificationIconColor(notification.type)}
                  />
                </View>
                <View style={styles.notificationContent}>
                  <Text style={styles.notificationTitle}>{notification.title}</Text>
                  <Text style={styles.notificationMessage} numberOfLines={2}>
                    {notification.message}
                  </Text>
                  <Text style={styles.notificationTime}>
                    {formatRelativeTime(notification.createdAt)}
                  </Text>
                </View>
                {!notification.read && <View style={styles.notificationBadge} />}
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyShiftCard}>
              <Ionicons name="notifications-outline" size={48} color={theme.colors.textSecondary} />
              <Text style={styles.emptyShiftText}>Không có thông báo mới</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function getNotificationIcon(type) {
  switch (type) {
    case 'shift_assigned':
      return 'briefcase-outline';
    case 'shift_updated':
      return 'refresh-outline';
    case 'message':
      return 'chatbubble-outline';
    case 'system':
      return 'settings-outline';
    case 'leave_approved':
      return 'checkmark-circle-outline';
    case 'shift_reminder':
      return 'calendar-outline';
    default:
      return 'notifications-outline';
  }
}

function getNotificationIconColor(type) {
  switch (type) {
    case 'shift_assigned':
      return '#6366F1';
    case 'shift_updated':
      return '#F59E0B';
    case 'message':
      return '#8B5CF6';
    case 'system':
      return '#64748B';
    case 'leave_approved':
      return '#10B981';
    case 'shift_reminder':
      return '#6366F1';
    default:
      return '#6366F1';
  }
}

