// src/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('mindpulse_token');
    const saved = localStorage.getItem('mindpulse_user');
    if (token && saved) {
      setUser(JSON.parse(saved));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const data = await api.login({ email, password });
    localStorage.setItem('mindpulse_token', data.access_token);
    const userObj = { username: data.username, is_anonymous: data.is_anonymous };
    localStorage.setItem('mindpulse_user', JSON.stringify(userObj));
    setUser(userObj);
    return data;
  };

  const register = async (username, email, password) => {
    const data = await api.register({ username, email, password });
    localStorage.setItem('mindpulse_token', data.access_token);
    const userObj = { username: data.username, is_anonymous: data.is_anonymous };
    localStorage.setItem('mindpulse_user', JSON.stringify(userObj));
    setUser(userObj);
    return data;
  };

  const loginAnonymous = async () => {
    const data = await api.anonymous();
    localStorage.setItem('mindpulse_token', data.access_token);
    const userObj = { username: data.username, is_anonymous: true };
    localStorage.setItem('mindpulse_user', JSON.stringify(userObj));
    setUser(userObj);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('mindpulse_token');
    localStorage.removeItem('mindpulse_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginAnonymous, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
