import { db } from './firebaseConfig';
import { collection, addDoc, Timestamp, query, where, getDocs } from 'firebase/firestore';

/**
 * Tạo thông báo mới
 * @param {string} userId - ID của người dùng nhận thông báo
 * @param {string} type - Loại thông báo (shift_assigned, shift_updated, message, system, leave_approved, shift_reminder)
 * @param {string} title - Tiêu đề thông báo
 * @param {string} message - Nội dung thông báo
 * @param {object} options - Các tùy chọn bổ sung
 * @returns {Promise<string>} - ID của thông báo đã tạo
 */
export const createNotification = async (userId, type, title, message, options = {}) => {
  try {
    const notificationData = {
      userId,
      type,
      title,
      message,
      read: false,
      important: options.important || false,
      actionType: options.actionType || null, // 'confirm_shift', 'reply', etc.
      actionData: options.actionData || null,
      createdAt: Timestamp.now(),
      ...options,
    };

    const docRef = await addDoc(collection(db, 'notifications'), notificationData);
    return docRef.id;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

/**
 * Tạo thông báo khi ca làm việc mới được gán
 */
export const notifyShiftAssigned = async (userId, shiftData) => {
  return createNotification(
    userId,
    'shift_assigned',
    'Ca làm việc mới',
    `Quản lý đã thêm bạn vào ${shiftData.title} (${shiftData.startTime} - ${shiftData.endTime}) ngày mai.`,
    {
      important: true,
      actionType: 'confirm_shift',
      actionData: { shiftId: shiftData.id },
    }
  );
};

/**
 * Tạo thông báo khi ca làm việc được cập nhật
 */
export const notifyShiftUpdated = async (userId, shiftData) => {
  return createNotification(
    userId,
    'shift_updated',
    'Cập nhật lịch trình',
    `Ca ${shiftData.title} đã thay đổi giờ kết thúc thành ${shiftData.endTime}.`,
    {
      important: false,
      actionData: { shiftId: shiftData.id },
    }
  );
};

/**
 * Tạo thông báo tin nhắn từ quản lý
 */
export const notifyMessageFromManager = async (userId, message) => {
  return createNotification(
    userId,
    'message',
    'Tin nhắn từ Quản lý',
    message,
    {
      important: true,
      actionType: 'reply',
    }
  );
};

/**
 * Tạo thông báo hệ thống
 */
export const notifySystem = async (userId, title, message) => {
  return createNotification(userId, 'system', title, message, {
    important: false,
  });
};

/**
 * Tạo thông báo khi đơn xin nghỉ được duyệt
 */
export const notifyLeaveApproved = async (userId, leaveData) => {
  return createNotification(
    userId,
    'leave_approved',
    'Yêu cầu nghỉ phép được duyệt',
    `Đơn xin nghỉ ngày ${leaveData.date} của bạn đã được quản lý chấp thuận.`,
    {
      important: true,
      actionData: { leaveId: leaveData.id },
    }
  );
};

/**
 * Tạo thông báo nhắc nhở ca làm việc
 */
export const notifyShiftReminder = async (userId, shiftData) => {
  return createNotification(
    userId,
    'shift_reminder',
    'Nhắc nhở ca làm việc',
    `Bạn có ca làm việc vào ngày mai (${shiftData.date}) lúc ${shiftData.startTime} tại ${shiftData.location}.`,
    {
      important: true,
      actionData: { shiftId: shiftData.id },
    }
  );
};

/**
 * Lấy số lượng thông báo chưa đọc
 */
export const getUnreadNotificationCount = async (userId) => {
  try {
    const notificationsRef = collection(db, 'notifications');
    const q = query(
      notificationsRef,
      where('userId', '==', userId),
      where('read', '==', false)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error('Error getting unread notification count:', error);
    return 0;
  }
};

