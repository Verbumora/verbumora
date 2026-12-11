
import { Analytics } from "@vercel/analytics/react";
import { useCallback, useEffect, useState } from "react";
import "./App.css";
import {
  BIBLE_TRANSLATIONS,
  DEFAULT_BIBLE_TRANSLATION,
  getBibleVerse,
  getBibleContext,
  isBibleTranslationId,
  reportBibleView,
  type BibleContext,
  type BibleTranslationId,
  type BibleVerse,
} from "./services/bibleApi";
import { getDailyReference, getDateKey } from "./data";
import { READING_PLANS } from "./data/readingPlans";
// ADD after the readingPlans import:
import { useNotes } from "./hooks/useNotes";
import { NoteEditor } from "./components/NoteEditor";
import AddToHomeCard from "./components/AddToHomeCard"; // Adjust path if necessary

type Tab = "home" | "read" | "plans" | "reflect" | "pray";

const PRUNE_DAYS = 30;
const VERSE_CACHE_PREFIX = "verbumora-verse-";
const TRANSLATION_STORAGE_KEY = "verbumora-bible-translation";

function pruneOldCache() {
  const cutoff = Date.now() - PRUNE_DAYS * 86400000;

  Object.keys(localStorage)
    .filter((key) => key.startsWith(VERSE_CACHE_PREFIX))
    .forEach((key) => {
      const dateStr = key.slice(
        VERSE_CACHE_PREFIX.length,
        VERSE_CACHE_PREFIX.length + 10
      );
      const timestamp = new Date(dateStr).getTime();

      if (!Number.isNaN(timestamp) && timestamp < cutoff) {
        localStorage.removeItem(key);
      }
    });
}

interface SavedItem {
  id: string;
  type: "verse" | "prayer" | "reflection";
  text: string;
  reference?: string;
  date: string;
}

interface PhotoAttribution {
  name: string;
  link: string;
}

interface CalendarDay {
  day: number;
  dateStr: string;
  isDone: boolean;
  isToday: boolean;
  hasSaved: boolean;
}

// Helper to perfectly format quotes
const formatVerseText = (text: string | undefined) => {
  if (!text) return "";
  
  let cleanText = text.trim();
  
  // If the text starts with a quote, remove it
  if (cleanText.startsWith('"') || cleanText.startsWith('“')) {
    cleanText = cleanText.substring(1);
  }
  
  // If the text ends with a quote, remove it
  if (cleanText.endsWith('"') || cleanText.endsWith('”')) {
    cleanText = cleanText.slice(0, -1);
  }
  
  // Return with perfect quotes
  return `“${cleanText.trim()}”`;
};


function App() {
  const [now, setNow] = useState<Date>(new Date());
  const [viewingDate, setViewingDate] = useState<Date | null>(null);
  const displayDate = viewingDate ?? now;

  const [verse, setVerse] = useState<BibleVerse | null>(null);
  const [verseContext, setVerseContext] = useState<BibleContext | null>(null);
  const [loadingContext, setLoadingContext] = useState<boolean>(false);
  const [contextError, setContextError] = useState<string | null>(null);
  const [selectedTranslation, setSelectedTranslation] = useState<BibleTranslationId>(() => {
    const saved = localStorage.getItem(TRANSLATION_STORAGE_KEY);
    return isBibleTranslationId(saved) ? saved : DEFAULT_BIBLE_TRANSLATION;
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // Remember the active tab
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const saved = localStorage.getItem("verbumora-active-tab");
    if (saved === "read" || saved === "plans" || saved === "reflect" || saved === "pray") {
      return saved as Tab;
    }
    return "home";
  });

  // Reading Plans State
  // Remember the selected plan ID
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(() => {
    return localStorage.getItem("verbumora-selected-plan") || null;
  });
  // Calendar
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedPlanDayIndex, setSelectedPlanDayIndex] = useState<number>(0);
  const [planVerse, setPlanVerse] = useState<BibleVerse | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [, setRefreshTrigger] = useState<number>(0);

  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [streak, setStreak] = useState<number>(0);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  

  // Modals
  
// Should look exactly like this:
const [planNoteEditorOpen, setPlanNoteEditorOpen] = useState(false);
const [planNoteKey, setPlanNoteKey] = useState<string | null>(null);
  const [showSavedModal, setShowSavedModal] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
 const [settingsScreen, setSettingsScreen] = useState<"settings" | "about" | "privacy" | "terms" | "data">("settings");

  // ADD near where showSavedModal / showSettings are declared:
const { getNote, hasNote, saveNote, deleteNote, listNotes } = useNotes();
const [noteEditorOpen, setNoteEditorOpen] = useState(false);
const [noteEditorDateKey, setNoteEditorDateKey] = useState<string | null>(null);
const [savedView, setSavedView] = useState<"saved" | "notes">("saved");

// Helper to open editor for any date
// Helper to open editor for any date or plan
const openNoteEditor = (dk: string) => {
  if (dk.startsWith("plan-")) {
    // It's a Reading Plan note
    setPlanNoteKey(dk);
    setPlanNoteEditorOpen(true);
  } else {
    // It's a Daily Reflection note
    setNoteEditorDateKey(dk);
    setNoteEditorOpen(true);
  }
};
  // Share Modal data
  const [modalShareData, setModalShareData] = useState<{
    type: string;
    dataUrl: string | null;
    text: string;
    reference?: string;
  } | null>(null);

  // Reminder State
  const [reminderTime, setReminderTime] = useState<string>("08:00");
  const [notificationGranted, setNotificationGranted] = useState<boolean>(false);

  // Unsplash State
  const [heroImage, setHeroImage] = useState<string | null>(
    "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=80"
  );
  const [photoAttribution, setPhotoAttribution] = useState<PhotoAttribution | null>(null);

  const [prayerImage, setPrayerImage] = useState<string | null>(
    "https://images.unsplash.com/photo-1512481707810-8a50b899a48b?auto=format&fit=crop&w=1000&q=80"
  );
  const [prayerAttribution, setPrayerAttribution] = useState<PhotoAttribution | null>(null);

  const [reflectionImage, setReflectionImage] = useState<string | null>(
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=80"
  );
  const [reflectionAttribution, setReflectionAttribution] = useState<PhotoAttribution | null>(null);

  // Unique daily images for each Reading Plan
  const [peaceImage, setPeaceImage] = useState<string | null>(null);
  const [faithImage, setFaithImage] = useState<string | null>(null);
  const [hopeImage, setHopeImage] = useState<string | null>(null);

  // Pre-generated share URLs
  const [readShareData, setReadShareData] = useState<string | null>(null);
  const [prayShareData, setPrayShareData] = useState<string | null>(null);
  const [reflectShareData, setReflectShareData] = useState<string | null>(null);

  const dailyRef = getDailyReference(displayDate) || { 
  reference: "Psalm 118:24", 
  reflection: "This is the day the Lord has made; let us rejoice and be glad in it.", 
  prayer: "Father, Thank You for the gift of today. Help me to find joy in Your presence. Amen.",
  theme: "Today's Scripture" 
};
const { reference, reflection, prayer } = dailyRef;
  const dateKey = getDateKey(displayDate);
  const selectedPlan = READING_PLANS.find((plan) => plan.id === selectedPlanId) ?? null;
  const selectedPlanDay = selectedPlan?.days[selectedPlanDayIndex] ?? null;
  const cacheKey = `${VERSE_CACHE_PREFIX}${dateKey}-${selectedTranslation}-${reference}`;
  const contextCacheKey = `${VERSE_CACHE_PREFIX}${dateKey}-${selectedTranslation}-context`;
  const completedKey = `verbumora-completed-${dateKey}`;

  const hours = now.getHours();
  const greeting = viewingDate
    ? "A moment with God"
    : hours < 12
      ? "Good morning!"
      : hours < 18
        ? "Good afternoon!"
        : "Good evening!";

  // --- Helper to scroll to top when navigating ---
  const navigateTo = (tab: Tab) => {
    setActiveTab(tab);
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 10);
  };

  // --- Persist Active Tab and Plan ID ---
  useEffect(() => {
    localStorage.setItem("verbumora-active-tab", activeTab);
  }, [activeTab]);
  
  // Force scroll to top on page refresh
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);
  }, []); // <-- The empty array ensures this only runs ONCE when the app loads

  useEffect(() => {
    if (selectedPlanId) {
      localStorage.setItem("verbumora-selected-plan", selectedPlanId);
    } else {
      localStorage.removeItem("verbumora-selected-plan");
    }
  }, [selectedPlanId]);

  // --- Unsplash Fetch Logic ---
  const fetchHeroImages = useCallback(async () => {
    const accessKey = import.meta.env.VITE_UNSPLASH_ACCESS_KEY;
    const isPastDate = viewingDate !== null;

    // Reset to defaults first
    setHeroImage("https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=80");
    setPrayerImage("https://images.unsplash.com/photo-1512481707810-8a50b899a48b?auto=format&fit=crop&w=1000&q=80");
    setReflectionImage("https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=80");
    setPeaceImage(null);
    setFaithImage(null);
    setHopeImage(null);
    setPhotoAttribution(null);
    setPrayerAttribution(null);
    setReflectionAttribution(null);

    // For today's date, try cache first
    if (!isPastDate) {
      const cachedHero = localStorage.getItem(`verbumora-hero-${dateKey}`);
      const cachedPrayer = localStorage.getItem(`verbumora-prayer-${dateKey}`);
      const cachedReflect = localStorage.getItem(`verbumora-reflect-${dateKey}`);
      const cachedPeace = localStorage.getItem(`verbumora-peace-${dateKey}`);
      const cachedFaith = localStorage.getItem(`verbumora-faith-${dateKey}`);
      const cachedHope = localStorage.getItem(`verbumora-hope-${dateKey}`);
      const cachedHeroAttr = localStorage.getItem(`verbumora-hero-attr-${dateKey}`);
      const cachedPrayerAttr = localStorage.getItem(`verbumora-prayer-attr-${dateKey}`);
      const cachedReflectAttr = localStorage.getItem(`verbumora-reflect-attr-${dateKey}`);

      // Only use cache if ALL images are present for today
      if (cachedHero && cachedPrayer && cachedReflect && cachedPeace && cachedFaith && cachedHope) {
        setHeroImage(cachedHero);
        setPrayerImage(cachedPrayer);
        setReflectionImage(cachedReflect);
        setPeaceImage(cachedPeace);
        setFaithImage(cachedFaith);
        setHopeImage(cachedHope);
        if (cachedHeroAttr) setPhotoAttribution(JSON.parse(cachedHeroAttr) as PhotoAttribution);
        if (cachedPrayerAttr) setPrayerAttribution(JSON.parse(cachedPrayerAttr) as PhotoAttribution);
        if (cachedReflectAttr) setReflectionAttribution(JSON.parse(cachedReflectAttr) as PhotoAttribution);
        return;
      }
    }

    if (!accessKey) return;

    const month = displayDate.getMonth();
    let seasonQuery = "nature";
    if (month >= 2 && month <= 4) seasonQuery = "spring";
    else if (month >= 5 && month <= 7) seasonQuery = "summer";
    else if (month >= 8 && month <= 10) seasonQuery = "autumn";
    else seasonQuery = "winter";

    const randomPage = Math.floor(Math.random() * 50) + 1;
    const pageParam = `&page=${randomPage}`;

    try {
      // 1. Hero Image
      const res1 = await fetch(
        `https://api.unsplash.com/search/photos?query=${seasonQuery}+landscape+dusk&orientation=portrait&per_page=1${pageParam}`,
        { headers: { Authorization: `Client-ID ${accessKey}` } }
      );
      if (res1.ok) {
        const data1 = await res1.json();
        if (data1.results?.length > 0) {
          const img1 = data1.results[0].urls.regular as string;
          const attr1: PhotoAttribution = {
            name: data1.results[0].user.name,
            link: `${data1.results[0].user.links.html}?utm_source=verbumora&utm_medium=referral`,
          };
          setHeroImage(img1);
          setPhotoAttribution(attr1);
          if (!isPastDate) {
            localStorage.setItem(`verbumora-hero-${dateKey}`, img1);
            localStorage.setItem(`verbumora-hero-attr-${dateKey}`, JSON.stringify(attr1));
          }
        }
      }

      // 2. Prayer Image
      const res2 = await fetch(
        `https://api.unsplash.com/search/photos?query=${seasonQuery}+praying+dusk&orientation=portrait&per_page=1${pageParam}`,
        { headers: { Authorization: `Client-ID ${accessKey}` } }
      );
      if (res2.ok) {
        const data2 = await res2.json();
        if (data2.results?.length > 0) {
          const img2 = data2.results[0].urls.regular as string;
          const attr2: PhotoAttribution = {
            name: data2.results[0].user.name,
            link: `${data2.results[0].user.links.html}?utm_source=verbumora&utm_medium=referral`,
          };
          setPrayerImage(img2);
          setPrayerAttribution(attr2);
          if (!isPastDate) {
            localStorage.setItem(`verbumora-prayer-${dateKey}`, img2);
            localStorage.setItem(`verbumora-prayer-attr-${dateKey}`, JSON.stringify(attr2));
          }
        }
      }

      // 3. Reflection Image
      const res3 = await fetch(
        `https://api.unsplash.com/search/photos?query=${seasonQuery}+forest+fog&orientation=portrait&per_page=1${pageParam}`,
        { headers: { Authorization: `Client-ID ${accessKey}` } }
      );
      if (res3.ok) {
        const data3 = await res3.json();
        if (data3.results?.length > 0) {
          const img3 = data3.results[0].urls.regular as string;
          const attr3: PhotoAttribution = {
            name: data3.results[0].user.name,
            link: `${data3.results[0].user.links.html}?utm_source=verbumora&utm_medium=referral`,
          };
          setReflectionImage(img3);
          setReflectionAttribution(attr3);
          if (!isPastDate) {
            localStorage.setItem(`verbumora-reflect-${dateKey}`, img3);
            localStorage.setItem(`verbumora-reflect-attr-${dateKey}`, JSON.stringify(attr3));
          }
        }
      }

      // 4. Peace Plan Image
      const res4 = await fetch(
        `https://api.unsplash.com/search/photos?query=${seasonQuery}+lake+sunset&orientation=portrait&per_page=1${pageParam}`,
        { headers: { Authorization: `Client-ID ${accessKey}` } }
      );
      if (res4.ok) {
        const data4 = await res4.json();
        if (data4.results?.length > 0) {
          const img4 = data4.results[0].urls.regular as string;
          setPeaceImage(img4);
          if (!isPastDate) localStorage.setItem(`verbumora-peace-${dateKey}`, img4);
        }
      }

      // 5. Faith Plan Image
      const res5 = await fetch(
        `https://api.unsplash.com/search/photos?query=${seasonQuery}+mountain+fog&orientation=portrait&per_page=1${pageParam}`,
        { headers: { Authorization: `Client-ID ${accessKey}` } }
      );
      if (res5.ok) {
        const data5 = await res5.json();
        if (data5.results?.length > 0) {
          const img5 = data5.results[0].urls.regular as string;
          setFaithImage(img5);
          if (!isPastDate) localStorage.setItem(`verbumora-faith-${dateKey}`, img5);
        }
      }

      // 6. Hope Plan Image
      const res6 = await fetch(
        `https://api.unsplash.com/search/photos?query=${seasonQuery}+sunrise+clouds&orientation=portrait&per_page=1${pageParam}`,
        { headers: { Authorization: `Client-ID ${accessKey}` } }
      );
      if (res6.ok) {
        const data6 = await res6.json();
        if (data6.results?.length > 0) {
          const img6 = data6.results[0].urls.regular as string;
          setHopeImage(img6);
          if (!isPastDate) localStorage.setItem(`verbumora-hope-${dateKey}`, img6);
        }
      }

    } catch (fetchError) {
      console.error("Unsplash fetch error:", fetchError);
    }
  }, [dateKey, displayDate, viewingDate]);

  // --- Bible Verse Fetch Logic ---
  const loadVerse = useCallback(async () => {
    setLoading(true);
    setError(null);
    setVerseContext(null);
    setContextError(null);
    setLoadingContext(false);

    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        setVerse(JSON.parse(cached) as BibleVerse);
        return;
      }

      const fetched = await getBibleVerse(reference, selectedTranslation);
      localStorage.setItem(cacheKey, JSON.stringify(fetched));
      setVerse(fetched);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load today's verse."
      );
    } finally {
      setLoading(false);
    }
  }, [cacheKey, reference, selectedTranslation]);

  // Load Scripture for the selected Reading Plan day.
  useEffect(() => {
    if (!selectedPlan || !selectedPlanDay) {
      setPlanVerse(null);
      setPlanError(null);
      return;
    }

    let cancelled = false;

    const loadPlanVerse = async () => {
      setLoadingPlan(true);
      setPlanError(null);
      setPlanVerse(null);

      const planCacheKey =
        `verbumora-plan-${selectedPlan.id}-${selectedPlanDayIndex}-${selectedTranslation}`;

      try {
        const cached = localStorage.getItem(planCacheKey);

        if (cached) {
          const parsed = JSON.parse(cached) as BibleVerse;
          if (!cancelled) setPlanVerse(parsed);
          return;
        }

        const fetched = await getBibleVerse(
          selectedPlanDay.reference,
          selectedTranslation
        );

        if (cancelled) return;

        localStorage.setItem(planCacheKey, JSON.stringify(fetched));
        setPlanVerse(fetched);
      } catch (loadError) {
        if (!cancelled) {
          setPlanError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load this Scripture."
          );
        }
      } finally {
        if (!cancelled) setLoadingPlan(false);
      }
    };

    void loadPlanVerse();

    return () => {
      cancelled = true;
    };
  }, [
    selectedPlan,
    selectedPlanDay,
    selectedPlanDayIndex,
    selectedTranslation,
  ]);

    // Automatically update the PWA when a new version is deployed
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then((registration) => {
        // Check for updates every time the user opens the app
        registration.update();

        registration.onupdatefound = () => {
          const installingWorker = registration.installing;
          if (installingWorker) {
            installingWorker.onstatechange = () => {
              if (installingWorker.state === "installed" && navigator.serviceWorker.controller) {
                // New content is available; force a refresh
                window.location.reload();
              }
            };
          }
        };
      }).catch(console.error);
    }
  }, []);


 // 1. Calculate reading streak.
