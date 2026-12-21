import React from "react";
import { ScanLine } from "lucide-react";
import { demo } from "../../portal";
import { useMembers } from "../../controllers/useMembers";
import { useCamera } from "../../controllers/useCamera";

export function DemoScan({ scan }: { scan: (id: string) => void }) {
  const { members, error } = useMembers();
  return (
    <details className="demo">
      <summary>Try a demo wallet</summary>
      {error}
      {members.map((m) => (
        <button key={m.member} onClick={() => scan(m.member)}>
          Scan {m.name} · {m.member.slice(-6)}
        </button>
      ))}
    </details>
  );
}
export function Scanner({
  scan,
  close,
}: {
  scan: (m: string) => void;
  close: () => void;
}) {
  React.useEffect(() => {
    const hide = () => {
      if (document.hidden) close();
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [close]);
  const { video, blocked, retry } = useCamera(scan);
  return (
    <section>
      <h1>
        <ScanLine /> Scan wallet
      </h1>
      <div className="guide">
        <video ref={video} muted playsInline />
      </div>
      {blocked && (
        <>
          <p role="alert">Camera unavailable. Allow camera access and retry.</p>
          <button className="main" onClick={retry}>
            Retry
          </button>
        </>
      )}
      <button onClick={close}>Close scanner</button>
      {demo && <DemoScan scan={scan} />}
    </section>
  );
}
