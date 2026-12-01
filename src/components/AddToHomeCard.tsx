import { useState, useEffect } from "react";

export default function AddToHomeCard() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Listen for the browser's install prompt (Android/Chrome)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Optional: Show on iOS too, since iOS doesn't fire beforeinstallprompt
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    
    if (isIOS && !isStandalone) {
      setIsVisible(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    
    if (isIOS) {
      alert('To install on iPhone: Tap the Share icon at the bottom of Safari, then scroll down and select "Add to Home Screen".');
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsVisible(false);
      }
      setDeferredPrompt(null);
    }
  };

  if (!isVisible) return null;

  return (
    <div 
      className="list-feature-block" 
      onClick={handleInstallClick}
      style={{ cursor: "pointer" }}
    >
      {/* Reusing your existing image container style, but with a phone icon */}
      <div 
        className="list-feature-img" 
        style={{ 
          backgroundColor: "var(--color-sage)", 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center",
          backgroundImage: "none" // Override any background images
        }} 
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
          <line x1="12" y1="18" x2="12.01" y2="18" />
        </svg>
      </div>
      
      <div className="list-feature-text">
        <h4>Bring VerbumOra Home</h4>
        <p>Your daily devotion, one tap away.</p>
      </div>
      
      <span className="chevron">›</span>
    </div>
  );
}