useEffect(() => {
  let currentStreak = 0;
  const checkDate = new Date();

  // If today isn't marked complete, start counting from yesterday.
  const todayKey = getDateKey(checkDate);
  if (localStorage.getItem(`verbumora-completed-${todayKey}`) !== "true") {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  while (true) {
    const key = `verbumora-completed-${getDateKey(checkDate)}`;
    if (localStorage.getItem(key) === "true") {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }
  setStreak(currentStreak);
}, [isCompleted]);

  // 2. Load saved completion, saved items, reminder and notification settings.
  useEffect(() => {
    const isDone = localStorage.getItem(completedKey) === "true";
    setIsCompleted(isDone);

    const saved = localStorage.getItem("verbumora-saved");
    if (saved) {
      try {
        setSavedItems(JSON.parse(saved) as SavedItem[]);
      } catch (savedError) {
        console.warn("Unable to read saved items:", savedError);
      }
    }

    const savedTime = localStorage.getItem("verbumora-reminder");
    if (savedTime) setReminderTime(savedTime);

    if ("Notification" in window) {
      setNotificationGranted(Notification.permission === "granted");
    }
  }, [completedKey]);

  // 3. Persist the selected Bible translation.
  useEffect(() => {
    localStorage.setItem(TRANSLATION_STORAGE_KEY, selectedTranslation);
  }, [selectedTranslation]);

  // 4. Load the API.Bible FUMS tracker.
  useEffect(() => {
    const fumsWindow = window as unknown as {
      fumsData?: unknown[];
      fums?: (...args: unknown[]) => void;
    };

    fumsWindow.fumsData = fumsWindow.fumsData || [];
    fumsWindow.fums =
      fumsWindow.fums ||
      ((...args: unknown[]) => {
        fumsWindow.fumsData?.push(args);
      });

    const scriptUrl = "https://pkg.api.bible/fumsV3.min.js";
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${scriptUrl}"]`
    );

    if (!existingScript) {
      const script = document.createElement("script");
      script.src = scriptUrl;
      script.async = true;
      script.onerror = () => console.error("Unable to load API.Bible FUMS tracker.");
      document.head.appendChild(script);
    }
  }, []);

  // 5. Update the clock, prune old verse cache and run the daily reminder.
  useEffect(() => {
    pruneOldCache();

    // Run a check every 10 seconds so we don't miss the minute
    const id = window.setInterval(() => {
      const currentNow = new Date();
      setNow(currentNow);

      const currentTime = `${String(currentNow.getHours()).padStart(2, "0")}:${String(
        currentNow.getMinutes()
      ).padStart(2, "0")}`;
      
      const savedTime = localStorage.getItem("verbumora-reminder");

      // Check if it's time and we have permission
      if (
        savedTime === currentTime &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        // Create a unique key for THIS specific day and time
        const todayDateString = currentNow.toDateString(); 
        const notificationKey = `${savedTime}-${todayDateString}`;
        const lastNotif = localStorage.getItem("verbumora-last-notif");

        // Only fire if we haven't fired for this exact time today
        if (lastNotif !== notificationKey) {
          
          // Mark as fired IMMEDIATELY to prevent double-firing
          localStorage.setItem("verbumora-last-notif", notificationKey);

          if ("serviceWorker" in navigator) {
            navigator.serviceWorker.ready.then((registration) => {
              registration.showNotification("Verbumora", {
                body: "Your daily scripture is ready. Take a moment with God.",
                icon: "/logo.png",
                badge: "/logo.png",
              });
            }).catch((err) => {
              console.error("Service Worker not ready:", err);
              // Fallback to standard notification
              new Notification("Verbumora", {
                body: "Your daily scripture is ready. Take a moment with God.",
                icon: "/logo.png",
              });
            });
          } else {
            // Fallback for browsers without Service Worker
            new Notification("Verbumora", {
              body: "Your daily scripture is ready. Take a moment with God.",
              icon: "/logo.png",
            });
          }
        }
      }
    }, 10_000); // Check every 10 seconds instead of 60

    return () => window.clearInterval(id);
  }, []);

  // 6. Load the displayed day's Bible verse and devotional images.
  useEffect(() => {
    void loadVerse();
    void fetchHeroImages();
  }, [loadVerse, fetchHeroImages, viewingDate]);

  // 7. Load one verse before and after the displayed passage when Read opens.
  useEffect(() => {
    const expectedBibleId = BIBLE_TRANSLATIONS[selectedTranslation].id;

    if (
      activeTab !== "read" ||
      loading ||
      !verse ||
      verse.translation_id !== expectedBibleId
    ) {
      return;
    }

    let cancelled = false;

    const loadContext = async () => {
      setLoadingContext(true);
      setContextError(null);

      try {
        const cached = localStorage.getItem(contextCacheKey);
        let context: BibleContext;

        if (cached) {
          try {
            context = JSON.parse(cached) as BibleContext;
          } catch {
            localStorage.removeItem(contextCacheKey);
            context = await getBibleContext(reference, selectedTranslation);
            localStorage.setItem(contextCacheKey, JSON.stringify(context));
          }
        } else {
          context = await getBibleContext(reference, selectedTranslation);
          localStorage.setItem(contextCacheKey, JSON.stringify(context));
        }

        if (!cancelled) setVerseContext(context);
      } catch (loadError) {
        if (!cancelled) {
          setContextError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load the surrounding verses."
          );
        }
      } finally {
        if (!cancelled) setLoadingContext(false);
      }
    };

    void loadContext();

    return () => {
      cancelled = true;
    };
  }, [
    activeTab,
    loading,
    verse,
    contextCacheKey,
    reference,
    selectedTranslation,
  ]);

  // 8. Report the main Scripture view to API.Bible when it is displayed.
  useEffect(() => {
    const isScriptureTab = activeTab === "home" || activeTab === "read";
    const expectedBibleId = BIBLE_TRANSLATIONS[selectedTranslation].id;

    if (isScriptureTab && verse && verse.translation_id === expectedBibleId) {
      reportBibleView(verse);
    }
  }, [activeTab, verse, selectedTranslation]);

  // 9. Report surrounding verses when they are displayed in Verbum.
  useEffect(() => {
    if (activeTab === "read" && verseContext) {
      reportBibleView(verseContext.previous);
      reportBibleView(verseContext.next);
    }
  }, [activeTab, verseContext]);

  // 10. Pre-generate share images (Base64) so mobile share sheets work instantly
  useEffect(() => {
    const preGenerate = async () => {
      if (!verse || loading) return;
      
      generateShareImage("read").then(setReadShareData);
      generateShareImage("pray").then(setPrayShareData);
      generateShareImage("reflect").then(setReflectShareData);
    };
    
    void preGenerate();
  }, [verse, heroImage, prayerImage, reflectionImage, viewingDate, loading]);

  const handleToggleAmen = () => {
    const newState = !isCompleted;
    setIsCompleted(newState);

    if (newState) {
      localStorage.setItem(completedKey, "true");
    } else {
      localStorage.removeItem(completedKey);
    }
  };

  const toggleSave = (item: Omit<SavedItem, "id" | "date"> | SavedItem) => {
    const newItem: SavedItem = {
      ...item,
      id: "id" in item ? item.id : Date.now().toString(),
      date: "date" in item ? item.date : displayDate.toLocaleDateString(),
    };
    const exists = savedItems.find((savedItem) => savedItem.text === item.text);

    const updated = exists
      ? savedItems.filter((savedItem) => savedItem.text !== item.text)
      : [newItem, ...savedItems];

    setSavedItems(updated);
    localStorage.setItem("verbumora-saved", JSON.stringify(updated));
  };

  const isSaved = (text: string) =>
    savedItems.some((item) => item.text === text);

  const handleSaveReminder = async () => {
    if (!reminderTime) {
      alert("Please select a time first.");
      return;
    }

    if (!("Notification" in window)) {
      alert(
        "This browser does not support desktop notifications. Make sure you are using HTTPS."
      );
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      setNotificationGranted(true);
      localStorage.setItem("verbumora-reminder", reminderTime);

      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.ready.then((registration) => {
          registration.showNotification("Reminder Set", {
            body: `We will remind you at ${reminderTime} to read your scripture.`,
            icon: "/logo.png",
            badge: "/logo.png",
          });
        });
      }

      setShowSettings(false);
    } else {
      alert(
        "Please allow notifications in your browser settings to receive reminders."
      );
    }
  };

  const generateShareImage = async (
    type: "read" | "pray" | "reflect",
    customVerse?: BibleVerse,
    customText?: string,
    customImage?: string | null,
    historicalDateLabel?: string
  ): Promise<string | null> => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      const imageToShare =
        customImage !== undefined
          ? customImage
          : type === "read"
            ? heroImage
            : type === "pray"
              ? prayerImage
              : reflectionImage;

