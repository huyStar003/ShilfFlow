import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../utils/responsive';
import { useTheme } from '../../utils/theme';
import { db, auth } from '../../utils/firebaseConfig';
import { collection, query, where, getDocs, orderBy, updateDoc, doc, Timestamp } from 'firebase/firestore';

export default function NotificationsScreen({ navigation }) {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all', 'unread', 'important'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const r = useResponsive();
  const { theme } = useTheme();

  useEffect(() => {
    loadNotifications();
  }, [filter]);

  const loadNotifications = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const notificationsRef = collection(db, 'notifications');
      let q = query(
        notificationsRef,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const notificationsData = [];
      querySnapshot.forEach((doc) => {
        notificationsData.push({ id: doc.id, ...doc.data() });
      });

      let filteredNotifications = notificationsData;
      if (filter === 'unread') {
        filteredNotifications = notificationsData.filter((n) => !n.read);
      } else if (filter === 'important') {
        filteredNotifications = notificationsData.filter((n) => n.important);
      }

      setNotifications(filteredNotifications);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  const markAsRead = async (notificationId) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
      });
      loadNotifications();
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreadNotifications = notifications.filter((n) => !n.read);
      await Promise.all(
        unreadNotifications.map((n) =>
          updateDoc(doc(db, 'notifications', n.id), { read: true })
        )
      );
      loadNotifications();
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleNotificationAction = (notification) => {
    if (notification.actionType === 'confirm_shift') {
      Alert.alert('Xác nhận ca làm', 'Bạn có muốn xác nhận ca làm này không?', [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          onPress: () => {
            // Handle confirm shift logic
            markAsRead(notification.id);
          },
        },
      ]);
    } else if (notification.actionType === 'reply') {
      // Navigate to reply screen or show reply modal
      markAsRead(notification.id);
    } else {
      markAsRead(notification.id);
    }
  };

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays === 1) return 'Hôm qua';
    if (diffDays < 7) return `${diffDays} ngày trước`;
    
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } else if (date.toDateString() === yesterday.toDateString()) {
      return `Hôm qua, ${date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  const groupNotificationsByDay = (notifications) => {
    const groups = {};
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    notifications.forEach((notification) => {
      const date = notification.createdAt?.toDate ? notification.createdAt.toDate() : new Date(notification.createdAt);
      let groupKey;

      if (date.toDateString() === today.toDateString()) {
        groupKey = 'HÔM NAY';
      } else if (date.toDateString() === yesterday.toDateString()) {
        groupKey = 'HÔM QUA';
      } else {
        groupKey = date.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
      }

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(notification);
    });

    return groups;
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
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: r.spacing.md,
    },
    headerTitle: {
      fontSize: r.fontSize.xxl,
      fontWeight: '800',
      color: theme.colors.text,
      flex: 1,
    },
    markAllReadButton: {
      paddingHorizontal: r.spacing.sm,
      paddingVertical: r.spacing.xs,
    },
    markAllReadText: {
      fontSize: r.fontSize.sm,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    tabs: {
      flexDirection: 'row',
      gap: r.spacing.lg,
    },
    tab: {
      paddingBottom: r.spacing.xs,
    },
    tabActive: {
      borderBottomWidth: 2,
      borderBottomColor: theme.colors.primary,
    },
    tabText: {
      fontSize: r.fontSize.md,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    tabTextActive: {
      color: theme.colors.primary,
    },
    content: {
      flex: 1,
      paddingHorizontal: r.containerPadding.horizontal,
      paddingTop: r.spacing.md,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: r.spacing.xxl,
    },
    emptyText: {
      fontSize: r.fontSize.lg,
      color: theme.colors.textSecondary,
      marginTop: r.spacing.md,
      textAlign: 'center',
    },
    dayGroup: {
      marginBottom: r.spacing.xl,
    },
    dayLabel: {
      fontSize: r.fontSize.sm,
      fontWeight: '700',
      color: theme.colors.textSecondary,
      marginBottom: r.spacing.md,
      textTransform: 'uppercase',
    },
    notificationCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: 16,
      padding: r.spacing.md,
      marginBottom: r.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      position: 'relative',
    },
    notificationHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: r.spacing.sm,
    },
    notificationLeft: {
      flexDirection: 'row',
      flex: 1,
    },
    notificationIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(99, 102, 241, 0.2)',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: r.spacing.md,
    },
    notificationTitleSection: {
      flex: 1,
    },
    notificationTitle: {
      fontSize: r.fontSize.md,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 4,
    },
    notificationTime: {
      fontSize: r.fontSize.xs,
      color: theme.colors.textTertiary,
    },
    notificationUnreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: '#EF4444',
      marginLeft: r.spacing.xs,
      marginTop: 4,
    },
    notificationMessage: {
      fontSize: r.fontSize.sm,
      color: theme.colors.textSecondary,
      lineHeight: 20,
      marginBottom: r.spacing.sm,
    },
    notificationActionButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 8,
      paddingVertical: r.spacing.sm,
      paddingHorizontal: r.spacing.md,
      marginTop: r.spacing.sm,
      alignSelf: 'flex-start',
    },
    notificationActionButtonSecondary: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    notificationActionText: {
      fontSize: r.fontSize.sm,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    notificationActionTextSecondary: {
      color: theme.colors.text,
    },
    optionsButton: {
      padding: r.spacing.xs,
    },
  });

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Thông báo</Text>
        </View>
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </View>
    );
  }

  const groupedNotifications = groupNotificationsByDay(notifications);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>Thông báo</Text>
          {notifications.some((n) => !n.read) && (
            <TouchableOpacity style={styles.markAllReadButton} onPress={markAllAsRead}>
              <Ionicons name="checkmark-circle-outline" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, filter === 'all' && styles.tabActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.tabText, filter === 'all' && styles.tabTextActive]}>Tất cả</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, filter === 'unread' && styles.tabActive]}
            onPress={() => setFilter('unread')}
          >
            <Text style={[styles.tabText, filter === 'unread' && styles.tabTextActive]}>Chưa đọc</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, filter === 'important' && styles.tabActive]}
            onPress={() => setFilter('important')}
          >
            <Text style={[styles.tabText, filter === 'important' && styles.tabTextActive]}>Quan trọng</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />
        }
      >
        {Object.keys(groupedNotifications).length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-outline" size={64} color={theme.colors.textSecondary} />
            <Text style={styles.emptyText}>
              {filter === 'all'
                ? 'Không có thông báo nào'
                : filter === 'unread'
                ? 'Không có thông báo chưa đọc'
                : 'Không có thông báo quan trọng'}
            </Text>
          </View>
        ) : (
          Object.keys(groupedNotifications).map((dayLabel) => (
            <View key={dayLabel} style={styles.dayGroup}>
              <Text style={styles.dayLabel}>{dayLabel}</Text>
              {groupedNotifications[dayLabel].map((notification) => (
                <TouchableOpacity
                  key={notification.id}
                  style={styles.notificationCard}
                  onPress={() => handleNotificationAction(notification)}
                >
                  <View style={styles.notificationHeader}>
                    <View style={styles.notificationLeft}>
                      <View
                        style={[
                          styles.notificationIcon,
                          { backgroundColor: getNotificationIconBgColor(notification.type) },
                        ]}
                      >
                        <Ionicons
                          name={getNotificationIcon(notification.type)}
                          size={20}
                          color={getNotificationIconColor(notification.type)}
                        />
                      </View>
                      <View style={styles.notificationTitleSection}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Text style={styles.notificationTitle}>{notification.title}</Text>
                          {!notification.read && <View style={styles.notificationUnreadDot} />}
                        </View>
                        <Text style={styles.notificationTime}>
                          {formatRelativeTime(notification.createdAt)}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity style={styles.optionsButton}>
                      <Ionicons name="ellipsis-vertical" size={20} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.notificationMessage}>{notification.message}</Text>
                  {notification.actionType && (
                    <TouchableOpacity
                      style={[
                        styles.notificationActionButton,
                        notification.actionType === 'reply' && styles.notificationActionButtonSecondary,
                      ]}
                      onPress={() => handleNotificationAction(notification)}
                    >
                      <Text
                        style={[
                          styles.notificationActionText,
                          notification.actionType === 'reply' && styles.notificationActionTextSecondary,
                        ]}
                      >
                        {notification.actionType === 'confirm_shift'
                          ? 'Xác nhận ca làm'
                          : notification.actionType === 'reply'
                          ? 'Phản hồi'
                          : 'Xem chi tiết'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          ))
        )}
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

function getNotificationIconBgColor(type) {
  switch (type) {
    case 'shift_assigned':
      return 'rgba(99, 102, 241, 0.2)';
    case 'shift_updated':
      return 'rgba(245, 158, 11, 0.2)';
    case 'message':
      return 'rgba(139, 92, 246, 0.2)';
    case 'system':
      return 'rgba(100, 116, 139, 0.2)';
    case 'leave_approved':
      return 'rgba(16, 185, 129, 0.2)';
    case 'shift_reminder':
      return 'rgba(99, 102, 241, 0.2)';
    default:
      return 'rgba(99, 102, 241, 0.2)';
  }
}

