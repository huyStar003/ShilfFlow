import { useState } from 'react';

export const useProfileData = () => {
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [savingName, setSavingName] = useState(false);

  return {
    showAboutModal,
    setShowAboutModal,
    showEditNameModal,
    setShowEditNameModal,
    displayName,
    setDisplayName,
    savingName,
    setSavingName,
  };
};