// 1. Draw Background Image
if (imageToShare) {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageToShare;

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Unable to load share image."));
      // safety timeout so it never hangs forever
      setTimeout(() => reject(new Error("Image load timeout")), 8000);
    });

    const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
    const imageWidth = img.width * scale;
    const imageHeight = img.height * scale;

    ctx.drawImage(
      img,
      (canvas.width - imageWidth) / 2,
      (canvas.height - imageHeight) / 2,
      imageWidth,
      imageHeight
    );

    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "rgba(0, 0, 0, 0.6)");   // Darker at top so white text pops
    gradient.addColorStop(0.45, "rgba(0, 0, 0, 0.65)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0.85)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } catch (imgErr) {
    // Fallback: solid forest background so the card still renders
    console.warn("Share image failed to load, using solid background:", imgErr);
    ctx.fillStyle = "#0A231D";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // subtle gradient for depth
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, "rgba(10,35,29,0.9)");
    g.addColorStop(1, "rgba(10,35,29,1)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
} else {
  ctx.fillStyle = "#D9A441";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

      // 2. Load Fonts
      await document.fonts.load('300 60px "Lora"');
      await document.fonts.load('600 32px "Inter"');
      await document.fonts.load('600 36px "Playfair Display"');

      const textColor = "#FFFFFF";
      const accentColor = "#D9A441";
      ctx.textAlign = "center";

      // 3. Draw Header Label
      ctx.fillStyle = accentColor;
      ctx.font = '600 28px "Inter"';

      const verseToShare = customVerse || verse;
      const topLabel = historicalDateLabel
        ? `${type === "read" ? "SCRIPTURE" : type === "pray" ? "PRAYER" : "REFLECTION"} • ${historicalDateLabel.toUpperCase()}`
        : type === "read"
          ? "TODAY'S SCRIPTURE"
          : type === "pray"
            ? "TODAY'S PRAYER"
            : "A MOMENT OF REFLECTION";
      
      ctx.fillText(topLabel, canvas.width / 2, 200);

      // 4. Prepare the Text
      ctx.fillStyle = textColor;
      
      let rawText = verseToShare?.text.trim() || reference;
      
      // Only add quotes if the text doesn't already start and end with quotes
      if (!rawText.startsWith("“") && !rawText.startsWith('"')) {
        rawText = `“${rawText}”`;
      }

      let textToDraw = "";

      if (type === "read") {
        textToDraw = formatVerseText(verseToShare?.text || reference);
      } else {
        textToDraw = customText || (type === "pray" ? prayer : reflection);
      }


      // Truncate if it's extremely long to prevent it from breaking the layout
      if (textToDraw.length > 450) {
        // If we truncate, we need to make sure we don't leave an open quote
        textToDraw = textToDraw.substring(0, 430).trim();
        if (!textToDraw.endsWith("”") && !textToDraw.endsWith('"')) {
           textToDraw += '...”';
        }
      }

      // 5. Dynamic Font Sizing (shrinks if text is long)
      let fontSize = type === "read" ? 56 : 50;
      if (textToDraw.length > 200) fontSize = 46;
      if (textToDraw.length > 300) fontSize = 40;
      if (textToDraw.length > 400) fontSize = 34;

      ctx.font = type === "read" ? `400 ${fontSize}px "Lora"` : `italic 400 ${fontSize}px "Lora"`;

      // 6. Wrap the Text
      const words = textToDraw.split(" ");
      let line = "";
      const maxWidth = 840;
      const lineHeight = fontSize * 1.5; 
      const lines: string[] = [];

      for (let index = 0; index < words.length; index++) {
        const testLine = line + words[index] + " ";
        if (ctx.measureText(testLine).width > maxWidth && index > 0) {
          lines.push(line);
          line = words[index] + " ";
        } else {
          line = testLine;
        }
      }
      lines.push(line);

      // 7. Calculate Safe Vertical Position
      const totalTextHeight = lines.length * lineHeight;
      
      // Default center is 675. But we clamp it so it never goes above Y=280 or below Y=950
      let startY = 675 - (totalTextHeight / 2);
      if (startY < 280) startY = 280; 
      
      // 8. Draw the Wrapped Text
      lines.forEach((currentLine, index) => {
        ctx.fillStyle = textColor;
        ctx.fillText(currentLine.trim(), canvas.width / 2, startY + (index * lineHeight));
      });

      // 9. Draw Reference (Only for "read" type)
      if (type === "read") {
        let referenceY = startY + totalTextHeight + 60; 
        if (referenceY > 1100) referenceY = 1100; // Protect the footer
        
        ctx.font = '600 32px "Inter"';
        ctx.fillStyle = accentColor;
        ctx.fillText(
          verseToShare?.reference.toUpperCase() || reference.toUpperCase(),
          canvas.width / 2,
          referenceY
        );
      }

      // 10. Draw Footer Branding
      ctx.textAlign = "center";
      ctx.fillStyle = textColor;
      ctx.font = '700 40px "Playfair Display"';
      ctx.fillText("VerbumOra", canvas.width / 2, canvas.height - 150);

      ctx.fillStyle = accentColor;
      ctx.font = 'italic 400 22px "Lora"';
      ctx.fillText("Word + Prayer", canvas.width / 2, canvas.height - 110);

      ctx.fillStyle = textColor;
      ctx.font = '400 18px "Inter"';
      ctx.fillText("Grow closer to God Through His Word and Prayer", canvas.width / 2, canvas.height - 60);

      try {
      return canvas.toDataURL("image/jpeg", 0.95);
    }  catch (taintErr) {
      console.error("Canvas tainted, retrying without image:", taintErr);
     return await generateShareImage(type, customVerse, customText, null, historicalDateLabel);
    }
    } catch (err) {
      console.error("Error generating image:", err);
      return null;
    }
  };

  // Opens the Share Modal (replaces the old direct share)
const handleShare = async (
  type: "read" | "pray" | "reflect",
  customVerse?: BibleVerse,
  customText?: string,
  customImage?: string | null,
  historicalDateLabel?: string
) => {
  setIsSharing(true);
  try {
    let dataUrl: string | null =
      type === "read" ? readShareData
      : type === "pray" ? prayShareData
      : reflectShareData;

    if (!dataUrl || customVerse || customText || historicalDateLabel) {
      dataUrl = await generateShareImage(
        type, customVerse, customText, customImage, historicalDateLabel
      );
    }

    // If generation still failed, force a solid-color fallback
    if (!dataUrl) {
      dataUrl = await generateShareImage(
        type, customVerse, customText, null, historicalDateLabel
      );
    }

    setModalShareData({
      type,
      dataUrl: dataUrl || null,
      text: customText || (type === "pray" ? prayer : reflection),
      reference: customVerse?.reference || verse?.reference,
    });
    setShowShareModal(true);
  } catch (error) {
    console.error("Share image generation failed:", error);
    alert("Something went wrong while creating the share image. Please try again.");
  } finally {
    setIsSharing(false);
  }
};

  // Native share (best for Instagram Stories/Posts on mobile)
