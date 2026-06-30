import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
    baseURL: `${API_URL}/api/v1`,
    headers: {
        "Content-Type": "application/json",
    },
});

// Add a request interceptor to include the JWT token
api.interceptors.request.use((config) => {
    if (typeof window !== "undefined") {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

export interface UserPreferences {
    email_notifications: boolean;
    auto_flashcards: boolean;
}

export interface User {
    id: number;
    email: string;
    first_name?: string;
    last_name?: string;
    full_name?: string;
    role: string;
    xp: number;
    level: number;
    created_at: string;
    is_active: boolean;
    preferences: UserPreferences;
}

export interface Video {
    id: string;
    title: string;
    duration: number;
    summary: string;
    status: string;
    progress: number;
    processing_stage?: string;
    processing_message?: string;
    created_at: string;
    deleted_at?: string | null;
    days_remaining?: number;
    user_id?: number;
}

export interface VideoProgress {
    entity_id: string;
    status: string;
    stage: string;
    progress: number;
    message: string;
}

export interface Flashcard {
    id: number;
    video_id: string;
    question: string;
    answer: string;
    viewed: boolean;
    created_at: string;
}

export interface FlashcardListResponse {
    video_id: string;
    count: number;
    flashcards: Flashcard[];
}

export interface ProcessingStatus {
    entity_id: string;
    status: "not_started" | "generating" | "completed" | "failed";
    progress: number;
    stage: string;
    message: string;
}

export interface StudyGenerationStatus {
    entity_id: string;
    status: "not_started" | "generating" | "completed" | "failed";
    flashcards_status: "pending" | "generating" | "completed" | "failed";
    quiz_status: "pending" | "generating" | "completed" | "failed";
    error_message?: string;
}

export interface QuizQuestion {
    id: number;
    video_id: string;
    statement_text: string;
    created_at: string;
}

export interface QuizAttemptResponse {
    attempt_id: number;
    video_id: string;
    count: number;
    questions: QuizQuestion[];
}

export interface QuizAnswerItem {
    question_id: number;
    user_answer: boolean;
}

export interface QuizAnswerDetail {
    question_id: number;
    statement_text: string;
    correct_answer: boolean;
    user_answer: boolean;
    is_correct: boolean;
    explanation: string;
}

export interface QuizSubmitResponse {
    attempt_id: number;
    score_percentage: number;
    correct_count: number;
    incorrect_count: number;
    result: "excellent" | "approved" | "failed";
    details: QuizAnswerDetail[];
}

export interface StudyItem {
    video_id: string;
    title: string;
    duration: number;
    video_created_at: string;
    flashcards_created_at?: string | null;
    flashcard_count: number;
    viewed_cards: number;
    pending_cards: number;
    completed: boolean;
    quiz_count: number;
    quiz_available: boolean;
    quiz_last_score?: number;
    quiz_best_score?: number;
    quiz_attempts_count: number;
}

export interface ActivityPoint {
    date: string;
    count: number;
}

export interface UserStats {
    total_videos: number;
    total_duration: number;
    total_time_saved: number;
    activity: ActivityPoint[];
    current_week_total: number;
    previous_week_total: number;
    week_growth_pct: number;
    weekly_goal: number;
    weekly_progress_pct: number;
    xp: number;
    level: number;
    xp_to_next: number;
}

export interface ActiveSession {
    session_id: string;
    created_at: string;
    last_seen_at: string;
    expires_at: string;
    ip_address: string;
    user_agent: string;
    is_current: boolean;
}

export interface RetentionPolicy {
    trash_retention_days: number;
    description: string;
}

export const AuthService = {
    login: async (email: string, password: string) => {
        const response = await api.post<{ access_token: string; token_type: string }>("/auth/login", { email, password });
        if (response.data.access_token) {
            localStorage.setItem("token", response.data.access_token);
        }
        return response.data;
    },

    register: async (email: string, fullName: string, password: string) => {
        const parts = fullName.trim().split(/\s+/);
        const firstName = parts[0] || "";
        const lastName = parts.slice(1).join(" ");
        const response = await api.post<User>("/auth/register", {
            email,
            first_name: firstName,
            last_name: lastName,
            full_name: fullName,
            password,
        });
        return response.data;
    },

    logout: async () => {
        try {
            await api.post("/auth/logout");
        } finally {
            localStorage.removeItem("token");
        }
    },

    me: async () => {
        const response = await api.get<User>("/auth/me");
        return response.data;
    },

    changePassword: async (currentPassword: string, newPassword: string) => {
        const response = await api.post("/auth/change-password", {
            current_password: currentPassword,
            new_password: newPassword,
        });
        return response.data;
    },

    getPreferences: async () => {
        const response = await api.get<UserPreferences>("/auth/me/preferences");
        return response.data;
    },

    updatePreferences: async (data: Partial<UserPreferences>) => {
        const response = await api.patch<UserPreferences>("/auth/me/preferences", data);
        return response.data;
    },

    listSessions: async () => {
        const response = await api.get<{ sessions: ActiveSession[]; count: number }>("/auth/sessions");
        return response.data;
    },

    revokeSession: async (sessionId: string) => {
        const response = await api.delete(`/auth/sessions/${sessionId}`);
        return response.data;
    },

    logoutAllDevices: async (includeCurrent = false) => {
        const response = await api.post("/auth/logout-all", { include_current: includeCurrent });
        return response.data;
    },

    exportData: async () => {
        const response = await api.get<Blob>("/users/data-export", { responseType: "blob" });
        return response.data;
    },

    downloadSummariesZip: async () => {
        const response = await api.get<Blob>("/users/summaries-zip", { responseType: "blob" });
        return response.data;
    },

    getRetentionPolicy: async () => {
        const response = await api.get<RetentionPolicy>("/users/retention-policy");
        return response.data;
    },

    deleteAccount: async (password: string, confirmText: string) => {
        const response = await api.delete("/users/me", {
            data: {
                password,
                confirm_text: confirmText,
            },
        });
        return response.data;
    }
};

export const VideoService = {
    summarize: async (url: string) => {
        const response = await api.post<Video>("/videos/summarize", { url });
        return response.data;
    },

    list: async (page: number = 1, pageSize: number = 20) => {
        const response = await api.get<{ videos: Video[], count: number }>("/videos", {
            params: { page, page_size: pageSize },
        });
        return response.data;
    },

    get: async (id: string) => {
        const response = await api.get<Video>(`/videos/${id}`);
        return response.data;
    },

    progress: async (id: string) => {
        const response = await api.get<VideoProgress>(`/videos/${id}/progress`);
        return response.data;
    },

    status: async (id: string) => {
        const response = await api.get<VideoProgress>(`/videos/${id}/status`);
        return response.data;
    },

    generateFlashcards: async (id: string) => {
        const response = await api.post<ProcessingStatus>(`/videos/${id}/flashcards`);
        const data = response.data as Partial<ProcessingStatus>;
        if (!data) {
            throw new Error("Invalid flashcards response");
        }
        return {
            entity_id: data.entity_id ?? id,
            status: data.status ?? "not_started",
            progress: typeof data.progress === "number" ? data.progress : 0,
            stage: data.stage ?? "not_started",
            message: data.message ?? "",
        };
    },

    generateStudy: async (id: string) => {
        const response = await api.post<StudyGenerationStatus>(`/videos/${id}/generate-study`);
        return response.data;
    },

    getStudyStatus: async (id: string) => {
        const response = await api.get<StudyGenerationStatus>(`/videos/${id}/study/status`);
        return response.data;
    },

    startQuizAttempt: async (id: string) => {
        const response = await api.post<QuizAttemptResponse>(`/videos/${id}/quiz/attempt`);
        return response.data;
    },

    submitQuizAttempt: async (videoId: string, attemptId: number, answers: QuizAnswerItem[]) => {
        const response = await api.post<QuizSubmitResponse>(`/videos/${videoId}/quiz/attempt/${attemptId}/submit`, {
            answers,
        });
        return response.data;
    },

    getFlashcardStatus: async (id: string) => {
        const response = await api.get<ProcessingStatus>(`/videos/${id}/flashcards/status`);
        return response.data;
    },

    getFlashcards: async (id: string) => {
        const response = await api.get<FlashcardListResponse>(`/videos/${id}/flashcards`);
        const data = response.data as Partial<FlashcardListResponse>;
        if (!data || !Array.isArray(data.flashcards)) {
            throw new Error("Invalid flashcards response: 'flashcards' is missing");
        }
        return {
            video_id: data.video_id ?? id,
            count: typeof data.count === "number" ? data.count : data.flashcards.length,
            flashcards: data.flashcards,
        };
    },

    markFlashcardViewed: async (videoId: string, flashcardId: number) => {
        const response = await api.post<Flashcard>(`/videos/${videoId}/flashcards/${flashcardId}/viewed`);
        return response.data;
    },

    restartFlashcardSession: async (videoId: string) => {
        const response = await api.post<FlashcardListResponse>(`/videos/${videoId}/flashcards/restart-session`);
        const data = response.data as Partial<FlashcardListResponse>;
        if (!data || !Array.isArray(data.flashcards)) {
            throw new Error("Invalid flashcards response: 'flashcards' is missing");
        }
        return {
            video_id: data.video_id ?? videoId,
            count: typeof data.count === "number" ? data.count : data.flashcards.length,
            flashcards: data.flashcards,
        };
    },

    listStudies: async (page: number = 1, pageSize: number = 20) => {
        const response = await api.get<{ studies: StudyItem[]; count: number }>("/studies", {
            params: { page, page_size: pageSize },
        });
        return response.data;
    },

    downloadPdf: async (id: string) => {
        const response = await api.get<Blob>(`/videos/${id}/pdf`, { responseType: "blob" });
        return response.data;
    },

    shareByEmail: async (id: string, email: string) => {
        const response = await api.post(`/videos/${id}/share`, { email });
        return response.data;
    },

    delete: async (id: string) => {
        const response = await api.delete(`/videos/${id}`);
        return response.data;
    },

    trash: async () => {
        const response = await api.get<{ videos: Video[], count: number }>("/videos/trash");
        return response.data;
    },

    deletePermanently: async (id: string) => {
        const response = await api.delete(`/videos/${id}/permanent`);
        return response.data;
    },

    restore: async (id: string) => {
        const response = await api.post<Video>(`/videos/${id}/restore`);
        return response.data;
    },

    stats: async () => {
        const response = await api.get<UserStats>("/users/stats");
        return response.data;
    }
};
