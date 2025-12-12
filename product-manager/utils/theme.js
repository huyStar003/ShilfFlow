import { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_STORAGE_KEY = '@shiftflow_theme';

const lightTheme = {
  mode: 'light',
  colors: {
    background: '#FFFFFF',
    surface: '#F8FAFC',
    primary: '#6366F1',
    secondary: '#8B5CF6',
    text: '#0F172A',
    textSecondary: '#64748B',
    textTertiary: '#94A3B8',
    border: '#E2E8F0',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
    card: '#FFFFFF',
    cardBorder: '#E2E8F0',
  },
};

const darkTheme = {
  mode: 'dark',
  colors: {
    background: '#0F172A',
    surface: '#1E293B',
    primary: '#6366F1',
    secondary: '#8B5CF6',
    text: '#FFFFFF',
    textSecondary: '#CBD5E1',
    textTertiary: '#94A3B8',
    border: 'rgba(148, 163, 184, 0.2)',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
    card: 'rgba(30, 41, 59, 0.6)',
    cardBorder: 'rgba(148, 163, 184, 0.1)',
  },
};

const ThemeContext = createContext({
  theme: lightTheme,
  toggleTheme: () => {},
  isDark: false,
});

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(lightTheme);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme) {
        const themeMode = savedTheme === 'dark' ? darkTheme : lightTheme;
        setTheme(themeMode);
        setIsDark(savedTheme === 'dark');
      } else {
        // Nếu chưa có theme được lưu, sử dụng light theme mặc định
        setTheme(lightTheme);
        setIsDark(false);
      }
    } catch (error) {
      console.error('Error loading theme:', error);
      // Fallback về light theme nếu có lỗi
      setTheme(lightTheme);
      setIsDark(false);
    }
  };

  const toggleTheme = async () => {
    const newTheme = isDark ? lightTheme : darkTheme;
    setTheme(newTheme);
    setIsDark(!isDark);
    
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme.mode);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

export { lightTheme, darkTheme };

