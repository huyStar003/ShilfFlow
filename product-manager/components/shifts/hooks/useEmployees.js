import { useState, useEffect } from 'react';
import { db, auth } from '../../../utils/firebaseConfig';
import { collection, query, getDocs, orderBy, doc, getDoc } from 'firebase/firestore';
import { getUserRole } from '../../../utils/auth';

export const useEmployees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    loadEmployees();
  }, []);

  const loadEmployees = async () => {
    try {
      const currentUserId = auth.currentUser?.uid;
      if (!currentUserId) {
        setLoading(false);
        return;
      }

      // Kiểm tra role của user hiện tại
      const role = await getUserRole();
      const userIsAdmin = role === 'admin';
      setIsAdmin(userIsAdmin);

      if (userIsAdmin) {
        // Admin: Lấy tất cả users (cả admin và employee)
        const usersRef = collection(db, 'users');
        const q = query(usersRef, orderBy('email', 'asc'));
        const querySnapshot = await getDocs(q);
        
        const employeesList = [];
        querySnapshot.forEach((doc) => {
          const userData = doc.data();
          employeesList.push({
            id: doc.id,
            email: userData.email,
            displayName: userData.displayName || userData.email?.split('@')[0] || 'User',
            role: userData.role || 'employee',
            employeeId: userData.employeeId,
            companyName: userData.companyName,
          });
        });
        
        setEmployees(employeesList);
      } else {
        // Employee: Chỉ thấy chính mình
        const currentUser = auth.currentUser;
        if (currentUser) {
          // Lấy thông tin đầy đủ từ Firestore
          try {
            const userDocRef = doc(db, 'users', currentUserId);
            const userDocSnap = await getDoc(userDocRef);
            
            if (userDocSnap.exists()) {
              const userData = userDocSnap.data();
              setEmployees([{
                id: currentUserId,
                email: currentUser.email,
                displayName: userData.displayName || currentUser.email?.split('@')[0] || 'User',
                role: userData.role || 'employee',
                employeeId: userData.employeeId,
              }]);
            } else {
              setEmployees([{
                id: currentUserId,
                email: currentUser.email,
                displayName: currentUser.email?.split('@')[0] || 'User',
                role: 'employee',
              }]);
            }
          } catch (error) {
            console.error('Error loading current user:', error);
            setEmployees([{
              id: currentUserId,
              email: currentUser.email,
              displayName: currentUser.email?.split('@')[0] || 'User',
              role: 'employee',
            }]);
          }
        }
      }
    } catch (error) {
      console.error('Error loading employees:', error);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  return { employees, loading, isAdmin, refreshEmployees: loadEmployees };
};

