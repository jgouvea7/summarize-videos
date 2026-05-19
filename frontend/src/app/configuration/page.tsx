"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";
import {
    User,
    Info,
    LogOut,
    FileText,
    Shield,
    SlidersHorizontal,
    Settings,
    Database,
    Save,
    Lock,
    Smartphone,
    Bell,
    Sparkles,
    Download,
    Trash2,
    Loader2,
} from "lucide-react";
import { ActiveSession, AuthService } from "@/config/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useToast } from "@/shared/hooks/useToast";
import { cn } from "@/lib/utils";
import { AuthGuard } from "@/features/auth";
import { useUserPreferences } from "@/features/preferences/context/PreferencesContext";

type SettingsSection =
    | "perfil"
    | "seguranca"
    | "preferencias"
    | "aplicativo"
    | "dados";

function Toggle({
    enabled,
    onChange,
    disabled = false,
}: {
    enabled: boolean;
    onChange: (value: boolean) => void;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={() => !disabled && onChange(!enabled)}
            className={cn(
                "relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ease-out",
                enabled ? "bg-brand-900" : "bg-gray-300",
                disabled && "opacity-60 cursor-not-allowed"
            )}
        >
            <span
                className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ease-out",
                    enabled ? "translate-x-6" : "translate-x-1"
                )}
            />
        </button>
    );
}

