"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { AuthService, UserPreferences } from "@/config/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useToast } from "@/shared/hooks/useToast";

interface PreferencesContextType {
    preferences: UserPreferences;
    isLoading: boolean;
    updatePreferences: (data: Partial<UserPreferences>) => Promise<void>;
}

const defaultPreferences: UserPreferences = {
    email_notifications: false,
    auto_flashcards: false,
};

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export const PreferencesProvider = ({ children }: { children: ReactNode }) => {
    const { isAuthenticated } = useAuth();
    const [preferences, setPreferences] = useState<UserPreferences>(defaultPreferences);
    const [isLoading, setIsLoading] = useState(true);
    const { showToast } = useToast();

    useEffect(() => {
        let isMounted = true;

        const load = async () => {
            if (!isAuthenticated) {
                if (isMounted) setIsLoading(false);
                return;
            }

            try {
                const data = await AuthService.getPreferences();
                if (isMounted) setPreferences(data);
            } catch (err) {
                console.error("Failed to load preferences:", err);
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        load();

        return () => {
            isMounted = false;
        };
    }, [isAuthenticated]);

    const updatePreferences = async (data: Partial<UserPreferences>) => {
        try {
            setPreferences((prev) => ({ ...prev, ...data }));
            const newPrefs = await AuthService.updatePreferences(data);
            setPreferences(newPrefs);
        } catch (error) {
            console.error("Failed to update preferences:", error);
            showToast("Não foi possível salvar as preferências.", "error");
        }
    };

    return (
        <PreferencesContext.Provider value={{ preferences, isLoading, updatePreferences }}>
            {children}
        </PreferencesContext.Provider>
    );
};

export const useUserPreferences = () => {
    const context = useContext(PreferencesContext);
    if (context === undefined) {
        throw new Error("useUserPreferences must be used within a PreferencesProvider");
    }
    return context;
};
