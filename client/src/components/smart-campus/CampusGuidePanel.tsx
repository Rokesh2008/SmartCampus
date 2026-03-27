import { useState } from "react";
import { Compass, Mic, MicOff, SendHorizonal, Volume2 } from "lucide-react";
import { GlassCard, CyberButton } from "@/components/FuturisticUI";
import { useVoiceGuide } from "@/voice/useVoiceGuide";

// The guide panel provides quick text and voice help without interrupting the routing flow.

export interface GuideMessage {
  id: string;
  role: "user" | "guide";
  text: string;
}

interface CampusGuidePanelProps {
  messages: GuideMessage[];
  busy: boolean;
  onSend: (message: string, speak: (text: string) => void) => Promise<void> | void;
}

export function CampusGuidePanel({ messages, busy, onSend }: CampusGuidePanelProps) {
  const [draft, setDraft] = useState("");
  const { supported, listening, startListening, stopListening, speak } = useVoiceGuide();

  const submit = async () => {
    const next = draft.trim();
    if (!next) return;
    setDraft("");
    await onSend(next, speak);
  };

  return (
    <GlassCard className="flex h-full flex-col !p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-primary/70">Campus Guide</p>
          <h3 className="mt-2 text-lg">Text or voice directions</h3>
        </div>
        <div className="rounded-full border border-primary/20 bg-primary/10 p-2 text-primary">
          <Compass className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 flex-1 space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-black/25 p-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm ${
              message.role === "guide"
                ? "border border-primary/20 bg-primary/10 text-foreground"
                : "ml-auto border border-secondary/20 bg-secondary/10 text-foreground"
            }`}
          >
            {message.text}
          </div>
        ))}
        {busy && (
          <div className="max-w-[92%] rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-muted-foreground">
            Processing campus context...
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <div className="flex-1 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
            }}
            placeholder='Try "Route me to Library"'
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>
        {supported && (
          <CyberButton
            variant={listening ? "danger" : "ghost"}
            className="!px-3 !py-3"
            onClick={() => {
              if (listening) stopListening();
              else startListening((text) => {
                setDraft(text);
                onSend(text, speak);
              });
            }}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </CyberButton>
        )}
        <CyberButton variant="secondary" className="!px-3 !py-3" onClick={() => draft && speak(draft)}>
          <Volume2 className="h-4 w-4" />
        </CyberButton>
        <CyberButton variant="primary" className="!px-3 !py-3" onClick={submit}>
          <SendHorizonal className="h-4 w-4" />
        </CyberButton>
      </div>
    </GlassCard>
  );
}
