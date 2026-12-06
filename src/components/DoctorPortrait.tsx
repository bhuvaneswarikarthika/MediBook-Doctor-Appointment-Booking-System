import { useState } from 'react';
import { Stethoscope } from 'lucide-react';

interface DoctorPortraitProps {
  name: string;
  specialization: string;
  imageUrl?: string;
  className?: string;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s*/i, '').trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase() || 'MD';
}

export function DoctorPortrait({
  name,
  specialization,
  imageUrl,
  className = 'w-16 h-16 rounded-xl',
}: DoctorPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`overflow-hidden bg-slate-100 border border-slate-200 shrink-0 ${className}`}>
        <img
          src={imageUrl}
          alt={`${name} — ${specialization}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`${name} — ${specialization}`}
      className={`shrink-0 flex flex-col items-center justify-center bg-gradient-to-br from-teal-50 via-sky-50 to-slate-100 border border-teal-200/80 text-teal-900 select-none ${className}`}
    >
      <Stethoscope className="w-4 h-4 text-teal-700/70 mb-0.5" aria-hidden="true" />
      <span className="font-display font-bold text-sm tracking-tight leading-none">
        {getInitials(name)}
      </span>
    </div>
  );
}
