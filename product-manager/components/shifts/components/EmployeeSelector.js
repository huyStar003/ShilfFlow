import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEmployees } from '../hooks/useEmployees';
import { useResponsive } from '../../../utils/responsive';

export default function EmployeeSelector({ visible, onClose, onSelect, selectedEmployeeId = null }) {
  const { employees, loading, isAdmin } = useEmployees();
  const [searchQuery, setSearchQuery] = useState('');
  const r = useResponsive();

  const filteredEmployees = employees.filter(emp => {
    const searchLower = searchQuery.toLowerCase();
    return (
      emp.email?.toLowerCase().includes(searchLower) ||
      emp.displayName?.toLowerCase().includes(searchLower) ||
      emp.employeeId?.toLowerCase().includes(searchLower)
    );
  });

  const handleSelectEmployee = (employee) => {
    onSelect(employee);
    onClose();
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: '#1E293B',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      maxHeight: '80%',
      paddingTop: r.spacing.md,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: r.containerPadding.horizontal,
      paddingBottom: r.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: 'rgba(148, 163, 184, 0.1)',
    },
    modalTitle: {
      fontSize: r.fontSize.xl,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    closeButton: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: 'rgba(148, 163, 184, 0.1)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    searchContainer: {
      paddingHorizontal: r.containerPadding.horizontal,
      paddingTop: r.spacing.md,
      paddingBottom: r.spacing.sm,
    },
    searchInput: {
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      borderRadius: 12,
      paddingHorizontal: r.spacing.md,
      paddingVertical: r.spacing.sm,
      fontSize: r.fontSize.base,
      color: '#FFFFFF',
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
    },
    employeesList: {
      paddingHorizontal: r.containerPadding.horizontal,
      paddingTop: r.spacing.sm,
      paddingBottom: r.spacing.xl,
    },
    employeeItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: r.spacing.md,
      marginBottom: r.spacing.xs,
      backgroundColor: 'rgba(30, 41, 59, 0.6)',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.1)',
    },
    employeeItemSelected: {
      backgroundColor: 'rgba(99, 102, 241, 0.15)',
      borderColor: '#6366F1',
    },
    employeeAvatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: '#6366F1',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: r.spacing.md,
    },
    employeeInfo: {
      flex: 1,
    },
    employeeName: {
      fontSize: r.fontSize.base,
      fontWeight: '600',
      color: '#FFFFFF',
      marginBottom: 2,
    },
    employeeEmail: {
      fontSize: r.fontSize.sm,
      color: '#94A3B8',
    },
    employeeRole: {
      fontSize: r.fontSize.xs,
      color: '#6366F1',
      marginTop: 2,
    },
    checkIcon: {
      marginLeft: r.spacing.sm,
    },
    emptyState: {
      padding: r.spacing.xl,
      alignItems: 'center',
    },
    emptyText: {
      fontSize: r.fontSize.base,
      color: '#64748B',
      textAlign: 'center',
    },
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Chọn nhân viên</Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={20} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {isAdmin && (
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Tìm kiếm nhân viên..."
                placeholderTextColor="#64748B"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
          )}

          <ScrollView style={styles.employeesList}>
            {loading ? (
              <View style={styles.emptyState}>
                <ActivityIndicator size="large" color="#6366F1" />
                <Text style={[styles.emptyText, { marginTop: r.spacing.md }]}>
                  Đang tải danh sách nhân viên...
                </Text>
              </View>
            ) : filteredEmployees.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color="#64748B" />
                <Text style={styles.emptyText}>
                  {searchQuery ? 'Không tìm thấy nhân viên' : 'Chưa có nhân viên nào'}
                </Text>
              </View>
            ) : (
              filteredEmployees.map((employee) => {
                const isSelected = selectedEmployeeId === employee.id;
                return (
                  <TouchableOpacity
                    key={employee.id}
                    style={[
                      styles.employeeItem,
                      isSelected && styles.employeeItemSelected,
                    ]}
                    onPress={() => handleSelectEmployee(employee)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.employeeAvatar}>
                      <Ionicons
                        name={employee.role === 'admin' ? 'shield' : 'person'}
                        size={24}
                        color="#FFFFFF"
                      />
                    </View>
                    <View style={styles.employeeInfo}>
                      <Text style={styles.employeeName}>
                        {employee.displayName}
                      </Text>
                      <Text style={styles.employeeEmail}>{employee.email}</Text>
                      {employee.role && (
                        <Text style={styles.employeeRole}>
                          {employee.role === 'admin' ? 'Quản lý' : 'Nhân viên'}
                        </Text>
                      )}
                    </View>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color="#6366F1"
                        style={styles.checkIcon}
                      />
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

