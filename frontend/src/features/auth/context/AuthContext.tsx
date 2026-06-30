"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { AuthService, User } from "@/config/api";
import { useRouter } from "next/navigation";

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    register: (email: string, fullName: string, password: string) => Promise<void>;
    refreshUser: () => Promise<void>;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        async function loadUser() {
            const token = localStorage.getItem("token");
            if (token) {
                try {
                    const userData = await AuthService.me();
                    setUser(userData);
                } catch (error) {
                    console.error("Failed to load user:", error);
                    localStorage.removeItem("token");
                }
            }
            setLoading(false);
        }
        loadUser();
    }, []);

    const login = async (email: string, password: string) => {
        await AuthService.login(email, password);
        const userData = await AuthService.me();
        setUser(userData);
        router.push("/");
    };

    const register = async (email: string, fullName: string, password: string) => {
        await AuthService.register(email, fullName, password);
        await login(email, password);
    };

    const logout = async () => {
        await AuthService.logout();
        setUser(null);
        router.push("/");
    };

    const refreshUser = async () => {
        try {
            const userData = await AuthService.me();
            setUser(userData);
        } catch (error) {
            console.error("Failed to refresh user:", error);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                logout,
                register,
                refreshUser,
                isAuthenticated: !!user,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
