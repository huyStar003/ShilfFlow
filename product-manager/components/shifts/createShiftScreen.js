import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import { db, auth } from '../../utils/firebaseConfig';
import { collection, addDoc, Timestamp, query, where, getDocs } from 'firebase/firestore';
import { useResponsive } from '../../utils/responsive';
import { getUserRole } from '../../utils/auth';
import { useEmployees } from './hooks/useEmployees';
import EmployeeSelector from './components/EmployeeSelector';

export default function CreateShiftScreen({ navigation }) {
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  const [status, setStatus] = useState('Đã lên lịch');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showEmployeeSelector, setShowEmployeeSelector] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const { isAdmin: userIsAdmin } = useEmployees();
  const r = useResponsive();

  useEffect(() => {
    checkAdminRole();
  }, []);

  const checkAdminRole = async () => {
    const role = await getUserRole();
    setIsAdmin(role === 'admin');
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (event.type === 'set' && selectedDate) {
      setDate(selectedDate);
    }
  };

  const handleStartTimeChange = (event, selectedTime) => {
    if (Platform.OS === 'android') {
      setShowStartTimePicker(false);
    }
    if (event.type === 'set' && selectedTime) {
      setStartTime(selectedTime);
    }
  };

  const handleEndTimeChange = (event, selectedTime) => {
    if (Platform.OS === 'android') {
      setShowEndTimePicker(false);
    }
    if (event.type === 'set' && selectedTime) {
      setEndTime(selectedTime);
    }
  };

  const combineDateTime = (date, time) => {
    const combined = new Date(date);
    combined.setHours(time.getHours());
    combined.setMinutes(time.getMinutes());
    combined.setSeconds(0);
    combined.setMilliseconds(0);
    return combined;
  };

  // Kiểm tra xung đột ca làm việc
  const checkShiftConflict = async (assignedUserId, newStartTime, newEndTime, excludeShiftId = null) => {
    try {
      const shiftsRef = collection(db, 'shifts');
      // Kiểm tra xung đột với assignedUserId
      const q = query(shiftsRef, where('assignedUserId', '==', assignedUserId));
      const querySnapshot = await getDocs(q);

      const conflicts = [];
      
      querySnapshot.forEach((doc) => {
        // Bỏ qua ca hiện tại nếu đang chỉnh sửa
        if (excludeShiftId && doc.id === excludeShiftId) return;

        const shiftData = doc.data();
        const existingStart = shiftData.startTime?.toDate ? shiftData.startTime.toDate() : new Date(shiftData.startTime);
        const existingEnd = shiftData.endTime?.toDate ? shiftData.endTime.toDate() : new Date(shiftData.endTime);

        // Kiểm tra xung đột: ca mới bắt đầu trong khoảng ca cũ hoặc ca cũ bắt đầu trong khoảng ca mới
        const hasConflict = 
          (newStartTime >= existingStart && newStartTime < existingEnd) || // Ca mới bắt đầu trong ca cũ
          (newEndTime > existingStart && newEndTime <= existingEnd) || // Ca mới kết thúc trong ca cũ
          (newStartTime <= existingStart && newEndTime >= existingEnd); // Ca mới bao trùm ca cũ

        if (hasConflict) {
          conflicts.push({
            id: doc.id,
            title: shiftData.title,
            startTime: existingStart,
            endTime: existingEnd,
            location: shiftData.location,
          });
        }
      });

      return conflicts;
    } catch (error) {
      console.error('Error checking shift conflict:', error);
      return [];
    }
  };

  const formatDateTime = (date) => {
    return date.toLocaleString('vi-VN', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleCreateShift = async () => {
    if (!title || !location) {
      Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin bắt buộc');
      return;
    }

    const userId = auth.currentUser?.uid;
    if (!userId) {
      Alert.alert('Lỗi', 'Bạn chưa đăng nhập');
      return;
    }

    const startDateTime = combineDateTime(date, startTime);
    const endDateTime = combineDateTime(date, endTime);

    if (endDateTime <= startDateTime) {
      Alert.alert('Lỗi', 'Thời gian kết thúc phải sau thời gian bắt đầu');
      return;
    }

    // Xác định userId để kiểm tra xung đột và lưu
    const assignedUserId = selectedEmployee?.id || userId;
    
    // Kiểm tra xung đột ca
    setLoading(true);
    try {
      const conflicts = await checkShiftConflict(assignedUserId, startDateTime, endDateTime);
      
      if (conflicts.length > 0) {
        const conflictMessages = conflicts.map(conflict => 
          `• ${conflict.title}\n  ${formatDateTime(conflict.startTime)} - ${formatDateTime(conflict.endTime)}\n  ${conflict.location}`
        ).join('\n\n');

        Alert.alert(
          '⚠️ Xung đột ca làm việc',
          `Ca làm việc này trùng giờ với ${conflicts.length} ca khác:\n\n${conflictMessages}\n\nBạn có muốn tiếp tục tạo ca này không?`,
          [
            { text: 'Hủy', style: 'cancel', onPress: () => setLoading(false) },
            {
              text: 'Vẫn tạo',
              style: 'destructive',
              onPress: async () => {
                await saveShift(userId, assignedUserId, startDateTime, endDateTime);
              },
            },
          ]
        );
        return;
      }

      // Không có xung đột, lưu bình thường
      await saveShift(userId, assignedUserId, startDateTime, endDateTime);
    } catch (error) {
      console.error('Error creating shift:', error);
      Alert.alert('Lỗi', 'Không thể tạo ca làm việc');
      setLoading(false);
    }
  };

  const saveShift = async (userId, assignedUserId, startDateTime, endDateTime) => {
    try {
      await addDoc(collection(db, 'shifts'), {
        title,
        location,
        description: description || '',
        date: Timestamp.fromDate(date),
        startTime: Timestamp.fromDate(startDateTime),
        endTime: Timestamp.fromDate(endDateTime),
        status,
        userId, // Người tạo ca
        assignedUserId: assignedUserId || userId, // Người được gán ca (mặc định là người tạo)
        createdAt: Timestamp.now(),
      });

      Alert.alert('Thành công', 'Đã tạo ca làm việc mới', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      console.error('Error saving shift:', error);
      Alert.alert('Lỗi', 'Không thể tạo ca làm việc');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (date) => {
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
    input: {
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 12,
      paddingHorizontal: r.spacing.md,
      paddingVertical: r.spacing.md,
      fontSize: r.fontSize.base,
      color: '#FFFFFF',
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
    },
    textArea: {
      minHeight: 100,
      textAlignVertical: 'top',
    },
    dateTimeButton: {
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
    dateTimeText: {
      fontSize: r.fontSize.base,
      color: '#FFFFFF',
    },
    createButton: {
      height: 52,
      borderRadius: 14,
      overflow: 'hidden',
      marginTop: r.spacing.md,
      marginBottom: r.spacing.xl,
    },
    createGradient: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: r.spacing.xs,
    },
    createButtonText: {
      fontSize: r.fontSize.base,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    buttonDisabled: {
      opacity: 0.5,
    },
    required: {
      color: '#EF4444',
    },
    employeeButtonContent: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flex: 1,
    },
    selectedEmployeeInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: r.spacing.xs,
      flex: 1,
    },
    selectedEmployeeText: {
      fontSize: r.fontSize.base,
      color: '#FFFFFF',
      fontWeight: '500',
    },
    clearButton: {
      padding: r.spacing.xs,
    },
    helperText: {
      fontSize: r.fontSize.xs,
      color: '#64748B',
      marginTop: r.spacing.xs,
      marginLeft: 4,
      fontStyle: 'italic',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color="#CBD5E1" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Tạo ca làm việc</Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.formGroup}>
          <Text style={styles.label}>
            Tiêu đề <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Nhập tiêu đề ca làm việc"
            placeholderTextColor="#64748B"
            value={title}
            onChangeText={setTitle}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>
            Địa điểm <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Nhập địa điểm"
            placeholderTextColor="#64748B"
            value={location}
            onChangeText={setLocation}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Ngày</Text>
          <TouchableOpacity
            style={styles.dateTimeButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateTimeText}>{formatDate(date)}</Text>
            <Ionicons name="calendar-outline" size={20} color="#6366F1" />
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              minimumDate={new Date()}
            />
          )}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Thời gian bắt đầu</Text>
          <TouchableOpacity
            style={styles.dateTimeButton}
            onPress={() => setShowStartTimePicker(true)}
          >
            <Text style={styles.dateTimeText}>{formatTime(startTime)}</Text>
            <Ionicons name="time-outline" size={20} color="#6366F1" />
          </TouchableOpacity>
          {showStartTimePicker && (
            <DateTimePicker
              value={startTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleStartTimeChange}
            />
          )}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Thời gian kết thúc</Text>
          <TouchableOpacity
            style={styles.dateTimeButton}
            onPress={() => setShowEndTimePicker(true)}
          >
            <Text style={styles.dateTimeText}>{formatTime(endTime)}</Text>
            <Ionicons name="time-outline" size={20} color="#6366F1" />
          </TouchableOpacity>
          {showEndTimePicker && (
            <DateTimePicker
              value={endTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleEndTimeChange}
            />
          )}
        </View>

        {isAdmin && (
          <View style={styles.formGroup}>
            <Text style={styles.label}>Gán cho nhân viên</Text>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => setShowEmployeeSelector(true)}
            >
              <View style={styles.employeeButtonContent}>
                {selectedEmployee ? (
                  <>
                    <View style={styles.selectedEmployeeInfo}>
                      <Ionicons name="person" size={18} color="#6366F1" />
                      <Text style={styles.selectedEmployeeText}>
                        {selectedEmployee.displayName}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        setSelectedEmployee(null);
                      }}
                      style={styles.clearButton}
                    >
                      <Ionicons name="close-circle" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <Text style={[styles.dateTimeText, { color: '#64748B' }]}>
                      Chọn nhân viên (tùy chọn)
                    </Text>
                    <Ionicons name="chevron-forward" size={20} color="#64748B" />
                  </>
                )}
              </View>
            </TouchableOpacity>
            <Text style={styles.helperText}>
              {selectedEmployee 
                ? `Ca sẽ được gán cho ${selectedEmployee.displayName}` 
                : 'Nếu không chọn, ca sẽ được gán cho bạn'}
            </Text>
          </View>
        )}

        <View style={styles.formGroup}>
          <Text style={styles.label}>Mô tả</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Nhập mô tả (tùy chọn)"
            placeholderTextColor="#64748B"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
          />
        </View>

        <TouchableOpacity
          style={[styles.createButton, loading && styles.buttonDisabled]}
          onPress={handleCreateShift}
          disabled={loading}
        >
          <LinearGradient
            colors={['#6366F1', '#8B5CF6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.createGradient}
          >
            <Text style={styles.createButtonText}>
              {loading ? 'Đang tạo...' : 'Tạo ca làm việc'}
            </Text>
            {!loading && <Ionicons name="checkmark" size={20} color="#FFFFFF" />}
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