export default function AccountPage() {
    const { user, logout } = useAuth();
    const router = useRouter();
    const { showToast } = useToast();
    const [activeSection, setActiveSection] = useState<SettingsSection>("perfil");

    const [profileEdits, setProfileEdits] = useState<Partial<{
        first_name: string;
        last_name: string;
        email: string;
        avatar: string;
    }>>({});
    const [editingField, setEditingField] = useState<string | null>(null);

    const [prefTheme, setPrefTheme] = useState<"claro" | "escuro" | "sistema">("sistema");
    const [prefLanguage, setPrefLanguage] = useState("pt-BR");
    const { preferences, updatePreferences } = useUserPreferences();

    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmNewPassword, setConfirmNewPassword] = useState("");

    const [isSessionsOpen, setIsSessionsOpen] = useState(false);
    const [sessions, setSessions] = useState<ActiveSession[]>([]);
    const [sessionsLoading, setSessionsLoading] = useState(false);
    const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);

    const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
    const [isExportingData, setIsExportingData] = useState(false);
    const [isDownloadingZip, setIsDownloadingZip] = useState(false);
    const [retentionDescription, setRetentionDescription] = useState("Itens removidos ficam na lixeira por até 30 dias.");
    const [retentionLoading, setRetentionLoading] = useState(false);

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deletePassword, setDeletePassword] = useState("");
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [isDeletingAccount, setIsDeletingAccount] = useState(false);

    const baseProfile = useMemo(
        () => ({
            first_name: user?.first_name || user?.full_name?.split(" ")[0] || "",
            last_name: user?.last_name || user?.full_name?.split(" ").slice(1).join(" ") || "",
            email: user?.email || "",
            avatar: "",
        }),
        [user]
    );

    const profileDraft = useMemo(
        () => ({
            ...baseProfile,
            ...profileEdits,
        }),
        [baseProfile, profileEdits]
    );

    const menuItems: Array<{ id: SettingsSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
        { id: "perfil", label: "Perfil", icon: User },
        { id: "seguranca", label: "Segurança", icon: Shield },
        { id: "preferencias", label: "Preferências", icon: SlidersHorizontal },
        { id: "aplicativo", label: "Aplicativo", icon: Settings },
        { id: "dados", label: "Dados & Privacidade", icon: Database },
    ];

    const fullName = useMemo(() => {
        const direct = [profileDraft.first_name, profileDraft.last_name].filter(Boolean).join(" ").trim();
        return direct || user?.full_name || "Usuário";
    }, [profileDraft.first_name, profileDraft.last_name, user?.full_name]);

    const initials = fullName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");

    const profileDirty =
        profileDraft.first_name !== baseProfile.first_name ||
        profileDraft.last_name !== baseProfile.last_name ||
        profileDraft.email !== baseProfile.email ||
        profileDraft.avatar !== baseProfile.avatar;

    const isEmailValid = /^\S+@\S+\.\S+$/.test(profileDraft.email);
    const isNameValid = profileDraft.first_name.trim().length > 1 && profileDraft.last_name.trim().length > 1;

    const currentPlan = user?.tier && user.tier >= 2 ? "Pro" : "Free";

    const saveProfile = () => {
        setEditingField(null);
        setProfileEdits({});
    };

    const downloadBlob = (blob: Blob, filename: string) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    };

    const refreshSessions = async () => {
        setSessionsLoading(true);
        try {
            const response = await AuthService.listSessions();
            setSessions(response.sessions);
        } catch (error) {
            console.error("Failed to load sessions:", error);
            showToast("Nao foi possivel carregar as sessoes ativas.", "error");
        } finally {
            setSessionsLoading(false);
        }
    };

    const handleChangePassword = async () => {
        if (isChangingPassword) return;
        if (newPassword !== confirmNewPassword) {
            showToast("A nova senha e a confirmacao devem ser iguais.", "error");
            return;
        }
        setIsChangingPassword(true);
        try {
            await AuthService.changePassword(currentPassword, newPassword);
            showToast("Senha alterada com sucesso.", "success");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmNewPassword("");
        } catch (error) {
            console.error("Failed to change password:", error);
            showToast("Nao foi possivel alterar a senha.", "error");
        } finally {
            setIsChangingPassword(false);
        }
    };

    const handleOpenSessions = async () => {
        setIsSessionsOpen(true);
        await refreshSessions();
    };

    const handleRevokeSession = async (sessionId: string) => {
        if (revokingSessionId) return;
        setRevokingSessionId(sessionId);
        try {
            await AuthService.revokeSession(sessionId);
            showToast("Sessao encerrada.", "success");
            await refreshSessions();
        } catch (error) {
            console.error("Failed to revoke session:", error);
            showToast("Nao foi possivel encerrar a sessao.", "error");
        } finally {
            setRevokingSessionId(null);
        }
    };

    const handleLogoutAllDevices = async () => {
        if (isLoggingOutAll) return;
        setIsLoggingOutAll(true);
        try {
            await AuthService.logoutAllDevices(false);
            await logout();
        } catch (error) {
            console.error("Failed to logout all devices:", error);
            showToast("Nao foi possivel encerrar todas as sessoes.", "error");
        } finally {
            setIsLoggingOutAll(false);
        }
    };

    const handleExportData = async () => {
        if (isExportingData) return;
        setIsExportingData(true);
        try {
            const blob = await AuthService.exportData();
            downloadBlob(blob, "meus-dados.json");
            showToast("Exportacao concluida.", "success");
        } catch (error) {
            console.error("Failed to export data:", error);
            showToast("Nao foi possivel exportar seus dados.", "error");
        } finally {
            setIsExportingData(false);
        }
    };

    const handleDownloadZip = async () => {
        if (isDownloadingZip) return;
        setIsDownloadingZip(true);
        try {
            const blob = await AuthService.downloadSummariesZip();
            downloadBlob(blob, "resumos.zip");
            showToast("ZIP gerado com sucesso.", "success");
        } catch (error) {
            console.error("Failed to download summaries zip:", error);
            showToast("Nao foi possivel gerar o ZIP.", "error");
        } finally {
            setIsDownloadingZip(false);
        }
    };

    const handleLoadRetention = async () => {
        if (retentionLoading) return;
        setRetentionLoading(true);
        try {
            const policy = await AuthService.getRetentionPolicy();
            setRetentionDescription(policy.description);
            showToast("Politica de retencao atualizada.", "info");
        } catch (error) {
            console.error("Failed to fetch retention policy:", error);
            showToast("Nao foi possivel carregar a politica de retencao.", "error");
        } finally {
            setRetentionLoading(false);
        }
    };

    const handleDeleteAccount = async () => {
        if (isDeletingAccount) return;
        setIsDeletingAccount(true);
        try {
            await AuthService.deleteAccount(deletePassword, deleteConfirmText);
            localStorage.removeItem("token");
            showToast("Conta excluida com sucesso.", "success");
            router.push("/");
            window.location.reload();
        } catch (error) {
            console.error("Failed to delete account:", error);
            showToast("Nao foi possivel excluir sua conta.", "error");
        } finally {
            setIsDeletingAccount(false);
        }
    };

    useEffect(() => {
        if (!isDeleteModalOpen) {
            setDeletePassword("");
            setDeleteConfirmText("");
        }
    }, [isDeleteModalOpen]);

    return (
        <AuthGuard>
            <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-5xl mx-auto px-3 py-3 space-y-3"
            >
                <header className="space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">Configurações</h1>
                    <p className="text-sm leading-[1.6] text-muted-foreground">Controle sua conta, segurança, preferências e dados em um único painel.</p>
                </header>

                <div className="flex flex-col lg:flex-row gap-4 items-start">
                    <aside className="w-full lg:w-64 shrink-0">
                        <div className="rounded-2xl border border-gray-200 bg-white p-2 shadow-sm">
                            {menuItems.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => setActiveSection(item.id)}
                                    className={cn(
                                        "w-full relative text-left flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ease-out",
                                        activeSection === item.id
                                            ? "text-white"
                                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                                    )}
                                >
                                    {activeSection === item.id && (
                                        <motion.div
                                            layoutId="settings-active-section"
                                            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                            className="absolute inset-0 rounded-xl bg-brand-900 shadow-md shadow-accent/30"
                                        />
                                    )}
                                    <item.icon className="size-4 relative z-10" />
                                    <span className="relative z-10">{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </aside>

                    <main className="flex-1 w-full min-w-0">
                        <AnimatePresence mode="wait">
                            {activeSection === "perfil" && (
                                <motion.section
                                    key="perfil"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-3"
                                >
                                    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                                        <div className="flex flex-col md:flex-row md:items-center gap-4 pb-4 border-b border-gray-100">
                                            <div className="size-16 rounded-2xl bg-brand-gradient text-[#f3f1ff] flex items-center justify-center font-black text-xl shadow-lg shadow-[#1c1a48]/20">
                                                {initials || "U"}
                                            </div>
                                            <div className="space-y-1 flex-1 min-w-0">
                                                <h2 className="text-xl font-bold text-gray-900 truncate">{fullName}</h2>
                                                <p className="text-sm text-gray-500 truncate">{profileDraft.email}</p>
                                                <div className="flex flex-wrap gap-2 pt-1">
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-indigo-50 text-indigo-600 border border-indigo-100">
                                                        {currentPlan}
                                                    </span>
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-50 text-amber-600 border border-amber-100">
                                                        Tier {user?.tier ?? 1}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="text-xs text-gray-500 space-y-1">
                                                <p><span className="font-semibold text-gray-700">Membro desde:</span> {user?.created_at ? format(new Date(user.created_at), "dd/MM/yyyy", { locale: ptBR }) : "-"}</p>
                                                <p><span className="font-semibold text-gray-700">Último login:</span> {format(new Date(), "dd/MM/yyyy HH:mm", { locale: ptBR })}</p>
                                            </div>
                                        </div>

                                        <p className="text-xs text-gray-500 mt-4 mb-4">
                                            Suas informações são usadas para personalizar sua experiência.
                                        </p>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {[
                                                { key: "first_name", label: "Nome", value: profileDraft.first_name, type: "text" },
                                                { key: "last_name", label: "Sobrenome", value: profileDraft.last_name, type: "text" },
                                                { key: "email", label: "E-mail", value: profileDraft.email, type: "email" },
                                                { key: "avatar", label: "Foto de perfil", value: profileDraft.avatar, type: "text", placeholder: "URL da imagem (opcional)" },
                                            ].map((field) => (
                                                <div key={field.key} className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">{field.label}</p>
                                                        <button
                                                            onClick={() => setEditingField((prev) => (prev === field.key ? null : field.key))}
                                                            className="text-[11px] font-semibold text-[#2f2a84] hover:underline"
                                                        >
                                                            {editingField === field.key ? "Fechar" : "Editar"}
                                                        </button>
                                                    </div>
                                                    {editingField === field.key ? (
                                                        <input
                                                            type={field.type}
                                                            value={field.value}
                                                            placeholder={"placeholder" in field ? field.placeholder : ""}
                                                            onChange={(e) =>
                                                                setProfileEdits((prev) => ({
                                                                    ...prev,
                                                                    [field.key]: e.target.value,
                                                                }))
                                                            }
                                                            className="w-full h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:border-[#2f2a84] transition-colors"
                                                        />
                                                    ) : (
                                                        <p className="text-sm font-medium text-gray-800 truncate">{field.value || "-"}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                                            <div className="text-xs">
                                                {!isNameValid && <p className="text-amber-600">Nome e sobrenome devem ter ao menos 2 caracteres.</p>}
                                                {!isEmailValid && <p className="text-red-600">Formato de e-mail inválido.</p>}
                                                {isNameValid && isEmailValid && profileDirty && (
                                                    <p className="text-emerald-600">Alterações prontas para salvar.</p>
                                                )}
                                            </div>
                                            {profileDirty && (
                                                <button
                                                    onClick={saveProfile}
                                                    disabled={!isNameValid || !isEmailValid}
                                                    className="h-10 px-4 rounded-lg bg-brand-gradient text-[#f3f1ff] text-xs font-black uppercase tracking-widest inline-flex items-center gap-2 disabled:opacity-60 shadow-md shadow-[#2f2a84]/10"
                                                >
                                                    <Save className="size-4" />
                                                    Salvar alterações
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="rounded-2xl border border-red-200 bg-red-50 p-3">
                                        <h3 className="text-sm font-bold text-red-700 mb-1">Sessão</h3>
                                        <p className="text-xs text-red-600 mb-3">Encerrar sessão no dispositivo atual.</p>
                                        <button
                                            onClick={logout}
                                            className="h-9 px-4 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-100 transition-colors text-xs font-bold uppercase tracking-widest inline-flex items-center gap-2"
                                        >
                                            <LogOut className="size-4" />
                                            Sair da conta
                                        </button>
                                    </div>
                                </motion.section>
                            )}

                            {activeSection === "seguranca" && (
                                <motion.section
                                    key="seguranca"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: -8 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-3"
                                >
                                    {/* ALTERAR SENHA */}
                                    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-4">
                                        <div className="flex items-start gap-3">
                                            <div className="size-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                                                <Lock className="size-4.5" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-bold text-gray-900">
                                                    Alterar senha
                                                </h3>
                                                <p className="text-sm text-gray-500">
                                                    Atualize suas credenciais para manter sua conta protegida.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                            <input
                                                type="password"
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                placeholder="Senha atual"
                                                className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm"
                                            />
                                            <input
                                                type="password"
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                placeholder="Nova senha"
                                                className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm"
                                            />
                                            <input
                                                type="password"
                                                value={confirmNewPassword}
                                                onChange={(e) => setConfirmNewPassword(e.target.value)}
                                                placeholder="Confirmar nova senha"
                                                className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm"
                                            />
                                        </div>

                                        <button
                                            onClick={handleChangePassword}
                                            disabled={
                                                isChangingPassword ||
                                                !currentPassword ||
                                                !newPassword ||
                                                !confirmNewPassword
                                            }
                                            className="w-full h-10 rounded-lg bg-brand-gradient text-[#f3f1ff] text-xs font-bold uppercase tracking-widest 
                                           inline-flex items-center justify-center gap-2 disabled:opacity-60 shadow-md shadow-[#2f2a84]/10"
                                        >
                                            {isChangingPassword && (
                                                <Loader2 className="size-4 animate-spin" />
                                            )}
                                            Atualizar senha
                                        </button>
                                    </div>

                                    {/* SESSÕES ATIVAS */}
                                    <button
                                        onClick={handleOpenSessions}
                                        className="w-full text-left rounded-xl border border-gray-200 bg-white p-4 shadow-sm 
                       flex items-start gap-3 hover:bg-gray-50 hover:shadow-md 
                       active:scale-[0.995] transition-all"
                                    >
                                        <div className="size-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                                            <Smartphone className="size-4.5" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-bold text-gray-900">
                                                Sessões ativas
                                            </h3>
                                            <p className="text-sm text-gray-500">
                                                Monitore dispositivos conectados e encerre sessões suspeitas.
                                            </p>
                                        </div>
                                    </button>

                                    {/* LOGOUT GERAL */}
                                    <button
                                        onClick={handleLogoutAllDevices}
                                        disabled={isLoggingOutAll}
                                        className="w-full text-left rounded-xl border border-gray-200 bg-white p-4 shadow-sm 
                       flex items-start gap-3 hover:bg-gray-50 hover:shadow-md 
                       active:scale-[0.995] transition-all disabled:opacity-60"
                                    >
                                        <div className="size-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                                            <LogOut className="size-4.5" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                                                Logout de todos os dispositivos
                                                {isLoggingOutAll && (
                                                    <Loader2 className="size-4 animate-spin" />
                                                )}
                                            </h3>
                                            <p className="text-sm text-gray-500">
                                                Revoga todas as sessões ativas imediatamente.
                                            </p>
                                        </div>
                                    </button>

                                    {/* 2FA */}
                                    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm flex items-start gap-3">
                                        <div className="size-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                                            <Shield className="size-4.5" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-sm font-bold text-gray-900">2FA</h3>
                                                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 border border-amber-100">
                                                    Em breve
                                                </span>
                                            </div>
                                            <p className="text-sm text-gray-500">
                                                Camada extra de segurança.
                                            </p>
                                        </div>
                                    </div>

                                    {/* MODAL SESSÕES */}
                                    <AnimatePresence>
                                        {isSessionsOpen && (
                                            <>
                                                <motion.div
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={{ opacity: 0 }}
                                                    className="fixed inset-0 bg-black/40 z-[100]"
                                                    onClick={() => setIsSessionsOpen(false)}
                                                />
                                                <motion.div
                                                    initial={{ opacity: 0, scale: 0.98, y: 16 }}
                                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                                    exit={{ opacity: 0, scale: 0.98, y: 16 }}
                                                    className="fixed left-1/2 top-1/2 z-[110] w-full max-w-2xl 
                                   -translate-x-1/2 -translate-y-1/2 p-4"
                                                >
                                                    <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3 shadow-xl">
                                                        <div className="flex items-center justify-between">
                                                            <h3 className="text-base font-bold text-gray-900">
                                                                Sessões ativas
                                                            </h3>
                                                            <button
                                                                onClick={() => setIsSessionsOpen(false)}
                                                                className="h-8 px-3 rounded-lg border border-gray-200 text-xs font-bold uppercase tracking-widest"
                                                            >
                                                                Fechar
                                                            </button>
                                                        </div>

                                                        {sessionsLoading ? (
                                                            <div className="py-10 flex items-center justify-center">
                                                                <Loader2 className="size-5 animate-spin text-gray-400" />
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-2 max-h-[360px] overflow-y-auto">
                                                                {sessions.length === 0 && (
                                                                    <p className="text-sm text-gray-500">
                                                                        Nenhuma sessão ativa encontrada.
                                                                    </p>
                                                                )}

                                                                {sessions.map((session) => (
                                                                    <div
                                                                        key={session.session_id}
                                                                        className="rounded-xl border border-gray-200 p-3"
                                                                    >
                                                                        <div className="flex items-center justify-between gap-3">
                                                                            <div className="min-w-0">
                                                                                <p className="text-sm font-semibold text-gray-900 truncate">
                                                                                    {session.user_agent ||
                                                                                        "Dispositivo desconhecido"}
                                                                                </p>
                                                                                <p className="text-xs text-gray-500">
                                                                                    IP: {session.ip_address || "-"} | Última atividade:{" "}
                                                                                    {format(
                                                                                        new Date(session.last_seen_at),
                                                                                        "dd/MM/yyyy HH:mm",
                                                                                        { locale: ptBR }
                                                                                    )}
                                                                                </p>
                                                                            </div>

                                                                            {!session.is_current && (
                                                                                <button
                                                                                    onClick={() =>
                                                                                        handleRevokeSession(
                                                                                            session.session_id
                                                                                        )
                                                                                    }
                                                                                    disabled={
                                                                                        revokingSessionId ===
                                                                                        session.session_id
                                                                                    }
                                                                                    className="h-8 px-3 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-50 text-[11px] font-bold uppercase tracking-widest disabled:opacity-60"
                                                                                >
                                                                                    {revokingSessionId ===
                                                                                        session.session_id
                                                                                        ? "..."
                                                                                        : "Encerrar"}
                                                                                </button>
                                                                            )}

                                                                            {session.is_current && (
                                                                                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-[#2f2a84]/10 text-[#2f2a84]">
                                                                                    Atual
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            </>
                                        )}
                                    </AnimatePresence>
                                </motion.section>
                            )}
                            {activeSection === "preferencias" && (
                                <motion.section
                                    key="preferencias"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-3"
                                >
                                    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm space-y-3">
                                        <div>
                                            <h2 className="text-lg font-bold text-gray-900">Preferências</h2>
                                            <p className="text-sm text-gray-500">Ajustes de experiência para seu fluxo diário.</p>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div className="rounded-xl border border-gray-200 p-3">
                                                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">Tema</p>
                                                <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1">
                                                    {[
                                                        { id: "claro", label: "Claro" },
                                                        { id: "escuro", label: "Escuro" },
                                                        { id: "sistema", label: "Sistema" },
                                                    ].map((theme) => (
                                                        <button
                                                            key={theme.id}
                                                            onClick={() => setPrefTheme(theme.id as "claro" | "escuro" | "sistema")}
                                                            className={cn(
                                                                "h-8 px-3 rounded-md text-xs font-semibold transition-colors",
                                                                prefTheme === theme.id
                                                                    ? "bg-white text-gray-900 shadow-sm"
                                                                    : "text-gray-500 hover:text-gray-700"
                                                            )}
                                                        >
                                                            {theme.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            {[
                                                {
                                                    id: "mail",
                                                    label: "Notificações por e-mail",
                                                    value: preferences.email_notifications,
                                                    onChange: (v: boolean) => updatePreferences({ email_notifications: v }),
                                                    icon: Bell,
                                                },
                                                {
                                                    id: "auto",
                                                    label: "Auto gerar flashcards após resumo",
                                                    value: preferences.auto_flashcards,
                                                    onChange: (v: boolean) => updatePreferences({ auto_flashcards: v }),
                                                    icon: FileText,
                                                },
                                            ].map((pref) => (
                                                <div key={pref.id} className="rounded-xl border border-gray-200 p-3 min-h-12 flex items-center justify-between gap-3">
                                                    <div className="inline-flex items-center gap-2">
                                                        <pref.icon className="size-4 text-gray-600" />
                                                        <p className="text-sm font-medium text-gray-800">{pref.label}</p>
                                                    </div>
                                                    <Toggle enabled={pref.value} onChange={pref.onChange} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </motion.section>
                            )}

                            {activeSection === "aplicativo" && (
                                <motion.section
                                    key="aplicativo"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-3"
                                >
                                    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm space-y-3">
                                        <div className="flex items-center justify-between mb-2">
                                            <div>
                                                <h3 className="text-sm font-bold text-gray-900">Aplicativo</h3>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    Informações da versão atual do sistema.
                                                </p>
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 flex justify-between items-center">
                                                <p className="text-sm font-medium text-gray-800">Versão</p>
                                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">v1.0.0</p>
                                            </div>
                                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 flex justify-between items-center">
                                                <p className="text-sm font-medium text-gray-800">Ambiente</p>
                                                <p className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full uppercase tracking-widest">Produção</p>
                                            </div>
                                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 flex justify-between items-center">
                                                <p className="text-sm font-medium text-gray-800">Última atualização</p>
                                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">01/03/2026</p>
                                            </div>
                                        </div>
                                    </div>
                                </motion.section>
                            )}

                            {activeSection === "dados" && (
                                <motion.section
                                    key="dados"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-3"
                                >
                                    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm space-y-2.5">
                                        <h2 className="text-lg font-bold text-gray-900">Dados & Privacidade</h2>

                                        <div className="space-y-2">

                                            {/* EXPORTAR DADOS */}
                                            <button
                                                onClick={handleExportData}
                                                disabled={isExportingData}
                                                className="w-full text-left rounded-xl border border-gray-200 p-3 flex items-start gap-3 
                               hover:bg-gray-50 hover:shadow-md active:scale-[0.995] 
                               transition-all disabled:opacity-60"
                                            >
                                                <div className="size-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                                                    <Download className="size-4.5" />
                                                </div>

                                                <div className="flex-1">
                                                    <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                                                        Exportar dados
                                                        {isExportingData && (
                                                            <Loader2 className="size-4 animate-spin" />
                                                        )}
                                                    </h3>
                                                    <p className="text-sm text-gray-500">
                                                        Baixe uma cópia das suas configurações e metadados.
                                                    </p>
                                                </div>
                                            </button>

                                            {/* BAIXAR ZIP */}
                                            <button
                                                onClick={handleDownloadZip}
                                                disabled={isDownloadingZip}
                                                className="w-full text-left rounded-xl border border-gray-200 p-3 flex items-start gap-3 
                               hover:bg-gray-50 hover:shadow-md active:scale-[0.995] 
                               transition-all disabled:opacity-60"
                                            >
                                                <div className="size-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                                                    <FileText className="size-4.5" />
                                                </div>

                                                <div className="flex-1">
                                                    <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                                                        Baixar todos os resumos (ZIP)
                                                        {isDownloadingZip && (
                                                            <Loader2 className="size-4 animate-spin" />
                                                        )}
                                                    </h3>
                                                    <p className="text-sm text-gray-500">
                                                        Gera um pacote único com seus resumos em formato portátil.
                                                    </p>
                                                </div>
                                            </button>

                                            {/* POLÍTICA DE RETENÇÃO */}
                                            <button
                                                onClick={handleLoadRetention}
                                                disabled={retentionLoading}
                                                className="w-full text-left rounded-xl border border-gray-200 p-3 flex items-start gap-3 
                               hover:bg-gray-50 hover:shadow-md active:scale-[0.995] 
                               transition-all disabled:opacity-60"
                                            >
                                                <div className="size-9 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                                                    <Database className="size-4.5" />
                                                </div>

                                                <div className="flex-1">
                                                    <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                                                        Política de retenção
                                                        {retentionLoading && (
                                                            <Loader2 className="size-4 animate-spin" />
                                                        )}
                                                    </h3>
                                                    <p className="text-sm text-gray-500">
                                                        {retentionDescription}
                                                    </p>
                                                </div>
                                            </button>
                                            {/* DOCUMENTOS LEGAIS */}
                                            <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
                                                <div>
                                                    <h3 className="text-sm font-bold text-gray-900">
                                                        Documentos legais
                                                    </h3>
                                                    <p className="text-xs text-gray-500 mt-1">
                                                        Informações sobre uso da plataforma e tratamento de dados.
                                                    </p>
                                                </div>

                                                <div className="divide-y divide-gray-100">
                                                    <Link
                                                        href="/terms"
                                                        className="flex items-center justify-between py-3 hover:text-[#2f2a84] transition-colors"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <FileText className="size-4 text-gray-400" />
                                                            <span className="text-sm font-medium text-gray-800">
                                                                Termos de Uso
                                                            </span>
                                                        </div>
                                                        <Info className="size-4 text-gray-300" />
                                                    </Link>

                                                    <Link
                                                        href="/privacy"
                                                        className="flex items-center justify-between py-3 hover:text-[#2f2a84] transition-colors"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <Lock className="size-4 text-gray-400" />
                                                            <span className="text-sm font-medium text-gray-800">
                                                                Política de Privacidade
                                                            </span>
                                                        </div>
                                                        <Info className="size-4 text-gray-300" />
                                                    </Link>
                                                </div>
                                            </div>

                                        </div>
                                    </div>

                                    {/* ZONA DESTRUTIVA */}
                                    <div className="rounded-2xl border border-red-200 bg-red-50 p-3">
                                        <h3 className="text-sm font-bold text-red-700">
                                            Zona destrutiva
                                        </h3>
                                        <p className="text-xs text-red-600 mt-1 mb-3">
                                            Excluir sua conta removerá permanentemente seus dados e não poderá ser desfeito.
                                        </p>

                                        <button
                                            onClick={() => setIsDeleteModalOpen(true)}
                                            className="h-9 px-4 rounded-lg bg-white border border-red-200 text-red-700 
                           hover:bg-red-100 transition-colors text-xs font-bold uppercase 
                           tracking-widest inline-flex items-center gap-2"
                                        >
                                            <Trash2 className="size-4" />
                                            Excluir conta
                                        </button>
                                    </div>

                                    {/* MODAL DELETE */}
                                    <AnimatePresence>
                                        {isDeleteModalOpen && (
                                            <>
                                                <motion.div
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={{ opacity: 0 }}
                                                    className="fixed inset-0 bg-black/40 z-[100]"
                                                    onClick={() => setIsDeleteModalOpen(false)}
                                                />
                                                <motion.div
                                                    initial={{ opacity: 0, scale: 0.98, y: 16 }}
                                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                                    exit={{ opacity: 0, scale: 0.98, y: 16 }}
                                                    className="fixed left-1/2 top-1/2 z-[110] w-full max-w-md -translate-x-1/2 -translate-y-1/2 p-4"
                                                >
                                                    <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3 shadow-xl">
                                                        <h3 className="text-base font-bold text-gray-900">
                                                            Confirmar exclusão de conta
                                                        </h3>

                                                        <p className="text-sm text-gray-500">
                                                            Digite sua senha e o texto EXCLUIR CONTA para confirmar.
                                                        </p>

                                                        <input
                                                            type="password"
                                                            value={deletePassword}
                                                            onChange={(e) => setDeletePassword(e.target.value)}
                                                            placeholder="Senha atual"
                                                            className="w-full h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm"
                                                        />

                                                        <input
                                                            type="text"
                                                            value={deleteConfirmText}
                                                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                                                            placeholder="EXCLUIR CONTA"
                                                            className="w-full h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm"
                                                        />

                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                onClick={handleDeleteAccount}
                                                                disabled={
                                                                    isDeletingAccount ||
                                                                    !deletePassword ||
                                                                    !deleteConfirmText
                                                                }
                                                                className="h-9 px-4 rounded-lg bg-red-600 text-white 
                                               hover:bg-red-700 transition-colors text-xs 
                                               font-bold uppercase tracking-widest 
                                               inline-flex items-center gap-2 disabled:opacity-60"
                                                            >
                                                                {isDeletingAccount && (
                                                                    <Loader2 className="size-4 animate-spin" />
                                                                )}
                                                                Excluir permanentemente
                                                            </button>

                                                            <button
                                                                onClick={() => setIsDeleteModalOpen(false)}
                                                                className="h-9 px-4 rounded-lg bg-white border border-gray-200 
                                               text-gray-700 hover:bg-gray-50 transition-colors 
                                               text-xs font-bold uppercase tracking-widest"
                                                            >
                                                                Cancelar
                                                            </button>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            </>
                                        )}
                                    </AnimatePresence>
                                </motion.section>
                            )}
                        </AnimatePresence>
                    </main>
                </div>
            </motion.div>
        </AuthGuard>
    );
}
