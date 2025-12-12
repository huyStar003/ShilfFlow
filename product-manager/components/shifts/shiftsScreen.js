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
import { LinearGradient } from 'expo-linear-gradient';
import { db, auth } from '../../utils/firebaseConfig';
import { collection, query, where, getDocs, orderBy, deleteDoc, doc, getDoc } from 'firebase/firestore';
import { useResponsive } from '../../utils/responsive';
import { getUserRole } from '../../utils/auth';

export default function ShiftsScreen({ navigation }) {
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all', 'upcoming', 'past'
  const [companyName, setCompanyName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [employeeNames, setEmployeeNames] = useState({}); // Cache tên nhân viên
  const r = useResponsive();

  const loadUserCompanyName = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setCompanyName(userData.companyName || '');
      }
    } catch (error) {
      console.error('Error loading company name:', error);
    }
  };

  const loadEmployeeNames = async (employeeIds) => {
    try {
      const names = {};
      await Promise.all(
        employeeIds.map(async (empId) => {
          try {
            const userDoc = await getDoc(doc(db, 'users', empId));
            if (userDoc.exists()) {
              const userData = userDoc.data();
              names[empId] = userData.displayName || userData.email?.split('@')[0] || 'User';
            }
          } catch (error) {
            console.error(`Error loading employee ${empId}:`, error);
          }
        })
      );
      setEmployeeNames(names);
    } catch (error) {
      console.error('Error loading employee names:', error);
    }
  };

  useEffect(() => {
    loadUserCompanyName();
  }, []);

  useEffect(() => {
    loadShifts();
  }, [filter]);

  const loadShifts = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      // Kiểm tra role
      const role = await getUserRole();
      const userIsAdmin = role === 'admin';
      setIsAdmin(userIsAdmin);

      const shiftsRef = collection(db, 'shifts');
      let q;
      
      if (userIsAdmin) {
        // Admin: Xem tất cả ca (của tất cả nhân viên)
        q = query(shiftsRef, orderBy('date', 'desc'));
      } else {
        // Employee: Chỉ xem ca được gán cho mình (assignedUserId)
        q = query(shiftsRef, where('assignedUserId', '==', userId), orderBy('date', 'desc'));
      }

      const querySnapshot = await getDocs(q);
      const shiftsData = [];
      const employeeIds = new Set();
      
      querySnapshot.forEach((doc) => {
        const shiftData = { id: doc.id, ...doc.data() };
        shiftsData.push(shiftData);
        // Thu thập assignedUserId để load tên nhân viên
        if (shiftData.assignedUserId) {
          employeeIds.add(shiftData.assignedUserId);
        }
      });

      // Load tên nhân viên được gán
      await loadEmployeeNames(Array.from(employeeIds));

      // Filter shifts based on selected filter
      const now = new Date();
      let filteredShifts = shiftsData;
      
      if (filter === 'upcoming') {
        filteredShifts = shiftsData.filter(shift => {
          const shiftDate = shift.date?.toDate ? shift.date.toDate() : new Date(shift.date);
          return shiftDate >= now;
        });
      } else if (filter === 'past') {
        filteredShifts = shiftsData.filter(shift => {
          const shiftDate = shift.date?.toDate ? shift.date.toDate() : new Date(shift.date);
          return shiftDate < now;
        });
      }

      setShifts(filteredShifts);
    } catch (error) {
      console.error('Error loading shifts:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadShifts();
  };

  const handleDeleteShift = async (shiftId) => {
    try {
      await deleteDoc(doc(db, 'shifts', shiftId));
      loadShifts();
    } catch (error) {
      console.error('Error deleting shift:', error);
      alert('Không thể xóa ca làm việc');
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
    companyNameContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: r.spacing.xs,
      paddingVertical: r.spacing.xs,
      paddingHorizontal: r.spacing.sm,
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      borderRadius: 8,
      alignSelf: 'center',
    },
    companyName: {
      fontSize: r.fontSize.xs,
      color: '#6366F1',
      fontWeight: '600',
      marginLeft: r.spacing.xs,
    },
    headerContent: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: r.spacing.xs,
    },
    headerTitle: {
      fontSize: r.fontSize.xxl,
      fontWeight: '800',
      color: '#FFFFFF',
      flex: 1,
    },
    headerActions: {
      flexDirection: 'row',
      gap: r.spacing.xs,
    },
    headerButton: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    addButton: {
      backgroundColor: '#6366F1',
    },
    filterContainer: {
      flexDirection: 'row',
      gap: r.spacing.xs,
    },
    filterButton: {
      paddingHorizontal: r.spacing.md,
      paddingVertical: r.spacing.xs,
      borderRadius: 8,
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(99, 102, 241, 0.3)',
    },
    filterButtonActive: {
      backgroundColor: '#6366F1',
      borderColor: '#6366F1',
    },
    filterText: {
      fontSize: r.fontSize.sm,
      fontWeight: '600',
      color: '#94A3B8',
    },
    filterTextActive: {
      color: '#FFFFFF',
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
      color: '#64748B',
      marginTop: r.spacing.md,
      textAlign: 'center',
    },
    shiftCard: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 16,
      padding: r.spacing.md,
      marginBottom: r.spacing.md,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    shiftHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: r.spacing.sm,
    },
    shiftTitle: {
      fontSize: r.fontSize.lg,
      fontWeight: '700',
      color: '#FFFFFF',
      flex: 1,
    },
    shiftStatus: {
      paddingHorizontal: r.spacing.sm,
      paddingVertical: 4,
      borderRadius: 6,
      marginLeft: r.spacing.xs,
    },
    statusText: {
      fontSize: r.fontSize.xs,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    shiftInfo: {
      marginTop: r.spacing.xs,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: r.spacing.xs,
    },
    infoIcon: {
      marginRight: r.spacing.xs,
    },
    infoText: {
      fontSize: r.fontSize.sm,
      color: '#94A3B8',
      flex: 1,
    },
    shiftDescription: {
      fontSize: r.fontSize.sm,
      color: '#CBD5E1',
      marginTop: r.spacing.xs,
      lineHeight: 20,
    },
    shiftActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      marginTop: r.spacing.sm,
      gap: r.spacing.xs,
    },
    actionButton: {
      paddingHorizontal: r.spacing.md,
      paddingVertical: r.spacing.xs,
      borderRadius: 8,
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(99, 102, 241, 0.3)',
    },
    deleteButton: {
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      borderColor: 'rgba(239, 68, 68, 0.3)',
    },
    actionText: {
      fontSize: r.fontSize.sm,
      fontWeight: '600',
      color: '#6366F1',
    },
    deleteText: {
      color: '#EF4444',
    },
  });

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Ca làm việc</Text>
          </View>
        </View>
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {companyName ? (
          <View style={styles.companyNameContainer}>
            <Ionicons name="business" size={14} color="#6366F1" />
            <Text style={styles.companyName}>{companyName}</Text>
          </View>
        ) : null}
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Ca làm việc</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => navigation.navigate('Calendar')}
            >
              <Ionicons name="calendar-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            {isAdmin && (
              <TouchableOpacity
                style={styles.headerButton}
                onPress={() => navigation.navigate('ShiftSwapApproval')}
              >
                <Ionicons name="swap-horizontal-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => navigation.navigate('Profile')}
            >
              <Ionicons name="person-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.headerButton, styles.addButton]}
              onPress={() => navigation.navigate('CreateShift')}
            >
              <Ionicons name="add" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
              Tất cả
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'upcoming' && styles.filterButtonActive]}
            onPress={() => setFilter('upcoming')}
          >
            <Text style={[styles.filterText, filter === 'upcoming' && styles.filterTextActive]}>
              Sắp tới
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'past' && styles.filterButtonActive]}
            onPress={() => setFilter('past')}
          >
            <Text style={[styles.filterText, filter === 'past' && styles.filterTextActive]}>
              Đã qua
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366F1" />
        }
      >
        {shifts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={64} color="#64748B" />
            <Text style={styles.emptyText}>
              {filter === 'all' 
                ? 'Chưa có ca làm việc nào' 
                : filter === 'upcoming' 
                ? 'Không có ca làm việc sắp tới' 
                : 'Không có ca làm việc đã qua'}
            </Text>
          </View>
        ) : (
          shifts.map((shift) => (
            <TouchableOpacity
              key={shift.id}
              style={styles.shiftCard}
              onPress={() => navigation.navigate('ShiftDetail', { shiftId: shift.id })}
            >
              <View style={styles.shiftHeader}>
                <Text style={styles.shiftTitle}>{shift.title}</Text>
                <View style={[styles.shiftStatus, { backgroundColor: getStatusColor(shift.status) }]}>
                  <Text style={styles.statusText}>{shift.status}</Text>
                </View>
              </View>
              <View style={styles.shiftInfo}>
                <View style={styles.infoRow}>
                  <Ionicons name="calendar-outline" size={16} color="#64748B" style={styles.infoIcon} />
                  <Text style={styles.infoText}>{formatDate(shift.date)}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="time-outline" size={16} color="#64748B" style={styles.infoIcon} />
                  <Text style={styles.infoText}>
                    {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={16} color="#64748B" style={styles.infoIcon} />
                  <Text style={styles.infoText}>{shift.location}</Text>
                </View>
                {shift.assignedUserId && employeeNames[shift.assignedUserId] && (
                  <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={16} color="#6366F1" style={styles.infoIcon} />
                    <Text style={[styles.infoText, { color: '#6366F1', fontWeight: '600' }]}>
                      {employeeNames[shift.assignedUserId]}
                    </Text>
                  </View>
                )}
              </View>
              {shift.description && (
                <Text style={styles.shiftDescription} numberOfLines={2}>
                  {shift.description}
                </Text>
              )}
              <View style={styles.shiftActions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.deleteButton]}
                  onPress={() => {
                    Alert.alert(
                      'Xóa ca làm việc',
                      'Bạn có chắc muốn xóa ca làm việc này?',
                      [
                        { text: 'Hủy', style: 'cancel' },
                        {
                          text: 'Xóa',
                          style: 'destructive',
                          onPress: () => handleDeleteShift(shift.id),
                        },
                      ]
                    );
                  }}
                >
                  <Text style={[styles.actionText, styles.deleteText]}>Xóa</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

