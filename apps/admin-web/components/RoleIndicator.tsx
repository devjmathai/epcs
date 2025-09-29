import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { getMyProfile } from '../services/profileService';

const RoleIndicator: React.FC = () => {
  const [email, setEmail] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      const em = data.user?.email ?? null;
      setEmail(em);
      // Prefer JWT app_metadata role, else profile, else local saved role
      const jwtRole = (data.user?.app_metadata as any)?.app_role as string | undefined;
      if (jwtRole) {
        setRole(jwtRole);
        return;
      }
      try {
        const prof = await getMyProfile();
        if (prof?.role) {
          setRole(prof.role);
          return;
        }
      } catch {}
      const saved = localStorage.getItem('preferredRole');
      if (saved) setRole(saved);
    })();
  }, []);

  if (!email && !role) return null;

  return (
    <div className="flex items-center gap-2 text-sm">
      {role && (
        <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          Role: {role}
        </span>
      )}
      {email && <span className="text-gray-600 dark:text-gray-300">{email}</span>}
    </div>
  );
};

export default RoleIndicator;

