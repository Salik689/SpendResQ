import Link from "next/link";

export const metadata = {
  title: "Settings | SpendResQ",
  description: "Manage your SpendResQ preferences.",
};

export default function SettingsPage() {
  return (
    <main className="settings-page">
      <section className="settings-card">
        <p className="eyebrow">SPENDRESQ / SETTINGS</p>
        <h1>Settings</h1>
        <p className="subtitle">Manage your SpendResQ preferences.</p>
        <div className="settings-section">
          <h2>Account</h2>
          <p>Salik Ahmed</p>
          <span>Personal account</span>
        </div>
        <div className="settings-section">
          <h2>Currency</h2>
          <p>British pound (GBP)</p>
          <span>Transaction amounts are displayed in GBP.</span>
        </div>
        <Link className="secondary-button settings-back" href="/">Back to project finances</Link>
      </section>
    </main>
  );
}
