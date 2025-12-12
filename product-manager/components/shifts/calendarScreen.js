import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { db, auth } from '../../utils/firebaseConfig';
import { collection, query, where, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';
import { useResponsive } from '../../utils/responsive';
import { getUserRole } from '../../utils/auth';

export default function CalendarScreen({ navigation }) {
  const [shifts, setShifts] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDateShifts, setSelectedDateShifts] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [employeeNames, setEmployeeNames] = useState({});
  const r = useResponsive();

  useEffect(() => {
    loadShifts();
  }, []);

  useEffect(() => {
    updateSelectedDateShifts();
  }, [selectedDate, shifts]);

  const loadShifts = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const role = await getUserRole();
      const userIsAdmin = role === 'admin';
      setIsAdmin(userIsAdmin);

      const shiftsRef = collection(db, 'shifts');
      let q;
      
      if (userIsAdmin) {
        q = query(shiftsRef, orderBy('date', 'desc'));
      } else {
        q = query(shiftsRef, where('assignedUserId', '==', userId), orderBy('date', 'desc'));
      }

      const querySnapshot = await getDocs(q);
      const shiftsData = {};
      const employeeIds = new Set();

      querySnapshot.forEach((doc) => {
        const shiftData = { id: doc.id, ...doc.data() };
        const shiftDate = shiftData.date?.toDate ? shiftData.date.toDate() : new Date(shiftData.date);
        const dateKey = shiftDate.toISOString().split('T')[0];

        if (!shiftsData[dateKey]) {
          shiftsData[dateKey] = [];
        }
        shiftsData[dateKey].push(shiftData);

        if (shiftData.assignedUserId) {
          employeeIds.add(shiftData.assignedUserId);
        }
      });

      await loadEmployeeNames(Array.from(employeeIds));
      setShifts(shiftsData);
    } catch (error) {
      console.error('Error loading shifts:', error);
    } finally {
      setLoading(false);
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

  const updateSelectedDateShifts = () => {
    const dateShifts = shifts[selectedDate] || [];
    setSelectedDateShifts(dateShifts);
  };

  const getMarkedDates = () => {
    const marked = {};
    Object.keys(shifts).forEach((date) => {
      const dateShifts = shifts[date];
      const shiftCount = dateShifts.length;
      
      // Màu sắc dựa trên số lượng ca và trạng thái
      let color = '#6366F1'; // Mặc định: xanh (đủ người)
      
      // Nếu có ca chưa được gán hoặc thiếu người
      const hasUnassigned = dateShifts.some(s => !s.assignedUserId);
      const hasIncomplete = dateShifts.some(s => s.status !== 'Hoàn thành');
      
      if (hasUnassigned) {
        color = '#F59E0B'; // Vàng (thiếu người)
      } else if (shiftCount > 5) {
        color = '#EF4444'; // Đỏ (quá tải)
      }

      marked[date] = {
        marked: true,
        dotColor: color,
        selected: date === selectedDate,
        selectedColor: color,
      };
    });

    // Đánh dấu ngày được chọn
    if (selectedDate) {
      marked[selectedDate] = {
        ...marked[selectedDate],
        selected: true,
        selectedColor: marked[selectedDate]?.dotColor || '#6366F1',
      };
    }

    return marked;
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('vi-VN', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
    });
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
    headerContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: r.spacing.md,
    },
    headerTitle: {
      fontSize: r.fontSize.xxl,
      fontWeight: '800',
      color: '#FFFFFF',
      flex: 1,
    },
    headerButton: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    content: {
      flex: 1,
      paddingHorizontal: r.containerPadding.horizontal,
      paddingTop: r.spacing.md,
    },
    calendarContainer: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 16,
      padding: r.spacing.md,
      marginBottom: r.spacing.md,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    shiftsList: {
      flex: 1,
    },
    sectionTitle: {
      fontSize: r.fontSize.lg,
      fontWeight: '700',
      color: '#FFFFFF',
      marginBottom: r.spacing.md,
    },
    shiftCard: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 12,
      padding: r.spacing.md,
      marginBottom: r.spacing.sm,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    shiftHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: r.spacing.xs,
    },
    shiftTitle: {
      fontSize: r.fontSize.base,
      fontWeight: '600',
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
      marginBottom: 4,
    },
    infoIcon: {
      marginRight: r.spacing.xs,
    },
    infoText: {
      fontSize: r.fontSize.sm,
      color: '#94A3B8',
      flex: 1,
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
            <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Lịch làm việc</Text>
            <View style={styles.headerButton} />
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
          <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Lịch làm việc</Text>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.navigate('Shifts')}
          >
            <Ionicons name="list-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.calendarContainer}>
          <Calendar
            current={selectedDate}
            onDayPress={(day) => {
              setSelectedDate(day.dateString);
            }}
            markedDates={getMarkedDates()}
            theme={{
              backgroundColor: 'transparent',
              calendarBackground: 'transparent',
              textSectionTitleColor: '#94A3B8',
              selectedDayBackgroundColor: '#6366F1',
              selectedDayTextColor: '#FFFFFF',
              todayTextColor: '#6366F1',
              dayTextColor: '#FFFFFF',
              textDisabledColor: '#475569',
              dotColor: '#6366F1',
              selectedDotColor: '#FFFFFF',
              arrowColor: '#6366F1',
              monthTextColor: '#FFFFFF',
              indicatorColor: '#6366F1',
              textDayFontWeight: '500',
              textMonthFontWeight: '700',
              textDayHeaderFontWeight: '600',
              textDayFontSize: r.fontSize.base,
              textMonthFontSize: r.fontSize.lg,
              textDayHeaderFontSize: r.fontSize.sm,
            }}
            style={{
              borderRadius: 12,
            }}
          />
        </View>

        <View style={styles.shiftsList}>
          <Text style={styles.sectionTitle}>
            Ca làm việc ngày {formatDate(new Date(selectedDate))}
          </Text>

          {selectedDateShifts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>Không có ca làm việc nào trong ngày này</Text>
            </View>
          ) : (
            selectedDateShifts.map((shift) => (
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
                    <Ionicons name="time-outline" size={14} color="#64748B" style={styles.infoIcon} />
                    <Text style={styles.infoText}>
                      {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={14} color="#64748B" style={styles.infoIcon} />
                    <Text style={styles.infoText}>{shift.location}</Text>
                  </View>
                  {shift.assignedUserId && employeeNames[shift.assignedUserId] && (
                    <View style={styles.infoRow}>
                      <Ionicons name="person-outline" size={14} color="#6366F1" style={styles.infoIcon} />
                      <Text style={[styles.infoText, { color: '#6366F1', fontWeight: '600' }]}>
                        {employeeNames[shift.assignedUserId]}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

