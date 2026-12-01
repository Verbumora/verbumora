import { useState, useEffect } from "react";

export default function AddToHomeCard() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // 1. Check if the app is already installed (running in standalone mode)
    const isStandalone = 
      window.matchMedia('(display-mode: standalone)').matches || 
      (window.navigator as any).standalone;
      
    if (isStandalone) {
      return; // Don't show if already installed
    }

    // 2. Check if it's a mobile device
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    // 3. Show the card if it's a mobile device
    if (isMobile) {
      setIsVisible(true);
    }

    // 4. Listen for Android/Desktop Chrome prompt (Won't fire on iOS)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);

    if (isIOS) {
      // iPhone Chrome and Safari require manual steps
      alert('To install on iPhone: Tap the Share icon (square with arrow) at the bottom or top of your screen, then scroll down and select "Add to Home Screen".');
      return;
    }

    if (deferredPrompt) {
      // Android Chrome
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsVisible(false);
      }
      setDeferredPrompt(null);
    } else {
      // Fallback for browsers that don't support the prompt
      alert('To install: Open your browser menu and select "Add to Home Screen" or "Install App".');
    }
  };

  if (!isVisible) return null;

  return (
    <div 
      className="list-feature-block" 
      onClick={handleInstallClick}
      style={{ cursor: "pointer" }}
    >
      {/* Logo container matching the size of the bottom card images */}
      <div 
        className="list-feature-img" 
        style={{ 
          backgroundColor: "var(--color-cream)", 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center",
          padding: "8px" 
        }} 
      >
        <img 
          src="/logo.png" 
          alt="VerbumOra Logo" 
          style={{ 
            width: "100%", 
            height: "100%", 
            objectFit: "contain" 
          }} 
        />
      </div>
      
      <div className="list-feature-text">
        <h4>Bring VerbumOra Home</h4>
        <p>Your daily devotion, one tap away.</p>
      </div>
      
      <span className="chevron">›</span>
    </div>
  );
}