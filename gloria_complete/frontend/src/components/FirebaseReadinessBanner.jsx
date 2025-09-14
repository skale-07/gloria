import { useEffect, useState } from "react";
import { db } from "../lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

export default function FirebaseReadinessBanner() {
  const [ok, setOk] = useState(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const ref = doc(db, "health_check", "readiness");
        await setDoc(ref, { ts: serverTimestamp() }, { merge: true });
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setOk(true);
          setMsg("Firebase connected");
        } else {
          setOk(false);
          setMsg("Read after write failed");
        }
      } catch (e) {
        setOk(false);
        setMsg(e.message || String(e));
        console.error("Firebase readiness error:", e);
      }
    })();
  }, []);

  if (ok === null) return null;
  return (
    <div style={{
      padding: "8px 12px",
      background: ok ? "#e6ffed" : "#ffe6e6",
      color: ok ? "#065f46" : "#7f1d1d",
      border: `1px solid ${ok ? "#059669" : "#dc2626"}`,
      borderRadius: 8,
      margin: 12,
      fontSize: 14
    }}>
      {ok ? "✅" : "❌"} {msg}
    </div>
  );
}
