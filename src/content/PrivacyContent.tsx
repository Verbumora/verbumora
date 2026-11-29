export default function PrivacyContent() {
  return (
    <div style={{ padding: "0 1rem 2rem 1rem", fontSize: "0.9rem", lineHeight: "1.6", color: "var(--color-sage)" }}>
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
      <p>
        Questions? Email <a href="mailto:verbumora@gmail.com" style={{ color: "var(--color-forest)" }}>verbumora@gmail.com</a>.
      </p>
    </div>
  );
}