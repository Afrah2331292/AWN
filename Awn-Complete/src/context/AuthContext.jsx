import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, configured } from '../firebase';
import { getProfile, saveProfile } from '../services/db';

const Ctx = createContext(null);

export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(configured);

  const refresh = async (u = user) => {
    setProfile(u ? await getProfile(u.uid) : null);
  };

  useEffect(() => {
    if (!configured) return;

    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      try {
        setProfile(u ? await getProfile(u.uid) : null);
      } finally {
        setLoading(false);
      }
    });
  }, []);

  const login = (email, pw) => signInWithEmailAndPassword(auth, email, pw);

  const register = async (name, email, pw, role) => {
    const credential = await createUserWithEmailAndPassword(auth, email, pw);

    await saveProfile(credential.user.uid, {
      name,
      role,
      profileComplete: false,
      ...(role === 'mentor' ? { capacity: 0, remaining: 0 } : {}),
    });

    setUser(credential.user);
    await refresh(credential.user);
  };

  const logout = () => signOut(auth);

  return (
      <Ctx.Provider value={{ user, profile, loading, login, register, logout, refresh }}>
        {children}
      </Ctx.Provider>
  );
}