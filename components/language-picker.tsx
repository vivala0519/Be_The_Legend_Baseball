"use client";

import { useState } from "react";
import { Check, Globe } from "lucide-react";
import { Modal } from "@/components/game-ui";
import { useLanguage } from "@/components/language-provider";
import { LANGUAGE_OPTIONS } from "@/lib/locale";

export function LanguagePicker() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);

  return <>
    <button type="button" className="icon-btn language-picker-trigger" aria-label={t("언어 변경")}
      aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
      <Globe size={19} aria-hidden="true" />
    </button>
    {open && <Modal title={t("언어 선택")} onClose={() => setOpen(false)}>
      <div className="language-picker-options">
        {LANGUAGE_OPTIONS.map(({ value, label }) => <button key={value} type="button" lang={value}
          aria-pressed={language === value} onClick={() => {
            setLanguage(value);
            setOpen(false);
          }}>
          <span>{label}</span>
          {language === value && <Check size={18} aria-hidden="true" />}
        </button>)}
      </div>
    </Modal>}
  </>;
}