const executeNativeShare = async () => {
  if (!modalShareData) return;

  try {
    // 1. Text-only fallback if there is no image
    if (!modalShareData.dataUrl) {
      if (navigator.share) {
        await navigator.share({
          title: "Verbumora",
          text: modalShareData.text,
          url: window.location.href,
        });
        setShowShareModal(false);
      } else {
        alert("Sharing is not supported on this browser.");
      }
      return;
    }

    // 2. Manually convert Base64 to Blob (Fixes iOS empty share sheet glitch)
    const base64Data = modalShareData.dataUrl.split(',')[1];
    const byteCharacters = atob(base64Data);
    const byteArrays = [];

    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }

    const blob = new Blob(byteArrays, { type: 'image/jpeg' });
    const file = new File([blob], `verbumora-${modalShareData.type}.jpg`, {
      type: 'image/jpeg',
    });

    // 3. Check if the device supports sharing files
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file], // ONLY pass the file
      });
      setShowShareModal(false);
    } else {
      throw new Error("File sharing not supported");
    }
  } catch (shareErr) {
    if (shareErr instanceof Error && shareErr.name === "AbortError") return;
    
    console.warn("Native share failed:", shareErr);
    alert(
      "Direct sharing isn't supported on this device right now. The image will be downloaded so you can share it from your photos."
    );
    await executeDownload();
  }
};

  // Facebook: share a branded link (no blank tab, no popup blocker)
  const executeFacebookShare = () => {
    const shareUrl = encodeURIComponent(window.location.href);
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`;

    const link = document.createElement("a");
    link.href = fbUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setShowShareModal(false);
  };

  // Download the generated image
  const executeDownload = async () => {
    if (!modalShareData?.dataUrl) return;

    try {
      const res = await fetch(modalShareData.dataUrl);
      const blob = await res.blob();
      const downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `verbumora-${modalShareData.type}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);

      setShowShareModal(false);
    } catch (err) {
      console.error("Download failed:", err);
      alert("Unable to download the image. Please try again.");
    }
  };

