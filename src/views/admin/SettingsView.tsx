import { Settings } from "lucide-react";
import { fmt } from "../../utils/format";
import { useSettings } from "../../controllers/useSettings";

export function SettingsView() {
  const settings = useSettings();
  return (
    <section>
      <h1>
        <Settings /> Earning rate
      </h1>
      <div role="status">
        {settings.saved ? "Saved. " : ""}Earn 1 point per{" "}
        {settings.rate && fmt(settings.rate)} MMK paid.
      </div>
      <p>Each point spent always covers 1 MMK.</p>
      <label>
        MMK per point
        <input
          value={settings.value}
          inputMode="numeric"
          onFocus={(e) => e.target.select()}
          onChange={(e) => settings.edit(e.target.value)}
        />
      </label>
      {settings.error && <p role="alert">{settings.error}</p>}
      <button className="main" onClick={settings.save}>
        Save rate
      </button>
      <button onClick={settings.discard}>Discard changes</button>
    </section>
  );
}
