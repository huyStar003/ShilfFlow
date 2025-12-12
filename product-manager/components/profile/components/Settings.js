import React from 'react';
import { View, Text, TouchableOpacity, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../styles';
import { useTheme } from '../../../utils/theme';
import { useNavigation } from '@react-navigation/native';

export default function Settings({ onAboutPress }) {
  const { theme, toggleTheme, isDark } = useTheme();
  const navigation = useNavigation();

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Cài đặt</Text>
      
      <TouchableOpacity 
        style={styles.settingItem}
        onPress={toggleTheme}
        activeOpacity={0.7}
      >
        <View style={styles.settingLeft}>
          <View style={styles.settingIcon}>
            <Ionicons 
              name={isDark ? "moon" : "sunny"} 
              size={20} 
              color={theme.colors.primary} 
            />
          </View>
          <Text style={styles.settingText}>
            {isDark ? 'Chế độ tối' : 'Chế độ sáng'}
          </Text>
        </View>
        <Switch
          value={isDark}
          onValueChange={toggleTheme}
          trackColor={{ false: '#E2E8F0', true: theme.colors.primary }}
          thumbColor={isDark ? '#FFFFFF' : '#F4F3F4'}
        />
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.settingItem}
        onPress={() => navigation.navigate('Statistics')}
      >
        <View style={styles.settingLeft}>
          <View style={styles.settingIcon}>
            <Ionicons name="stats-chart-outline" size={20} color={theme.colors.primary} />
          </View>
          <Text style={styles.settingText}>Thống kê</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.colors.textTertiary} />
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.settingItem}
        onPress={onAboutPress}
      >
        <View style={styles.settingLeft}>
          <View style={styles.settingIcon}>
            <Ionicons name="information-circle-outline" size={20} color={theme.colors.primary} />
          </View>
          <Text style={styles.settingText}>Về ứng dụng</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.colors.textTertiary} />
      </TouchableOpacity>
    </View>
  );
}

