import React, { useState, useEffect, useCallback, useRef } from "react";
import "./styles.css";

// ============================================
// TIPOS
// ============================================
interface EmailItem {
  id: string;
  threadId?: string;
  sender: string;
  senderEmail: string;
  subject: string;
  preview: string;
  date: string;
  color: string;
  unread: boolean;
}

interface CalendarEvent {
  id: string;
  dateKey: string; // YYYY-MM-DD
  time: string;
  title: string;
  color: string;
  source?: "local" | "google";
}

interface AppLink {
  id: string;
  name: string;
  url: string;
  icon: string;
}

interface ColorPalette {
  id: string;
  name: string;
  light: { bg: string; primary: string; soft: string; text: string };
  dark: { bg: string; primary: string; soft: string; text: string };
}

interface WeatherLocation {
  name: string;
  country?: string;
  lat: number;
  lon: number;
}

interface WeatherData {
  temp: number;
  feelsLike: number;
  humidity: number;
  wind: number;
  min: number;
  max: number;
  code: number;
  isDay: boolean;
  updatedAt: string;
}

interface SyncPayload {
  apps?: AppLink[];
  events?: CalendarEvent[];
  profile?: {
    userName?: string;
    weatherLocation?: WeatherLocation;
  };
}

// ============================================
// DATOS INICIALES Y PALETAS (sin tonos rosados)
// ============================================
const STORAGE_KEYS = {
  theme: "home_theme",
  palette: "home_last_palette",
  name: "home_user_name",
  scriptUrl: "home_apps_script_url",
  scriptToken: "home_apps_script_token",
  apps: "home_apps",
  events: "home_events",
  weatherCity: "home_weather_city",
};

const DEFAULT_LOCATION: WeatherLocation = {
  name: "La Paz",
  country: "Bolivia",
  lat: -16.5,
  lon: -68.15,
};

const COLOR_PALETTES: ColorPalette[] = [
  {
    id: "oceano",
    name: "Océano",
    light: { bg: "#f3f6fc", primary: "#2563eb", soft: "#e0ebff", text: "#ffffff" },
    dark: { bg: "#0f141c", primary: "#60a5fa", soft: "rgba(96, 165, 250, 0.18)", text: "#0b1120" },
  },
  {
    id: "esmeralda",
    name: "Esmeralda",
    light: { bg: "#f1f8f5", primary: "#047857", soft: "#d1fae5", text: "#ffffff" },
    dark: { bg: "#0e1714", primary: "#34d399", soft: "rgba(52, 211, 153, 0.18)", text: "#0b1120" },
  },
  {
    id: "turquesa",
    name: "Turquesa",
    light: { bg: "#f0f9f8", primary: "#0f766e", soft: "#ccfbf1", text: "#ffffff" },
    dark: { bg: "#0d1717", primary: "#2dd4bf", soft: "rgba(45, 212, 191, 0.18)", text: "#0b1120" },
  },
  {
    id: "cian",
    name: "Cian",
    light: { bg: "#f0f8fb", primary: "#0e7490", soft: "#cffafe", text: "#ffffff" },
    dark: { bg: "#0d161b", primary: "#22d3ee", soft: "rgba(34, 211, 238, 0.18)", text: "#0b1120" },
  },
  {
    id: "indigo",
    name: "Índigo",
    light: { bg: "#f3f4fc", primary: "#4f46e5", soft: "#e0e7ff", text: "#ffffff" },
    dark: { bg: "#10131e", primary: "#818cf8", soft: "rgba(129, 140, 248, 0.18)", text: "#0b1120" },
  },
  {
    id: "ambar",
    name: "Ámbar",
    light: { bg: "#fbf8f1", primary: "#b45309", soft: "#fef3c7", text: "#ffffff" },
    dark: { bg: "#17140e", primary: "#fbbf24", soft: "rgba(251, 191, 36, 0.18)", text: "#0b1120" },
  },
  {
    id: "terracota",
    name: "Terracota",
    light: { bg: "#fbf5f1", primary: "#c2410c", soft: "#ffedd5", text: "#ffffff" },
    dark: { bg: "#18120f", primary: "#fb923c", soft: "rgba(251, 146, 60, 0.18)", text: "#0b1120" },
  },
  {
    id: "bosque",
    name: "Bosque",
    light: { bg: "#f4f7ef", primary: "#4d7c0f", soft: "#ecfccb", text: "#ffffff" },
    dark: { bg: "#12160d", primary: "#a3e635", soft: "rgba(163, 230, 53, 0.18)", text: "#0b1120" },
  },
  {
    id: "grafito",
    name: "Grafito",
    light: { bg: "#f4f6f8", primary: "#334155", soft: "#e2e8f0", text: "#ffffff" },
    dark: { bg: "#11151b", primary: "#cbd5e1", soft: "rgba(203, 213, 225, 0.18)", text: "#0b1120" },
  },
  {
    id: "cobalto",
    name: "Cobalto",
    light: { bg: "#f1f6fc", primary: "#1d4ed8", soft: "#dbeafe", text: "#ffffff" },
    dark: { bg: "#0d131d", primary: "#38bdf8", soft: "rgba(56, 189, 248, 0.18)", text: "#0b1120" },
  },
];

// Colores para avatares de correo y eventos (sin tonos rosados)
const SENDER_COLORS = [
  "#2563eb", "#047857", "#0f766e", "#0e7490",
  "#4f46e5", "#b45309", "#c2410c", "#4d7c0f",
];

