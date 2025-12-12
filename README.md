# ShiftFlow - Ứng dụng Quản Lý Ca Làm Việc

<div align="center">

![ShiftFlow Logo](./product-manager/assets/logo.png)

**Ứng dụng quản lý ca làm việc thông minh cho doanh nghiệp**

[![React Native](https://img.shields.io/badge/React%20Native-0.81.5-61DAFB?logo=react)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-~54.0.29-000020?logo=expo)](https://expo.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-12.4.0-FFCA28?logo=firebase)](https://firebase.google.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

---

## 📱 Giới thiệu

**ShiftFlow** là ứng dụng quản lý ca làm việc được xây dựng với React Native và Firebase, giúp doanh nghiệp và nhân viên quản lý lịch làm việc một cách hiệu quả và trực quan.

### ✨ Tính năng nổi bật

- 🏠 **Dashboard tổng quan**: Xem nhanh ca làm việc tiếp theo, thông báo mới
- 📅 **Quản lý ca làm việc**: Tạo, xem, chỉnh sửa và xóa ca làm việc
- 👥 **Phân quyền Admin/Employee**: Quản lý tập thể hoặc cá nhân
- 📊 **Lịch làm việc trực quan**: Hiển thị dạng calendar với màu sắc
- 🔔 **Hệ thống thông báo**: Thông báo ca mới, cập nhật, nhắc nhở
- 🔄 **Đổi ca**: Yêu cầu và duyệt đổi ca giữa nhân viên
- 📈 **Thống kê**: Theo dõi hiệu suất và số giờ làm việc
- 🌙 **Dark Mode**: Hỗ trợ chế độ tối
- 📱 **Responsive Design**: Tối ưu cho mọi kích thước màn hình

---

## 🚀 Tính năng chi tiết

### ✅ Đã triển khai

#### Authentication & Authorization
- ✅ Đăng nhập/Đăng ký với Email/Password
- ✅ Phân quyền Admin và Employee
- ✅ Bảo vệ Admin với mã khóa
- ✅ Quên mật khẩu
- ✅ Setup công ty cho user mới

#### Quản lý Ca Làm Việc
- ✅ Tạo ca làm việc mới (tiêu đề, địa điểm, ngày, giờ, mô tả)
- ✅ Xem danh sách ca làm việc
- ✅ Xem chi tiết ca làm việc
- ✅ Lọc ca làm việc (Tất cả, Sắp tới, Đã qua)
- ✅ Xóa ca làm việc
- ✅ Gán nhân viên cho ca (Admin)
- ✅ Calendar view với màu sắc

#### Dashboard & Navigation
- ✅ Màn hình Home với thông tin tổng quan
- ✅ Date selector để xem ca theo ngày
- ✅ Quick access menu (Đổi ca, Xin nghỉ, Lịch ca, Bảng lương)
- ✅ Bottom tab navigation (Tổng quan, Lịch, Thông báo, Hồ sơ)

#### Thông báo
- ✅ Hệ thống thông báo đầy đủ
- ✅ Tabs: Tất cả, Chưa đọc, Quan trọng
- ✅ Nhóm thông báo theo ngày
- ✅ Đánh dấu đã đọc
- ✅ Action buttons trong thông báo

#### Đổi ca
- ✅ Gửi yêu cầu đổi ca
- ✅ Admin duyệt/từ chối yêu cầu
- ✅ Màn hình quản lý yêu cầu đổi ca

#### Thống kê
- ✅ Màn hình thống kê hiệu suất
- ✅ Biểu đồ số giờ làm việc
- ✅ Theo dõi số ca đã làm

#### Profile & Settings
- ✅ Quản lý thông tin cá nhân
- ✅ Cập nhật avatar
- ✅ Dark Mode toggle
- ✅ Cài đặt ứng dụng

### 🔜 Đang phát triển

- [ ] Check-in/Check-out với GPS
- [ ] Push notifications
- [ ] Xác thực sinh trắc học
- [ ] Thị trường trao đổi ca
- [ ] Dashboard thời gian thực

---

## 🛠️ Công nghệ sử dụng

### Frontend
- **React Native** `0.81.5` - Framework mobile
- **Expo** `~54.0.29` - Development platform
- **React Navigation** `^7.x` - Navigation (Stack & Bottom Tabs)
- **React Native Calendars** `^1.1313.0` - Calendar component
- **React Native Chart Kit** `^6.12.0` - Charts & statistics

### Backend & Services
- **Firebase Authentication** - Xác thực người dùng
- **Cloud Firestore** - Database NoSQL
- **Firebase Storage** - Lưu trữ file (avatar, images)

### UI/UX Libraries
- **Expo Vector Icons** - Icon library
- **React Native Paper** - Material Design components
- **Expo Linear Gradient** - Gradient effects
- **React Native Reanimated** - Animations

### Development Tools
- **Babel** - JavaScript compiler
- **ESLint** - Code linting
- **EAS Build** - Build service

---

## 📋 Yêu cầu hệ thống

- **Node.js** >= 18.0.0
- **npm** >= 9.0.0 hoặc **yarn** >= 1.22.0
- **Expo CLI** >= 6.0.0
- **Firebase CLI** >= 12.0.0 (cho deploy)
- **iOS**: Xcode 14+ (cho iOS development)
- **Android**: Android Studio với Android SDK (cho Android development)

---

## 🚀 Cài đặt và Cấu hình

### 1. Clone repository

```bash
git clone https://github.com/huyStar003/ShilfFlow.git
cd ShilfFlow/product-manager
```

### 2. Cài đặt dependencies

```bash
npm install
```

hoặc

```bash
yarn install
```

### 3. Cấu hình Firebase

#### 3.1. Tạo Firebase Project

1. Truy cập [Firebase Console](https://console.firebase.google.com/)
2. Tạo project mới hoặc sử dụng project hiện có
3. Bật **Authentication** với phương thức **Email/Password**
4. Tạo **Cloud Firestore Database** (chọn chế độ production hoặc test)

#### 3.2. Cấu hình Firebase trong ứng dụng

Mở file `product-manager/utils/firebaseConfig.js` và cập nhật thông tin Firebase của bạn:

```javascript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
```

#### 3.3. Deploy Firestore Rules và Indexes

```bash
# Từ thư mục gốc của project
firebase deploy --only firestore:rules,firestore:indexes
```

### 4. Chạy ứng dụng

#### Development Mode

```bash
npm start
```

hoặc

```bash
npx expo start
```

Sau đó:
- Nhấn `i` để mở iOS Simulator
- Nhấn `a` để mở Android Emulator
- Quét QR code bằng **Expo Go** app trên điện thoại

#### Chạy trên thiết bị cụ thể

```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

---

## 📁 Cấu trúc dự án

```
ShilfFlow/
├── product-manager/              # React Native App
│   ├── components/              # Components & Screens
│   │   ├── home/               # Home/Dashboard screen
│   │   │   ├── homeScreen.js
│   │   │   └── index.js
│   │   ├── notifications/      # Notifications screen
│   │   │   ├── notificationsScreen.js
│   │   │   └── index.js
│   │   ├── navigation/         # Navigation components
│   │   │   └── BottomTabNavigator.js
│   │   ├── shifts/             # Shift management screens
│   │   │   ├── shiftsScreen.js
│   │   │   ├── shiftDetailScreen.js
│   │   │   ├── createShiftScreen.js
│   │   │   ├── calendarScreen.js
│   │   │   ├── shiftSwapRequestScreen.js
│   │   │   ├── shiftSwapApprovalScreen.js
│   │   │   ├── statisticsScreen.js
│   │   │   └── components/
│   │   ├── profile/            # Profile & Settings
│   │   │   ├── profile.js
│   │   │   ├── components/
│   │   │   └── hooks/
│   │   ├── loginScreen.js
│   │   ├── signupScreen.js
│   │   ├── forgotPasswordScreen.js
│   │   └── companySetupScreen.js
│   ├── utils/                  # Utilities
│   │   ├── firebaseConfig.js   # Firebase configuration
│   │   ├── auth.js            # Authentication functions
│   │   ├── notifications.js   # Notification service
│   │   ├── theme.js           # Theme management
│   │   ├── responsive.js      # Responsive utilities
│   │   └── avatars.js         # Avatar utilities
│   ├── assets/                 # Images, icons, fonts
│   ├── App.js                  # Root component
│   ├── index.js                # Entry point
│   ├── package.json
│   ├── app.json                # Expo configuration
│   └── babel.config.js
├── firebase.json                # Firebase configuration
├── firestore.rules             # Firestore security rules
├── FEATURE_ROADMAP.md          # Feature roadmap
└── README.md                    # This file
```

---

## 🗄️ Cấu trúc dữ liệu Firestore

### Collection: `users`

```javascript
{
  email: string,
  displayName?: string,
  role: "admin" | "employee",
  employeeId: string,
  companyName?: string,
  createdAt: Timestamp,
  adminProtectionCode?: string,  // Chỉ có cho admin
  avatarUrl?: string
}
```

### Collection: `shifts`

```javascript
{
  title: string,
  location: string,
  description?: string,
  date: Timestamp,
  startTime: Timestamp,
  endTime: Timestamp,
  assignedUserId: string,       // ID của nhân viên được gán
  status: "Đã lên lịch" | "Đang diễn ra" | "Hoàn thành" | "Đã hủy",
  createdAt: Timestamp,
  updatedAt?: Timestamp
}
```

### Collection: `notifications`

```javascript
{
  userId: string,
  type: "shift_assigned" | "shift_updated" | "message" | "system" | "leave_approved" | "shift_reminder",
  title: string,
  message: string,
  read: boolean,
  important: boolean,
  actionType?: "confirm_shift" | "reply" | null,
  actionData?: object | null,
  createdAt: Timestamp
}
```

### Collection: `shiftSwapRequests`

```javascript
{
  shiftId: string,
  requesterId: string,
  targetUserId?: string,        // Người muốn nhận ca (optional)
  reason?: string,
  status: "pending" | "approved" | "rejected",
  createdAt: Timestamp,
  reviewedAt?: Timestamp,
  reviewedBy?: string
}
```

---

## 🎯 Hướng dẫn sử dụng

### Đăng ký tài khoản Admin

1. Mở ứng dụng và chọn **Đăng ký**
2. Nhập email và mật khẩu
3. Chọn role **Admin** (user đầu tiên không cần mã khóa)
4. Hoàn tất đăng ký và setup công ty

### Đăng ký tài khoản Employee

1. Mở ứng dụng và chọn **Đăng ký**
2. Nhập email và mật khẩu
3. Chọn role **Employee**
4. Hoàn tất đăng ký

### Tạo ca làm việc (Admin)

1. Đăng nhập với tài khoản Admin
2. Chuyển đến tab **Lịch** hoặc **Tổng quan**
3. Nhấn nút **+** để tạo ca mới
4. Điền thông tin: tiêu đề, địa điểm, ngày, giờ, mô tả
5. Chọn nhân viên được gán ca
6. Nhấn **Lưu**

### Xem ca làm việc

1. Mở tab **Lịch** để xem calendar view
2. Hoặc mở tab **Tổng quan** để xem ca tiếp theo
3. Nhấn vào ca để xem chi tiết

### Đổi ca (Employee)

1. Mở tab **Tổng quan** → **Đổi ca**
2. Chọn ca muốn đổi
3. Nhập lý do và gửi yêu cầu
4. Admin sẽ duyệt/từ chối yêu cầu

### Xem thông báo

1. Mở tab **Thông báo**
2. Chọn tab: **Tất cả**, **Chưa đọc**, hoặc **Quan trọng**
3. Nhấn vào thông báo để xem chi tiết
4. Sử dụng action buttons nếu có

---

## 🏗️ Build và Deploy

### Build với EAS (Expo Application Services)

#### 1. Cài đặt EAS CLI

```bash
npm install -g eas-cli
eas login
```

#### 2. Cấu hình EAS

File `eas.json` đã được cấu hình sẵn. Bạn có thể chỉnh sửa nếu cần.

#### 3. Build APK/AAB cho Android

```bash
# Preview build (APK)
npm run build:apk:preview

# Production build (AAB)
npm run build:apk:production
```

#### 4. Build IPA cho iOS

```bash
eas build --platform ios --profile production
```

### Build local (Development)

```bash
# Android
npx expo run:android

# iOS
npx expo run:ios
```

---

## 🧪 Testing

### Chạy tests (nếu có)

```bash
npm test
```

### Manual Testing Checklist

- [ ] Đăng nhập/Đăng ký
- [ ] Tạo/Xóa ca làm việc
- [ ] Gán nhân viên cho ca
- [ ] Xem calendar
- [ ] Gửi yêu cầu đổi ca
- [ ] Duyệt yêu cầu đổi ca
- [ ] Xem thông báo
- [ ] Dark mode toggle
- [ ] Profile management

---

## 🔒 Security

### Firestore Security Rules

File `firestore.rules` đã được cấu hình với các quy tắc bảo mật:

- Users chỉ có thể đọc/ghi dữ liệu của chính họ
- Admin có quyền đọc/ghi tất cả dữ liệu
- Shifts chỉ có thể được tạo/sửa bởi Admin hoặc owner
- Notifications chỉ có thể đọc bởi user sở hữu

### Best Practices

- ✅ Sử dụng Firebase Authentication
- ✅ Validate dữ liệu ở client và server
- ✅ Firestore security rules
- ✅ Không lưu thông tin nhạy cảm trong code
- ✅ Sử dụng environment variables cho config

---

## 📊 Performance

### Optimization Tips

- Sử dụng Firestore indexes cho queries phức tạp
- Implement pagination cho danh sách dài
- Cache dữ liệu với AsyncStorage khi cần
- Lazy load components
- Optimize images với Expo Image

---

## 🤝 Contributing

Chúng tôi hoan nghênh mọi đóng góp! Vui lòng:

1. Fork repository
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Mở Pull Request

### Code Style

- Sử dụng ESLint configuration
- Follow React Native best practices
- Comment code phức tạp
- Viết commit messages rõ ràng

---

## 📝 Roadmap

Xem chi tiết trong [FEATURE_ROADMAP.md](./FEATURE_ROADMAP.md)

### Phase 1: Foundation ✅
- [x] Authentication & Authorization
- [x] Basic Shift Management
- [x] Dark Mode
- [x] Company Setup

### Phase 2: Core Features ✅
- [x] Employee Assignment
- [x] Calendar View
- [x] Shift Swap
- [x] Notifications System

### Phase 3: Advanced Features 🔄
- [ ] Check-in/Check-out
- [ ] GPS Geo-fencing
- [ ] Push Notifications
- [ ] Statistics & Reports

### Phase 4: Enterprise Features 📅
- [ ] Multi-tenant Support
- [ ] Join Code System
- [ ] Shift Marketplace
- [ ] Real-time Dashboard

---

## 🐛 Troubleshooting

### Lỗi thường gặp

#### Firebase không kết nối được

```bash
# Kiểm tra Firebase config
# Đảm bảo đã deploy Firestore rules
firebase deploy --only firestore:rules
```

#### Expo không chạy được

```bash
# Clear cache
npx expo start -c

# Hoặc
rm -rf node_modules
npm install
```

#### Build errors

```bash
# Clear build cache
eas build:configure

# Rebuild
eas build --platform android --clear-cache
```

---

## 📄 License

Dự án này được phân phối dưới giấy phép **MIT**. Xem file [LICENSE](LICENSE) để biết thêm chi tiết.

---

## 👥 Authors & Contributors

- **Đặng Hồ Đức Huy** - *Initial work* - [GitHub](https://github.com/huyStar003)

Xem danh sách đầy đủ contributors [here](https://github.com/huyStar003/ShilfFlow/contributors).

---

## 🙏 Acknowledgments

- [React Native](https://reactnative.dev/) team
- [Expo](https://expo.dev/) team
- [Firebase](https://firebase.google.com/) team
- Tất cả contributors và users

---

## 📞 Support

Nếu bạn gặp vấn đề hoặc có câu hỏi:

- 📧 Email: hoduckhuy@gmail.com
- 💬 Issues: [GitHub Issues](https://github.com/huyStar003/ShilfFlow/issues)
- 📖 Documentation: [Wiki](https://github.com/huyStar003/ShilfFlow/wiki)

---

<div align="center">

**Made with ❤️ by ShiftFlow Team**

⭐ Star this repo nếu bạn thấy hữu ích!

</div>
