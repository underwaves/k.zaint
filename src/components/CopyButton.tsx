import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';

interface CopyButtonProps {
  value: string;
  ariaLabel: string;
  label?: string;
  toastLabel?: string;
  variant?: 'pink' | 'blue';
}

export function CopyButton({
  value,
  ariaLabel,
  label = 'คัดลอก',
  toastLabel,
  variant = 'pink',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useSiteConfig();

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      showToast(toastLabel || `คัดลอก "${value}" เรียบร้อยแล้ว ♡`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาลองอีกครั้งนะคะ');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={ariaLabel}
      className={`pastel-action-btn shrink-0 ${
        variant === 'blue' ? 'pastel-btn-sky' : 'pastel-btn-pink'
      }`}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      <span aria-live="polite">{copied ? 'คัดลอกแล้ว' : label}</span>
    </button>
  );
}