const DEFAULT_APPS: AppLink[] = [
  { id: "gmail", name: "Gmail", url: "https://mail.google.com", icon: "✉️" },
  { id: "youtube", name: "YouTube", url: "https://youtube.com", icon: "▶️" },
  { id: "drive", name: "Drive", url: "https://drive.google.com", icon: "📁" },
  { id: "calendar", name: "Calendar", url: "https://calendar.google.com", icon: "📅" },
  { id: "whatsapp", name: "WhatsApp", url: "https://web.whatsapp.com", icon: "💬" },
  { id: "chatgpt", name: "ChatGPT", url: "https://chatgpt.com", icon: "🤖" },
  { id: "github", name: "GitHub", url: "https://github.com", icon: "💻" },
  { id: "maps", name: "Maps", url: "https://maps.google.com", icon: "🗺️" },
  { id: "docs", name: "Docs", url: "https://docs.google.com", icon: "📝" },
  { id: "spotify", name: "Spotify", url: "https://open.spotify.com", icon: "🎵" },
  { id: "notion", name: "Notion", url: "https://www.notion.so", icon: "📓" },
  { id: "keep", name: "Keep", url: "https://keep.google.com", icon: "💡" },
];

const DEMO_EMAILS: EmailItem[] = [
  {
    id: "1",
    sender: "Google",
    senderEmail: "noreply@google.com",
    subject: "Alerta de seguridad",
    preview: "Se detectó un nuevo inicio de sesión en tu cuenta...",
    date: new Date().toISOString(),
    color: "#2563eb",
    unread: true,
  },
  {
    id: "2",
    sender: "GitHub",
    senderEmail: "noreply@github.com",
    subject: "Pull Request fusionado",
    preview: "Tu PR #247 se integró correctamente en main...",
    date: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    color: "#334155",
    unread: true,
  },
  {
    id: "3",
    sender: "Notion",
    senderEmail: "team@notion.so",
    subject: "Actualización del equipo",
    preview: "Compartieron un nuevo documento contigo...",
    date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    color: "#0f172a",
    unread: false,
  },
  {
    id: "4",
    sender: "Spotify",
    senderEmail: "no-reply@spotify.com",
    subject: "Tu mix semanal ya está listo",
    preview: "Descubre nuevas canciones según lo que escuchas...",
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    color: "#047857",
    unread: false,
  },
];

const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const WEEKDAYS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sa", "Do"];

// ============================================
// UTILIDADES
// ============================================
function describeWeather(code: number, isDay: boolean): { icon: string; label: string } {
  if (code === 0) return { icon: isDay ? "☀️" : "🌙", label: "Despejado" };
  if (code === 1) return { icon: isDay ? "🌤️" : "🌙", label: "Mayormente despejado" };
  if (code === 2) return { icon: isDay ? "⛅" : "☁️", label: "Parcialmente nublado" };
  if (code === 3) return { icon: "☁️", label: "Nublado" };
  if (code === 45 || code === 48) return { icon: "🌫️", label: "Niebla" };
  if (code === 51 || code === 53 || code === 55) return { icon: "🌦️", label: "Llovizna" };
  if (code === 56 || code === 57) return { icon: "🌧️", label: "Llovizna helada" };
  if (code === 61 || code === 63 || code === 65) return { icon: "🌧️", label: "Lluvia" };
  if (code === 66 || code === 67) return { icon: "🌧️", label: "Lluvia helada" };
  if (code === 71 || code === 73 || code === 75 || code === 77) return { icon: "🌨️", label: "Nieve" };
  if (code === 80 || code === 81 || code === 82) return { icon: "🌧️", label: "Chubascos" };
  if (code === 85 || code === 86) return { icon: "🌨️", label: "Chubascos de nieve" };
  if (code === 95) return { icon: "⛈️", label: "Tormenta eléctrica" };
  if (code === 96 || code === 99) return { icon: "⛈️", label: "Tormenta con granizo" };
  return { icon: isDay ? "🌤️" : "🌙", label: "Clima variable" };
}

function pickRandomPalette(excludeId?: string | null): ColorPalette {
  const pool = excludeId ? COLOR_PALETTES.filter((p) => p.id !== excludeId) : COLOR_PALETTES;
  return pool[Math.floor(Math.random() * pool.length)];
}

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

function getTodayKey(): string {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function getColorForText(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  return SENDER_COLORS[Math.abs(hash) % SENDER_COLORS.length];
}

function getInitial(name: string): string {
  const clean = name.trim().replace(/^["'`(<[\s]+/, "");
  const match = clean.match(/[A-Za-zÀ-ÿ0-9]/);
  return match ? match[0].toUpperCase() : "?";
}

function formatEmailDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startToday - startDate) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  }
  if (diffDays === 1) return "Ayer";
  if (diffDays < 7) {
    return date.toLocaleDateString("es-ES", { weekday: "short" });
  }
  return date.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function resolveSafeUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : null;
    } catch {
      return null;
    }
  }
  if (!/\s/.test(value) && /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(value)) {
    return `https://${value}`;
  }
  return null;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getInitialEvents(): CalendarEvent[] {
  const saved = loadJson<CalendarEvent[] | null>(STORAGE_KEYS.events, null);
  if (saved) return saved;
  const today = getTodayKey();
  return [
    { id: "ev-1", dateKey: today, time: "10:00", title: "Revisar pendientes del día", color: "#2563eb", source: "local" },
    { id: "ev-2", dateKey: today, time: "16:00", title: "Tiempo de estudio / proyecto", color: "#047857", source: "local" },
  ];
}

// ============================================
// ICONOS SVG
// ============================================
const SearchIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
);

const MicIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="2" width="6" height="11" rx="3" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="22" />
  </svg>
);

const MailIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-10 6L2 7" />
  </svg>
);

const CheckIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const MailUnreadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="m22 7-10 5.5L2 7" />
  </svg>
);

const CalendarIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const AppsIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
);

