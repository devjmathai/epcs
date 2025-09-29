import React from 'react';
import { Outlet } from 'react-router-dom';

const ParticipantLayout: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    return <Outlet context={{ onLogout }} />;
};

export default ParticipantLayout;

