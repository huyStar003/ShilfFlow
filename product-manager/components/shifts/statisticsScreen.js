import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { db, auth } from '../../utils/firebaseConfig';
import { collection, query, where, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';
import { useResponsive } from '../../utils/responsive';
import { getUserRole } from '../../utils/auth';

const screenWidth = Dimensions.get('window').width;

export default function StatisticsScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statistics, setStatistics] = useState({
    totalHours: 0,
    totalShifts: 0,
    completedShifts: 0,
    lateCheckIns: 0,
    weeklyHours: [],
    monthlyShifts: [],
  });
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('month'); // 'week', 'month', 'year'
  const r = useResponsive();

  useEffect(() => {
    loadStatistics();
  }, [selectedPeriod]);

  const loadStatistics = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const role = await getUserRole();
      const userIsAdmin = role === 'admin';
      setIsAdmin(userIsAdmin);

      const shiftsRef = collection(db, 'shifts');
      let q;
      
      if (userIsAdmin) {
        // Admin: Lấy tất cả shifts
        q = query(shiftsRef, orderBy('date', 'desc'));
      } else {
        // Employee: Chỉ lấy shifts được gán cho mình
        q = query(shiftsRef, where('assignedUserId', '==', userId), orderBy('date', 'desc'));
      }

      const querySnapshot = await getDocs(q);
      const shiftsData = [];
      
      querySnapshot.forEach((doc) => {
        const shiftData = { id: doc.id, ...doc.data() };
        shiftsData.push(shiftData);
      });

      // Tính toán thống kê
      const stats = calculateStatistics(shiftsData, selectedPeriod);
      setStatistics(stats);
    } catch (error) {
      console.error('Error loading statistics:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const calculateStatistics = (shifts, period) => {
    const now = new Date();
    let startDate;
    
    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const filteredShifts = shifts.filter(shift => {
      const shiftDate = shift.date?.toDate ? shift.date.toDate() : new Date(shift.date);
      return shiftDate >= startDate;
    });

    let totalHours = 0;
    let completedShifts = 0;
    let lateCheckIns = 0;
    const weeklyHours = [];
    const monthlyShifts = [];

    filteredShifts.forEach(shift => {
      const startTime = shift.startTime?.toDate ? shift.startTime.toDate() : new Date(shift.startTime);
      const endTime = shift.endTime?.toDate ? shift.endTime.toDate() : new Date(shift.endTime);
      
      // Tính số giờ làm việc
      if (shift.checkInTime && shift.checkOutTime) {
        const checkIn = shift.checkInTime?.toDate ? shift.checkInTime.toDate() : new Date(shift.checkInTime);
        const checkOut = shift.checkOutTime?.toDate ? shift.checkOutTime.toDate() : new Date(shift.checkOutTime);
        const hours = (checkOut - checkIn) / (1000 * 60 * 60);
        totalHours += hours;
        completedShifts++;

        // Kiểm tra đi trễ (check-in sau 15 phút so với thời gian bắt đầu ca)
        const lateThreshold = new Date(startTime.getTime() + 15 * 60 * 1000);
        if (checkIn > lateThreshold) {
          lateCheckIns++;
        }
      } else if (shift.status === 'Hoàn thành') {
        // Nếu không có check-in/check-out nhưng status là Hoàn thành, tính theo thời gian ca
        const hours = (endTime - startTime) / (1000 * 60 * 60);
        totalHours += hours;
        completedShifts++;
      }
    });

    // Tính toán dữ liệu theo tuần/tháng cho biểu đồ
    if (period === 'week') {
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateKey = date.toISOString().split('T')[0];
        const dayShifts = filteredShifts.filter(shift => {
          const shiftDate = shift.date?.toDate ? shift.date.toDate() : new Date(shift.date);
          return shiftDate.toISOString().split('T')[0] === dateKey;
        });
        
        let dayHours = 0;
        dayShifts.forEach(shift => {
          if (shift.checkInTime && shift.checkOutTime) {
            const checkIn = shift.checkInTime?.toDate ? shift.checkInTime.toDate() : new Date(shift.checkInTime);
            const checkOut = shift.checkOutTime?.toDate ? shift.checkOutTime.toDate() : new Date(shift.checkOutTime);
            dayHours += (checkOut - checkIn) / (1000 * 60 * 60);
          }
        });
        weeklyHours.push(dayHours.toFixed(1));
      }
    } else if (period === 'month') {
      const weeksInMonth = Math.ceil((now.getDate() + new Date(now.getFullYear(), now.getMonth(), 0).getDay()) / 7);
      for (let i = 0; i < Math.min(weeksInMonth, 4); i++) {
        const weekStart = new Date(now.getFullYear(), now.getMonth(), i * 7 + 1);
        const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
        
        const weekShifts = filteredShifts.filter(shift => {
          const shiftDate = shift.date?.toDate ? shift.date.toDate() : new Date(shift.date);
          return shiftDate >= weekStart && shiftDate < weekEnd;
        });
        
        monthlyShifts.push(weekShifts.length);
      }
    }

    return {
      totalHours: totalHours.toFixed(1),
      totalShifts: filteredShifts.length,
      completedShifts,
      lateCheckIns,
      weeklyHours,
      monthlyShifts,
    };
  };

  const chartConfig = {
    backgroundColor: '#1E293B',
    backgroundGradientFrom: '#1E293B',
    backgroundGradientTo: '#0F172A',
    decimalPlaces: 1,
    color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: '#6366F1',
    },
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
      fontSize: r.fontSize.xxl,
      fontWeight: '800',
      color: '#FFFFFF',
      flex: 1,
    },
    content: {
      flex: 1,
      paddingHorizontal: r.containerPadding.horizontal,
      paddingTop: r.spacing.lg,
    },
    periodSelector: {
      flexDirection: 'row',
      gap: r.spacing.xs,
      marginBottom: r.spacing.lg,
    },
    periodButton: {
      flex: 1,
      paddingVertical: r.spacing.sm,
      borderRadius: 8,
      backgroundColor: 'rgba(99, 102, 241, 0.1)',
      borderWidth: 1,
      borderColor: 'rgba(99, 102, 241, 0.3)',
      alignItems: 'center',
    },
    periodButtonActive: {
      backgroundColor: '#6366F1',
      borderColor: '#6366F1',
    },
    periodButtonText: {
      fontSize: r.fontSize.sm,
      fontWeight: '600',
      color: '#94A3B8',
    },
    periodButtonTextActive: {
      color: '#FFFFFF',
    },
    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: r.spacing.md,
      marginBottom: r.spacing.lg,
    },
    statCard: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 16,
      padding: r.spacing.md,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    statValue: {
      fontSize: r.fontSize.xxl,
      fontWeight: '800',
      color: '#FFFFFF',
      marginBottom: r.spacing.xs,
    },
    statLabel: {
      fontSize: r.fontSize.sm,
      color: '#94A3B8',
      fontWeight: '500',
    },
    statIcon: {
      marginBottom: r.spacing.xs,
    },
    chartCard: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 16,
      padding: r.spacing.md,
      marginBottom: r.spacing.md,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    chartTitle: {
      fontSize: r.fontSize.lg,
      fontWeight: '700',
      color: '#FFFFFF',
      marginBottom: r.spacing.md,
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
            <Text style={styles.headerTitle}>Thống kê</Text>
            <View style={styles.backButton} />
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
          <Text style={styles.headerTitle}>Thống kê</Text>
          <View style={styles.backButton} />
        </View>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadStatistics} tintColor="#6366F1" />
        }
      >
        <View style={styles.periodSelector}>
          <TouchableOpacity
            style={[styles.periodButton, selectedPeriod === 'week' && styles.periodButtonActive]}
            onPress={() => setSelectedPeriod('week')}
          >
            <Text style={[styles.periodButtonText, selectedPeriod === 'week' && styles.periodButtonTextActive]}>
              Tuần
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.periodButton, selectedPeriod === 'month' && styles.periodButtonActive]}
            onPress={() => setSelectedPeriod('month')}
          >
            <Text style={[styles.periodButtonText, selectedPeriod === 'month' && styles.periodButtonTextActive]}>
              Tháng
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.periodButton, selectedPeriod === 'year' && styles.periodButtonActive]}
            onPress={() => setSelectedPeriod('year')}
          >
            <Text style={[styles.periodButtonText, selectedPeriod === 'year' && styles.periodButtonTextActive]}>
              Năm
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="time-outline" size={24} color="#6366F1" style={styles.statIcon} />
            <Text style={styles.statValue}>{statistics.totalHours}</Text>
            <Text style={styles.statLabel}>Giờ làm việc</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="calendar-outline" size={24} color="#10B981" style={styles.statIcon} />
            <Text style={styles.statValue}>{statistics.totalShifts}</Text>
            <Text style={styles.statLabel}>Tổng số ca</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-circle-outline" size={24} color="#10B981" style={styles.statIcon} />
            <Text style={styles.statValue}>{statistics.completedShifts}</Text>
            <Text style={styles.statLabel}>Ca hoàn thành</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="warning-outline" size={24} color="#F59E0B" style={styles.statIcon} />
            <Text style={styles.statValue}>{statistics.lateCheckIns}</Text>
            <Text style={styles.statLabel}>Đi trễ</Text>
          </View>
        </View>

        {selectedPeriod === 'week' && statistics.weeklyHours.length > 0 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Giờ làm việc theo ngày</Text>
            <LineChart
              data={{
                labels: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
                datasets: [
                  {
                    data: statistics.weeklyHours.map(h => parseFloat(h)),
                    color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
                    strokeWidth: 2,
                  },
                ],
              }}
              width={screenWidth - r.containerPadding.horizontal * 2 - r.spacing.md * 2}
              height={220}
              chartConfig={chartConfig}
              bezier
              style={{
                marginVertical: 8,
                borderRadius: 16,
              }}
            />
          </View>
        )}

        {selectedPeriod === 'month' && statistics.monthlyShifts.length > 0 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Số ca làm việc theo tuần</Text>
            <BarChart
              data={{
                labels: ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4'],
                datasets: [
                  {
                    data: statistics.monthlyShifts,
                  },
                ],
              }}
              width={screenWidth - r.containerPadding.horizontal * 2 - r.spacing.md * 2}
              height={220}
              chartConfig={chartConfig}
              style={{
                marginVertical: 8,
                borderRadius: 16,
              }}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