const RefreshIcon = ({ spinning }: { spinning?: boolean }) => (
  <svg className={spinning ? "spin" : ""} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
    <polyline points="21 3 21 9 15 9" />
  </svg>
);

const PaletteIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
    <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
    <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
    <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
  </svg>
);

const SettingsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </svg>
);

const SunIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
  </svg>
);

const ChevronLeft = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const ChevronRight = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const CloseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const EditIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14H6L5 6" />
    <path d="M10 11v6M14 11v6" />
  </svg>
);

const MapPinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
export default function App() {
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Refs para sincronización segura
  const hasSyncedInitialRef = useRef(false);
  const lastFetchTimeRef = useRef(0);
  const pushTimerRef = useRef<number | null>(null);

  // Tema, paleta aleatoria y perfil
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  const [palette, setPalette] = useState<ColorPalette>(() =>
    pickRandomPalette(localStorage.getItem(STORAGE_KEYS.palette))
  );
  const [userName, setUserName] = useState(() => localStorage.getItem(STORAGE_KEYS.name) || "");
  const [nameInput, setNameInput] = useState(userName);

  // Reloj
  const [now, setNow] = useState(() => new Date());

  // Búsqueda
  const [searchQuery, setSearchQuery] = useState("");
  const [listening, setListening] = useState(false);

  // Clima
  const [weatherLocation, setWeatherLocation] = useState<WeatherLocation>(() =>
    loadJson<WeatherLocation>(STORAGE_KEYS.weatherCity, DEFAULT_LOCATION)
  );
  const [cityInput, setCityInput] = useState(weatherLocation.name);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Correo y estado de sincronización
  const [emails, setEmails] = useState<EmailItem[]>(DEMO_EMAILS);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [emailsError, setEmailsError] = useState<string | null>(null);
  const [mailFilter, setMailFilter] = useState<"all" | "unread">("all");
  const [mailSearch, setMailSearch] = useState("");
  const [togglingEmailId, setTogglingEmailId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Configuración Apps Script
  const [showSettings, setShowSettings] = useState(false);
  const [scriptUrl, setScriptUrl] = useState(() => localStorage.getItem(STORAGE_KEYS.scriptUrl) || "");
  const [scriptToken, setScriptToken] = useState(() => localStorage.getItem(STORAGE_KEYS.scriptToken) || "");

  // Calendario
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [selectedDateKey, setSelectedDateKey] = useState(() => getTodayKey());
  const [events, setEvents] = useState<CalendarEvent[]>(getInitialEvents);
  const [googleEvents, setGoogleEvents] = useState<CalendarEvent[]>([]);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventTime, setNewEventTime] = useState("");

  // Apps comunes
  const [apps, setApps] = useState<AppLink[]>(() => loadJson(STORAGE_KEYS.apps, DEFAULT_APPS));
  const [editingApps, setEditingApps] = useState(false);
  const [showAddApp, setShowAddApp] = useState(false);
  const [newAppName, setNewAppName] = useState("");
  const [newAppUrl, setNewAppUrl] = useState("");
  const [newAppIcon, setNewAppIcon] = useState("🔗");

  // Refs actualizados
  const appsRef = useRef(apps);
  const eventsRef = useRef(events);
  const userNameRef = useRef(userName);
  const weatherLocRef = useRef(weatherLocation);
  useEffect(() => { appsRef.current = apps; }, [apps]);
  useEffect(() => { eventsRef.current = events; }, [events]);
  useEffect(() => { userNameRef.current = userName; }, [userName]);
  useEffect(() => { weatherLocRef.current = weatherLocation; }, [weatherLocation]);

  // Aplicar tema y paleta aleatoria
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);

    const colors = theme === "dark" ? palette.dark : palette.light;
    root.style.setProperty("--bg", colors.bg);
    root.style.setProperty("--primary", colors.primary);
    root.style.setProperty("--primary-soft", colors.soft);
    root.style.setProperty("--primary-text", colors.text);
    localStorage.setItem(STORAGE_KEYS.palette, palette.id);
  }, [theme, palette]);

  // Guardar localmente
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.apps, JSON.stringify(apps));
  }, [apps]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.weatherCity, JSON.stringify(weatherLocation));
  }, [weatherLocation]);

  // Reloj
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Título dinámico con no leídos
  const unreadCount = emails.filter((e) => e.unread).length;
  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) Mi Inicio` : "Mi Inicio";
  }, [unreadCount]);

  // Atajos de teclado
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (e.key === "Escape") {
        setShowSettings(false);
        setShowAddApp(false);
        setEditingApps(false);
        return;
      }

      if (e.key === "/" && !isTyping && !showSettings && !showAddApp) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSettings, showAddApp]);

  // Subir cambios locales a Google Apps Script
  const pushSyncNow = useCallback(async (override?: SyncPayload) => {
    const savedUrl = localStorage.getItem(STORAGE_KEYS.scriptUrl)?.trim();
    const savedToken = localStorage.getItem(STORAGE_KEYS.scriptToken)?.trim();
    if (!savedUrl) return;

    const payload = {
      token: savedToken || "",
      apps: override?.apps ?? appsRef.current,
      events: override?.events ?? eventsRef.current,
      profile: override?.profile ?? {
        userName: userNameRef.current,
        weatherLocation: weatherLocRef.current,
      },
    };

    setSyncStatus("saving");
    setSyncMessage(null);

    try {
      const res = await fetch(savedUrl, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
      const text = await res.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error("Actualiza tu Code.gs a la versión 4.1 para sincronizar.");
      }
      if (!data.success) throw new Error(data.error || "Error al sincronizar.");
      setSyncStatus("saved");
      setSyncMessage(
        `Nube al día · ${new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`
      );
    } catch (err: any) {
      setSyncStatus("error");
      setSyncMessage(err?.message || "No se pudo guardar en la nube.");
    }
  }, []);

  const schedulePushSync = useCallback(
    (override?: SyncPayload) => {
      if (!hasSyncedInitialRef.current) return;
      if (!localStorage.getItem(STORAGE_KEYS.scriptUrl)) return;
      if (pushTimerRef.current !== null) window.clearTimeout(pushTimerRef.current);
      pushTimerRef.current = window.setTimeout(() => {
        pushSyncNow(override);
      }, 450);
    },
    [pushSyncNow]
  );

  // Marcar correo como leído / no leído (actualización inmediata + Gmail real)
  const toggleEmailRead = async (email: EmailItem) => {
    const nextUnread = !email.unread;
    const savedUrl = localStorage.getItem(STORAGE_KEYS.scriptUrl)?.trim();
    const savedToken = localStorage.getItem(STORAGE_KEYS.scriptToken)?.trim();

    // Actualización inmediata en pantalla
    setEmails((prev) =>
      prev.map((item) => (item.id === email.id ? { ...item, unread: nextUnread } : item))
    );

    if (!savedUrl) return; // En modo demo queda solo local

    setTogglingEmailId(email.id);
    setEmailsError(null);

    try {
      const res = await fetch(savedUrl, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          token: savedToken || "",
          action: "markRead",
          threadId: email.threadId || email.id,
          read: !nextUnread,
        }),
      });
      const text = await res.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error("Actualiza tu Code.gs a la versión 4.1 para marcar correos en Gmail.");
      }
      if (!data.success) {
        throw new Error(data.error || "No se pudo actualizar el estado en Gmail.");
      }
    } catch (err: any) {
      // Revertir si falló en el servidor
      setEmails((prev) =>
        prev.map((item) => (item.id === email.id ? { ...item, unread: email.unread } : item))
      );
      setEmailsError(err?.message || "No se pudo marcar el correo.");
    } finally {
      setTogglingEmailId(null);
    }
  };

  // Clima desde Open-Meteo
  const fetchWeather = useCallback(async (loc: WeatherLocation) => {
    setWeatherLoading(true);
    setWeatherError(null);

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("No se pudo obtener el clima.");
      const data = await response.json();
      if (!data.current || !data.daily) throw new Error("Respuesta de clima incompleta.");

      setWeather({
        temp: Math.round(data.current.temperature_2m),
        feelsLike: Math.round(data.current.apparent_temperature),
        humidity: Math.round(data.current.relative_humidity_2m),
        wind: Math.round(data.current.wind_speed_10m),
        min: Math.round(data.daily.temperature_2m_min[0]),
        max: Math.round(data.daily.temperature_2m_max[0]),
        code: Number(data.current.weather_code),
        isDay: data.current.is_day === 1,
        updatedAt: new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
      });
    } catch (err: any) {
      setWeatherError(err?.message || "Error al cargar el clima.");
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather(weatherLocation);
    const id = setInterval(() => fetchWeather(weatherLocation), 20 * 60 * 1000);
    return () => clearInterval(id);
  }, [fetchWeather, weatherLocation]);

  // Obtener correos, Google Calendar y datos sincronizados
  const fetchFromScript = useCallback(async () => {
    const savedUrl = localStorage.getItem(STORAGE_KEYS.scriptUrl)?.trim();
    const savedToken = localStorage.getItem(STORAGE_KEYS.scriptToken)?.trim();
    if (!savedUrl) return;

    setEmailsLoading(true);
    setEmailsError(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const finalUrl = savedToken
        ? `${savedUrl}${savedUrl.includes("?") ? "&" : "?"}token=${encodeURIComponent(savedToken)}`
        : savedUrl;

      const response = await fetch(finalUrl, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
      });

      const text = await response.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        const match = text.match(/\{[\s\S]*"emails"[\s\S]*\}/);
        if (!match) throw new Error("La respuesta no es JSON válido. Revisa tu Apps Script.");
        data = JSON.parse(match[0]);
      }

      if (data.error) throw new Error(data.error);
      if (!Array.isArray(data.emails)) throw new Error("Formato inesperado: falta el arreglo 'emails'.");

      const formatted: EmailItem[] = data.emails.map((email: any, idx: number) => ({
        id: String(email.id || idx),
        threadId: email.threadId ? String(email.threadId) : undefined,
        sender: email.sender || email.from || "Desconocido",
        senderEmail: email.senderEmail || email.email || "",
        subject: email.subject || "(Sin asunto)",
        preview: email.preview || email.snippet || "",
        date: email.date || new Date().toISOString(),
        color: getColorForText(email.sender || email.from || "X"),
        unread: email.unread === true,
      }));

      setEmails(formatted);

      if (Array.isArray(data.events)) {
        setGoogleEvents(
          data.events.map((ev: any, idx: number) => ({
            id: `g-${ev.id || idx}`,
            dateKey: ev.dateKey || getTodayKey(),
            time: ev.time || "",
            title: ev.title || "Evento",
            color: ev.color || "#0e7490",
            source: "google",
          }))
        );
      }

      if ("sync" in data) {
        if (data.sync && typeof data.sync === "object") {
          if (Array.isArray(data.sync.apps)) {
            setApps(data.sync.apps);
          }
          if (Array.isArray(data.sync.events)) {
            setEvents(data.sync.events);
          }
          if (data.sync.profile && typeof data.sync.profile === "object") {
            if (typeof data.sync.profile.userName === "string") {
              setUserName(data.sync.profile.userName);
              localStorage.setItem(STORAGE_KEYS.name, data.sync.profile.userName);
            }
            const cloudLoc = data.sync.profile.weatherLocation;
            if (cloudLoc && typeof cloudLoc.lat === "number" && typeof cloudLoc.lon === "number") {
              setWeatherLocation(cloudLoc);
            }
          }
          hasSyncedInitialRef.current = true;
          setSyncStatus("saved");
          setSyncMessage(
            `Sincronizado · ${new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`
          );
        } else if (data.sync === null) {
          hasSyncedInitialRef.current = true;
          await pushSyncNow();
        }
      }

      setIsConnected(true);
      setLastFetch(new Date());
      lastFetchTimeRef.current = Date.now();
    } catch (err: any) {
      setIsConnected(false);
      if (err?.name === "AbortError") {
        setEmailsError("Tiempo de espera agotado al conectar con Apps Script.");
      } else {
        setEmailsError(err?.message || "No se pudo conectar al correo.");
      }
    } finally {
      clearTimeout(timeoutId);
      setEmailsLoading(false);
    }
  }, [pushSyncNow]);

  useEffect(() => {
    if (!localStorage.getItem(STORAGE_KEYS.scriptUrl)) return;
    fetchFromScript();

    const intervalId = setInterval(fetchFromScript, 5 * 60 * 1000);
    const onVisibility = () => {
      if (document.visibilityState === "visible" && Date.now() - lastFetchTimeRef.current > 60000) {
        fetchFromScript();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [fetchFromScript]);

  // Filtro y búsqueda dentro de los 30 correos
  const normalizedMailQuery = mailSearch.trim().toLowerCase();
  const filteredEmails = emails
    .filter((email) => (mailFilter === "unread" ? email.unread : true))
    .filter((email) => {
      if (!normalizedMailQuery) return true;
      return (
        email.sender.toLowerCase().includes(normalizedMailQuery) ||
        email.senderEmail.toLowerCase().includes(normalizedMailQuery) ||
        email.subject.toLowerCase().includes(normalizedMailQuery) ||
        email.preview.toLowerCase().includes(normalizedMailQuery)
      );
    })
    .slice(0, 30);

  // Acciones de búsqueda general
  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    const directUrl = resolveSafeUrl(q);
    if (directUrl) {
      window.open(directUrl, "_blank", "noopener,noreferrer");
    } else {
      window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, "_blank", "noopener,noreferrer");
    }
  };

  const handleVoiceSearch = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Tu navegador no soporta búsqueda por voz.");
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = "es-ES";
    recognition.interimResults = false;
    setListening(true);

    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setSearchQuery(transcript);
      if (transcript) {
        window.open(`https://www.google.com/search?q=${encodeURIComponent(transcript)}`, "_blank", "noopener,noreferrer");
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  // Configuración
  const openSettings = () => {
    setNameInput(userName);
    setCityInput(weatherLocation.name);
    setShowSettings(true);
  };

  const saveSettings = async () => {
    const cleanName = nameInput.trim();
    setUserName(cleanName);
    localStorage.setItem(STORAGE_KEYS.name, cleanName);

    let nextLocation = weatherLocation;
    const cleanCity = cityInput.trim();
    if (cleanCity && cleanCity.toLowerCase() !== weatherLocation.name.toLowerCase()) {
      try {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&language=es&format=json`;
        const geoRes = await fetch(geoUrl);
        const geoData = await geoRes.json();
        if (geoData.results && geoData.results.length > 0) {
          const hit = geoData.results[0];
          nextLocation = {
            name: hit.name,
            country: hit.country || "",
            lat: hit.latitude,
            lon: hit.longitude,
          };
          setWeatherLocation(nextLocation);
        } else {
          setWeatherError(`No se encontró la ciudad "${cleanCity}".`);
        }
      } catch {
        setWeatherError("No se pudo buscar la ciudad del clima.");
      }
    }

    const prevUrl = localStorage.getItem(STORAGE_KEYS.scriptUrl)?.trim() || "";
    const prevToken = localStorage.getItem(STORAGE_KEYS.scriptToken)?.trim() || "";
    const cleanUrl = scriptUrl.trim();
    const cleanToken = scriptToken.trim();

    if (cleanUrl) {
      const safe = resolveSafeUrl(cleanUrl);
      if (!safe) {
        setEmailsError("La URL de Apps Script no es válida.");
        setShowSettings(false);
        return;
      }

      const connectionChanged = safe !== prevUrl || cleanToken !== prevToken;
      localStorage.setItem(STORAGE_KEYS.scriptUrl, safe);
      if (cleanToken) localStorage.setItem(STORAGE_KEYS.scriptToken, cleanToken);
      else localStorage.removeItem(STORAGE_KEYS.scriptToken);
      setScriptUrl(safe);
      setShowSettings(false);

      if (connectionChanged) {
        hasSyncedInitialRef.current = false;
        fetchFromScript();
      } else {
        schedulePushSync({ profile: { userName: cleanName, weatherLocation: nextLocation } });
      }
    } else {
      setShowSettings(false);
    }
  };

  const disconnectEmail = () => {
    localStorage.removeItem(STORAGE_KEYS.scriptUrl);
    localStorage.removeItem(STORAGE_KEYS.scriptToken);
    hasSyncedInitialRef.current = false;
    setScriptUrl("");
    setScriptToken("");
    setIsConnected(false);
    setEmails(DEMO_EMAILS);
    setGoogleEvents([]);
    setEmailsError(null);
    setLastFetch(null);
    setSyncStatus("idle");
    setSyncMessage(null);
    setShowSettings(false);
  };

  // Calendario (semana inicia lunes)
  const todayKey = getTodayKey();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const startOffset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;

  const allEvents = [...events, ...googleEvents];
  const eventDates = new Set(allEvents.map((ev) => ev.dateKey));
  const selectedDayEvents = allEvents
    .filter((ev) => ev.dateKey === selectedDateKey)
    .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDateKey(toDateKey(d.getFullYear(), d.getMonth(), d.getDate()));
  };

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newEventTitle.trim();
    if (!title) return;
    const nextEvents: CalendarEvent[] = [
      ...events,
      {
        id: makeId(),
        dateKey: selectedDateKey,
        time: newEventTime.trim(),
        title,
        color: getColorForText(title),
        source: "local",
      },
    ];
    setEvents(nextEvents);
    setNewEventTitle("");
    setNewEventTime("");
    schedulePushSync({ events: nextEvents });
  };

  const deleteEvent = (id: string) => {
    const nextEvents = events.filter((ev) => ev.id !== id);
    setEvents(nextEvents);
    schedulePushSync({ events: nextEvents });
  };

  // Apps comunes
  const addApp = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newAppName.trim();
    const safeUrl = resolveSafeUrl(newAppUrl);
    if (!name || !safeUrl) return;
    const nextApps: AppLink[] = [
      ...apps,
      {
        id: makeId(),
        name,
        url: safeUrl,
        icon: newAppIcon.trim() || "🔗",
      },
    ];
    setApps(nextApps);
    schedulePushSync({ apps: nextApps });
    setNewAppName("");
    setNewAppUrl("");
    setNewAppIcon("🔗");
    setShowAddApp(false);
  };

  const removeApp = (id: string) => {
    const nextApps = apps.filter((a) => a.id !== id);
    setApps(nextApps);
    schedulePushSync({ apps: nextApps });
  };

  const resetApps = () => {
    setApps(DEFAULT_APPS);
    schedulePushSync({ apps: DEFAULT_APPS });
    setEditingApps(false);
  };

  // Saludo y fecha seleccionada legible
  const hour = now.getHours();
  const baseGreeting = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const greetingText = userName ? `${baseGreeting}, ${userName}` : baseGreeting;

  const formattedSelectedDate = (() => {
    const [y, m, d] = selectedDateKey.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return selectedDateKey === todayKey
      ? "Hoy"
      : dt.toLocaleDateString("es-ES", { day: "numeric", month: "long" });
  })();

  const weatherInfo = weather ? describeWeather(weather.code, weather.isDay) : null;

  return (
    <div className="page">
      {/* Encabezado */}
      <header className="header">
        <div className="greeting">
          <h1>{greetingText}</h1>
          <p>
            {now.toLocaleDateString("es-ES", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="header-right">
          <div className="clock">
            {now.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
          </div>
          <button
            className="icon-btn bordered"
            onClick={() => setPalette((p) => pickRandomPalette(p.id))}
            title={`Paleta: ${palette.name} (clic para cambiar)`}
          >
            <PaletteIcon />
          </button>
          <button
            className="icon-btn bordered"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            title={theme === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
          >
            {theme === "light" ? <MoonIcon /> : <SunIcon />}
          </button>
          <button
            className="icon-btn bordered"
            onClick={openSettings}
            title="Configuración"
          >
            <SettingsIcon />
          </button>
          <button
            className="avatar"
            onClick={openSettings}
            title="Configurar perfil, ciudad y correo"
          >
            {userName ? getInitial(userName) : "U"}
          </button>
        </div>
      </header>

      {/* Barra de búsqueda inteligente */}
      <div className="search-wrap">
        <form className="search-bar" onSubmit={handleSearch}>
          <span className="search-icon">
            <SearchIcon />
          </span>
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Buscar en Google o escribir una URL (ej. github.com)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {!searchQuery && <span className="kbd-hint">/</span>}
          <button
            type="button"
            className={`icon-btn ${listening ? "mic-active" : ""}`}
            onClick={handleVoiceSearch}
            title="Buscar por voz"
          >
            <MicIcon />
          </button>
          <button type="submit" className="search-btn">
            Ir
          </button>
        </form>
      </div>

      {/* Widget del clima */}
      <section className="weather-card" aria-label="Clima actual">
        <div className="weather-main">
          <div className="weather-emoji">
            {weatherInfo ? weatherInfo.icon : "🌤️"}
          </div>
          <div className="weather-temp">
            {weather ? `${weather.temp}°C` : "--°C"}
          </div>
          <div className="weather-meta">
            <span className="weather-city">
              {weatherLocation.name}
              {weatherLocation.country ? `, ${weatherLocation.country}` : ""}
            </span>
            <span className="weather-desc">
              {weatherLoading && !weather
                ? "Cargando clima..."
                : weatherInfo
                ? `${weatherInfo.label}${weather ? ` · Act. ${weather.updatedAt}` : ""}`
                : "Sin datos"}
            </span>
          </div>
        </div>

        <div className="weather-right">
          {weatherError ? (
            <span className="weather-error">{weatherError}</span>
          ) : (
            weather && (
              <div className="weather-stats">
                <span className="weather-pill">
                  Sensación <strong>{weather.feelsLike}°</strong>
                </span>
                <span className="weather-pill">
                  Máx <strong>{weather.max}°</strong> / Mín <strong>{weather.min}°</strong>
                </span>
                <span className="weather-pill">
                  Humedad <strong>{weather.humidity}%</strong>
                </span>
                <span className="weather-pill">
                  Viento <strong>{weather.wind} km/h</strong>
                </span>
              </div>
            )
          )}
          <button
            className="icon-btn"
            onClick={openSettings}
            title="Cambiar ciudad"
          >
            <MapPinIcon />
          </button>
          <button
            className="icon-btn"
            onClick={() => fetchWeather(weatherLocation)}
            disabled={weatherLoading}
            title="Actualizar clima"
          >
            <RefreshIcon spinning={weatherLoading} />
          </button>
        </div>
      </section>

      {/* Dashboard principal */}
      <main className="grid">
        {/* Columna izquierda: Correo mejorado */}
        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <span className="accent">
                <MailIcon />
              </span>
              <span>Correo</span>
              {isConnected && <span className="badge live">En vivo</span>}
            </div>
            <div className="card-actions">
              {unreadCount > 0 && <span className="badge">{unreadCount} nuevo{unreadCount > 1 ? "s" : ""}</span>}
              <button
                className="icon-btn"
                onClick={fetchFromScript}
                disabled={emailsLoading || !localStorage.getItem(STORAGE_KEYS.scriptUrl)}
                title="Actualizar correos y sincronización"
              >
                <RefreshIcon spinning={emailsLoading} />
              </button>
            </div>
          </div>

          {emailsError && (
            <div className="alert-error">
              <span>{emailsError}</span>
              <button className="icon-btn" onClick={() => setEmailsError(null)} title="Cerrar error">
                <CloseIcon />
              </button>
            </div>
          )}

          {!isConnected && !emailsLoading && (
            <div className="banner">
              <div>
                <strong>Mostrando vista de ejemplo</strong>
                <span>Conecta tu Gmail para sincronizar correo, apps y tareas.</span>
              </div>
              <button className="btn btn-primary btn-sm" onClick={openSettings}>
                Conectar
              </button>
            </div>
          )}

          {/* Filtros y buscador de correo */}
          <div className="mail-toolbar">
            <div className="mail-tabs">
              <button
                type="button"
                className={`mail-tab ${mailFilter === "all" ? "active" : ""}`}
                onClick={() => setMailFilter("all")}
              >
                Todos ({emails.length})
              </button>
              <button
                type="button"
                className={`mail-tab ${mailFilter === "unread" ? "active" : ""}`}
                onClick={() => setMailFilter("unread")}
              >
                No leídos ({unreadCount})
              </button>
            </div>

            <div className="mail-search-wrap">
              <input
                type="text"
                className="mail-search-input"
                placeholder="Filtrar por remitente o asunto..."
                value={mailSearch}
                onChange={(e) => setMailSearch(e.target.value)}
              />
              {mailSearch && (
                <button
                  type="button"
                  className="mail-search-clear"
                  onClick={() => setMailSearch("")}
                  title="Limpiar filtro"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {emailsLoading ? (
            <div className="loader-wrap">
              <div className="spinner" />
            </div>
          ) : (
            <div className="mail-list">
              {emails.length === 0 ? (
                <p className="empty-state">No hay correos para mostrar.</p>
              ) : filteredEmails.length === 0 ? (
                <p className="empty-state">
                  {mailSearch.trim()
                    ? "Sin coincidencias para tu filtro."
                    : "¡Todo al día! No tienes correos sin leer."}
                </p>
              ) : (
                filteredEmails.map((email) => {
                  const href = email.threadId
                    ? `https://mail.google.com/mail/u/0/#all/${encodeURIComponent(email.threadId)}`
                    : email.senderEmail
                    ? `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(email.senderEmail)}`
                    : "https://mail.google.com";

                  return (
                    <div key={email.id} className="mail-item">
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mail-link"
                      >
                        <div className="mail-avatar" style={{ background: email.color }}>
                          {getInitial(email.sender)}
                        </div>
                        <div className="mail-content">
                          <div className="mail-top">
                            <div className="mail-sender-row">
                              {email.unread && <span className="unread-dot" />}
                              <span className={`mail-sender ${email.unread ? "unread" : ""}`}>
                                {email.sender}
                              </span>
                            </div>
                            <span className="mail-time">{formatEmailDate(email.date)}</span>
                          </div>
                          <div className={`mail-subject ${email.unread ? "unread" : ""}`}>
                            {email.subject}
                          </div>
                          <div className="mail-preview">{email.preview}</div>
                        </div>
                      </a>
                      <button
                        type="button"
                        className={`mail-read-btn ${email.unread ? "is-unread" : ""}`}
                        onClick={() => toggleEmailRead(email)}
                        disabled={togglingEmailId === email.id}
                        title={email.unread ? "Marcar como leído" : "Marcar como no leído"}
                        aria-label={email.unread ? "Marcar como leído" : "Marcar como no leído"}
                      >
                        {email.unread ? <CheckIcon /> : <MailUnreadIcon />}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          <div className="card-footer">
            <span className="muted-xs">
              {syncStatus === "saving"
                ? "Guardando en la nube..."
                : syncStatus === "error"
                ? "Error de sync"
                : lastFetch
                ? `Actualizado ${lastFetch.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`
                : "Modo demo"}
            </span>
            <a
              href="https://mail.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="link-primary"
            >
              Abrir Gmail →
            </a>
          </div>
        </section>

        {/* Columna central: Calendario */}
        <section className="card">
          <div className="card-header">
            <div className="card-title">
              <span className="accent">
                <CalendarIcon />
              </span>
              <span>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </span>
            </div>
            <div className="card-actions">
              {(viewMonth !== now.getMonth() || viewYear !== now.getFullYear() || selectedDateKey !== todayKey) && (
                <button className="btn btn-outline btn-sm" onClick={goToday}>
                  Hoy
                </button>
              )}
              <button className="icon-btn" onClick={prevMonth} title="Mes anterior">
                <ChevronLeft />
              </button>
              <button className="icon-btn" onClick={nextMonth} title="Mes siguiente">
                <ChevronRight />
              </button>
            </div>
          </div>

          <div className="cal-grid">
            {WEEKDAYS.map((day) => (
              <div key={day} className="cal-weekday">
                {day}
              </div>
            ))}
            {Array.from({ length: startOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="cal-day empty" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const key = toDateKey(viewYear, viewMonth, day);
              const classes = [
                "cal-day",
                key === todayKey ? "today" : "",
                key === selectedDateKey ? "selected" : "",
                eventDates.has(key) ? "has-event" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <button key={key} className={classes} onClick={() => setSelectedDateKey(key)}>
                  {day}
                </button>
              );
            })}
          </div>

          <div className="events-section">
            <div className="events-title">Agenda · {formattedSelectedDate}</div>
            <div className="event-list">
              {selectedDayEvents.length === 0 ? (
                <p className="empty-state">Sin eventos para este día.</p>
              ) : (
                selectedDayEvents.map((ev) => (
                  <div key={ev.id} className="event-item">
                    <span className="event-bar" style={{ background: ev.color }} />
                    <div className="event-info">
                      {ev.time && <div className="event-time">{ev.time}</div>}
                      <div className="event-name">{ev.title}</div>
                    </div>
                    {ev.source !== "google" && (
                      <button
                        className="icon-btn"
                        onClick={() => deleteEvent(ev.id)}
                        title="Eliminar evento"
                      >
                        <TrashIcon />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <form className="event-form" onSubmit={addEvent}>
              <input
                type="time"
                className="input input-time"
                value={newEventTime}
                onChange={(e) => setNewEventTime(e.target.value)}
              />
              <input
                type="text"
                className="input"
                placeholder="Nuevo evento o recordatorio..."
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={!newEventTitle.trim()}>
                +
              </button>
            </form>
          </div>
        </section>

        {/* Columna derecha: Apps comunes */}
        <section className="card apps-card">
          <div className="card-header">
            <div className="card-title">
              <span className="accent">
                <AppsIcon />
              </span>
              <span>Apps comunes</span>
            </div>
            <div className="card-actions">
              {editingApps && (
                <button className="btn btn-outline btn-sm" onClick={resetApps}>
                  Restaurar
                </button>
              )}
              <button
                className="icon-btn"
                onClick={() => setEditingApps((v) => !v)}
                title={editingApps ? "Listo" : "Editar apps"}
              >
                {editingApps ? <CloseIcon /> : <EditIcon />}
              </button>
            </div>
          </div>

          <div className="apps-grid">
            {apps.map((app) => (
              <div key={app.id} className="app-tile-wrap">
                <a
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="app-tile"
                >
                  <span className="app-emoji">{app.icon}</span>
                  <span className="app-name">{app.name}</span>
                </a>
                {editingApps && (
                  <button
                    className="app-remove"
                    onClick={() => removeApp(app.id)}
                    title={`Quitar ${app.name}`}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}

            {editingApps && (
              <button className="add-app-tile" onClick={() => setShowAddApp(true)}>
                <span style={{ fontSize: "1.3rem" }}>＋</span>
                <span>Agregar</span>
              </button>
            )}
          </div>

          <div className="quick-links">
            <a
              href="https://passwords.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
            >
              🔒 Centro de Contraseñas
            </a>
            <a
              href="https://myaccount.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
            >
              👤 Mi Cuenta de Google
            </a>
          </div>
        </section>
      </main>

      {/* Modal Configuración */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Configuración</h3>
              <button className="icon-btn" onClick={() => setShowSettings(false)}>
                <CloseIcon />
              </button>
            </div>

            <div className="field">
              <label>Tu nombre (opcional)</label>
              <input
                type="text"
                className="input"
                placeholder="Ej. Julián"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Ciudad para el clima</label>
              <input
                type="text"
                className="input"
                placeholder="Ej. La Paz, Santa Cruz, Cochabamba..."
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
              />
              <small>Datos en vivo gracias a Open-Meteo (sin API key).</small>
            </div>

            <hr className="divider" />

            <div className="field">
              <label>URL de tu Google Apps Script</label>
              <input
                type="url"
                className="input"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={scriptUrl}
                onChange={(e) => setScriptUrl(e.target.value)}
              />
              <small>Sincroniza tus correos, apps comunes, tareas del calendario y perfil.</small>
            </div>

            <div className="field">
              <label>Token secreto (recomendado)</label>
              <input
                type="password"
                className="input"
                placeholder="Tu clave privada para proteger la URL"
                value={scriptToken}
                onChange={(e) => setScriptToken(e.target.value)}
              />
              <small>Se usa en GET y POST para que nadie más pueda leer ni cambiar tus datos.</small>
            </div>

            {syncMessage && (
              <div className="field">
                <small style={{ color: syncStatus === "error" ? "var(--danger)" : "var(--success)" }}>
                  {syncStatus === "error" ? `⚠️ ${syncMessage}` : `☁️ ${syncMessage}`}
                </small>
              </div>
            )}

            <div className="modal-actions">
              {localStorage.getItem(STORAGE_KEYS.scriptUrl) && (
                <button className="btn btn-danger" onClick={disconnectEmail}>
                  Desconectar
                </button>
              )}
              <button className="btn btn-primary" onClick={saveSettings}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Agregar App */}
      {showAddApp && (
        <div className="modal-overlay" onClick={() => setShowAddApp(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Agregar acceso rápido</h3>
              <button className="icon-btn" onClick={() => setShowAddApp(false)}>
                <CloseIcon />
              </button>
            </div>

            <form onSubmit={addApp}>
              <div className="field">
                <label>Nombre</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Ej. Netflix"
                  value={newAppName}
                  onChange={(e) => setNewAppName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Dirección (URL)</label>
                <input
                  type="text"
                  className="input"
                  placeholder="netflix.com"
                  value={newAppUrl}
                  onChange={(e) => setNewAppUrl(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Emoji / ícono</label>
                <input
                  type="text"
                  className="input"
                  placeholder="🎬"
                  value={newAppIcon}
                  onChange={(e) => setNewAppIcon(e.target.value)}
                  maxLength={4}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowAddApp(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Agregar app
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
