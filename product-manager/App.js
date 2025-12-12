import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './utils/firebaseConfig';
import { ActivityIndicator, View, Text, StyleSheet } from 'react-native';

import LoginScreen from './components/loginScreen';
import SignupScreen from './components/signupScreen';
import ProfileScreen from './components/profile';
import ForgotPasswordScreen from './components/forgotPasswordScreen';
import CompanySetupScreen from './components/companySetupScreen';
import { ShiftsScreen, ShiftDetailScreen, CreateShiftScreen, CalendarScreen, ShiftSwapRequestScreen, ShiftSwapApprovalScreen, StatisticsScreen } from './components/shifts';
import BottomTabNavigator from './components/navigation/BottomTabNavigator';
import { NotificationsScreen } from './components/notifications';
import { db } from './utils/firebaseConfig';
import { doc, getDoc } from 'firebase/firestore';
import { ThemeProvider, useTheme } from './utils/theme';


const Stack = createNativeStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      
      if (user) {
        // Lấy thông tin user từ Firestore
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            setUserData(data);
            // Nếu user chưa có companyName, đảm bảo điều hướng đến CompanySetup
            if (!data.companyName) {
              console.log('User chưa có companyName, sẽ điều hướng đến CompanySetup');
            }
          } else {
            // Nếu user document chưa tồn tại, set userData rỗng để điều hướng đến CompanySetup
            setUserData({});
          }
        } catch (error) {
          console.error('Error loading user data:', error);
          setUserData({});
        }
      } else {
        setUserData(null);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  // Xác định initial route
  const getInitialRoute = () => {
    if (!user) return 'Login';
    // Ưu tiên: Nếu user chưa có companyName, điều hướng đến CompanySetup (bắt buộc)
    if (userData && !userData.companyName) {
      return 'CompanySetup';
    }
    // Nếu userData chưa được load hoặc không có, cũng điều hướng đến CompanySetup để đảm bảo
    if (!userData || Object.keys(userData).length === 0) {
      return 'CompanySetup';
    }
    return 'MainTabs';
  };

  return (
    <ThemeProvider>
      <AppContent 
        user={user} 
        userData={userData} 
        loading={loading} 
        getInitialRoute={getInitialRoute}
      />
    </ThemeProvider>
  );
}

function AppContent({ user, userData, loading, getInitialRoute }) {
  const { theme } = useTheme();

  // Đảm bảo theme luôn có giá trị với đầy đủ properties cho React Navigation
  const navigationTheme = theme ? {
    dark: theme.mode === 'dark',
    colors: {
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
      notification: theme.colors.primary,
    },
    fonts: {
      regular: {
        fontFamily: 'System',
        fontWeight: '400',
      },
      medium: {
        fontFamily: 'System',
        fontWeight: '500',
      },
      bold: {
        fontFamily: 'System',
        fontWeight: '700',
      },
      heavy: {
        fontFamily: 'System',
        fontWeight: '800',
      },
    },
  } : {
    dark: false,
    colors: {
      primary: '#6366F1',
      background: '#FFFFFF',
      card: '#F8FAFC',
      text: '#0F172A',
      border: '#E2E8F0',
      notification: '#6366F1',
    },
    fonts: {
      regular: {
        fontFamily: 'System',
        fontWeight: '400',
      },
      medium: {
        fontFamily: 'System',
        fontWeight: '500',
      },
      bold: {
        fontFamily: 'System',
        fontWeight: '700',
      },
      heavy: {
        fontFamily: 'System',
        fontWeight: '800',
      },
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator 
        screenOptions={{ headerShown: false }}
        initialRouteName={loading ? 'Login' : getInitialRoute()}
      >
        {user ? (
          // User is signed in
          <>
            <Stack.Screen 
              name="CompanySetup" 
              component={CompanySetupScreen}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen 
              name="MainTabs" 
              component={BottomTabNavigator}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen 
              name="Shifts" 
              component={ShiftsScreen}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen 
              name="ShiftDetail" 
              component={ShiftDetailScreen}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen 
              name="CreateShift" 
              component={CreateShiftScreen}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen 
              name="ShiftSwapRequest" 
              component={ShiftSwapRequestScreen}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen 
              name="ShiftSwapApproval" 
              component={ShiftSwapApprovalScreen}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen 
              name="Statistics" 
              component={StatisticsScreen}
              options={{ animation: 'fade' }}
            />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
          </>
        ) : (
          // User is NOT signed in - chỉ đăng ký Login và Signup
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
  },
});
