import React, { useEffect, useState } from 'react';
import { FilePlus, Play, Save } from 'lucide-react';
import { cloneFs, formatTimeStamp, getNodeAtPath, getParentAndName } from '../../data/initialFs';
import { VfsNode } from '../../types/os';

interface EditorAppProps {
  fsRoot: VfsNode;
  setFsRoot: React.Dispatch<React.SetStateAction<VfsNode>>;
  username: string;
  initialFilePath: string | null;
  onRunInTerminal: (command: string) => void;
}

export const EditorApp: React.FC<EditorAppProps> = ({
  fsRoot,
  setFsRoot,
  username,
  initialFilePath,
  onRunInTerminal,
}) => {
  const defaultPath = `/home/${username}/Scripts/hello.sh`;
  const [filePath, setFilePath] = useState<string>(initialFilePath || defaultPath);
  const [content, setContent] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [newFileMode, setNewFileMode] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  useEffect(() => {
    if (initialFilePath) {
      setFilePath(initialFilePath);
    }
  }, [initialFilePath]);

  useEffect(() => {
    const node = getNodeAtPath(fsRoot, filePath);
    if (node && node.type === 'file') {
      setContent(node.content ?? '');
    }
  }, [filePath, fsRoot]);

  const presetFiles = [
    `/home/${username}/Scripts/hello.sh`,
    `/home/${username}/Projects/sysinfo.py`,
    `/home/${username}/Documents/android-guide.md`,
    `/home/${username}/.bashrc`,
  ];

  const handleSave = () => {
    const parsed = getParentAndName(filePath);
    if (!parsed) return;
    const nextFs = cloneFs(fsRoot);
    const parent = getNodeAtPath(nextFs, parsed.parentPath);
    if (parent && parent.type === 'dir') {
      parent.children = parent.children || {};
      const existing = parent.children[parsed.name];
      parent.children[parsed.name] = {
        type: 'file',
        name: parsed.name,
        permissions: existing?.permissions || (parsed.name.endsWith('.sh') ? '-rwxr-xr-x' : '-rw-r--r--'),
        owner: username,
        updatedAt: formatTimeStamp(),
        size: new Blob([content]).size,
        content,
      };
      setFsRoot(nextFs);
      setSavedNotice('저장됨');
      setTimeout(() => setSavedNotice(null), 1600);
    }
  };

  const handleCreateNewFile = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFileName.trim().replace(/[/\\]/g, '');
    if (!clean) return;
    const targetPath = `/home/${username}/Scripts/${clean}`;
    const nextFs = cloneFs(fsRoot);
    const dir = getNodeAtPath(nextFs, `/home/${username}/Scripts`);
    if (dir && dir.type === 'dir') {
      dir.children = dir.children || {};
      dir.children[clean] = {
        type: 'file',
        name: clean,
        permissions: clean.endsWith('.sh') ? '-rwxr-xr-x' : '-rw-r--r--',
        owner: username,
        updatedAt: formatTimeStamp(),
        size: 32,
        content: clean.endsWith('.py') ? 'print("Hello from mobile Linux")' : '#!/bin/bash\necho "새 스크립트 실행"',
      };
      setFsRoot(nextFs);
      setFilePath(targetPath);
    }
    setNewFileName('');
    setNewFileMode(false);
  };

  const isExecutable = filePath.endsWith('.sh') || filePath.endsWith('.py');

  return (
    <div className="flex h-full flex-col bg-stone-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-3 py-2 dark:border-zinc-800">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">코드 에디터</div>
          <div className="truncate font-mono text-[11px] text-slate-500 dark:text-zinc-400">{filePath}</div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setNewFileMode((v) => !v)}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
            aria-label="새 스크립트 파일"
          >
            <FilePlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[38px] flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900 whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savedNotice || '저장'}</span>
          </button>
          {isExecutable && (
            <button
              type="button"
              onClick={() => {
                handleSave();
                const runner = filePath.endsWith('.py') ? 'python3' : 'bash';
                onRunInTerminal(`${runner} ${filePath}`);
              }}
              className="min-h-[38px] flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              <span>실행</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick File Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200/70 px-3 py-1.5 dark:border-zinc-800">
        {presetFiles.map((p) => {
          const label = p.split('/').pop() || p;
          const active = p === filePath;
          return (
            <button
              key={p}
              type="button"
              onClick={() => setFilePath(p)}
              className={`min-h-[32px] shrink-0 rounded-lg px-2.5 font-mono text-[11px] transition-colors whitespace-nowrap ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-200/70 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {newFileMode && (
        <form onSubmit={handleCreateNewFile} className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
          <input
            type="text"
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            placeholder="예: setup.sh 또는 test.py"
            className="flex-1 rounded-lg border border-slate-200 bg-stone-50 px-3 py-1.5 font-mono text-xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
            autoFocus
          />
          <button type="submit" className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap">
            만들기
          </button>
        </form>
      )}

      {/* Editor Surface */}
      <div className="flex-1 p-3">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          spellCheck={false}
          className="os-scroll h-full w-full resize-none rounded-2xl border border-slate-200/80 bg-white p-3.5 font-mono text-[12.5px] leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        />
      </div>
    </div>
  );
};
