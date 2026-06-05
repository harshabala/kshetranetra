"use client";

import { useToasts } from "@/hooks/useToasts";
import { useThemeContext } from "@/components/ThemeProvider";
import PageWrapper from "@/components/PageWrapper";
import { useApiData } from "@/hooks/useApiData";

interface LLMSettings {
  provider: string;
  model: string;
  api_key_set: boolean;
}

export default function SettingsPage() {
  const { data: llmSettings, loading, error, apiError, isDemoData } = useApiData<LLMSettings>('/api/settings/llm', null as any);
  const { success } = useToasts();
  const { theme, setTheme } = useThemeContext();

  return (
    <PageWrapper title="SYSTEM SETTINGS" subtitle="GLOBAL CONFIGURATION // LLM PROVIDER & INTERFACE CONTROL" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-2xl mx-auto space-y-8 pb-20">
        
        <div className="bg-[#111] border border-white/5 rounded-2xl p-6 shadow-inner">
          <h2 className="text-[#00e5ff] font-mono text-[10px] font-black tracking-widest mb-4 uppercase">// APPEARANCE_PROFILE</h2>
          <p className="text-sm text-gray-500 mb-6 font-mono italic">
            Toggle between tactical dark HUD and standard luminosity profiles.
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setTheme("dark")}
              className={`font-mono text-[10px] font-black tracking-widest px-6 py-2.5 rounded-xl border transition-all ${
                theme === "dark"
                  ? "border-[#00e5ff] bg-[#00e5ff]/10 text-[#00e5ff] shadow-[0_0_15px_-5px_rgba(0,229,255,0.3)]"
                  : "border-white/5 text-gray-600 hover:border-white/20"
              }`}
            >
              DARK_HUD
            </button>
            <button
              onClick={() => setTheme("light")}
              className={`font-mono text-[10px] font-black tracking-widest px-6 py-2.5 rounded-xl border transition-all ${
                theme === "light"
                  ? "border-[#00ff41] bg-[#00ff41]/10 text-[#00ff41] shadow-[0_0_15px_-5px_rgba(0,255,65,0.3)]"
                  : "border-white/5 text-gray-600 hover:border-white/20"
              }`}
            >
              LUMINOSITY_HIGH
            </button>
          </div>
        </div>

        <div className="bg-[#111] border border-white/5 rounded-2xl p-6 shadow-inner">
          <h2 className="text-[#ffbf00] font-mono text-[10px] font-black tracking-widest mb-4 uppercase">// LLM_ORCHESTRATION_LAYER</h2>
          
          {loading && <div className="text-[#ffbf00] animate-pulse font-mono text-[10px] uppercase">QUERYING_CONFIG_REGISTRY...</div>}
          {error && <div className="text-[#ff0040] font-mono text-[10px] uppercase">CONFIG_ACCESS_DENIED: {error}</div>}
          
          {llmSettings && (
            <div className="space-y-4 text-sm font-mono">
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-gray-600 text-[10px] font-black uppercase">PROVIDER_ID</span>
                <span className="text-white font-black italic">{llmSettings.provider}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-gray-600 text-[10px] font-black uppercase">NEURAL_MODEL</span>
                <span className="text-white font-black italic">{llmSettings.model}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-gray-600 text-[10px] font-black uppercase">AUTHENTICATION_STATUS</span>
                <span className={`font-black italic ${llmSettings.api_key_set ? "text-[#00ff41]" : "text-[#ffbf00]"}`}>
                  {llmSettings.api_key_set ? "●_ENCRYPTED_KEY_DETECTED" : "●_OVERSIGHT_REQUIRED"}
                </span>
              </div>
              <p className="text-gray-600 text-[8px] mt-6 uppercase leading-relaxed font-black">
                RE-CONFIGURE_VIA_ENV_VARIABLES: LLM_PROVIDER, LLM_MODEL, LLM_API_KEY
              </p>
            </div>
          )}
        </div>

        <div className="bg-[#111] border border-white/5 rounded-2xl p-6 shadow-inner">
          <h2 className="text-[#ff0040] font-mono text-[10px] font-black tracking-widest mb-4 uppercase">// OPERATIONAL_ONBOARDING</h2>
          <p className="text-sm text-gray-500 mb-6 font-mono italic">
            Re-initialize first-run tactical briefing and personnel induction protocols.
          </p>
          <button
            onClick={() => {
              try {
                localStorage.removeItem("kn_onboarding_complete");
              } catch {
                // ignore
              }
              success({ title: "PROTOCOL_RESET: PERSONNEL_BRIEFING_INITIALIZED" });
            }}
            className="font-mono text-[10px] font-black tracking-widest px-6 py-2.5 rounded-xl border border-[#ff0040]/30 bg-[#ff0040]/10 text-[#ff0040] hover:bg-[#ff0040]/20 transition-all shadow-[0_0_15px_-5px_rgba(255,0,64,0.2)] uppercase"
          >
            RESET_INDUCTION_SEQUENCE
          </button>
        </div>
      </div>
    </PageWrapper>
  );
}
