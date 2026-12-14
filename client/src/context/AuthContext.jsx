import { createContext, useState, useEffect } from 'react';
import { CampusAPI } from '../services/api';

// Create Context for sharing user authentication state across all pages
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => CampusAPI.getSavedUser());
  const [token, setToken] = useState(() => CampusAPI.getToken());

  // Verify saved JWT token when the app loads
  useEffect(() => {
    if (!token) return;

    CampusAPI.getProfile()
      .then((res) => {
        if (res?.data?.user) {
          CampusAPI.setSession(token, res.data.user);
          setUser(res.data.user);
        }
      })
      .catch(() => {
        CampusAPI.clearSession();
        setToken(null);
        setUser(null);
      });
  }, [token]);

  async function login(email, password) {
    const res = await CampusAPI.login(email, password);
    if (res?.token) {
      setToken(res.token);
      setUser(res.data?.user || null);
    }
    return res;
  }

  async function signup(userData) {
    const res = await CampusAPI.signup(userData);
    if (res?.token) {
      setToken(res.token);
      setUser(res.data?.user || null);
    }
    return res;
  }

  function logout() {
    CampusAPI.clearSession();
    setToken(null);
    setUser(null);
  }

  function updateLocalUser(updatedUser) {
    CampusAPI.setSession(token, updatedUser);
    setUser(updatedUser);
  }

  const role = user?.role ? user.role.toLowerCase() : 'guest';
  const isLoggedIn = Boolean(token && user);
  const isAdmin = role === 'admin';
  const isFaculty = role === 'faculty';
  const canManage = isAdmin || isFaculty;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoggedIn,
        isAdmin,
        isFaculty,
        canManage,
        login,
        signup,
        logout,
        updateLocalUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
