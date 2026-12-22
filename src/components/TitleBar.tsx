import React from 'react';

interface TitleBarProps {
  title?: string;
}

export const TitleBar: React.FC<TitleBarProps> = ({ title = 'KeyFlow — Windows Typing Practice' }) => {
  const isElectron = Boolean(window.keyflowAPI?.isElectron);

  if (!isElectron) {
    return null;
  }

  return (
    <div
      className="titlebar-drag flex h-[38px] w-full shrink-0 items-center justify-between border-b px-4 pr-36 text-xs select-none"
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-muted)',
      }}
    >
      <div className="flex items-center gap-2 font-medium">
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{ backgroundColor: 'var(--accent)' }}
        />
        <span>{title}</span>
      </div>
    </div>
  );
};