const generateCalendar = (): Array<CalendarDay | null> => {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days: Array<CalendarDay | null> = [];

  for (let index = 0; index < firstDay; index++) days.push(null);

  for (let day = 1; day <= daysInMonth; day++) {
    const currentDateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const isDone =
      localStorage.getItem(`verbumora-completed-${currentDateKey}`) ===
      "true";
    const formattedSavedDate = new Date(
      year,
      month,
      day
    ).toLocaleDateString();
    const hasSaved = savedItems.some(
      (item) => item.date === formattedSavedDate
    );

    days.push({
      day,
      dateStr: currentDateKey,
      isDone,
      isToday: day === now.getDate() && month === now.getMonth() && year === now.getFullYear(), // <-- Updated check
      hasSaved,
    });
  }

  return days;
};

  const closeCalendar = () => {
    setShowCalendar(false);
  };

  const openPastDate = (dateStr: string) => {
    const clickedDate = new Date(`${dateStr}T12:00:00`);
    if (Number.isNaN(clickedDate.getTime())) return;
    if (clickedDate.toDateString() === now.toDateString()) return;

    setViewingDate(clickedDate);
    setActiveTab("home");
    setShowCalendar(false);
  };

  const returnToToday = () => {
    setViewingDate(null);
    setActiveTab("home");
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="brand-logo" onClick={() => navigateTo("home")}>
          <img src="/logo.png" alt="Verbumora Logo" className="logo-img" />
          <span>VerbumOra</span>
        </div>

        {streak > 0 && (
        <span className="header-streak" title={`${streak}-day streak`}>
          🔥 {streak}
        </span>
  )}
        

        <div className="header-actions">

          <button
            className="icon-btn light-icon"
            onClick={() => setShowSavedModal(true)}
            title="Saved Items"
            aria-label="Saved Items"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </button>

           <button
            className="icon-btn light-icon"
            onClick={() => {
              setCalendarDate(new Date());
              setShowMonthPicker(false);
              setShowCalendar(true);
            }}
            title="History"
            aria-label="History"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </button>
          

          <button
            className="icon-btn light-icon"
            onClick={() => setShowSettings(true)}
            title="Settings"
            aria-label="Settings"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
          
        </div>
      </header>

      <main className="main-content">
        {viewingDate && (
          <div className="viewing-past-banner">
            <span>
              Viewing{" "}
              {displayDate.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <button onClick={returnToToday}>Return to Today</button>
          </div>
        )}

        {activeTab === "home" && (
          <section className="view-section fade-in">
          <div className="greeting-area">
            <h2>{greeting}</h2>
            
            {/* THE NEW SIDE-BY-SIDE DATE & THEME */}
            <div style={{ 
              display: "flex", 
              alignItems: "baseline",
              flexWrap: "wrap", 
              gap: "0.5rem", 
              marginTop: "0.25rem",
              marginBottom: "0.5rem"
            }}>
              <span style={{ 
                color: "var(--text-muted)",
                fontSize: "0.95rem",
                fontWeight: 500
              }}>
                {displayDate.toLocaleDateString("en-US", { month: "long", day: "numeric" })}
              </span>
              
              <span style={{ color: "var(--color-sage)", fontWeight: 300 }}>—</span>
              
              <span style={{ 
                color: "var(--color-gold)", 
                fontSize: "1.05rem", 
                fontFamily: "var(--font-scripture)",
                fontWeight: 900,
                fontStyle: "bold italic"
              }}>
                {dailyRef?.theme || "Today's Scripture"}
              </span>
            </div>

            {streak > 0 && (
              <p className="streak-line" style={{ marginTop: "0.5rem" }}>
                🔥 {streak} day{streak === 1 ? "" : "s"} in a row
              </p>
            )}
          </div>

              <div
                key={heroImage}
                className="hero-scripture-card"
                style={{
                  backgroundImage: heroImage 
                    ? `linear-gradient(to bottom, rgba(10, 20, 15, 0.65), rgba(10, 20, 15, 0.9)), url(${heroImage})` 
                    : "none",
                  backgroundColor: heroImage
                    ? "transparent"
                    : "var(--color-forest)",
                }}
              >
              <div className="hero-overlay">
                <span className="card-label">
                  {viewingDate ? "SCRIPTURE FOR THIS DAY" : "TODAY'S SCRIPTURE"}
                </span>
                {loading ? (
                  <p className="status-text" style={{ color: "var(--color-cream)" }}>
                    Loading...
                  </p>
                ) : error ? (
                  <p className="status-text" style={{ color: "var(--color-cream)" }}>
                    {error}
                  </p>
                ) : (
                  <div className="scrollable-content">
                    <p className="scripture-text">{formatVerseText(verse?.text)}</p>
                    <p className="scripture-ref">
                      {reference} <span className="dot">•</span>{" "}
                      {BIBLE_TRANSLATIONS[selectedTranslation].abbreviation}
                    </p>
                    {verse?.copyright && (
                      <p className="scripture-copyright">{verse.copyright}</p>
                    )}
                  </div>
                )}

                <div
                  className="card-actions row-actions"
                  style={{ marginTop: "1rem", width: "100%" }}
                >
                  <button
                    className="gold-hero-btn"
                    onClick={() => navigateTo("read")}
                    style={{
                      width: "auto",
                      minWidth: "160px",
                      padding: "0.75rem 2.5rem",
                      height: "auto",
                      margin: "0 auto",
                      fontSize: "1.1rem",
                      borderRadius: "100px",
                    }}
                  >
                    {viewingDate ? "This Day's" : "Today's"} Verse →
                  </button>
                </div>
              </div>

              {/* Save + Share buttons now at top-right */}
              <div
              style={{
              position: "absolute",
               top: "0.75rem",
               right: "0.75rem",
                display: "flex",
               gap: "0.4rem",
               zIndex: 10,
                 }}
                >
                <button
                  className="icon-btn dark-icon"
                  onClick={() =>
                    toggleSave({
                      type: "verse",
                      text: verse?.text || "",
                      reference: verse?.reference,
                    })
                  }
                  aria-label="Save verse"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill={isSaved(verse?.text || "") ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </button>
                <button
                  className="icon-btn dark-icon"
                  onClick={() =>
                    void handleShare(
                      "read",
                      undefined,
                      undefined,
                      undefined,
                      viewingDate
                        ? displayDate.toLocaleDateString("en-US", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                          })
                        : undefined
                    )
                  }
                  disabled={isSharing || !verse}
                  aria-label="Share verse"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <polyline points="16 6 12 2 8 6" />
                    <line x1="12" y1="2" x2="12" y2="15" />
                  </svg>
                </button>
              </div>

              {photoAttribution && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "0",
                    left: "0",
                    right: "0",
                    padding: "4px 8px",
                    background: "rgba(0,0,0,0.4)",
                    fontSize: "10px",
                    color: "rgba(255,255,255,0.8)",
                    textAlign: "right",
                    zIndex: 5,
                  }}
                >
                  Photo by{" "}
                  <a
                    href={photoAttribution.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "white", textDecoration: "underline" }}
                  >
                    {photoAttribution.name}
                  </a>{" "}
                  on Unsplash
                </div>
              )}
            </div>

            {/* Only shows on screens smaller than 'md' (medium) size */}
          <div className="block md:hidden">
  <AddToHomeCard />
          </div>

            <div 
              className="list-feature-block" 
              onClick={() => navigateTo("plans")}
            >
              <div 
                className="list-feature-img" 
                style={{ backgroundImage: `url(${READING_PLANS[0]?.image || reflectionImage})` }} 
              />

              
              <div className="list-feature-text">
                <h4>Reading Plans</h4>
                <p>Find a plan to grow in faith.</p>
              </div>
              <span className="chevron">›</span>
            </div>

            <div 
              className="list-feature-block" 
              onClick={() => navigateTo("reflect")}
            >
              <div className="list-feature-img" style={{ backgroundImage: `url(${reflectionImage})` }} />
              <div className="list-feature-text">
                <h4>Reflection of the Day</h4>
                <p>Find peace in His presence.</p>
              </div>
              <span className="chevron">›</span>
            </div>

            <div 
              className="list-feature-block" 
              onClick={() => navigateTo("pray")}
            >
              <div className="list-feature-img" style={{ backgroundImage: `url(${prayerImage})` }} />
              <div className="list-feature-text">
                <h4>Daily Prayer</h4>
                <p>Talk to God, anytime.</p>
              </div>
              <span className="chevron">›</span>
            </div>
          </section>
        )}

        {activeTab === "plans" && (
          <section className="view-section fade-in plans-view">
            {!selectedPlan ? (
              <>
                <div className="greeting-area">
                  <h2>Reading Plans</h2>
                  <p className="date-text">Choose a plan to grow in faith.</p>
                </div>
                <div className="plans-list">
                  {READING_PLANS.map((plan) => (
                    <div
                      key={plan.id}
                      className="plan-card"
                      onClick={() => {
                        setSelectedPlanId(plan.id);
                        setSelectedPlanDayIndex(0);
                        setTimeout(() => {
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }, 10);
                      }}
                    >
                      <div className="plan-card-img" style={{ backgroundImage: `url(${plan.image})` }} />
                      <div className="plan-card-text">
                        <h3>{plan.title}</h3>
                        <p>{plan.description}</p>
                        <span className="plan-card-meta">{plan.days.length} Days</span>
                      </div>
                    </div>
                  ))}
                </div>
                
              </>
            ) : (
              <>
                <div className="plans-header">
                  <button className="icon-btn light-icon" onClick={() => setSelectedPlanId(null)} style={{ border: "none" }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
                  </button>
                  <h2>{selectedPlan.title}</h2>
                </div>

                <div className="plan-days-scroll">
                  {selectedPlan.days.map((_, idx) => {
                    const isDayDone = localStorage.getItem(`verbumora-plan-completed-${selectedPlan.id}-${idx}`) === "true";
                    return (
                      <button
                        key={idx}
                        className={`plan-day-pill ${selectedPlanDayIndex === idx ? "active" : ""} ${isDayDone ? "completed" : ""}`}
                        onClick={() => setSelectedPlanDayIndex(idx)}
                        style={{
                          position: "relative",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: isDayDone ? "bold" : "normal",
                          color: isDayDone ? "var(--color-forest)" : "inherit",
                          borderColor: isDayDone ? "var(--color-gold)" : "inherit",
                        }}
                      >
                        {isDayDone ? (
                          <span style={{ fontSize: "1.1rem", lineHeight: "1" }}>🔥</span>
                        ) : (
                          idx + 1
                        )}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="hero-scripture-card plan-hero-card"
                style={{
                  backgroundImage: selectedPlan.id === "peace"
                    ? `linear-gradient(to bottom, rgba(10, 20, 15, 0.45), rgba(10, 20, 15, 0.80)), url(${peaceImage ? peaceImage : selectedPlan.image})`
                    : selectedPlan.id === "faith"
                      ? `linear-gradient(to bottom, rgba(10, 20, 15, 0.45), rgba(10, 20, 15, 0.80)), url(${faithImage ? faithImage : selectedPlan.image})`
                      : selectedPlan.id === "hope"
                        ? `linear-gradient(to bottom, rgba(10, 20, 15, 0.45), rgba(10, 20, 15, 0.80)), url(${hopeImage ? hopeImage : selectedPlan.image})`
                        : `linear-gradient(to bottom, rgba(10, 20, 15, 0.45), rgba(10, 20, 15, 0.80)), url(${selectedPlan.image})`,
                  backgroundColor: "var(--color-forest)"
                }}
                >
                  <div className="hero-overlay">
                    {loadingPlan ? <p className="status-text" style={{ color: "var(--color-cream)" }}>Loading...</p> : planError ? <p className="status-text" style={{ color: "var(--color-cream)" }}>{planError}</p> : (
                      <div className="scrollable-content">
                        <p className="scripture-text">{formatVerseText(planVerse?.text)}</p>
                        <p className="scripture-ref">— {planVerse?.reference}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="plan-content-box">
                  <h3 className="plan-box-title">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                    Reflection
                  </h3>
                  <p className="plan-box-text">{selectedPlanDay?.reflection}</p>
                </div>

                <div className="plan-content-box">
                  <h3 className="plan-box-title">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2c-.7 0-1.3.4-1.6 1L8.2 7.5c-.3.6-.9 1-1.6 1H5c-.8 0-1.5.7-1.5 1.5v5.5c0 2.5 2 4.5 4.5 4.5h8c2.5 0 4.5-2 4.5-4.5V10c0-.8-.7-1.5-1.5-1.5h-1.6c-.7 0-1.3-.4-1.6-1L13.6 3c-.3-.6-.9-1-1.6-1zm0 2.6 1.8 3.6c.4.8 1.1 1.4 1.9 1.7v6.6c0 1.4-1.1 2.5-2.5 2.5h-2.4c-1.4 0-2.5-1.1-2.5-2.5V9.9c.8-.3 1.5-.9 1.9-1.7L12 4.6z"/>
                    </svg>
                    Prayer
                  </h3>
                  <p className="plan-box-text">{selectedPlanDay?.prayer}</p>
                  
                  <div style={{ display: "flex", justifyContent: "center", width: "100%", marginTop: "1rem" }}>
                    <button
                      className={`gold-hero-btn ${localStorage.getItem(`verbumora-plan-completed-${selectedPlan.id}-${selectedPlanDayIndex}`) === "true" ? "completed" : ""}`}
                      onClick={() => {
                        const planCompletedKey = `verbumora-plan-completed-${selectedPlan.id}-${selectedPlanDayIndex}`;
                        const isPlanDone = localStorage.getItem(planCompletedKey) === "true";
                        if (!isPlanDone) {
                          localStorage.setItem(planCompletedKey, "true");
                          setRefreshTrigger(prev => prev + 1);
                        } else {
                          localStorage.removeItem(planCompletedKey);
                          setRefreshTrigger(prev => prev + 1);
                        }
                      }}
                      style={{
                        width: "50%",
                        margin: "0 auto",
                        backgroundColor: localStorage.getItem(`verbumora-plan-completed-${selectedPlan.id}-${selectedPlanDayIndex}`) === "true" ? "var(--color-sage)" : "var(--color-gold)",
                        color: "var(--color-forest)"
                      }}
                    >
                      {localStorage.getItem(`verbumora-plan-completed-${selectedPlan.id}-${selectedPlanDayIndex}`) === "true" ? "Amen 🙏" : "Amen"}
                    </button>
                  </div>
                </div>

                {/* NEW JOURNAL BOX */}
                {selectedPlanDay && (
                  <div className="plan-content-box" style={{ marginTop: "1.5rem" }}>
                    <h3 className="plan-box-title">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                      My Journal
                    </h3>
                    
                    {(() => {
                      const currentPlanNoteKey = `plan-${selectedPlan.id}-journal`;
                      const existingNote = getNote(currentPlanNoteKey);
                      
                      return (
                        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                          {existingNote ? (
                            <button
                              onClick={() => { setPlanNoteKey(currentPlanNoteKey); setPlanNoteEditorOpen(true); }}
                              style={{
                                backgroundColor: "rgba(0,0,0,0.02)",
                                padding: "1rem",
                                borderRadius: "8px",
                                cursor: "pointer",
                                border: "1px solid rgba(0,0,0,0.05)",
                                width: "100%",
                                textAlign: "left",
                                display: "flex",
                                flexDirection: "column",
                                fontFamily: "inherit"
                              }}
                            >
                              <p style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: "0.95rem", color: "var(--color-forest)", width: "100%" }}>
                                {existingNote.text}
                              </p>
                              <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.75rem", color: "var(--color-sage)", textAlign: "right", width: "100%" }}>
                                Tap to edit
                              </p>
                            </button>
                          ) : (
                            <button
                              onClick={() => { setPlanNoteKey(currentPlanNoteKey); setPlanNoteEditorOpen(true); }}
                              style={{
                                padding: "1rem",
                                background: "transparent",
                                border: "1px dashed var(--color-sage)",
                                borderRadius: "8px",
                                color: "var(--color-sage)",
                                cursor: "pointer",
                                width: "100%",
                                display: "flex",
                                justifyContent: "center",
                                alignItems: "center",
                                gap: "0.5rem",
                                fontFamily: "inherit",
                                fontSize: "0.95rem"
                              }}
                            >
                              ✎ Add a note for Day {selectedPlanDayIndex + 1}
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                  
                )}


              </>
            )}
          </section>
        )}

        {activeTab === "read" && (
          <section className="view-section fade-in read-view">
            <div className="greeting-area">
              <h2>Verbum</h2>
              <p className="date-text">A little more of God's Word</p>
            </div>

            {loadingContext && (
              <p className="context-status">Preparing the surrounding verses...</p>
            )}

            {verseContext?.previous && !loading && !error && (
              <article className="context-verse context-before">
                <span className="context-eyebrow">VERSE</span>
                <p className="context-scripture-text">
                  {verseContext.previous.text}
                </p>
                <p className="context-reference">
                  {verseContext.previous.reference}
                </p>
              </article>
            )}

            <article className="reading-card reading-card-main">
              <div className="reading-card-header">
                <div>
                  <span className="reading-eyebrow">
                    {viewingDate ? "SCRIPTURE FOR THIS DAY" : "TODAY'S SCRIPTURE"}
                  </span>
                  <h3 className="reading-reference">
                    {reference}
                  </h3>
                </div>
                <span className="reading-translation">
                  {BIBLE_TRANSLATIONS[selectedTranslation].abbreviation}
                </span>
              </div>

              {loading ? (
                <p className="reading-status">Loading Scripture...</p>
              ) : error ? (
                <p className="reading-status reading-error">{error}</p>
              ) : (
                <>
                  <div className="reading-divider" />
                 <p className="reading-scripture-text">
                  {formatVerseText(verse?.text)}
                </p>
                </>
              )}

              <div className="reading-actions">
                <button
                  className="icon-btn light-icon"
                  onClick={() =>
                    toggleSave({
                      type: "verse",
                      text: verse?.text || "",
                      reference: verse?.reference,
                    })
                  }
                  disabled={!verse}
                  aria-label="Save Scripture"
                  title="Save verse"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill={isSaved(verse?.text || "") ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </button>
                <button
                  className="icon-btn light-icon"
                  onClick={() =>
                    void handleShare(
                      "read",
                      undefined,
                      undefined,
                      undefined,
                      viewingDate
                        ? displayDate.toLocaleDateString("en-US", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                          })
                        : undefined
                    )
                  }
                  disabled={isSharing || !verse}
                  aria-label="Share Scripture"
                  title="Share verse"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <polyline points="16 6 12 2 8 6" />
                    <line x1="12" y1="2" x2="12" y2="15" />
                  </svg>
                </button>
              </div>
            </article>

            {verseContext?.next && !loading && !error && (
              <article className="context-verse context-after">
                <span className="context-eyebrow">VERSE</span>
                <p className="context-scripture-text">
                  {verseContext.next.text}
                </p>
                <p className="context-reference">
                  {verseContext.next.reference}
                </p>
              </article>
            )}

            {contextError && !loading && !error && (
              <p className="context-status context-error">
                The surrounding verses could not be loaded. The main Scripture is still available.
              </p>
            )}

            <p className="reading-prompt">
              Take a moment. Read slowly, and notice how the verses connect.
            </p>
          </section>
        )}

        {activeTab === "reflect" && (
          <section className="view-section fade-in">
            <div className="greeting-area">
              <h2>Reflect.</h2>
              <p className="date-text">
                {viewingDate ? "Reflection for this day" : "A Moment of Reflection"}
              </p>
            </div>

                <div
                  key={reflectionImage} 
                  className="hero-scripture-card"
                  style={{
                    backgroundImage: reflectionImage
                      ? `linear-gradient(to bottom, rgba(10, 20, 15, 0.65), rgba(10, 20, 15, 0.9)), url(${reflectionImage})`
                      : "none",
                    backgroundColor: reflectionImage
                      ? "transparent"
                      : "var(--color-forest)",
                  }}
>
              <div className="hero-overlay">
                <span className="card-label">
                  {viewingDate ? "REFLECTION FOR THIS DAY" : "TODAY'S REFLECTION"}
                </span>
                <div className="scrollable-content">
                  <p
                    className="scripture-text"
                    style={{ fontSize: "1.35rem", fontStyle: "italic", lineHeight: 1.5 }}
                  >
                    “{reflection}”
                  </p>
                </div>
              </div>

              {/* Save + Share buttons now at top-right */}
<div
  style={{
    position: "absolute",
    top: "1rem",
    right: "1rem",
    display: "flex",
    gap: "0.4rem",
    zIndex: 10,
  }}
>
                <button
                  className="icon-btn dark-icon"
                  onClick={() => toggleSave({ type: "reflection", text: reflection })}
                  aria-label="Save reflection"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill={isSaved(reflection) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </button>
                <button
                  className="icon-btn dark-icon"
                  onClick={() =>
                    void handleShare(
                      "reflect",
                      undefined,
                      undefined,
                      undefined,
                      viewingDate
                        ? displayDate.toLocaleDateString("en-US", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                          })
                        : undefined
                    )
                  }
                  disabled={isSharing}
                  aria-label="Share reflection"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <polyline points="16 6 12 2 8 6" />
                    <line x1="12" y1="2" x2="12" y2="15" />
                  </svg>
                </button>
              </div>

              {reflectionAttribution && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "0",
                    left: "0",
                    right: "0",
                    padding: "4px 8px",
                    background: "rgba(0,0,0,0.4)",
                    fontSize: "10px",
                    color: "rgba(255,255,255,0.8)",
                    textAlign: "right",
                    zIndex: 5,
                  }}
                >
                  Photo by{" "}
                  <a
                    href={reflectionAttribution.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "white", textDecoration: "underline" }}
                  >
                    {reflectionAttribution.name}
                  </a>{" "}
                  on Unsplash
                </div>
              )}
            </div>

            {/* Note Section */}
            <div style={{ marginTop: "1.5rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
              
              <button
                className="reflect-add-note"
                onClick={() => openNoteEditor(dateKey)}
              >
                {hasNote(dateKey) ? "✎ Edit note" : "✎ Add a note"}
              </button>

              {/* Show the saved note here */}
              {hasNote(dateKey) && (
                <div 
                  className="displayed-note-card"
                  onClick={() => openNoteEditor(dateKey)}
                >
                  <h4 style={{ margin: "0 0 8px 0", color: "var(--color-forest)", fontSize: "1rem", fontFamily: "Playfair Display, serif" }}>
                    My Note
                  </h4>
                  <p style={{ margin: 0, color: "#555", lineHeight: "1.5", fontSize: "0.95rem", whiteSpace: "pre-wrap" }}>
                    {getNote(dateKey)?.text}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "pray" && (
          <section className="view-section fade-in">
            <div className="greeting-area">
              <h2>Ora</h2>
              <p className="date-text">
                {viewingDate ? "Prayer for this day" : "A Moment of Prayer"}
              </p>
            </div>

                <div
                  key={prayerImage}
                  className="hero-scripture-card"
                  style={{
                    backgroundImage: prayerImage 
                      ? `linear-gradient(to bottom, rgba(10, 20, 15, 0.65), rgba(10, 20, 15, 0.9)), url(${prayerImage})` 
                      : "none",
                    backgroundColor: prayerImage
                      ? "transparent"
                      : "var(--color-forest)",
                  }}
                >
              <div className="hero-overlay">
                <span className="card-label">
                  {viewingDate ? "PRAYER FOR THIS DAY" : "TODAY'S PRAYER"}
                </span>
                <div className="scrollable-content">
                  <p
                    className="scripture-text"
                    style={{ fontSize: "1.35rem", fontStyle: "italic", lineHeight: 1.5 }}
                  >
                    {prayer}
                  </p>
                </div>

                <div
                  className="card-actions row-actions"
                  style={{ 
                    marginTop: "1rem", 
                    width: "100%", 
                    minHeight: "44px", 
                    display: "flex", 
                    justifyContent: "center",
                    alignItems: "center",
                    paddingBottom: "1rem" 
                  }}
                >
                  <button
                    className={`gold-hero-btn ${isCompleted ? "completed" : ""}`}
                    onClick={handleToggleAmen}
                    style={{
                      width: "auto",          // Let it size to the text
                      minWidth: "160px",      // But give it a nice minimum width
                      padding: "0.75rem 2.5rem", // Comfy padding
                      height: "auto",         // Remove fixed 54px height
                      fontSize: "1.1rem",
                      margin: "0 auto",
                      backgroundColor: isCompleted
                        ? "var(--color-sage)"
                        : "var(--color-gold)",
                      color: "var(--color-forest)",
                      borderRadius: "100px", // Ensures perfect pill shape
                    }}
                  >
                    {isCompleted ? "Amen 🙏" : "Amen"}
                  </button>
                </div>
              </div>

              {/* Save + Share buttons now at top-right */}
 <div
  style={{
    position: "absolute",
    top: "0.75rem",
    right: "0.75rem",
    display: "flex",
    gap: "0.4rem",
    zIndex: 10,
  }}
>
                <button
                  className="icon-btn dark-icon"
                  onClick={() => toggleSave({ type: "prayer", text: prayer })}
                  aria-label="Save prayer"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill={isSaved(prayer) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </button>
                <button
                  className="icon-btn dark-icon"
                  onClick={() =>
                    void handleShare(
                      "pray",
                      undefined,
                      undefined,
                      undefined,
                      viewingDate
                        ? displayDate.toLocaleDateString("en-US", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                          })
                        : undefined
                    )
                  }
                  disabled={isSharing}
                  aria-label="Share prayer"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <polyline points="16 6 12 2 8 6" />
                    <line x1="12" y1="2" x2="12" y2="15" />
                  </svg>
                </button>
              </div>

              {prayerAttribution && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "0",
                    left: "0",
                    right: "0",
                    padding: "4px 8px",
                    background: "rgba(0,0,0,0.4)",
                    fontSize: "10px",
                    color: "rgba(255,255,255,0.8)",
                    textAlign: "right",
                    zIndex: 5,
                  }}
                >
                  Photo by{" "}
                  <a
                    href={prayerAttribution.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "white", textDecoration: "underline" }}
                  >
                    {prayerAttribution.name}
                  </a>{" "}
                  on Unsplash
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <nav className="bottom-nav">
        <button
          onClick={() => navigateTo("home")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            border: "none",
            outline: "none",
            cursor: "pointer",
            padding: "0.25rem",
            gap: "0.2rem",
            color: activeTab === "home" ? "var(--color-forest)" : "var(--color-sage)",
            fontFamily: "var(--font-body)",
            fontSize: "0.65rem",
            fontWeight: 500,
            WebkitTapHighlightColor: "transparent"
          }}
        >
          <span style={{ fontSize: "1.3rem", lineHeight: "1" }}>🏠</span>
          <span>Home</span>
        </button>

        <button
          onClick={() => navigateTo("read")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            border: "none",
            outline: "none",
            cursor: "pointer",
            padding: "0.25rem",
            gap: "0.2rem",
            color: activeTab === "read" ? "var(--color-forest)" : "var(--color-sage)",
            fontFamily: "var(--font-body)",
            fontSize: "0.65rem",
            fontWeight: 500,
            WebkitTapHighlightColor: "transparent"
          }}
        >
          <span style={{ fontSize: "1.3rem", lineHeight: "1" }}>📖</span>
          <span>Read</span>
        </button>

        <button
          onClick={() => navigateTo("reflect")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            border: "none",
            outline: "none",
            cursor: "pointer",
            padding: "0.25rem",
            gap: "0.2rem",
            color: activeTab === "reflect" ? "var(--color-forest)" : "var(--color-sage)",
            fontFamily: "var(--font-body)",
            fontSize: "0.65rem",
            fontWeight: 500,
            WebkitTapHighlightColor: "transparent"
          }}
        >
          <span style={{ fontSize: "1.3rem", lineHeight: "1" }}>🌿</span>
          <span>Reflect</span>
        </button>

        <button
          onClick={() => navigateTo("pray")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            border: "none",
            outline: "none",
            cursor: "pointer",
            padding: "0.25rem",
            gap: "0.2rem",
            color: activeTab === "pray" ? "var(--color-forest)" : "var(--color-sage)",
            fontFamily: "var(--font-body)",
            fontSize: "0.65rem",
            fontWeight: 500,
            WebkitTapHighlightColor: "transparent"
          }}
        >
          <span style={{ fontSize: "1.3rem", lineHeight: "1" }}>🙏</span>
          <span>Pray</span>
        </button>
        <button
          onClick={() => navigateTo("plans")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            border: "none",
            outline: "none",
            cursor: "pointer",
            padding: "0.25rem",
            gap: "0.2rem",
            color: activeTab === "plans" ? "var(--color-forest)" : "var(--color-sage)",
            fontFamily: "var(--font-body)",
            fontSize: "0.65rem",
            fontWeight: 500,
            WebkitTapHighlightColor: "transparent"
          }}
        >
          <span style={{ fontSize: "1.3rem", lineHeight: "1" }}>🗓️</span>
          <span>Plans</span>
        </button>

      </nav>

{/* Settings Modal */}
{showSettings && (
  <div className="calendar-overlay" onClick={() => { setShowSettings(false); setSettingsScreen("settings"); }}>
    <div
      className="calendar-modal"
      onClick={(event) => event.stopPropagation()}
      style={{ maxHeight: "90vh", overflowY: "auto", padding: "0", display: "flex", flexDirection: "column" }}
    >
      <div
        className="calendar-header"
        style={{
          padding: "1.5rem 1.5rem 1rem 1.5rem",
          position: "sticky",
          top: 0,
          backgroundColor: "var(--color-cream)",
          zIndex: 10,
          borderBottom: "1px solid rgba(0,0,0,0.05)",
        }}
      >
        {settingsScreen !== "settings" ? (
          <button
            className="icon-btn light-icon"
            onClick={() => setSettingsScreen("settings")}
            aria-label="Back to settings"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        ) : (
          <div style={{ width: "20px" }} />
        )}

        <h2 style={{ margin: 0, fontSize: "1.5rem" }}>
          {settingsScreen === "settings"
            ? "Settings"
            : settingsScreen === "about"
              ? "About Verbumora"
              : settingsScreen === "privacy"
                ? "Privacy Policy"
                : settingsScreen === "data"
                  ? "Data & Backup"
                  : "Terms of Service"}
        </h2>

        <button
          className="icon-btn light-icon"
          onClick={() => { setShowSettings(false); setSettingsScreen("settings"); }}
          aria-label="Close settings"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* SETTINGS SCREEN */}
      {settingsScreen === "settings" && (
        
        <div style={{ padding: "1.5rem", fontSize: "0.75rem"}}>
           <p>© 2026 Verbumora LLC | Word + Prayer™</p>
          <div style={{ marginBottom: "2rem" }}>
            <h3 style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-sage)", marginBottom: "0.5rem" }}>           
          Bible Translation
            </h3>
            <select
              className="translation-select"
              value={selectedTranslation}
              onChange={(event) => setSelectedTranslation(event.target.value as BibleTranslationId)}
              style={{
                width: "50%",
                padding: "0.5rem 0.75rem",
                borderRadius: "8px",
                border: "1px solid rgba(0,0,0,0.15)",
                fontSize: "1rem",
                backgroundColor: "white",
                fontFamily: "inherit",
                color: "var(--color-forest)",
                cursor: "pointer",
              }}
            >
              {Object.entries(BIBLE_TRANSLATIONS).map(([id, translation]) => (
                <option key={id} value={id}>{translation.abbreviation}</option>
              ))}
            </select>
            <p style={{ fontSize: "0.75rem", color: "var(--color-sage)", marginTop: "0.5rem" }}>
              Scripture provided by{" "}
              <a href="https://api.bible" target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-sage)" }}>
                API.Bible
              </a>
            </p>
          </div>

          <div style={{ marginBottom: "2rem" }}>
            <h3 style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-sage)", marginBottom: "0.5rem" }}>
              Daily Reminder
            </h3>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
              <span style={{ fontSize: "0.9rem", color: "var(--color-forest)" }}>
                {notificationGranted ? "Enabled" : "Disabled"}
              </span>
              <span style={{ fontSize: "0.8rem", color: notificationGranted ? "green" : "red" }}>
                {notificationGranted ? "✓" : "✗"}
              </span>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                type="time"
                value={reminderTime}
                onChange={(event) => setReminderTime(event.target.value)}
                style={{
                  flex: 1,
                  padding: "0.5rem 0.75rem",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  fontSize: "1rem",
                  backgroundColor: "white",
                  fontFamily: "inherit",
                  color: "var(--color-forest)",
                  cursor: "pointer",
                }}
              />
              <button
                onClick={() => void handleSaveReminder()}
                style={{
                  padding: "0 1.25rem",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "var(--color-forest)",
                  color: "white",
                  fontWeight: 600,
                  cursor: "pointer",
                  fontSize: "0.9rem",
                }}
              >
                Set
              </button>
            </div>
          </div>

          <div
            style={{
              marginTop: "1rem",
              paddingTop: "1rem",
              borderTop: "1px solid rgba(0,0,0,0.1)",
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem",
              justifyContent: "center",
            }}
          >
            
            <button
              onClick={() => setSettingsScreen("about")}
              style={{
                flex: "1 1 auto",
                padding: "0.5rem 0.75rem",
                background: "transparent",
                border: "1px solid var(--color-forest)",
                borderRadius: "100px",
                color: "var(--color-forest)",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              About
            </button>

            <button
              onClick={() => setSettingsScreen("privacy")}
              style={{
                flex: "1 1 auto",
                padding: "0.5rem 0.75rem",
                background: "transparent",
                border: "1px solid var(--color-forest)",
                borderRadius: "100px",
                color: "var(--color-forest)",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              Privacy
            </button>

            <button
              onClick={() => setSettingsScreen("terms")}
              style={{
                flex: "1 1 auto",
                padding: "0.5rem 0.75rem",
                background: "transparent",
                border: "1px solid var(--color-forest)",
                borderRadius: "100px",
                color: "var(--color-forest)",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              Terms
            </button>

            <a
              href="mailto:verbumora@gmail.com?subject=Verbumora%20Support"
              style={{
                flex: "1 1 auto",
                padding: "0.5rem 0.75rem",
                background: "transparent",
                border: "1px solid var(--color-forest)",
                borderRadius: "100px",
                color: "var(--color-forest)",
                fontSize: "0.85rem",
                fontWeight: 600,
                textDecoration: "none",
                textAlign: "center",
                boxSizing: "border-box",
              }}
            >
              Contact US
            </a>
          </div>

          <div style={{ marginTop: "2rem", marginBottom: "1rem" }}>
            <h3
              style={{
                fontSize: "0.75rem",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                color: "var(--color-sage)",
                marginBottom: "0.5rem",
              }}
            >
              Data & Backup
            </h3>
            <button
              onClick={() => setSettingsScreen("data")}
              style={{
                padding: "0.75rem",
                width: "100%",
                background: "transparent",
                border: "1px solid var(--color-forest)",
                borderRadius: "8px",
                color: "var(--color-forest)",
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              Backup & Restore
            </button>
          </div>

        </div>
      )}

      {/* DATA SCREEN */}
      {settingsScreen === "data" && (
        <div style={{ padding: "1.5rem" }}>
          <p style={{ fontSize: "0.9rem", color: "var(--color-sage)", marginBottom: "1.5rem", lineHeight: 1.5, textAlign: "center" }}>
            Export your journal and saved verses as a printable text file, or restore them from a previous backup. Your data never leaves your device unless you export it.
          </p>

          {/* EXPORT BUTTON */}
          <button
            onClick={() => {
              const savedVersesText = savedItems.length > 0 
                ? savedItems.map(item => `[${item.type.toUpperCase()}] ${item.text}\n${item.reference ? `- ${item.reference}` : ''}\nSaved on: ${item.date}`).join("\n\n")
                : "No saved verses yet.";

              const rawNotes = localStorage.getItem("verbumora-notes");
              const notes = rawNotes ? JSON.parse(rawNotes) : {};
              const sortedDates = Object.keys(notes).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
              
               const notesText = sortedDates.length > 0
                ? sortedDates.map(dateKey => {
                    let prettyDate = "";
                    
                    // 1. Check if it's a Plan Journal
                    if (dateKey.startsWith("plan-")) {
                      const parts = dateKey.split("-");
                      const planId = parts[1];
                      if (planId) {
                        const planName = planId.charAt(0).toUpperCase() + planId.slice(1);
                        prettyDate = `${planName} Plan Journal`;
                      } else {
                        prettyDate = "Plan Journal";
                      }
                    } else {
                      // 2. It's a regular Daily Note
                      const parsedDate = new Date(dateKey + "T00:00:00");
                      if (!isNaN(parsedDate.getTime())) {
                        prettyDate = parsedDate.toLocaleDateString("en-US", { 
                          weekday: "long", 
                          month: "long", 
                          day: "numeric", 
                          year: "numeric" 
                        });
                      } else {
                        prettyDate = dateKey; // Fallback
                      }
                    }
                    
                    return `Date: ${prettyDate}\nNote:\n${notes[dateKey].text}`;
                  }).join("\n\n--------------------------------------------------\n\n")
                : "No notes yet.";

              const finalText = `--- MY VERBUMORA JOURNAL & SAVED VERSES ---\n\n==================================================\nMY DAILY NOTES\n==================================================\n\n${notesText}\n\n==================================================\nSAVED VERSES & PRAYERS\n==================================================\n\n${savedVersesText}`;

              const blob = new Blob([finalText], { type: "text/plain;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `verbumora-export-${new Date().toISOString().split('T')[0]}.txt`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            style={{ 
              padding: "0.75rem", 
              width: "100%", 
              height: "56px", // Force same height
              background: "transparent", 
              border: "1px solid var(--color-forest)", 
              borderRadius: "8px", 
              color: "var(--color-forest)", 
              fontWeight: 600, 
              cursor: "pointer", 
              display: "flex", 
              justifyContent: "center", 
              alignItems: "center", 
              gap: "0.5rem", 
              marginBottom: "0.5rem",
              fontSize: "0.95rem",
              whiteSpace: "nowrap" // Prevents text wrapping
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            Export Backup (.txt)
          </button>

          {/* RESTORE LABEL & INPUT */}
          <label 
            style={{ 
              padding: "0.75rem", 
              width: "100%", 
              height: "56px", // Force same height
              background: "transparent", 
              border: "1px solid var(--color-forest)", 
              borderRadius: "8px", 
              color: "var(--color-forest)", 
              fontWeight: 600, 
              cursor: "pointer", 
              display: "flex", 
              justifyContent: "center", 
              alignItems: "center", 
              gap: "0.5rem", 
              boxSizing: "border-box",
              fontSize: "0.95rem",
              whiteSpace: "nowrap" // Prevents text wrapping
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            Restore Backup (.txt)
            <input 
              type="file" 
              accept=".txt" 
              style={{ display: "none" }} 
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = (event) => {
                  const text = event.target?.result as string;
                  if (!text) return;

                  const restoredNotes: Record<string, { text: string; updatedAt: number }> = {};
                  
                  const regex = /Date:\s*(.*?)\s*\nNote:\s*\n([\s\S]*?)(?=\n--------------------------------------------------|\n\n==================|$)/g;
                  
                  let match;
                  while ((match = regex.exec(text)) !== null) {
                    const prettyDate = match[1].trim();
                    const noteText = match[2].trim();
                    
let dateKey = "";
if (prettyDate.includes("Plan Journal")) {
  // Reverse "Peace Plan Journal" back to "plan-peace-journal"
  const planName = prettyDate.split(" ")[0].toLowerCase();
  dateKey = `plan-${planName}-journal`;
} else {
  const parsedDate = new Date(prettyDate);
  if (!isNaN(parsedDate.getTime())) {
    const year = parsedDate.getFullYear();
    const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
    const day = String(parsedDate.getDate()).padStart(2, '0');
    dateKey = `${year}-${month}-${day}`;
  }
}

if (dateKey && noteText) {
  restoredNotes[dateKey] = {
    text: noteText,
    updatedAt: Date.now()
  };
}
                  }

                  if (Object.keys(restoredNotes).length === 0) {
                    alert("Could not find any notes in this file. Make sure it's a Verbumora notes backup.");
                    return;
                  }

                  const existingRaw = localStorage.getItem("verbumora-notes");
                  const existingNotes = existingRaw ? JSON.parse(existingRaw) : {};
                  const mergedNotes = { ...existingNotes, ...restoredNotes };
                  
                  localStorage.setItem("verbumora-notes", JSON.stringify(mergedNotes));
                  alert(`Successfully restored ${Object.keys(restoredNotes).length} notes! The app will now refresh.`);
                  
                  window.location.reload();
                };
                reader.readAsText(file);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      )}

      {/* ABOUT SCREEN */}
      {settingsScreen === "about" && (
        <div style={{ padding: "0 1rem 6rem 1rem" }}>
          <h3 style={{ color: "var(--color-forest)", marginBottom: "0.5rem" }}>Verbum + Ora</h3>
          <p style={{ fontSize: "0.95rem", lineHeight: "1.6", color: "var(--color-sage)", marginBottom: "1.5rem" }}>
            His Word + Prayer. We built this app to help you grow closer to God through daily Scripture, meaningful reflection, and honest prayer.
          </p>

          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>Our Mission</h4>
          <p style={{ fontSize: "0.9rem", lineHeight: "1.5", color: "var(--color-sage)", marginBottom: "1.5rem" }}>
            To provide a quiet, focused space for you to connect with God every day, removing the noise so you can clearly hear His voice.
          </p>

          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>Our Vision</h4>
          <p style={{ fontSize: "0.9rem", lineHeight: "1.5", color: "var(--color-sage)", marginBottom: "1.5rem" }}>
            A world transformed by the daily presence of God, where hearts are anchored in peace and minds are renewed by His Word.
          </p>

          <div style={{ marginTop: "0rem", paddingTop: "1rem", borderTop: "0px solid rgba(0,0,0,0.1)", textAlign: "center" }}>
            <p style={{ fontSize: "0.75rem", color: "var(--color-sage)" }}>
              Version 1.0.0 <p> • © 2026 Verbumora LLC | Word + Prayer™  • </p>
            </p>


          </div>
        </div>
      )}

      {/* PRIVACY SCREEN */}
      {settingsScreen === "privacy" && (
        <div style={{ padding: "0 1rem 6rem 1rem", fontSize: "0.9rem", lineHeight: "1.6", color: "var(--color-sage)" }}>
          <p style={{ marginBottom: "1rem" }}>
            Verbumora respects your privacy. This app does not collect, sell, or share your personal information.
          </p>
          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>What we store</h4>
          <p style={{ marginBottom: "1rem" }}>
            All preferences (translation, reminder time, saved verses, reading progress) are stored locally in your browser using <strong>localStorage</strong>. Nothing is sent to a server.
          </p>
          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>Third-party services</h4>
          <p style={{ marginBottom: "1rem" }}>
            Scripture text is retrieved from <a href="https://api.bible" target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-forest)" }}>API.Bible</a>. Background photos are from <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-forest)" }}>Unsplash</a>. These services may log standard request data (IP, user agent) per their own policies.
          </p>
          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>Notifications</h4>
          <p style={{ marginBottom: "1rem" }}>
            If you enable daily reminders, the browser schedules a local notification. No data leaves your device.
          </p>
          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>Contact</h4>
<p style={{ marginBottom: "0.25rem" }}>Questions?</p>
<p>
  Email <a href="mailto:verbumora@gmail.com" style={{ color: "var(--color-forest)" }}>verbumora@gmail.com</a>.
</p>
        </div>
      )}

      {/* TERMS SCREEN */}
      {settingsScreen === "terms" && (
        <div style={{ padding: "0 1rem 6rem 1rem", fontSize: "0.9rem", lineHeight: "1.6", color: "var(--color-sage)" }}>
          <p style={{ marginBottom: "1rem" }}>By using Verbumora, you agree to these terms.</p>
          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>Use of the app</h4>
          <p style={{ marginBottom: "1rem" }}>
            Verbumora is provided for personal, non-commercial devotional use. You may not redistribute the app or its content for profit.
          </p>
          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>Scripture</h4>
          <p style={{ marginBottom: "1rem" }}>
            Bible translations are provided by API.Bible and remain the property of their respective copyright holders. Please respect each translation's licensing terms.
          </p>
          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>No warranty</h4>
          <p style={{ marginBottom: "1rem" }}>
            The app is provided "as is" without warranties of any kind. We are not liable for any loss arising from its use.
          </p>
          <h4 style={{ color: "var(--color-forest)", marginBottom: "0.25rem" }}>Changes</h4>
          <p>We may update these terms from time to time. Continued use of the app constitutes acceptance of any changes.</p>
        </div>
      )}
    </div>
  </div>
)}

       {/* Saved Items Modal */}
      {showSavedModal && (
        <div className="calendar-overlay" onClick={() => setShowSavedModal(false)}>
          <div
            className="calendar-modal"
            onClick={(event) => event.stopPropagation()}
            style={{ maxHeight: "80vh", overflowY: "auto", display: "flex", flexDirection: "column" }}
          >
            <div className="calendar-header" style={{ position: "sticky", top: 0, background: "var(--color-cream)", zIndex: 10 }}>
              <h2>Saved Items</h2>
              <button
                className="icon-btn light-icon"
                onClick={() => setShowSavedModal(false)}
                aria-label="Close saved items"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="18" x2="18" y2="6" />
                </svg>
              </button>
            </div>

            <div style={{ padding: "1rem" }}>
              <div className="saved-tabs">
                <button
                  className={savedView === "saved" ? "saved-tab active" : "saved-tab"}
                  onClick={() => setSavedView("saved")}
                >
                  Saved
                </button>
                <button
                  className={savedView === "notes" ? "saved-tab active" : "saved-tab"}
                  onClick={() => setSavedView("notes")}
                >
                  Notes
                </button>
              </div>

              {savedView === "saved" && (
                <>
                  {savedItems.length === 0 ? (
                    <div className="empty-state" style={{ padding: "2rem 1rem" }}>
                      <p>No saved items yet.</p>
                      <span>
                        Tap the bookmark icon on any verse or prayer to save it here.
                      </span>
                    </div>
                  ) : (
                    <div className="saved-list">
                      {savedItems.map((item) => (
                        <div key={item.id} className="saved-card">
                          <div className="saved-card-header">
                            <span className="saved-badge">{item.type.toUpperCase()}</span>
                            <span className="saved-date">{item.date}</span>
                            <button
                              className="icon-btn light-icon small-icon"
                              onClick={() => toggleSave(item)}
                              aria-label="Remove saved item"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                              </svg>
                            </button>
                          </div>
                          <p className="saved-text">“{item.text}”</p>
                          {item.reference && (
                            <p className="saved-ref">{item.reference}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {savedView === "notes" && (
                <div className="notes-list">
                  {listNotes().length === 0 && (
                    <div className="notes-empty">
                      No notes yet. Tap “Add a note” on any daily reflection or reading plan to start.
                    </div>
                  )}
                  {listNotes().map(({ dateKey: dk, note }) => {
                    // 1. Check if this is a plan note
                    const isPlanNote = dk.startsWith("plan-");
                    let displayDate = "";

                    if (isPlanNote) {
                      // Format: "plan-peace-journal" -> "Peace Plan Journal"
                      const parts = dk.split("-");
                      const planId = parts[1];
                      const planName = planId.charAt(0).toUpperCase() + planId.slice(1);
                      displayDate = `${planName} Plan Journal`;
                    } else {
                      // 2. Otherwise, format as a normal date (Daily Reflections)
                      displayDate = new Date(dk + "T00:00:00").toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      });
                    }

                    return (
                      <button
                        key={dk}
                        className="note-card"
                        onClick={() => openNoteEditor(dk)}
                      >
                        <div className="note-card-date">
                          {displayDate}
                        </div>
                        <div className="note-card-text">
                          {note.text.length > 120
                            ? note.text.slice(0, 120) + "…"
                            : note.text}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="calendar-overlay" onClick={() => setShowShareModal(false)}>
          <div
            className="calendar-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "400px", width: "90%" }}
          >
            <div className="calendar-header">
              <h2>Share</h2>
              <button
                className="icon-btn light-icon"
                onClick={() => setShowShareModal(false)}
                aria-label="Close share modal"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {modalShareData?.dataUrl ? (
                <div
                  style={{
                    width: "100%",
                    borderRadius: "12px",
                    overflow: "hidden",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  }}
                >
                  <img
                    src={modalShareData.dataUrl}
                    alt="Share preview"
                    style={{ width: "100%", display: "block" }}
                  />
                </div>
              ) : (
                <div
                  style={{
                    width: "100%",
                    padding: "1.5rem",
                    borderRadius: "12px",
                    background: "var(--color-forest)",
                    color: "var(--color-cream)",
                    textAlign: "center",
                    fontSize: "1rem",
                    fontStyle: "italic",
                    lineHeight: 1.5,
                  }}
                >
                  {modalShareData?.text}
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-around",
                  alignItems: "center",
                  padding: "0.5rem 0",
                }}
              >

                {/* Facebook */}
                <button
                  onClick={executeFacebookShare}
                  aria-label="Share to Facebook"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "0.4rem",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--color-forest)",
                    fontFamily: "var(--font-body)",
                    fontSize: "0.75rem",
                    fontWeight: 500,
                  }}
                >
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      borderRadius: "50%",
                      backgroundColor: "#1877F2",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                    }}
                  >
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </div>
                  Facebook
                </button>

                {/* Instagram */}
                <button
                  onClick={executeNativeShare}
                  aria-label="Share to Instagram"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "0.4rem",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--color-forest)",
                    fontFamily: "var(--font-body)",
                    fontSize: "0.75rem",
                    fontWeight: 500,
                  }}
                >
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      borderRadius: "50%",
                      background:
                        "linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                    }}
                  >
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </div>
                  Instagram
                </button>

                {/* Native Share */}
                <button
                  onClick={executeNativeShare}
                  aria-label="Share via device"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "0.4rem",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--color-forest)",
                    fontFamily: "var(--font-body)",
                    fontSize: "0.75rem",
                    fontWeight: 500,
                  }}
                >
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      borderRadius: "50%",
                      backgroundColor: "var(--color-forest)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                    }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                      <polyline points="16 6 12 2 8 6" />
                      <line x1="12" y1="2" x2="12" y2="15" />
                    </svg>
                  </div>
                  Share
                </button>

                {/* Download */}
                <button
                  onClick={executeDownload}
                  aria-label="Download image"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "0.4rem",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--color-forest)",
                    fontFamily: "var(--font-body)",
                    fontSize: "0.75rem",
                    fontWeight: 500,
                  }}
                >
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      borderRadius: "50%",
                      backgroundColor: "var(--color-forest)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                    }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </div>
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Note Editor Modal */}
<NoteEditor
  isOpen={noteEditorOpen}
  dateKey={noteEditorDateKey ?? dateKey}
  existing={getNote(noteEditorDateKey ?? dateKey) || undefined}
  onClose={() => {
    setNoteEditorOpen(false);
    setNoteEditorDateKey(null);
  }}
  onSave={(text) => saveNote(noteEditorDateKey ?? dateKey, text)}
  onDelete={() => deleteNote(noteEditorDateKey ?? dateKey)}
/>

      {/* Daily Note Editor Modal */}
      <NoteEditor
        isOpen={noteEditorOpen}
        dateKey={noteEditorDateKey ?? dateKey}
        existing={getNote(noteEditorDateKey ?? dateKey) || undefined}
        onClose={() => {
          setNoteEditorOpen(false);
          setNoteEditorDateKey(null);
        }}
        onSave={(text) => saveNote(noteEditorDateKey ?? dateKey, text)}
        onDelete={() => deleteNote(noteEditorDateKey ?? dateKey)}
      />

      {/* 👇 ADD THIS: Plan Note Editor Modal */}
      <NoteEditor
        isOpen={planNoteEditorOpen}
        dateKey={planNoteKey ?? "plan-journal"}
        existing={(planNoteKey ? getNote(planNoteKey) : undefined) || undefined}
        onClose={() => {
          setPlanNoteEditorOpen(false);
          setPlanNoteKey(null);
        }}
        onSave={(text) => {
          if (planNoteKey) saveNote(planNoteKey, text);
        }}
        onDelete={() => {
          if (planNoteKey) deleteNote(planNoteKey);
        }}
      />

       {/* Calendar Modal */}
      {showCalendar && (
        <div className="calendar-overlay" onClick={closeCalendar}>
          <div className="calendar-modal" onClick={(event) => event.stopPropagation()}>
            
            <div 
              className="calendar-header" 
              style={{ 
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: "center",
                paddingBottom: "1rem",
                position: "relative" // Needed for the dropdown positioning
              }}
            >
              <button
                className="icon-btn light-icon"
                onClick={() => {
                  const prevMonth = new Date(calendarDate);
                  prevMonth.setMonth(prevMonth.getMonth() - 1);
                  setCalendarDate(prevMonth);
                  setShowMonthPicker(false);
                }}
                aria-label="Previous month"
                style={{ border: "none" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>

              {/* CLICKABLE MONTH TITLE */}
              <button 
                onClick={() => setShowMonthPicker(!showMonthPicker)}
                style={{ 
                  background: "none", 
                  border: "none", 
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  fontFamily: "inherit",
                  padding: "0.5rem"
                }}
              >
                <h2 style={{ margin: 0, fontSize: "1.25rem", color: "var(--color-forest)" }}>
                  {calendarDate.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </h2>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              <button
                className="icon-btn light-icon"
                onClick={() => {
                  const nextMonth = new Date(calendarDate);
                  nextMonth.setMonth(nextMonth.getMonth() + 1);
                  setCalendarDate(nextMonth);
                  setShowMonthPicker(false);
                }}
                aria-label="Next month"
                style={{ border: "none" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>

              {/* MONTH DROPDOWN MENU */}
              {showMonthPicker && (
                <div 
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: "50%",
                    transform: "translateX(-50%)",
                    backgroundColor: "white",
                    border: "1px solid rgba(0,0,0,0.1)",
                    borderRadius: "12px",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
                    padding: "0.5rem",
                    zIndex: 50,
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: "0.25rem",
                    width: "max-content"
                  }}
                >
                  {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m, i) => (
                    <button
                      key={m}
                      onClick={() => {
                        const newDate = new Date(calendarDate);
                        newDate.setMonth(i);
                        setCalendarDate(newDate);
                        setShowMonthPicker(false);
                      }}
                      style={{
                        background: calendarDate.getMonth() === i ? "var(--color-forest)" : "transparent",
                        color: calendarDate.getMonth() === i ? "white" : "var(--color-forest)",
                        border: "none",
                        borderRadius: "6px",
                        padding: "0.5rem 0.75rem",
                        cursor: "pointer",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        transition: "all 0.2s"
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="calendar-grid">
              {["S", "M", "T", "W", "T", "F", "S"].map((dayLabel, index) => (
                <div key={index} className="calendar-day-header">
                  {dayLabel}
                </div>
              ))}

              {generateCalendar().map((day, index) => (
                <div key={index} className="calendar-cell">
                  {day ? (
                    <div
                      className={`calendar-day ${day.isToday ? "today" : ""} ${day.isDone ? "completed" : ""}`}
                      onClick={() => openPastDate(day.dateStr)}
                      style={{
                        cursor: day.isToday ? "default" : "pointer",
                      }}
                    >
                      {day.day}
                      {day.isDone && <span className="done-dot" />}
                      {day.hasSaved && (
                        <span
                          style={{
                            position: "absolute",
                            top: -4,
                            right: -4,
                            fontSize: "0.6rem",
                          }}
                        >
                          🌟
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="calendar-empty" />
                  )}
                </div>
              ))}
            </div>

            <div className="calendar-footer" style={{ gap: "1rem", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <span className="legend-dot" /> Completed
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <span>🌟</span> Saved
              </div>
            </div>

            <button 
              onClick={closeCalendar}
              style={{
                padding: "0.75rem",
                width: "100%",
                background: "transparent",
                border: "1px solid rgba(0,0,0,0.1)",
                borderRadius: "8px",
                color: "var(--color-forest)",
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              Close
            </button>
            
          </div>
        </div>
      )}
       <Analytics />
    </div>
  );
}

export default App;